import React, { useState, useEffect, useRef, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  motion,
  AnimatePresence,
  MotionConfig,
  useScroll,
  useTransform,
  useReducedMotion,
} from "motion/react";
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
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
gsap.registerPlugin(ScrollTrigger, useGSAP);

export type Row = Record<string, string>;
type Site = { home: Row; contacts: Row } & Record<string, Row[]>;
export const data: {
  mode: string;
  site: Site;
  token: string;
  pending?: Row[];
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
  offers: "Сезон",
  about: "О нас",
  team: "Мастера",
  reviews: "Отзывы",
  faq: "Вопросы",
  contacts: "Контакты",
};
const links = Object.entries(nav).filter(([k]) =>
  k === "reviews"
    ? true
    : k === "contacts"
      ? contact
      : k === "about"
        ? h.about
        : s[k]?.length,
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
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    let cancelled = false;
    const observer = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      try {
        const path = "/static/viewer.js";
        const viewer = await import(/* @vite-ignore */ path);
        if (!cancelled) viewer.start(box);
      } catch { /* Static emblem remains available without WebGL. */ }
    }, { rootMargin: "200px" });
    observer.observe(box);
    return () => { cancelled = true; observer.disconnect(); };
  }, []);
  return (
    <div className="exhibit" ref={ref}>
      <div className="model">
        <img src="/emblem.svg" alt="Эмблема" />
        <canvas tabIndex={0} aria-label="Трёхмерная эмблема. Поворот перетаскиванием или стрелками клавиатуры." />
      </div>
      <span className="badge-hint">Перетащите, чтобы рассмотреть</span>
    </div>
  );
}
function Header() {
  const [open, set] = useState(false);
  const [active, setActive] = useState("");
  const [compact, setCompact] = useState(false);
  const {scrollYProgress} = useScroll();
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setCompact(window.scrollY > 80);
      const marker = Math.min(window.innerHeight * .35, 220);
      let current = "";
      for (const [key] of links) {
        const el = document.getElementById(key);
        if (el && el.getBoundingClientRect().top <= marker) current = key;
      }
      setActive(current);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, {passive:true});
    window.addEventListener("resize", schedule);
    return () => {window.removeEventListener("scroll",schedule);window.removeEventListener("resize",schedule);cancelAnimationFrame(frame);};
  }, []);
  return (
    <header className={"site-header"+(compact?" compact":"")}>
      <div className="wrap bar">
        <Logo />
        <nav className={open ? "expanded" : ""}>
          {links.map(([k, t]) => (
            <a key={k} href={"#" + k} aria-current={active===k?"location":undefined} onClick={() => set(false)}>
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
      <div className="dash-track" aria-hidden="true"><motion.div className="dash-fill" style={{scaleX:scrollYProgress}} /></div>
    </header>
  );
}
const parts = [
  {
    name: "Двигатель",
    category: "Двигатель и ГРМ",
    x: 60,
    y: 50,
    info: "Привод ГРМ, ремни и опоры двигателя.",
  },
  {
    name: "Тормоза",
    category: "Тормозная система",
    x: 82,
    y: 72,
    info: "Колодки, диски и обслуживание суппортов.",
  },
  {
    name: "Подвеска",
    category: "Ходовая часть",
    x: 77,
    y: 50,
    info: "Стойки, пружины и ступичные узлы.",
  },
  {
    name: "Охлаждение",
    category: "Система охлаждения",
    x: 51,
    y: 79,
    info: "Радиатор, термостат и помпа.",
  },
  {
    name: "Электрика",
    category: "Автоэлектрика",
    x: 69,
    y: 59,
    info: "Освещение, аккумулятор и генератор.",
  },
].filter((p) => s.services?.some((r) => r.category === p.category));

function Vehicle({
  active,
  onSelect,
}: {
  active: string;
  onSelect: (value: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [hover, set] = useState("");
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const reduced = useReducedMotion();
  const scan = useTransform(
    scrollYProgress,
    [0, 0.52],
    ["inset(0 0% 0 100%)", "inset(0 0% 0 0%)"],
  );

  return (
    <div className="vehicle" ref={ref}>
      <div className="bodywork">
        <img src="/static/studio.webp" alt="" />
        {!!parts.length && (
          <>
            <motion.img
              className="scan"
              src="/static/cutaway.webp"
              alt=""
              style={{
                clipPath:
                  active || hover
                    ? "inset(0 0% 0 0%)"
                    : reduced
                      ? "inset(0 0% 0 100%)"
                      : scan,
              }}
            />
            <img className="grille" alt="" src="/emblem.svg" />
            {parts.map((p) => (
              <button
                key={p.name}
                aria-label={p.name}
                aria-pressed={active === p.name}
                className="spot"
                style={{ left: p.x + "%", top: p.y + "%" }}
                onMouseEnter={() => set(p.name)}
                onMouseLeave={() => set("")}
                onClick={() => {
                  set("");
                  onSelect(p.name === active ? "" : p.name);
                }}
              >
                <span>{p.name}</span>
              </button>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

function Feedback() {
  const [status, set] = useState("");
  return (
    <form
      className="feedback"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        set("Отправляем…");
        try {
          const result = await fetch("/feedback", {
            method: "POST",
            body: new FormData(form),
          });
          if (result.ok) {
            form.reset();
            set("Спасибо! Отзыв отправлен на проверку.");
          } else
            set(
              result.status === 429
                ? "Слишком часто. Попробуйте позже."
                : "Обновите страницу и проверьте поля формы.",
            );
        } catch {
          set("Нет связи с сервером. Попробуйте позже.");
        }
      }}
    >
      <input type="hidden" name="token" value={data.token} />
      <input type="hidden" name="website" />
      <h3>Как прошёл ваш визит?</h3>
      <p>
        После проверки имя и отзыв появятся на сайте. Не указывайте телефон и
        номер автомобиля.
      </p>
      <input
        required
        name="author"
        maxLength={50}
        placeholder="Имя или псевдоним"
        aria-label="Имя или псевдоним"
      />
      <textarea
        required
        name="body"
        minLength={10}
        maxLength={1200}
        rows={3}
        placeholder="Что ремонтировали и как всё прошло?"
        aria-label="Текст отзыва"
      />
      <button className="cta" disabled={status === "Отправляем…"}>
        Отправить отзыв <ArrowUpRight />
      </button>
      <p role="status">{status}</p>
    </form>
  );
}

function Hero({ choose }: { choose: (cat: string) => void }) {
  const [active, pick] = useState("");
  const part = parts.find((p) => p.name === active);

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
        {h.cover ? (
          <img className="car" src={picture(h.cover)} alt="" />
        ) : (
          <Vehicle active={active} onSelect={pick} />
        )}
        <div className="wrap">
          <motion.div
            className="copy"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.54 }}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
              >
                {part ? (
                  <div className="part">
                    <button onClick={() => pick("")}>
                      <ArrowLeft /> К автомобилю
                    </button>
                    <h2>{part.name}</h2>
                    <p>{part.info}</p>
                    {s.services
                      .filter((r) => r.category === part.category)
                      .slice(0, 3)
                      .map((r) => (
                        <div className="estimate" key={r.id}>
                          <span>{r.title}</span>
                          <b>
                            {r.price} {r.unit && <small>{r.unit}</small>}
                          </b>
                        </div>
                      ))}
                    <a
                      className="cta black"
                      href="#services"
                      onClick={() => choose(part.category)}
                    >
                      Все работы по узлу <ArrowDown />
                    </a>
                  </div>
                ) : (
                  <>
                    <span className="eyebrow">
                      <i />
                      {h.city || h.name}
                    </span>
                    <h1>{h.headline || "Автосервис"}</h1>
                    {h.intro ? (
                      <p>{h.intro}</p>
                    ) : (
                      !links.length && (
                        <p>Скоро здесь появятся услуги и цены.</p>
                      )
                    )}
                    <div className="actions">
                      {call ||
                        (contact && (
                          <a className="cta" href="#contacts">
                            Связаться <ArrowUpRight />
                          </a>
                        ))}
                      {s.services?.length ? (
                        <a
                          className="cta black"
                          href="#services"
                          onClick={() => choose("")}
                        >
                          Рассчитать ремонт <ArrowDown />
                        </a>
                      ) : (
                        route
                      )}
                    </div>
                    {!h.cover && !!parts.length && (
                      <div className="hint">
                        <i /> Нажмите на точку на авто, чтобы увидеть цены
                      </div>
                    )}
                  </>
                )}
              </motion.div>
            </AnimatePresence>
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
        {r.price && (
          <b>
            {r.price}
            {r.unit && <small>{r.unit}</small>}
          </b>
        )}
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
const rub = (n:number) => n.toLocaleString("ru-RU")+" ₽";
function amount(price:string) {
  const m = (price || "").trim().match(/^(?:от\s+)?(\d+(?:[ \u00a0\u202f]\d{3})*)(?:\s*(?:₽|руб\.?))?$/i);
  return m ? Number(m[1].replace(/\s/g,"")) : null;
}
function Calculator({chosen,change}:{chosen:Record<string,number>;change:(id:string,n:number)=>void}) {
  const [brand,setBrand]=useState("");
  const [model,setModel]=useState("");
  const [year,setYear]=useState("");
  const [catalog,setCatalog]=useState<{brand:string;aliases:string;models:string[]}[]>([]);
  const loadCars=()=>{if(!catalog.length) import("./cars.json").then(m=>setCatalog(m.default)).catch(()=>{});};
  const norm=(v:string)=>v.toLowerCase().replaceAll("ё","е").trim();
  const match=catalog.find(v=>norm(v.brand)===norm(brand)||norm(v.aliases).split(" ").includes(norm(brand)));
  const car=[match?.brand||brand,model,year].filter(Boolean).join(" ");
  const [status,setStatus]=useState("");
  const rows=s.services.filter(r=>chosen[r.id]>0);
  const total=rows.reduce((sum,r)=>sum+(amount(r.price)??0)*chosen[r.id],0);
  const unknown=rows.some(r=>amount(r.price)===null);
  const summary=()=>["МС АВТО — предварительный расчёт",car&&"Автомобиль: "+car,...rows.map(r=>r.title+" × "+chosen[r.id]+" — "+(amount(r.price)===null?"уточнить":rub(amount(r.price)!*chosen[r.id]))),"Работы: от "+rub(total)+(unknown?" + работы по согласованию":""),"Запчасти отдельно. Итог согласовывается с мастером."].filter(Boolean).join("\n");
  return <aside className="calc-panel" id="calculator"><span className="eyebrow">Ваш автомобиль / 01</span><h3>Расчёт ремонта</h3><p>Добавьте работы из прайса или выберите узел автомобиля.</p><div className="calc-car"><label>Марка<input list="calc-brands" placeholder="Например, Тойота" value={brand} onFocus={loadCars} onChange={e=>{setBrand(e.target.value);setModel("");}}/></label><datalist id="calc-brands">{catalog.filter(v=>norm(v.brand+" "+v.aliases).includes(norm(brand))).map(v=><option key={v.brand} value={v.brand}>{v.aliases}</option>)}</datalist><label>Модель<input list="calc-models" placeholder="Выберите или введите" value={model} onFocus={loadCars} onChange={e=>setModel(e.target.value)}/></label><datalist id="calc-models">{match?.models.map(v=><option key={v} value={v}/>)}</datalist><label>Год выпуска<input inputMode="numeric" maxLength={4} placeholder="Необязательно" value={year} onChange={e=>setYear(e.target.value.replace(/[^0-9]/g,""))}/></label></div>{rows.length?rows.map(r=><div className="calc-row" key={r.id}><div><strong>{r.title}</strong><small>{r.unit} · {r.price||"По согласованию"}</small></div><div className="calc-qty"><button aria-label={"Уменьшить: "+r.title} onClick={()=>change(r.id,chosen[r.id]-1)}>−</button><span>{chosen[r.id]}</span><button aria-label={"Увеличить: "+r.title} disabled={chosen[r.id]>=99} onClick={()=>change(r.id,chosen[r.id]+1)}>+</button></div></div>):<p className="calc-empty">Пока нет выбранных работ</p>}<div className="calc-total"><small>Предварительно за работу</small><strong aria-live="polite">от {rub(total)}</strong>{unknown&&<small>+ услуги с ценой по согласованию</small>}</div><p className="note">Запчасти отдельно. Итог зависит от автомобиля и согласовывается с мастером.</p><button className="cta" disabled={!rows.length} onClick={async()=>{try{await navigator.clipboard.writeText(summary());setStatus("Расчёт скопирован");}catch{setStatus("Не удалось скопировать. Используйте печать.");}}}>Скопировать расчёт</button><button className="outline" disabled={!rows.length} onClick={()=>{const win=window.open("","_blank");if(!win){setStatus("Разрешите открытие окна печати.");return;}const esc=(v:string)=>v.replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]||ch));win.document.write(`<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>МС АВТО — Расчёт ремонта</title><style>@page{size:A4;margin:16mm}body{font:14px Arial,sans-serif;color:#20252b;margin:0}header{display:flex;align-items:center;gap:18px;border-bottom:3px solid #ef652b;padding-bottom:18px}header img{width:64px;height:64px}h1{font-size:24px;margin:0}h2{font-size:20px;margin:28px 0 12px}table{width:100%;border-collapse:collapse}th,td{padding:12px 8px;border-bottom:1px solid #ddd;text-align:left}th{background:#eee}td:last-child,th:last-child{text-align:right}tr{break-inside:avoid}.total{text-align:right;font-size:24px;font-weight:bold;margin:24px 0}small{color:#555}footer{border-top:1px solid #ddd;padding-top:12px;margin-top:24px}</style></head><body><header><img src="${location.origin}/emblem.svg" alt=""><div><h1>${esc(h.name||"МС АВТО")}</h1><div>${esc(c.address||"")}</div><div>${esc(phone||"")}</div></div></header><h2>Предварительный расчёт ремонта</h2><p>Дата: ${new Date().toLocaleDateString("ru-RU")}</p><p>Автомобиль: ${esc(car||"Не указан")}</p><table><thead><tr><th>Работа</th><th>Количество</th><th>Цена</th><th>Сумма</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.title)}</td><td>${chosen[r.id]} ${esc(r.unit||"")}</td><td>${esc(r.price||"По согласованию")}</td><td>${amount(r.price)===null?"Уточнить":rub(amount(r.price)!*chosen[r.id])}</td></tr>`).join("")}</tbody></table><div class="total">Итого: от ${rub(total)}</div>${unknown?"<p>Дополнительно: работы по согласованию.</p>":""}<footer><small>Запчасти и расходные материалы отдельно. Расчёт предварительный, окончательная стоимость согласовывается с мастером.</small></footer></body></html>`);win.document.close();const print=()=>{win.focus();win.print();};if(win.document.readyState==="complete")print();else win.addEventListener("load",print,{once:true});}}>Печать / PDF</button>{phone&&<a className="outline" href={tel}>Обсудить с мастером</a>}<button className="calc-clear" disabled={!rows.length} onClick={()=>rows.forEach(r=>change(r.id,0))}>Очистить расчёт</button><small role="status">{status}</small></aside>;
}
function Prices({ initial,chosen,change }: { initial: string;chosen:Record<string,number>;change:(id:string,n:number)=>void }) {
  const [q, query] = useState(""),
    [cat, select] = useState(initial);
  const cats = [...new Set(s.services.map((v) => v.category).filter(Boolean))];
  const lower = (x: string) => x.toLowerCase().replaceAll("ё", "е");
  const rows = s.services.filter(
    (r) =>
      (!cat || cat === r.category) &&
      lower(q.trim())
        .split(/\s+/)
        .every((word) =>
          lower([r.title, r.text, r.category, r.unit].join(" ")).includes(word),
        ),
  );
  const [limit, show] = useState(8);
  const results = rows;
  return (
    <>
      <div className="sectionTitle">
        <h2>
          Услуги <em>и цены</em>
        </h2>
      </div>
      <p className="note">
        Ориентировочные цены за работу. Запчасти и расходники рассчитываются
        отдельно. Наличие услуги и итоговую стоимость уточните у мастера.
      </p>
      <div className="tools category-shortcuts">
        {cats.map((t) => <button key={t} className={cat === t ? "cta" : "outline"} aria-pressed={cat === t} onClick={() => { select(cat === t ? "" : t); show(8); }}>{t}</button>)}
      </div>
      <div className="tools">
        <label className="search">
          <Search />
          <input
            type="search"
            aria-label="Поиск"
            placeholder="Например, колодки"
            value={q}
            onChange={(e) => {
              query(e.target.value);
              show(8);
            }}
          />
        </label>
        <select
          aria-label="Раздел"
          value={cat}
          onChange={(e) => {
            select(e.target.value);
            show(8);
          }}
        >
          <option value="">Все категории</option>
          {cats.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <span>Найдено {results.length}</span>
      </div>
      <div className="calc-layout"><div className="calc-catalog">
      {results.slice(0, limit).map((r) => (
        <div className="calc-service" key={r.id}><Accordion r={r} service /><button className="calc-add" aria-pressed={!!chosen[r.id]} aria-label={"Добавить в расчёт: "+r.title} onClick={()=>change(r.id,(chosen[r.id]||0)?0:1)}>{chosen[r.id]?"✓":"+"}</button></div>
      ))}
      {results.length > limit && (
        <button className="outline more" onClick={() => show(limit + 16)}>
          Показать ещё {Math.min(16, results.length - limit)} <ArrowDown />
        </button>
      )}
      {!results.length && (
        <button
          onClick={() => {
            query("");
            select("");
            show(8);
          }}
        >
          Нет совпадений · Очистить поиск
        </button>
      )}
      </div><Calculator chosen={chosen} change={change}/></div>
    </>
  );
}
function Card({ r }: { r: Row }) {
  const [pos, set] = useState(50);
  return (
    <motion.article
      className="card"
      initial={{ y: 30, opacity: 0.25 }}
      whileInView={{ y: 0, opacity: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: (parseInt(r.seq || "0") % 3) * 0.09 }}
    >
      {!r.before &&
        !r.photo &&
        ["oil", "brakes", "suspension"].includes(r.id) && (
          <div className={"illustration " + r.id}>
            <motion.img
              loading="lazy"
              alt=""
              src={
                r.id === "brakes"
                  ? "/static/brake.webp"
                  : "/static/cutaway.webp"
              }
              initial={{ scale: 1.16 }}
              whileInView={{ scale: 1 }}
              transition={{ duration: 1.25, ease: "easeOut" }}
            />
          </div>
        )}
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
    </motion.article>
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
        {rows.map((r, i) => (
          <Card key={r.id} r={{ ...r, seq: String(i) }} />
        ))}
      </div>
    </>
  );
}
function ReviewShowcase({rows}: {rows:Row[]}) {
  const [index,setIndex]=useState(0);
  const current=rows[index];
  if(!current) return null;
  const demo=current.id.startsWith("demo-review-");
  const step=(delta:number)=>setIndex(i=>(i+delta+rows.length)%rows.length);
  return <div className="review-showcase">
    <div className="review-meta"><span className="eyebrow">Обратная связь</span><strong>{String(index+1).padStart(2,"0")} <small>/ {String(rows.length).padStart(2,"0")}</small></strong><div className="review-controls"><button aria-label="Предыдущий отзыв" onClick={()=>step(-1)} disabled={rows.length<2}><ArrowLeft/></button><button aria-label="Следующий отзыв" onClick={()=>step(1)} disabled={rows.length<2}><ArrowRight/></button></div></div>
    <div className="review-content" aria-live="polite"><AnimatePresence mode="wait" initial={false}><motion.div key={current.id} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} transition={{duration:.2}}><span className="review-quote" aria-hidden="true">“</span>{demo && <small className="review-demo">Демонстрационный пример</small>}<blockquote>{demo?current.text.replace(/^Демонстрационный отзыв\.\s*/,""):current.text}</blockquote><p className="review-author">{current.title}</p>{current.url && <a href={current.url}>Источник <ArrowUpRight/></a>}</motion.div></AnimatePresence></div>
    <div className="review-index">{rows.map((r,i)=><button key={r.id} aria-label={"Отзыв "+(i+1)} aria-pressed={i===index} onClick={()=>setIndex(i)} />)}</div>
  </div>;
}
function RepairArt({ kind }: { kind: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const {scrollYProgress} = useScroll({target:ref,offset:["start end","end start"]});
  const phase = useTransform(scrollYProgress,[0,1],[0,1]);
  const angle = useTransform(phase,[0,1],[0,720]);
  const flow = useTransform(phase,[0,1],[0,-180]);
  const spring = useTransform(phase,[0,.5,1],[1,.72,1]);
  const scan = useTransform(phase,[0,1],[0,300]);
  return <div ref={ref} className={"repair-art repair-"+kind} aria-hidden="true">
    <svg viewBox="0 0 480 270" fill="none">
      <path d="M0 225H480M0 45H480M80 0V270M400 0V270" stroke="#ffffff12"/>
      {kind === "brakes" ? <g transform="translate(240 135)"><motion.g className="repair-spin" style={{rotate:reduced?0:angle}}><circle r="91" fill="#59616b" stroke="#aeb6bf" strokeWidth="4"/><circle r="70" stroke="#262c34" strokeWidth="22" strokeDasharray="3 9"/><circle r="36" fill="#242a32" stroke="#c5cbd1" strokeWidth="5"/>{[0,60,120,180,240,300].map(a=><circle key={a} cx="0" cy="-23" r="5" fill="#aeb6bf" transform={"rotate("+a+")"}/>)}</motion.g><rect x="58" y="-48" width="44" height="96" rx="13" fill="#ff561e" stroke="#ffab83" strokeWidth="3"/></g>
      : kind === "oil" || kind === "cooling" ? <g><path d="M130 70H350V200H130Z" fill="#343b45" stroke="#818b99" strokeWidth="4"/><path d="M150 90H330V180H150Z" stroke="#111820" strokeWidth="18" strokeLinejoin="round"/><motion.path style={{strokeDashoffset:reduced?0:flow}} className="repair-flow" d="M150 90H330V180H150Z" stroke={kind==="oil"?"#ffb23d":"#57c8ff"} strokeWidth="9" strokeDasharray="18 13" strokeLinejoin="round"/><circle cx="240" cy="135" r="25" stroke="#aeb6bf" strokeWidth="5"/><path d="M225 135H255M240 120V150" stroke="#aeb6bf" strokeWidth="4"/></g>
      : kind === "suspension" ? <g transform="translate(240 135) rotate(25)"><rect x="-13" y="-105" width="26" height="210" rx="9" fill="#aeb6bf"/><motion.g className="repair-spring" style={{scaleY:reduced?1:spring}}> <rect x="-32" y="12" width="64" height="87" rx="9" fill="#58616e"/><path d="M-42 -80L42 -64L-42 -48L42 -32L-42 -16L42 0L-42 16L42 32" stroke="#ff561e" strokeWidth="10" strokeLinejoin="round"/></motion.g><ellipse cy="-105" rx="33" ry="9" fill="#aeb6bf"/></g>
      : kind === "timing" ? <g><rect x="124" y="52" width="232" height="166" rx="80" stroke="#626c79" strokeWidth="19"/><motion.rect style={{strokeDashoffset:reduced?0:flow}} className="repair-flow" x="124" y="52" width="232" height="166" rx="80" stroke="#ff8a51" strokeWidth="5" strokeDasharray="5 12"/>{[180,300].map(x=><g key={x} transform={"translate("+x+" 135)"}><motion.g className="repair-spin" style={{rotate:reduced?0:angle}}><circle r="49" fill="#414a55" stroke="#aeb6bf" strokeWidth="9" strokeDasharray="7 5"/><path d="M-35 0H35M0 -35V35" stroke="#aeb6bf" strokeWidth="8"/><circle r="12" fill="#171c24"/></motion.g></g>)}</g>
      : <g><path d="M85 173L112 128L162 113L190 75H291L333 113L381 128L398 173Z" stroke="#aeb6bf" strokeWidth="4" fill="#303a46"/><circle cx="151" cy="173" r="24" fill="#171c24" stroke="#aeb6bf" strokeWidth="5"/><circle cx="331" cy="173" r="24" fill="#171c24" stroke="#aeb6bf" strokeWidth="5"/><path d="M105 220H155L170 205L190 235L210 195L230 220H375" stroke="#ff794a" strokeWidth="3"/><motion.rect style={{x:reduced?0:scan}} className="repair-scan" x="90" y="60" width="3" height="140" fill="#ff794a"/></g>}
    </svg><small>Схематическая иллюстрация</small>
  </div>;
}
function RepairStories({rows,choose}: {rows:Row[];choose:(value:string)=>void}) {
  const patterns: Record<string,RegExp> = {oil:/замена масла/i,brakes:/замена.*(колод|диск)/i,suspension:/диагностик.*(ходов|подвес)/i,timing:/замена.*грм/i,cooling:/замена.*(антифриз|охлаждающ)/i,electrical:/диагностик/i,steering:/рулев/i};
  return <><p className="note">Типовые ситуации и принцип работы узлов. Иллюстрации не являются отчётами о выполненных заказах.</p><div className="repair-stories">{rows.map((r,i)=>{
    const service=s.services.find(v=>patterns[r.id]?.test(v.title));
    return <motion.article className="repair-story" key={r.id} initial={{opacity:0,y:28}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.15}} transition={{duration:.5}}>
      {r.photo || r.before ? <Card r={r}/> : <RepairArt kind={r.id}/>}
      <div className="repair-copy"><small>Разбор / {String(i+1).padStart(2,"0")}</small><h3>{r.title}</h3><p>{r.text}</p>{service && <p className="repair-price">{service.title} · {service.price} {service.unit}</p>}<a className="outline" href="#services" onClick={()=>choose(service?.category || "")}>Посмотреть услуги <ArrowUpRight/></a></div>
    </motion.article>;
  })}</div></>;
}
function SeasonArt({photo}: {photo?:string}) {
  const ref=useRef<HTMLDivElement>(null);
  const reduced=useReducedMotion();
  const {scrollYProgress}=useScroll({target:ref,offset:["start end","end start"]});
  const y=useTransform(scrollYProgress,[0,1],["-7%","7%"]);
  const scale=useTransform(scrollYProgress,[0,.5,1],[1.12,1.2,1.12]);
  return <div ref={ref} className="season-art" aria-hidden="true"><motion.img src={photo?picture(photo):"/static/studio.webp"} alt="" style={{y:reduced?0:y,scale:reduced?1:scale}}/><div className="season-weather"/></div>;
}
function Seasons() {
  const month = new Date().getMonth();
  const current = month < 2 || month === 11 ? 0 : month < 5 ? 1 : month < 8 ? 2 : 3;
  const seasons = [
    {name:"Зима", subtitle:"Испытание морозом", id:"winter", category:"Диагностика", theme:"winter"},
    {name:"Весна", subtitle:"После зимы", id:"spring", category:"Ходовая часть", theme:"spring"},
    {name:"Лето", subtitle:"Время дорог", id:"summer", category:"Система охлаждения", theme:"summer"},
    {name:"Осень", subtitle:"Готовность к холодам", id:"autumn", category:"Автоэлектрика", theme:"autumn"}
  ];
  const available=[...seasons.slice(current), ...seasons.slice(0,current)].filter(season=>s.offers.some(r=>r.id===season.id));
  return <div className={"season-grid season-count-"+available.length}>{available.map((season,i) => {
    const entry = s.offers.find(r => r.id === season.id);
    if (!entry) return null;
    return <motion.article key={season.id} className={"season-poster season-"+season.theme} initial={{opacity:0,y:25}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{duration:.55,delay:i*.07}}>
      <SeasonArt photo={entry.photo}/>
      <div className="season-copy"><small>{season.id===seasons[current].id?"Текущий сезон":"МС АВТО / "+season.name}</small><h3>{season.name}</h3><strong>{entry.title || season.subtitle}</strong><p>{entry.text}</p><a href="#services">Услуги и цены <ArrowUpRight /></a></div>
    </motion.article>;
  })}{available.length === 1 && <aside className="season-guide"><span className="eyebrow">Перед выездом</span><h3>Дорога начинается с проверки</h3><p>Тормоза, шины, освещение и технические жидкости — базовые пункты подготовки автомобиля к любому сезону.</p><a className="cta" href="#services">Услуги и цены <ArrowUpRight/></a>{phone && <a className="season-phone" href={tel}>Уточнить у мастера <Phone/></a>}</aside>}</div>;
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
  const mainRef = useRef<HTMLElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1000px) and (prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(".process-line", {scaleX:0}, {scaleX:1,ease:"none",scrollTrigger:{trigger:".process-grid",start:"top 85%",end:"bottom 40%",scrub:0.45}});
      gsap.utils.toArray<HTMLElement>(".repair-story .repair-copy").forEach(el => {
        gsap.fromTo(el,{x:12},{x:0,ease:"none",scrollTrigger:{trigger:el,start:"top 90%",end:"center 55%",scrub:0.4}});
      });
    });
    return () => mm.revert();
  }, {scope:mainRef});
  const [filter, update] = useState({ value: "", id: 0 });
  const [chosen,setChosen]=useState<Record<string,number>>({});
  const change=(id:string,n:number)=>setChosen(old=>({...old,[id]:Math.max(0,Math.min(99,n))}));
  return (
    <>
      <Header />
      <main ref={mainRef}>
        <Hero choose={(value) => update((f) => ({ value, id: f.id + 1 }))} />
        <section className="block process-section">
          <div className="wrap">
            <span className="eyebrow">Порядок работы</span>
            <h2>От обращения <em>до ремонта</em></h2>
            <div className="process-grid"><div className="process-line" aria-hidden="true"/>
              {[
                ["01 · Обращение", "Расскажите мастеру о симптомах и назовите модель автомобиля."],
                ["02 · Осмотр", "Уточните причину неисправности и перечень необходимых работ."],
                ["03 · Согласование", "Обсудите стоимость, запчасти и сроки до начала ремонта."],
                ["04 · Результат", "Уточните выполненные работы и рекомендации по обслуживанию."]
              ].map(([title,text], i) => <motion.article className="process-step" key={title} initial={{opacity:0,y:12}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{duration:.45,delay:i*.08}}><span className="process-num">{String(i+1).padStart(2,"0")}</span><h3>{title.split(" · ")[1]}</h3><p>{text}</p></motion.article>)}
            </div>
          </div>
        </section>
        {links.map(([key, title]) => (
          <motion.section
            key={key}
            id={key}
            className="block"
            initial={false}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45 }}
          >
            <div className="wrap">
              {key === "services" ? (
                <Prices key={filter.id} initial={filter.value} chosen={chosen} change={change} />
              ) : key === "about" ? (
                <div className="about">
                  <div className="about-copy">
                    <span className="eyebrow"><i /> Металл · Механика · Мастерство</span>
                    <h2>О мастерской</h2>
                    <p>{h.about}</p>
                  </div>
                  <div className="badge-stage"><span className="badge-index" aria-hidden="true">МС / 01</span><span className="badge-coordinate" aria-hidden="true">ENGINEERING / 360°</span><Model /></div>
                </div>
              ) : (
                <>
                  <h2>
                    {key === "works"
                      ? "Примеры работ"
                      : key === "offers"
                        ? "По сезону"
                        : key === "faq"
                          ? "Частые вопросы"
                          : title}
                  </h2>
                  {key === "faq" ? (
                    s.faq.map((r) => <Accordion r={r} key={r.id} />)
                  ) : key === "contacts" ? (
                    <Contacts />
                  ) : (
                    <>
                      {key === "offers" ? <><Seasons />{!!s.offers.filter(r => !["winter","spring","summer","autumn"].includes(r.id)).length && <Gallery rows={s.offers.filter(r => !["winter","spring","summer","autumn"].includes(r.id))} />}</> : key === "works" ? <RepairStories rows={s.works} choose={(value)=>update(f=>({value,id:f.id+1}))}/> : key === "reviews" ? <ReviewShowcase rows={s.reviews || []}/> : !!s[key]?.length && <Gallery rows={s[key]} />}
                      {key === "reviews" && <>{!s.reviews?.length && <p className="note">Здесь будут опубликованы отзывы клиентов после проверки. Уже обращались в мастерскую? Поделитесь своим опытом.</p>}<Feedback /></>}
                    </>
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
