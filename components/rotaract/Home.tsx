"use client";

import { useEffect, useRef, useState } from "react";
import { InteractiveRotaryWheel } from "@/components/InteractiveRotaryWheel";
import { Icon } from "@/components/rotaract/Icon";
import { itemsBetween, TYPES } from "@/components/rotaract/agenda";
import { at, daysUntil, fmt, today } from "@/lib/rotaract/dates";
import { FRASES } from "@/lib/rotaract/frases";
import { callName, type ClubData, type Me } from "@/lib/rotaract/types";

function greeting() { const h = new Date().getHours(); return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches"; }
/** Saludos del inicio: cambian cada tanto, al azar. {n} = el nombre o apodo. */
const SALUDOS = ["{t}, {n}", "Qué más, {n}", "¿Quiubo, {n}?", "Hola, {n}", "{n} ha entrado al chat", "Ey, {n}, qué bueno verte", "Llegó quien era: {n}", "Salve, {n}", "Hola, humano llamado {n}", "{n}, la rueda te extrañaba"];
function Greeting({ names }: { names: string[] }) {
  const [i, setI] = useState(0);
  const [k, setK] = useState(0); // a veces el apodo, a veces el nombre
  useEffect(() => {
    const roll = () => setK(Math.floor(Math.random() * 2));
    const t0 = window.setTimeout(() => { setI(Math.floor(Math.random() * SALUDOS.length)); roll(); }, 0);
    const t = window.setInterval(() => { setI((x) => (x + 1 + Math.floor(Math.random() * (SALUDOS.length - 1))) % SALUDOS.length); roll(); }, 30000);
    return () => { window.clearTimeout(t0); window.clearInterval(t); };
  }, []);
  const name = names[k % Math.max(names.length, 1)];
  if (!name) return <h1>{greeting()}</h1>;
  const [a, b] = SALUDOS[i].replace("{t}", greeting()).split("{n}");
  return <h1 key={i} className="rx-hi-swap">{a}<b>{name}</b>{b}</h1>;
}
const when = (date: string) => { const n = daysUntil(date); return n === 0 ? "Hoy" : n === 1 ? "Mañana" : `En ${n} días`; };

/**
 * Espiral de fotos al fondo: filotaxis (ángulo áureo), inclinada en 3D y girando muy lento.
 * Un solo transform animado (barato para el celular). Si hay menos fotos que puestos, se repiten.
 */
const GOLDEN = 137.508;
function Spiral({ photos, center }: { photos: string[]; center: React.RefObject<HTMLDivElement | null> }) {
  const ref = useRef<HTMLDivElement>(null);
  // El centro de la espiral es el centro real de la rueda (en PC, en celular, con el menú plegado o no).
  useEffect(() => {
    const place = () => {
      const w = center.current, sp = ref.current; if (!w || !sp) return;
      const r = w.getBoundingClientRect(), box = sp.getBoundingClientRect();
      const shift = window.innerWidth > 900 ? Math.round(window.innerWidth * 0.04) : 0; // en PC, un poco a la izquierda
      sp.style.setProperty("--cx", `${Math.round(r.left + r.width / 2 - box.left - shift)}px`);
      sp.style.setProperty("--cy", `${Math.round(r.top + r.height / 2 + window.scrollY - box.top)}px`);
    };
    place();
    const t = window.setTimeout(place, 700); // después de la animación de entrada
    const ro = new ResizeObserver(place);
    if (center.current) ro.observe(center.current);
    window.addEventListener("resize", place);
    return () => { window.clearTimeout(t); ro.disconnect(); window.removeEventListener("resize", place); };
  }, [center]);
  if (!photos.length) return null;
  const n = Math.min(Math.max(photos.length, 30), 44);
  return <div className="rx-spiral" ref={ref} aria-hidden="true"><div className="rx-spiral-disk">
    {Array.from({ length: n }, (_, i) => {
      const a = (i * GOLDEN) * Math.PI / 180, r = 7.4 * Math.sqrt(i + 1.6); // en vmax
      const size = 5 + r * 0.2;
      return <span key={i} style={{ "--x": `${(Math.cos(a) * r).toFixed(2)}vmax`, "--y": `${(Math.sin(a) * r).toFixed(2)}vmax`, "--s": `${size.toFixed(2)}vmax`, "--r": `${((i * GOLDEN) % 360 + 90).toFixed(1)}deg`, "--d": `${(i % 7) * -1.3}s` } as React.CSSProperties}>
        {/* eslint-disable-next-line @next/next/no-img-element -- fotos decorativas ya livianas, sin pasar por el optimizador */}
        <img src={photos[i % photos.length]} alt="" loading="lazy" decoding="async" />
      </span>;
    })}
  </div></div>;
}

/** Nunca una palabra sola en la última línea: las dos últimas van pegadas con espacio duro. */
const noWidow = (t: string) => t.replace(/ (\S+)$/, "\u00a0$1");

/** Frase que cambia cada cierto tiempo, con un fundido suave. */
function Phrase() {
  const [i, setI] = useState<number | null>(null);
  useEffect(() => {
    const t0 = window.setTimeout(() => setI(Math.floor(Math.random() * FRASES.length)), 0);
    const t = window.setInterval(() => setI((x) => ((x ?? 0) + 1 + Math.floor(Math.random() * 3)) % FRASES.length), 18000);
    return () => { window.clearTimeout(t0); window.clearInterval(t); };
  }, []);
  return <p className="rx-phrase" aria-live="off">{i !== null && <span key={i}>{noWidow(FRASES[i])}</span>}</p>;
}

export function Home({ data, me, photos, onGo }: { data: ClubData; me: Me; photos: string[]; onGo: (s: "calendario") => void }) {
  const upcoming = itemsBetween(data, today(), 30);
  const name = callName(me);
  const wheel = useRef<HTMLDivElement>(null);

  return <div className="rx-home">
    <Spiral photos={photos} center={wheel} />
    <header className="rx-home-hi">
      <span className="rx-eyebrow">{fmt(today(), { weekday: "long", day: "numeric", month: "long" })}</span>
      <Greeting names={[...new Set([name, (me.name ?? "").trim().split(" ")[0]].filter(Boolean))]} />
    </header>

    <div className="rx-home-wheel" ref={wheel}><InteractiveRotaryWheel /></div>
    <Phrase />

    <section className="rx-card rx-next" aria-label="Próximas fechas">
      <header><h3>Próximas fechas</h3><button type="button" className="rx-link-btn" onClick={() => onGo("calendario")}>Calendario<Icon name="right" /></button></header>
      {upcoming.length ? upcoming.slice(0, 3).map((x) => <button type="button" key={x.key} className="rx-next-row" style={{ "--c": TYPES[x.type].color } as React.CSSProperties} onClick={() => onGo("calendario")}>
        <span className="rx-next-date">{at(x.date).getDate()} {fmt(x.date, { month: "short" }).replace(".", "")}</span><span className="rx-grow">{x.title}</span>{daysUntil(x.date) < 2 && <small>{when(x.date)}</small>}
      </button>) : <p className="rx-muted">Nada en el próximo mes.</p>}
    </section>
  </div>;
}
