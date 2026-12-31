import os
import tempfile
import unittest
from io import BytesIO
from zipfile import ZipFile
from PIL import Image

tmp = tempfile.TemporaryDirectory()
os.environ['DATA_DIR']=tmp.name
import psycopg
import secrets
import atexit

# Own schema per run, no reads or writes to the application's tables.
schema = 'mc_test_' + secrets.token_hex(8)
if os.getenv('DB_PASSWORD_FILE'):
    from pathlib import Path
    os.environ['PGPASSWORD'] = Path(os.environ['DB_PASSWORD_FILE']).read_text().strip()
db = psycopg.connect(os.getenv("DATABASE_URL", ""), autocommit=True)
db.execute(f'CREATE SCHEMA {schema}')
def cleanup():
    db.execute(f'DROP SCHEMA {schema} CASCADE')
    db.close()
atexit.register(cleanup)
os.environ['DATABASE_URL']=psycopg.conninfo.make_conninfo(os.getenv("DATABASE_URL",""),options=f'-c search_path={schema}')
from app import app, read, root, connect


class Garage(unittest.TestCase):
    def setUp(self):
        with connect() as c:
            c.execute("UPDATE state SET site='{}',version=0")
        self.client=app.test_client()
        self.client.get('/login')
        self.post('/login',password=(root/'admin-password').read_text().strip())

    def post(self,path,**data):
        with self.client.session_transaction() as session:
            data['token']=session['token']
        data.setdefault('version',str(read()[0]))
        return self.client.post(path,data=data)

    def test_access(self):
        self.assertEqual(app.test_client().get('/admin/download/contact.vcf').status_code,302)
        self.assertEqual(self.client.post('/admin/services').status_code,403)
        self.assertEqual(self.post('/admin/social',title='VK',url='javascript:alert(0)').status_code,400)
        self.assertEqual(self.client.get('/admin').status_code,200)

    def test_catalog(self):
        self.assertNotIn('id="services"',self.client.get('/').text)
        v=str(read()[0])
        self.assertEqual(self.post('/admin/services',title='Тест',price='200 ₽').status_code,302)
        self.assertEqual(self.post('/admin/services',version=v,title='Conflict').status_code,409)
        self.assertIn('200 ₽',self.client.get('/').text)
        item=read()[1]['services'][0]['id']
        self.post('/admin/services',id=item,title='<test>')
        self.assertIn('&lt;test&gt;',self.client.get('/').text)
        self.post('/admin/services',id=item,action='delete')
        self.assertNotIn('id="services"',self.client.get('/').text)

    def test_images(self):
        f=BytesIO()
        Image.new('RGB',(150,150)).save(f,format='PNG')
        self.post('/admin/works',title='test',photo=(BytesIO(f.getvalue()),'x.png'),before=(BytesIO(f.getvalue()),'y.png'))
        self.assertIn(read()[1]['works'][0]['before'],self.client.get('/').text)
        item=read()[1]['works'][0]
        self.assertTrue((root/item['photo']).exists())
        self.post('/admin/works',id=item['id'],action='delete')
        self.assertFalse((root/item['photo']).exists())

    def test_exports(self):
        self.post('/admin/home',url='https://example.org')
        self.post('/admin/contacts',phone='+70000000000')
        z=ZipFile(BytesIO(self.client.get('/admin/download/brand.zip').data))
        self.assertEqual(len(z.namelist()),7)
        self.assertEqual(z.read("emblem.glb")[:4],b"glTF")
        self.assertIn(b'+70000000000',z.read('contact.vcf'))
        for name in ['qr.png','logo.png']:
            Image.open(BytesIO(z.read(name))).verify()
        self.assertIn(b'ftyp',z.read('intro.mp4')[:32])
        self.assertIn(b'webm',z.read('intro.webm')[:64])

    def test_landing(self):
        self.assertNotIn('href="tel:', self.client.get('/').text)
        self.post('/admin/contacts', phone='+70000000000', map='https://example.org/map')
        self.assertEqual(self.post('/admin/faq',title='Как записаться?',text='').status_code,400)
        self.post('/admin/faq',title='Как записаться?',text='Позвоните нам')
        for i in range(5):
            self.post('/admin/services',title=f'Услуга {i}',text='Описание')
        page = self.client.get('/').text
        for fragment in ('id="services"', 'href="tel:+70000000000"', 'https://example.org/map',
                         'Позвоните нам', 'id="faq"'):
            self.assertIn(fragment,page)

    def test_cover(self):
        def photo(color):
            data=BytesIO()
            Image.new('RGB',(240,100),color).save(data,format='JPEG')
            data.seek(0)
            return data,'hero.jpg'
        self.post('/admin/home',cover=photo('gray'),about='О нас')
        first=read()[1]['home']['cover']
        self.assertIn(first,self.client.get('/').text)
        self.post('/admin/home',city='Обь')
        self.assertEqual(read()[1]['home']['cover'],first)
        self.post('/admin/home',cover=photo('blue'))
        second=read()[1]['home']['cover']
        self.assertFalse((root/first).exists())
        self.post('/admin/home',clear_cover='on')
        self.assertFalse((root/second).exists())
        self.assertNotIn(second,self.client.get('/').text)

    def test_starter_is_idempotent(self):
        from app import initialize
        initialize()
        s = read()[1]
        self.assertEqual(len({r['id'] for r in s['services']}),112)
        self.assertEqual(len({r['category'] for r in s['services']}),15)
        self.post('/admin/contacts',phone='new number')
        self.post('/admin/services',action='delete',id='pads-disc')
        initialize()
        self.assertEqual(read()[1]['contacts']['phone'],'new number')
        self.assertEqual(len(read()[1]['services']),111)

    def test_moderation(self):
        self.assertEqual(self.post('/feedback',author='Test',body='Private text for approval').status_code,200)
        self.assertNotIn('Private text for approval', self.client.get('/').text)
        with connect() as db:
            item=db.execute('SELECT max(id) FROM feedback').fetchone()[0]
        path='/admin/feedback/'+str(item)
        self.assertEqual(app.test_client().post(path,data={'action':'approve'}).status_code,403)
        self.post(path,action='approve')
        self.post(path,action='approve')
        self.assertEqual(len(read()[1]['reviews']),1)
