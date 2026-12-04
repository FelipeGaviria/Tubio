"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Icon, type IconName } from "@/components/rotaract/Icon";

/**
 * Saca ventanas y hojas fuera de las barras de vidrio: un elemento con backdrop-filter atrapa a sus hijos
 * con position: fixed (por eso el compartir se abría roto dentro de la barra). Se monta en .rx-app (conserva el color de la sección).
 */
export function Portal({ children }: { children: React.ReactNode }) {
  const [host, setHost] = useState<Element | null>(null);
  useEffect(() => { const t = window.setTimeout(() => setHost(document.querySelector(".rx-app") ?? document.querySelector(".rx") ?? document.body), 0); return () => window.clearTimeout(t); }, []);
  return host ? createPortal(children, host) : null;
}

/** Cierra con Escape mientras está abierto. */
export function useEscape(open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open, close]);
}

/** Ventana (modal en PC, hoja desde abajo en el celular) con el fondo desenfocado. */
export function Modal({ title, onClose, children, small, as = "section", onSubmit }: {
  title: React.ReactNode; onClose: () => void; children: React.ReactNode; small?: boolean; as?: "section" | "form"; onSubmit?: (e: React.FormEvent) => void;
}) {
  useEscape(true, onClose);
  const Tag = as;
  return <Portal><div className="rx-modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <Tag className={`rx-modal ${small ? "rx-modal-sm" : ""}`} role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : undefined} onSubmit={onSubmit}>
      <header><strong>{title}</strong><button type="button" className="rx-tool" onClick={onClose} aria-label="Cerrar"><Icon name="close" /></button></header>
      {children}
    </Tag>
  </div></Portal>;
}

/**
 * Bloque plegable: cabecera con ícono, título, resumen a la derecha y la lista adentro.
 * Abre y cierra con altura animada (grid 0fr → 1fr), sin medir nada.
 */
export function Fold({ icon, title, aside, children, open: initial = false, className = "", tone }: {
  icon?: IconName; title: React.ReactNode; aside?: React.ReactNode; children: React.ReactNode; open?: boolean; className?: string; tone?: string;
}) {
  const [open, setOpen] = useState(initial);
  return <section className={`rx-card rx-fold ${open ? "is-open" : ""} ${className}`} style={tone ? { "--tone": tone } as React.CSSProperties : undefined}>
    <button type="button" className="rx-fold-h" onClick={() => setOpen(!open)} aria-expanded={open}>
      {icon && <span className="rx-fold-ic"><Icon name={icon} /></span>}
      <span className="rx-fold-t">{title}</span>
      {aside !== undefined && <span className="rx-fold-aside">{aside}</span>}
      <span className="rx-fold-chev" aria-hidden="true"><Icon name="right" /></span>
    </button>
    <div className="rx-fold-body"><div><div className="rx-fold-in">{children}</div></div></div>
  </section>;
}

/**
 * Efecto «blob» al tocar: el bloque se aplasta un poco y rebota como gelatina.
 * Un solo oyente en la raíz para toda la app; respeta «reducir movimiento».
 */
const BLOCKS = ".rx-card, .rx-pcard, .rx-rates article, .rx-product, .rx-next-first";
const CONTROLS = "button, a, label";
export function useBlob() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const down = (e: PointerEvent) => {
      const el = e.target as Element | null;
      // Escribir o elegir en un campo no sacude nada.
      if (!el?.closest || el.closest("input, select, textarea, .rx-modal-bg .rx-modal > header") || !el.closest(".rx")) return;
      // Tocar un botón anima ese botón; tocar un bloque sin botón, el bloque (aunque no haga nada).
      const ctl = el.closest(CONTROLS) as HTMLElement | null;
      const block = el.closest(BLOCKS) as HTMLElement | null;
      const target = ctl && (!block || block.contains(ctl)) ? ctl : block;
      if (!target || target.closest(".interactive-rotary-wheel")) return;
      const r = target.getBoundingClientRect();
      target.style.setProperty("--bx", `${((e.clientX - r.left) / r.width) * 100}%`);
      target.style.setProperty("--by", `${((e.clientY - r.top) / r.height) * 100}%`);
      target.classList.remove("rx-blobbing"); void target.offsetWidth; target.classList.add("rx-blobbing");
    };
    const end = (e: AnimationEvent) => { if (e.animationName === "rx-blob") (e.target as HTMLElement).classList.remove("rx-blobbing"); };
    document.addEventListener("pointerdown", down, { passive: true });
    document.addEventListener("animationend", end);
    return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("animationend", end); };
  }, []);
}

/** Nieve del modo navideño: copos que empiezan a caer al activarlo. Solo transform y opacidad (liviano). */
export function Snow() {
  const flakes = Array.from({ length: 34 }, (_, i) => {
    const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1; // pseudoazar fijo
    return { left: r(1) * 100, size: 4 + r(2) * 7, dur: 9 + r(3) * 10, delay: r(4) * 9, dx: (r(5) - .5) * 80, star: i % 6 === 0 };
  });
  return <div className="rx-snow" aria-hidden="true">
    {flakes.map((f, i) => <i key={i} className={f.star ? "star" : ""} style={{ left: `${f.left}%`, width: f.size, height: f.size, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s`, "--dx": `${f.dx}px` } as React.CSSProperties}>{f.star ? "❄" : null}</i>)}
  </div>;
}
