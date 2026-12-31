import React, { useState, useEffect, useRef, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { motion, AnimatePresence, MotionConfig } from "motion/react";
import {
  Phone,
  ArrowUpRight,
  ArrowDown,
  Navigation,
  MapPin,
  Clock3,
  Plus,
  Search,
  Menu,
  X,
  ChevronRight,
  Box,
  ArrowLeft,
  ArrowRight,
  CarFront,
  Wrench,
  Gauge,
  Disc3,
  Settings2,
  Droplets,
  ArrowUp,
} from "lucide-react";
import "@fontsource-variable/manrope";
import "@fontsource/oswald/cyrillic-700.css";
import "@fontsource/oswald/latin-700.css";
import "./site.css";

export type Row = Record<string, string>;
type Site = { home: Row; contacts: Row } & Record<string, Row[]>;
export const data: {
  mode: string;
  site: Site;
  token: string;
  section: string;
  version: number;
  fields: Record<string, [string, Row]>;
  current: Row;
  messages: string[];
} = JSON.parse(document.getElementById("data")!.textContent!);
const s = data.site,
  h = s.home,
  c = s.contacts || {};
const lines = (v = "") => v.split(/\r?\n/).filter(Boolean);
const phone = lines(c.phone)[0],
  tel = "tel:" + phone;
const contact = Object.values(c).some(Boolean) || s.social?.length;
const nav: Row = {
  services: "Услуги и цены",
  works: "Работы",
  offers: "Акции",
  about: "О нас",
  team: "Мастера",
  reviews: "Отзывы",
  faq: "Вопросы",
  contacts: "Контакты",
};
const links = Object.entries(nav).filter(([k]) =>
  k === "contacts" ? contact : k === "about" ? h.about : s[k]?.length,
);
const picture = (v: string) => "/images/" + v;
export function Logo() {
  return (
    <a className="logo" href="/">
      <img src="/emblem.svg" alt="" />
      {h.name}
    </a>
  );
}
export function Model() {
  const ref = useRef<HTMLDivElement>(null);
  const [label, set] = useState("Смотреть в 3D");
  async function launch() {
    set("Загрузка…");
    try {
      const path = "/static/viewer.js";
      const viewer = await import(/* @vite-ignore */ path);
      if (ref.current) viewer.start(ref.current);
    } catch {
      set("3D недоступно");
    }
  }
  return (
    <div className="exhibit" ref={ref}>
      <div className="model">
        <img src="/emblem.svg" alt="Эмблема" />
        <canvas aria-label="Модель эмблемы" />
      </div>
      <button
        type="button"
        className="launch outline"
        disabled={label !== "Смотреть в 3D"}
        onClick={launch}
      >
        <Box />
        {label}
      </button>
      <div className="model-tools">
        <button className="play" type="button">
          Пауза
        </button>
        <input
          type="range"
          min="-80"
          max="80"
          defaultValue="-18"
          aria-label="Угол поворота"
        />
      </div>
    </div>
  );
}
function Header() {
  const [open, set] = useState(false);
  return (
    <header>
      <div className="wrap bar">
        <Logo />
        <nav className={open ? "expanded" : ""}>
          {links.map(([k, t]) => (
            <a key={k} href={"#" + k} onClick={() => set(false)}>
              {t}
            </a>
          ))}
        </nav>
        {phone && (
          <a className="number" href={tel} aria-label={"Позвонить " + phone}>
            <Phone />
            <span>{phone}</span>
          </a>
        )}
        {!!links.length && (
          <button
            className="burger"
            onClick={() => set(!open)}
            aria-expanded={open}
            aria-label="Меню"
          >
            {open ? <X /> : <Menu />}
          </button>
        )}
      </div>
    </header>
  );
}
function Hero() {
  const [dock, set] = useState(false);
  useEffect(() => {
    const ob = new IntersectionObserver(([entry]) =>
      set(!entry.isIntersecting),
    );
    ob.observe(document.querySelector(".hero")!);
    return () => ob.disconnect();
  }, []);
  const call = phone && (
    <a className="cta" href={tel}>
      <Phone />
      Позвонить
    </a>
  );
  const route = c.map && (
    <a className="cta black" href={c.map}>
      <Navigation />
      Маршрут
    </a>
  );
  return (
    <>
      <section className={"hero " + (h.cover ? "custom" : "")}>
        <motion.img
          className="car"
          alt=""
          src={h.cover ? picture(h.cover) : "/static/studio.webp"}
          initial={{ scale: 1.055 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.1, ease: "easeOut" }}
        />
        <div className="wrap">
          <motion.div
            className="copy"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.54 }}
          >
            <span className="eyebrow">
              <i />
              {h.city || h.name}
            </span>
            <h1>{h.headline || "Автосервис"}</h1>
            {h.intro ? (
              <p>{h.intro}</p>
            ) : (
              !links.length && <p>Скоро здесь появятся услуги и цены.</p>
            )}
            <div className="actions">
              {call ||
                (contact && (
                  <a className="cta" href="#contacts">
                    Связаться <ArrowUpRight />
                  </a>
                ))}
              {s.services?.length ? (
                <a className="cta black" href="#services">
                  Услуги и цены <ArrowDown />
                </a>
              ) : (
                route
              )}
            </div>
          </motion.div>
        </div>
      </section>
      {(c.address || c.hours || c.map) && (
        <div className="info">
          <div className="wrap facts">
            {c.address && (
              <div>
                <MapPin />
                <div>
                  <small>Адрес СТО</small>
                  {c.address}
                </div>
              </div>
            )}
            {c.hours && (
              <div>
                <Clock3 />
                <div>
                  <small>Часы работы</small>
                  {c.hours}
                </div>
              </div>
            )}
            {c.map && (
              <a href={c.map}>
                Построить маршрут <ArrowUpRight />
              </a>
            )}
          </div>
        </div>
      )}
      {dock && (call || route) && (
        <div className="dock">
          {call}
          {route}
        </div>
      )}
    </>
  );
}
function Reveal({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: 0.23 }}
      style={{ overflow: "hidden" }}
    >
      {children}
    </motion.div>
  );
}
function Accordion({ r, service = false }: { r: Row; service?: boolean }) {
  const [open, set] = useState(false);
  const Icon =
    ([
      [/масл|жидк/i, Droplets],
      [/тормоз/i, Disc3],
      [/диагн/i, Gauge],
      [/подвес|ходов/i, CarFront],
      [/ремонт/i, Wrench],
    ].find(([pattern]) =>
      (pattern as RegExp).test(r.title),
    )?.[1] as typeof Wrench) || Settings2;
  return (
    <article className={"item " + (open ? "opened" : "")}>
      <button
        disabled={!r.text}
        onClick={() => set(!open)}
        aria-expanded={open}
      >
        {service && <Icon />}
        <span>{r.title}</span>
        {r.price && <b>{r.price}</b>}
        {r.text && <Plus className="toggle" />}
      </button>
      <AnimatePresence>
        {open && (
          <Reveal>
            <p>{r.text}</p>
            {service && phone && (
              <a href={tel}>
                Обсудить с мастером <ArrowUpRight />
              </a>
            )}
          </Reveal>
        )}
      </AnimatePresence>
    </article>
  );
}
function Prices() {
  const [q, query] = useState(""),
    [cat, select] = useState("");
  const cats = [...new Set(s.services.map((v) => v.category).filter(Boolean))];
  const lower = (x: string) => x.toLowerCase().replaceAll("ё", "е");
  const rows = s.services.filter(
    (r) =>
      (!cat || cat === r.category) &&
      lower(q.trim())
        .split(/\s+/)
        .every((word) =>
          lower([r.title, r.text, r.category].join(" ")).includes(word),
        ),
  );
  return (
    <>
      <div className="sectionTitle">
        <h2>
          Услуги <em>и цены</em>
        </h2>
        {s.services.length >= 5 && (
          <label className="search">
            <Search />
            <input
              type="search"
              aria-label="Поиск услуг"
              placeholder="Найти услугу"
              value={q}
              onChange={(e) => query(e.target.value)}
            />
          </label>
        )}
      </div>
      {!!cats.length && (
        <div className="filters">
          {["", ...cats].map((t) => (
            <button aria-pressed={cat === t} key={t} onClick={() => select(t)}>
              {t || "Все услуги"}
            </button>
          ))}
        </div>
      )}
      {rows.map((r) => (
        <Accordion r={r} key={r.id} service />
      ))}
      {!rows.length && (
        <button
          onClick={() => {
            select("");
            query("");
          }}
        >
          Ничего не найдено · Сбросить фильтры
        </button>
      )}
    </>
  );
}
function Card({ r }: { r: Row }) {
  const [pos, set] = useState(50);
  return (
    <article className="card">
      {r.before && r.photo ? (
        <div className="compare">
          <img src={picture(r.photo)} loading="lazy" alt="После" />
          <img
            style={{ clipPath: "inset(0 " + (100 - pos) + "% 0 0)" }}
            src={picture(r.before)}
            alt="До"
            loading="lazy"
          />
          <span>До</span>
          <span>После</span>
          <i style={{ left: pos + "%" }} />
          <input
            aria-label="Сравнить снимки"
            type="range"
            value={pos}
            onChange={(e) => set(+e.target.value)}
          />
        </div>
      ) : (
        (r.photo || r.before) && (
          <img
            loading="lazy"
            alt={r.title}
            src={picture(r.photo || r.before)}
          />
        )
      )}
      <div>
        <h3>{r.title}</h3>
        {r.text && <p>{r.text}</p>}
        {r.url && (
          <a href={r.url}>
            Источник <ArrowUpRight />
          </a>
        )}
      </div>
    </article>
  );
}
function Gallery({ rows }: { rows: Row[] }) {
  const ref = useRef<HTMLDivElement>(null);
  function scroll(dir: number) {
    let el = ref.current!;
    el.scrollBy({
      left: dir * (el.children[0].clientWidth + 20),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <>
      {rows.length > 1 && (
        <div className="pager">
          <button aria-label="Назад" onClick={() => scroll(-1)}>
            <ArrowLeft />
          </button>
          <button aria-label="Вперёд" onClick={() => scroll(1)}>
            <ArrowRight />
          </button>
        </div>
      )}
      <div className="cards" ref={ref}>
        {rows.map((r) => (
          <Card key={r.id} r={r} />
        ))}
      </div>
    </>
  );
}
function Contacts() {
  return (
    <div className="contacts">
      <div>
        {lines(c.phone).map((v) => (
          <a key={v} href={"tel:" + v}>
            {v}
          </a>
        ))}
        {lines(c.email).map((v) => (
          <a key={v} href={"mailto:" + v}>
            {v}
          </a>
        ))}
        {s.social?.map((r) => (
          <a key={r.id} href={r.url}>
            {r.title} <ArrowUpRight />
          </a>
        ))}
      </div>
      <div>
        {c.address}
        <p>{c.hours}</p>
        {c.map && (
          <a className="cta" href={c.map}>
            <Navigation />
            Как проехать
          </a>
        )}
      </div>
    </div>
  );
}
function Landing() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        {links.map(([key, title]) => (
          <motion.section
            key={key}
            id={key}
            className="block"
            initial={{ y: 24 }}
            whileInView={{ y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45 }}
          >
            <div className="wrap">
              {key === "services" ? (
                <Prices />
              ) : key === "about" ? (
                <div className="about">
                  <div>
                    <h2>О мастерской</h2>
                    <p>{h.about}</p>
                  </div>
                  <Model />
                </div>
              ) : (
                <>
                  <h2>
                    {key === "works"
                      ? "Наши работы"
                      : key === "faq"
                        ? "Частые вопросы"
                        : title}
                  </h2>
                  {key === "faq" ? (
                    s.faq.map((r) => <Accordion r={r} key={r.id} />)
                  ) : key === "contacts" ? (
                    <Contacts />
                  ) : (
                    <Gallery rows={s[key]} />
                  )}
                </>
              )}
            </div>
          </motion.section>
        ))}
      </main>
      <footer>
        <div className="wrap bar">
          <Logo />
          <a href="/admin">
            Вход для мастера <ChevronRight />
          </a>
          <a href="#" aria-label="Вверх">
            <ArrowUp />
          </a>
        </div>
      </footer>
    </>
  );
}
const Admin = lazy(() => import("./admin"));
createRoot(document.getElementById("root")!).render(
  <MotionConfig reducedMotion="user">
    {data.mode === "site" ? (
      <Landing />
    ) : (
      <Suspense fallback="Загрузка…">
        <Admin />
      </Suspense>
    )}
  </MotionConfig>,
);
