import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  Home,
  Shield,
  X,
  MapPin,
  Wrench,
  Images,
  Users,
  Tag,
  MessageSquare,
  HelpCircle,
  Share2,
  Box,
  Download,
  ArrowUp,
  ArrowDown,
  Trash2,
  Pencil,
  LogOut,
  Check,
  ArrowUpRight,
  Plus,
  ImagePlus,
} from "lucide-react";
import { data, Logo, Model, type Row } from "./main";
const icons: Record<string, typeof Home> = {
  home: Home,
  contacts: MapPin,
  services: Wrench,
  works: Images,
  team: Users,
  offers: Tag,
  reviews: MessageSquare,
  faq: HelpCircle,
  social: Share2,
  brand: Box,
  security: Shield,
};
const { section: k, site, fields, version, token, current } = data;
function Hidden({ id = "" }) {
  return (
    <>
      <input name="token" type="hidden" value={token} />
      <input name="version" type="hidden" value={version || 0} />
      <input name="id" type="hidden" value={id} />
    </>
  );
}
function Brand() {
  return (
    <div className="panel brand">
      <Model />
      <div>
        {[
          ["logo.svg", "Векторный логотип"],
          ["logo.png", "Логотип без фона"],
          ["emblem.glb", "Модель с анимацией"],
          ["intro.mp4", "Заставка"],
          ["intro.webm", "Прозрачная заставка"],
          ["contact.vcf", "Визитка"],
          ["qr.png", "QR-код"],
          ["brand.zip", "Скачать всё"],
        ].map(([file, label]) =>
          file === "qr.png" && !site.home.url ? (
            <p key={file}>
              Для QR-кода укажите ссылку на сайт в разделе «Главная».
            </p>
          ) : (
            <a key={file} href={"/admin/download/" + file}>
              <Download />
              {label}
              <small>{file.split(".")[1].toUpperCase()}</small>
            </a>
          ),
        )}
      </div>
    </div>
  );
}
function Field({ name, title }: { name: string; title: string }) {
  const [value, set] = useState(current[name] || "");
  const [photo, preview] = useState(
    current[name] ? "/images/" + current[name] : "",
  );
  const media = ["photo", "before", "cover"].includes(name);
  const attrs = {
    name,
    value,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      set(e.target.value),
    required:
      name === "title" ||
      (k === "faq" && name === "text") ||
      (k === "social" && name === "url"),
  };
  if (media)
    return (
      <div className="media">
        <label>
          {title}
          {photo && <img src={photo} alt="Предпросмотр" />}
          <span>
            <ImagePlus /> Выбрать фото
          </span>
          <input
            name={name}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (photo.startsWith("blob:")) URL.revokeObjectURL(photo);
              preview(
                file
                  ? URL.createObjectURL(file)
                  : current[name]
                    ? "/images/" + current[name]
                    : "",
              );
            }}
          />
        </label>
        {current[name] && !photo.startsWith("blob:") && (
          <label>
            <input type="checkbox" name={"clear_" + name} />
            {name === "cover" ? "Вернуть стандартную обложку" : "Убрать фото"}
          </label>
        )}
      </div>
    );
  return (
    <label>
      {title}
      {["intro", "about", "text", "hours", "email", "phone", "seo"].includes(
        name,
      ) ? (
        <textarea {...attrs} rows={name === "about" ? 5 : 2} maxLength={4000} />
      ) : (
        <input
          {...attrs}
          type={["url", "map"].includes(name) ? "url" : "text"}
          maxLength={250}
        />
      )}
    </label>
  );
}
function Entry({ row, i, n }: { row: Row; i: number; n: number }) {
  return (
    <form action={"/admin/" + k} method="post" className="entry">
      <Hidden id={row.id} />
      <a href={"?section=" + k + "&edit=" + row.id}>
        <Pencil />
        {row.title}
        {row.price && <strong>{row.price}</strong>}
      </a>
      {i > 0 && (
        <button name="action" value="up" aria-label="Выше">
          <ArrowUp />
        </button>
      )}
      {i < n - 1 && (
        <button name="action" value="down" aria-label="Ниже">
          <ArrowDown />
        </button>
      )}
      <button
        name="action"
        value="delete"
        aria-label="Удалить"
        onClick={(e) => {
          if (!confirm("Удалить запись?")) e.preventDefault();
        }}
      >
        <Trash2 />
      </button>
    </form>
  );
}
export default function Admin() {
  const [search, find] = useState("");
  const drawerRef = useRef<HTMLDialogElement>(null);
  const listSection = !["home","contacts","brand","security"].includes(k);
  const drawerOpen = listSection && (Boolean(current?.id) || new URLSearchParams(location.search).has("new"));
  useEffect(() => {
    const dialog = drawerRef.current;
    if (drawerOpen && dialog && !dialog.open) dialog.showModal();
    return () => { if (dialog?.open) dialog.close(); };
  }, [drawerOpen]);
  const closeDrawer = () => { location.href = "?section=" + k; };
  const messages = data.messages.map((v) => (
    <p role="status" key={v}>
      {v}
    </p>
  ));
  if (data.mode === "login")
    return (
      <main className="login">
        <form method="post" action="/login" className="panel">
          <Logo />
          <h3>Вход для мастера</h3>
          {messages}
          <Hidden />
          <label>
            Пароль
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          <button className="cta">
            Войти <ArrowUpRight />
          </button>
        </form>
      </main>
    );
  const single = ["home", "contacts"].includes(k),
    rows = single ? [] : site[k] || [];
  const title = (key: string) => key === "security" ? "Безопасность" : fields[key]?.[0] || "Фирменный стиль";
  const editor = k !== "brand" && k !== "security" ? (            <form
              method="post"
              action={"/admin/" + k}
              id="editor"
              encType="multipart/form-data"
              className="panel"
            >
              
              <Hidden id={current.id} />
              {Object.entries(fields[k][1]).map(([name, title]) => (
                <Field key={name} name={name} title={title} />
              ))}
              <div className="actions">
                <button className="cta">
                  <Check />
                  Сохранить на сайте
                </button>
                {!single && <a href={"?section=" + k}>Отмена</a>}
              </div>
            </form>) : null;
  return (
    <div className="admin">
      <aside>
        <Logo />
        <nav>
          {Object.entries(icons).map(([key, I]) => (
            <a
              key={key}
              className={key === k ? "selected" : ""}
              href={"?section=" + key}
            >
              <I />
              {title(key)}
            </a>
          ))}
        </nav>
      </aside>
      <motion.main initial={{ y: 8 }} animate={{ y: 0 }}>
        <div className="toolbar">
          <a href="/" target="_blank">
            Открыть сайт <ArrowUpRight />
          </a>
          <form method="post" action="/logout">
            <Hidden />
            <button>
              <LogOut /> Выйти
            </button>
          </form>
        </div>
        <div className="sectionTitle">
          <h2>{title(k)}</h2>
          {!single && k !== "brand" && k !== "security" && (
            <a
              className="cta black"
              href={"?section=" + k + "&new=1"}
            >
              <Plus />
              Добавить
            </a>
          )}
        </div>
        {messages}
        {k === "reviews" &&
          data.pending?.map((row) => (
            <form
              className="panel"
              method="post"
              action={"/admin/feedback/" + row.id}
              key={row.id}
            >
              <Hidden />
              <h3>{row.title} · На проверке</h3>
              <p>{row.text}</p>
              <div className="actions">
                <button className="cta" name="action" value="approve">
                  Опубликовать
                </button>
                <button name="action" value="reject">
                  Отклонить
                </button>
              </div>
            </form>
          ))}
        {k === "services" && (
          <label className="search">
            <input
              type="search"
              placeholder="Услуга или категория"
              value={search}
              onChange={(e) => find(e.target.value)}
            />
          </label>
        )}
        {k === "brand" ? (
          <Brand />
        ) : k === "security" ? (
          <form className="panel" method="post" action="/admin/security">
            <Hidden />
            <h3>Смена пароля</h3>
            <label>Текущий пароль<input type="password" name="current_password" autoComplete="current-password" required /></label>
            <label>Новый пароль<input type="password" name="new_password" autoComplete="new-password" minLength={12} maxLength={128} required /></label>
            <label>Повторите новый пароль<input type="password" name="confirm_password" autoComplete="new-password" minLength={12} maxLength={128} required /></label>
            <p>Минимум 12 символов. После смены пароля потребуется снова войти.</p>
            <button className="cta"><Check /> Сохранить пароль</button>
          </form>
        ) : (
          <>
            {!single && (
              <>
                {rows.length ? (
                  rows.map(
                    (r, i) =>
                      (!search ||
                        [r.title, r.category]
                          .join(" ")
                          .toLowerCase()
                          .includes(search.toLowerCase())) && (
                        <Entry key={r.id} row={r} i={i} n={rows.length} />
                      ),
                  )
                ) : (
                  <p>Пока нет записей. Раздел скрыт.</p>
                )}
              </>
            )}
            {single ? null : <dialog ref={drawerRef} className="admin-drawer" onCancel={e=>{e.preventDefault();closeDrawer();}} onClick={e=>{if(e.target===e.currentTarget)closeDrawer();}}>
              <div className="drawer-inner">
                <div className="drawer-heading"><h3>{current.id ? "Редактирование" : "Новая запись"}</h3><button type="button" aria-label="Закрыть" onClick={closeDrawer}><X /></button></div>
                {editor}
              </div>
            </dialog>}
            {single && editor}
          </>
        )}
      </motion.main>
    </div>
  );
}
