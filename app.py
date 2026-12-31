import io
import json
import os
import secrets
import psycopg
from psycopg.types.json import Jsonb
import time
from pathlib import Path
from urllib.parse import urlsplit
from functools import wraps

from flask import (Flask, abort, flash, redirect, render_template, request,
                   session, send_file, send_from_directory, url_for)
from PIL import Image, ImageOps, UnidentifiedImageError
from werkzeug.security import generate_password_hash, check_password_hash
from emblem import emblem
from brand import download

app = Flask(__name__)
app.json.sort_keys = False
app.jinja_env.policies["json.dumps_kwargs"] = {"sort_keys": False}
root = Path(os.environ.get('DATA_DIR', 'data')).resolve()
root.mkdir(exist_ok=True, parents=True)

app.config.update(MAX_CONTENT_LENGTH=20*1024*1024, SESSION_COOKIE_SAMESITE='Lax',
                  SESSION_COOKIE_SECURE=os.getenv('HTTPS_ONLY') == '1',
                  PERMANENT_SESSION_LIFETIME=43200)

def connect():
    password_file = os.getenv('DB_PASSWORD_FILE')
    auth = {'password': Path(password_file).read_text().strip()} if password_file else {}
    return psycopg.connect(os.getenv('DATABASE_URL',''), connect_timeout=10, **auth)

def starter():
    return json.loads(Path(__file__).with_name('starter.json').read_text(encoding='utf8'))


def initialize():
    with connect() as con:
        con.execute("SELECT pg_advisory_xact_lock(421093)")
        con.execute("CREATE TABLE IF NOT EXISTS state(id INTEGER PRIMARY KEY, version BIGINT, site JSONB, key TEXT, auth TEXT)")
        con.execute("CREATE TABLE IF NOT EXISTS attempts(t DOUBLE PRECISION)")
        con.execute("""CREATE TABLE IF NOT EXISTS feedback(
            id BIGSERIAL PRIMARY KEY, author TEXT NOT NULL, body TEXT NOT NULL,
            created TIMESTAMPTZ DEFAULT now())""")
        if not con.execute('SELECT 1 FROM state').fetchone():
            path = root/'admin-password'
            if not path.exists():
                with open(path,'x',opener=lambda p,f: os.open(p,f,0o600)) as f:
                    f.write(secrets.token_urlsafe(18)+'\n')
            password = path.read_text().strip()
            if not password:
                raise RuntimeError('Empty admin password file')
            con.execute("INSERT INTO state VALUES(1,0,%s,%s,%s)",
                        (Jsonb(starter()), secrets.token_hex(32), generate_password_hash(password)))
        else:
            # Only untouched installations with an empty JSON object.
            con.execute("UPDATE state SET site=%s, version=1 WHERE version=0 AND site='{}'::jsonb", (Jsonb(starter()),))
        # One-time demo content migration; never restore deliberately deleted reviews.
        con.execute("CREATE TABLE IF NOT EXISTS content_migrations(name TEXT PRIMARY KEY)")
        if con.execute("INSERT INTO content_migrations(name) VALUES(%s) ON CONFLICT DO NOTHING RETURNING name",
                       ('demo-reviews-v1',)).fetchone():
            site = con.execute("SELECT site FROM state WHERE id=1 FOR UPDATE").fetchone()[0]
            if not site.get('reviews'):
                demos = [r for r in starter().get('reviews', [])
                         if r.get('id','').startswith('demo-review-')]
                if demos:
                    site['reviews'] = demos
                    con.execute("UPDATE state SET site=%s, version=version+1 WHERE id=1", (Jsonb(site),))
        if con.execute("INSERT INTO content_migrations(name) VALUES(%s) ON CONFLICT DO NOTHING RETURNING name",
                       ('tire-body-services-v1',)).fetchone():
            site = con.execute("SELECT site FROM state WHERE id=1 FOR UPDATE").fetchone()[0]
            services = site.setdefault('services', [])
            existing = {r.get('id') for r in services}
            titles = {r.get('title', '').strip().casefold() for r in services}
            additions = [r for r in starter().get('services', [])
                         if r.get('category') in ('Шиномонтаж', 'Кузовные работы')
                         and r.get('id') not in existing
                         and r.get('title', '').strip().casefold() not in titles]
            if additions:
                services.extend(additions)
                con.execute("UPDATE state SET site=%s, version=version+1 WHERE id=1", (Jsonb(site),))
        if con.execute("INSERT INTO content_migrations(name) VALUES(%s) ON CONFLICT DO NOTHING RETURNING name",
                       ('location-wording-v1',)).fetchone():
            site = con.execute("SELECT site FROM state WHERE id=1 FOR UPDATE").fetchone()[0]
            home = site.get('home', {})
            if home.get('city') == 'Красноглинное · рядом с Обью':
                home['city'] = 'Красноглинное'
                con.execute("UPDATE state SET site=%s, version=version+1 WHERE id=1", (Jsonb(site),))
        return con.execute('SELECT key FROM state').fetchone()[0]


app.secret_key = initialize()

sections = {
    'home': ('Главная', {'name':'Название', 'city':'Город или район', 'headline':'Заголовок на обложке', 'intro':'Текст на первом экране',
                         'cover':'Обложка сайта · горизонтальное фото, главный объект справа',
                         'about':'О мастерской', 'seo':'Описание для поиска', 'url':'Адрес сайта для QR-кода'}),
    'contacts': ('Контакты', {'address':'Адрес','map':'Ссылка на карту','hours':'Режим работы',
                              'phone':'Телефоны, по одному в строке','email':'Почта, по одному адресу в строке'}),
    'services': ('Услуги и цены', {'title':'Услуга','text':'Описание','price':'Цена, например «от 1 500 ₽»','category':'Категория','unit':'Единица расчёта'}),
    'works': ('Наши работы', {'title':'Заголовок','text':'Что сделали','photo':'Фото или результат','before':'Фото до ремонта'}),
    'team': ('Мастера', {'title':'Имя','text':'Специализация','photo':'Портрет'}),
    'offers': ('Предложения', {'title':'Название','text':'Условия и сроки','photo':'Обложка'}),
    'reviews': ('Отзывы', {'title':'Автор','text':'Отзыв','url':'Ссылка на источник'}),
    'faq': ('Частые вопросы', {'title':'Вопрос','text':'Ответ'}),
    'social': ('Ссылки', {'title':'Название','url':'Ссылка'}),
}
single = ('home','contacts')
defaults = {'name':'МС АВТО','intro':''}

def read():
    with connect() as c:
        v, raw = c.execute('SELECT version,site FROM state').fetchone()
    return v, {'home':defaults.copy(),'contacts':{},**raw}

def auth_version(auth):
    import hashlib
    return hashlib.sha256(auth.encode()).hexdigest()


def protected(fn):
    @wraps(fn)
    def guard(*a,**kw):
        if not session.get('admin'):
            return redirect('/login')
        with connect() as con:
            auth = con.execute('SELECT auth FROM state WHERE id=1').fetchone()[0]
        if session.get('auth_version') != auth_version(auth):
            session.clear()
            return redirect('/login')
        return fn(*a,**kw)
    return guard

@app.before_request
def check():
    if request.method == 'POST' and (not session.get('token') or request.form.get('token') != session['token']):
        abort(403)

@app.after_request
def headers(resp):
    resp.headers['Content-Security-Policy'] = "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
    resp.headers['X-Content-Type-Options'] = 'nosniff'
    if request.path=='/':
        resp.headers['Cache-Control']='private, no-store'
    if request.path.startswith(('/admin','/login')):
        resp.headers['Cache-Control'] = 'no-store'
        resp.headers['X-Robots-Tag'] = 'noindex'
    return resp

@app.get('/')
def index():
    _, s = read()
    session.setdefault('token',secrets.token_urlsafe())
    return page('site',s,token=session['token'])

@app.get('/health')
def health():
    with connect() as c:
        c.execute('SELECT 1 FROM state').fetchone()
    return {'ok': True}

@app.post('/feedback')
def submit():
    author=request.form.get('author','').strip()
    body=request.form.get('body','').strip()
    if not 1<=len(author)<=50 or not 10<=len(body)<=1200 or request.form.get('website'):
        return 'Проверьте имя и текст отзыва.',400
    if time.time()-session.get('submitted',0)<60:
        return 'Подождите минуту перед повторной отправкой.',429
    with connect() as c:
        c.execute('SELECT pg_advisory_xact_lock(421094)')
        if c.execute("SELECT count(*) FROM feedback WHERE created>now()-interval '1 hour'").fetchone()[0]>=40:
            return 'Попробуйте отправить отзыв позже.',429
        c.execute('INSERT INTO feedback(author,body) VALUES(%s,%s)',(author,body))
    session['submitted']=time.time()
    return {'ok':True}

@app.post('/admin/feedback/<int:item>')
@protected
def moderate(item):
    action=request.form.get('action')
    if action not in ('approve','reject'):
        abort(400)
    with connect() as c:
        row=c.execute('DELETE FROM feedback WHERE id=%s RETURNING author,body',(item,)).fetchone()
        if row and action=='approve':
            site=c.execute('SELECT site FROM state FOR UPDATE').fetchone()[0]
            site.setdefault('reviews',[]).insert(0,dict(id=secrets.token_hex(8),title=row[0],text=row[1]))
            c.execute('UPDATE state SET site=%s,version=version+1',(Jsonb(site),))
    return redirect('/admin?section=reviews')


def page(mode, s, **extra):
    return render_template('index.html', s=s, data=dict(mode=mode, site=s, **extra),
                           h=s['home'], sections=sections)

@app.get('/emblem.svg')
def logo():
    return app.response_class(emblem(),mimetype='image/svg+xml')

@app.get('/images/<name>')
def images(name):
    if not name.endswith('.webp'):
        abort(404)
    return send_from_directory(root, name)

@app.route('/login',methods=['GET','POST'])
def login():
    session.setdefault('token',secrets.token_urlsafe())
    if request.method == 'POST':
        with connect() as c:
            c.execute('DELETE FROM attempts WHERE t<%s',(time.time()-300,))
            if c.execute('SELECT COUNT(*) FROM attempts').fetchone()[0] >= 10:
                return 'Слишком много попыток. Подождите пять минут.',429
            auth = c.execute('SELECT auth FROM state').fetchone()[0]
            if check_password_hash(auth,request.form['password']):
                session.clear()
                session.permanent = True
                session.update(admin=True,token=secrets.token_urlsafe(),auth_version=auth_version(auth))
                c.execute('DELETE FROM attempts')
                return redirect('/admin')
            c.execute('INSERT INTO attempts VALUES(%s)',(time.time(),))
        flash('Неверный пароль')
    return page('login', {'home':defaults}, token=session['token'])

@app.post('/admin/security')
@protected
def change_password():
    current = request.form.get('current_password', '')
    new = request.form.get('new_password', '')
    confirm = request.form.get('confirm_password', '')
    target = '/admin?section=security'
    if not 12 <= len(new) <= 128 or new != confirm:
        flash('Пароль должен содержать от 12 до 128 символов, оба ввода должны совпадать.')
        return redirect(target)
    with connect() as con:
        auth = con.execute('SELECT auth FROM state WHERE id=1 FOR UPDATE').fetchone()[0]
        if not check_password_hash(auth, current):
            flash('Неверный текущий пароль.')
            return redirect(target)
        con.execute('UPDATE state SET auth=%s WHERE id=1', (generate_password_hash(new),))
    session.clear()
    flash('Пароль изменён. Войдите с новым паролем.')
    return redirect('/login')


@app.post('/logout')
def logout():
    session.clear()
    return redirect('/')

@app.get('/admin')
@protected
def admin():
    version, s = read()
    key = request.args.get('section','home')
    if key not in (*sections,'brand','security'):
        abort(404)
    item = request.args.get('edit')
    rows = s.get(key,[])
    pending=[]
    if key=='reviews':
        with connect() as c:
            pending=[dict(id=i,title=t,text=b) for i,t,b in c.execute('SELECT id,author,body FROM feedback ORDER BY id DESC LIMIT 100')]
    return page('admin',s,section=key,version=version,fields=sections,pending=pending,
                current=next((r for r in rows if r['id']==item),{}) if key not in single else s[key],
                token=session['token'])

def upload(file):
    with Image.open(file,formats=['JPEG','PNG','WEBP']) as im:
        if im.width * im.height > 24000000:
            raise ValueError()
        im.thumbnail((1920,1920))
        name = secrets.token_hex(16)+'.webp'
        ImageOps.exif_transpose(im).convert('RGB').save(root/name,quality=86)
        return name

@app.post('/admin/<key>')
@protected
def save(key):
    if key not in sections:
        abort(404)
    form = request.form
    version,s = read()
    target = url_for('admin',section=key)
    if str(version)!=form['version']:
        return 'Страница устарела. Обновите раздел перед сохранением.',409
    item = form.get('id')
    action = form.get('action','save')
    old = s.get(key,{}) if key in single else {}
    if key not in single:
        rows = s.setdefault(key,[])
        idx = next((i for i,r in enumerate(rows) if r['id']==item),None)
        if item and idx is None:
            abort(404)
        if item:
            old = rows[idx]
    if action in ('delete','up','down') and old and key not in single:
        if action=='delete':
            rows.pop(idx)
        else:
            j = idx + (1 if action=='down' else -1)
            if 0 <= j < len(rows):
                rows[idx],rows[j] = rows[j],rows[idx]
    else:
        row = {}
        try:
            for field in sections[key][1]:
                if field in ('photo','before','cover'):
                    file = request.files.get(field)
                    if file:
                        row[field] = upload(file)
                    elif not form.get('clear_'+field) and old.get(field):
                        row[field] = old[field]
                    continue
                value = form.get(field,'').strip()
                if len(value)>4000:
                    raise ValueError()
                if value and field in ('url','map'):
                    parsed = urlsplit(value)
                    if parsed.scheme not in ('http','https') or not parsed.hostname or any(ch.isspace() for ch in value):
                        raise ValueError()
                row[field] = value
            if key in single:
                if key=='home':
                    row['name'] = row['name'] or defaults['name']
                s[key]=row
            else:
                if not row['title'] or (key=='faq' and not row['text']) or (key=='social' and not row['url']):
                    raise ValueError()
                row['id'] = item or secrets.token_hex(8)
                if item:
                    rows[idx] = row
                else:
                    rows.append(row)
        except (ValueError, OSError, UnidentifiedImageError, Image.DecompressionBombError):
            return 'Проверьте название, ссылки (http или https) и фото (JPEG, PNG, WebP до 24 Мп). Вернитесь назад и исправьте данные.',400
    with connect() as c:
        if not c.execute('UPDATE state SET site=%s, version=version+1 WHERE version=%s',
                         (Jsonb(s),version)).rowcount:
            return 'Данные уже изменились. Обновите страницу.',409
    for field in ('photo','before','cover'):
        if old.get(field) and old[field] not in json.dumps(s):
            (root/old[field]).unlink(missing_ok=True)
    flash('Сохранено на сайте')
    return redirect(target)

@app.get('/admin/download/<name>')
@protected
def asset(name):
    return download(name,read()[1],root)
