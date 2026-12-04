"use client";

import { useEffect, useRef, useState } from "react";
import { InteractiveRotaryWheel } from "@/components/InteractiveRotaryWheel";
import { Icon } from "@/components/rotaract/Icon";
import { itemsBetween, kindOf, type AgendaItem } from "@/components/rotaract/agenda";
import { at, daysUntil, fmt, today } from "@/lib/rotaract/dates";
import { ABSURDAS, CELEBRES, DICIEMBRE, ESTUPIDAS, FRASES, MUSICA, PAUL, TETRICAS } from "@/lib/rotaract/frases";
import { callName, type ClubData, type Me } from "@/lib/rotaract/types";

function greeting() { const h = new Date().getHours(); return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches"; }
/** Saludos del inicio: cambian cada tanto, al azar. {n} = el nombre o apodo. */
const SALUDOS_HORA: Record<"dia" | "tarde" | "noche" | "madrugada" | "tetrico", string[]> = {
  madrugada: ["Vete a dormir, {n}", "{n}, son horas de estar en la cama", "Apaga eso y duérmete, {n}", "{n}, ni la rueda está despierta", "A dormir, {n}. El acta puede esperar", "{n}, mañana vas a estar como un zombi", "Buenas… ¿madrugadas?, {n}. Duérmete", "{n}, esto no es horario de servicio", "Paul Harris ya se acostó, {n}. Haz lo mismo", "{n}, cierra la app y abre los ojos mañana"],
  tetrico: ["Te estábamos esperando, {n}…", "{n}… no estás solo/a aquí", "Bienvenido/a al sótano, {n}", "{n}, alguien firmó el acta por ti", "Las luces parpadean cuando llega {n}", "{n}, la rueda giró sola esta noche", "Shhh, {n}. Escucha…", "{n} ha entrado al chat. Algo más también", "No mires atrás, {n}", "{n}, tu cuota te está buscando"],
  dia: ["Buenos días, {n}", "Feliz mañana, {n}", "¿Quiubo, {n}? Arrancó el día", "{n} ha entrado al chat (y madrugó)", "Ey, {n}, ¿ya hubo tinto?", "Llegó quien era: {n}, de mañanita", "Salve, {n}, que tengas buen día", "Hola, humano mañanero llamado {n}", "{n}, la rueda te extrañaba desde anoche", "Qué más, {n}, buen día"],
  tarde: ["Buenas tardes, {n}", "Feliz tarde, {n}", "¿Quiubo, {n}? Ya pasó el almuerzo", "{n} ha entrado al chat (versión tarde)", "Ey, {n}, qué bueno verte esta tarde", "Llegó quien era: {n}", "Salve, {n}, buena tarde", "Hola, humano vespertino llamado {n}", "{n}, la rueda te extrañaba toda la mañana", "Qué más, {n}, ¿cómo va la tarde?"],
  noche: ["Buenas noches, {n}", "Feliz noche, {n}", "¿Quiubo, {n}? ¿Trasnochando?", "{n} ha entrado al chat (a esta hora)", "Ey, {n}, qué bueno verte esta noche", "Llegó quien era: {n}, de noche", "Salve, {n}, buena noche", "Hola, humano nocturno llamado {n}", "{n}, la rueda tampoco duerme", "Qué más, {n}, ¿todavía despierto/a?"],
};
const period = () => { const h = new Date().getHours(); return h < 5 ? "madrugada" : h < 12 ? "dia" : h < 19 ? "tarde" : "noche"; };
function Greeting({ names, spooky }: { names: string[]; spooky: boolean }) {
  const [i, setI] = useState(0);
  const [k, setK] = useState(0); // a veces el apodo, a veces el nombre
  useEffect(() => {
    // Uno al azar cada vez que se entra a Inicio; no cambia mientras sigas aquí.
    const t0 = window.setTimeout(() => { setI(Math.floor(Math.random() * 10)); setK(Math.floor(Math.random() * 2)); }, 0);
    return () => window.clearTimeout(t0);
  }, []);
  const name = names[k % Math.max(names.length, 1)];
  if (!name) return <h1>{greeting()}</h1>;
  const list = SALUDOS_HORA[spooky ? "tetrico" : period()];
  const [a, b] = list[i % list.length].split("{n}");
  return <h1 key={i} className="rx-hi-swap">{a}<b>{name}</b>{b}</h1>;
}
const when = (date: string) => { const n = daysUntil(date); return n === 0 ? "Hoy" : n === 1 ? "Mañana" : `En ${n} días`; };

/**
 * Espiral de fotos al fondo: filotaxis (ángulo áureo), inclinada en 3D y girando muy lento.
 * Un solo transform animado (barato para el celular). Si hay menos fotos que puestos, se repiten.
 */
const GOLDEN = 137.508;
function Spiral({ photos: all, center }: { photos: string[]; center: React.RefObject<HTMLDivElement | null> }) {
  const [photos, setPhotos] = useState(all);
  useEffect(() => {
    const t = window.setTimeout(() => setPhotos((p) => { const a = [...p]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }), 0);
    return () => window.clearTimeout(t);
  }, []);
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
  // Para que respire: algunos puestos son bloques de color rotario y otras fotos van más pequeñas.
  const n = Math.min(Math.round(photos.length * 1.28), 60);
  let k = 0;
  return <div className="rx-spiral" ref={ref} aria-hidden="true"><div className="rx-spiral-disk">
    {Array.from({ length: n }, (_, i) => {
      const a = (i * GOLDEN) * Math.PI / 180, r = 7.4 * Math.sqrt(i + 1.6); // en vmax
      const h = ((Math.sin(i * 91.7 + 3.1) * 10000) % 1 + 1) % 1; // azar fijo por puesto
      const tile = i > 2 && h < 0.2, small = !tile && h > 0.82;
      const size = (5 + r * 0.2) * (tile ? 0.55 : small ? 0.62 : 1);
      const style = { "--x": `${(Math.cos(a) * r).toFixed(2)}vmax`, "--y": `${(Math.sin(a) * r).toFixed(2)}vmax`, "--s": `${size.toFixed(2)}vmax`, "--r": `${((i * GOLDEN) % 360 + 90).toFixed(1)}deg` } as React.CSSProperties;
      if (tile) return <span key={i} className={`rx-sp-tile c${i % 5}`} style={style} />;
      const src = photos[k++ % photos.length];
      return <span key={i} style={style}>
        {/* eslint-disable-next-line @next/next/no-img-element -- fotos decorativas ya livianas, sin pasar por el optimizador */}
        <img src={src} alt="" loading="lazy" decoding="async" />
      </span>;
    })}
  </div></div>;
}

/** Nunca una palabra sola en la última línea: las dos últimas van pegadas con espacio duro. */
const noWidow = (t: string) => t.replace(/ (\S+)$/, "\u00a0$1");

/** Frase que cambia cada cierto tiempo, con un fundido suave. En diciembre (o en modo navideño) suman las decembrinas. */
function Phrase({ spooky }: { spooky: boolean }) {
  const [i, setI] = useState<number | null>(null);
  const [pool, setPool] = useState<string[]>(FRASES);
  useEffect(() => {
    const t = window.setTimeout(() => {
      const xmas = new Date().getMonth() === 11 || document.querySelector(".rx")?.getAttribute("data-theme") === "xmas";
      setPool(spooky ? [...TETRICAS, ...TETRICAS, ...ESTUPIDAS.slice(0, 8)] // en modo tétrico casi todo da miedo
        : [...FRASES, ...MUSICA, ...PAUL, ...PAUL, ...CELEBRES, ...ABSURDAS, ...ESTUPIDAS, ...ESTUPIDAS, ...(xmas ? DICIEMBRE : [])]); // Paul y las estúpidas van doble
    }, 0);
    return () => window.clearTimeout(t);
  }, [spooky]);
  const n = pool.length;
  useEffect(() => {
    const t0 = window.setTimeout(() => setI(Math.floor(Math.random() * n)), 0);
    const t = window.setInterval(() => setI((x) => ((x ?? 0) + 1 + Math.floor(Math.random() * 3)) % n), 18000);
    return () => { window.clearTimeout(t0); window.clearInterval(t); };
  }, [n]);
  return <p className="rx-phrase" aria-live="off">{i !== null && <span key={i}>{noWidow(pool[i % n])}</span>}</p>;
}

export function Home({ data, me, photos, onGo, spooky = false }: { data: ClubData; me: Me; photos: string[]; onGo: (s: "calendario") => void; spooky?: boolean }) {
  const upcoming = itemsBetween(data, today(), 30);
  // Varias cosas el mismo día van juntas en una sola fila.
  const days = [...upcoming.reduce((m, x) => m.set(x.date, [...(m.get(x.date) ?? []), x]), new Map<string, AgendaItem[]>())].slice(0, 3);
  const name = callName(me);
  const wheel = useRef<HTMLDivElement>(null);

  return <div className="rx-home">
    <Spiral photos={photos} center={wheel} />
    <header className="rx-home-hi">
      <span className="rx-eyebrow">{fmt(today(), { weekday: "long", day: "numeric", month: "long" })}</span>
      <Greeting names={[...new Set([name, (me.name ?? "").trim().split(" ")[0]].filter(Boolean))]} spooky={spooky} />
    </header>

    <div className="rx-home-wheel" ref={wheel}><InteractiveRotaryWheel /></div>
    <Phrase key={String(spooky)} spooky={spooky} />

    <section className="rx-card rx-next" aria-label="Próximas fechas">
      <header><h3>Próximas fechas</h3><button type="button" className="rx-link-btn" onClick={() => onGo("calendario")}>Calendario<Icon name="right" /></button></header>
      {days.length ? days.map(([date, items]) => <button type="button" key={date} className="rx-next-day-row" onClick={() => onGo("calendario")}>
        <span className="rx-next-date"><b>{at(date).getDate()}</b><small>{fmt(date, { month: "short" }).replace(".", "")}</small></span>
        <span className="rx-next-items">{items.map((x) => { const k = kindOf(x); return <span key={x.key} className="rx-next-item" style={{ "--c": k.color } as React.CSSProperties}>
          <i className="rx-next-ic"><Icon name={k.icon} /></i><span className="rx-grow">{x.title}</span>
        </span>; })}</span>
        {daysUntil(date) < 2 && <small className="rx-next-when">{when(date)}</small>}
      </button>) : <p className="rx-muted">Nada en el próximo mes.</p>}
    </section>
  </div>;
}
