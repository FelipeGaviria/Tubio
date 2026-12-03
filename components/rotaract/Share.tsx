"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/rotaract/Icon";
import { Portal } from "@/components/rotaract/ui";
import { RotaryWheel } from "@/components/RotaryWheel";

const TEXT = "Rotaract Nuevo Medellín: reuniones, eventos, actas y tesorería del club.";

/** Compartir mejorado: copiar el enlace del club, WhatsApp o el menú del celular. */
export function ShareButton({ onToast }: { onToast: (m: string) => void }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("https://www.tubio.online/rotaract");
  const [native, setNative] = useState(false);
  useEffect(() => { const t = window.setTimeout(() => { setUrl(`${window.location.origin}/rotaract`); setNative(typeof navigator.share === "function"); }, 0); return () => window.clearTimeout(t); }, []);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open]);

  async function copy() {
    try { await navigator.clipboard.writeText(url); onToast("Enlace copiado"); }
    catch { onToast("No se pudo copiar. Mantén presionado el enlace para copiarlo."); return; }
    setOpen(false);
  }
  async function more() {
    try { await navigator.share({ title: "Rotaract Nuevo Medellín", text: TEXT, url }); setOpen(false); } catch { /* el menú se cerró sin compartir */ }
  }

  return <>
    <button type="button" className="rx-tool" onClick={() => setOpen(true)} aria-label="Compartir enlace" title="Compartir"><Icon name="share" /></button>
    {open && <Portal><div className="rx-sheet-bg" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
      <section className="rx-sheet rx-share" role="dialog" aria-modal="true" aria-labelledby="rx-share-t">
        <div className="rx-grab" />
        <header className="rx-share-head">
          <h2 id="rx-share-t">Compartir enlace</h2>
          <button type="button" className="rx-share-x" onClick={() => setOpen(false)} aria-label="Cerrar"><Icon name="close" /></button>
        </header>
        <div className="rx-share-card">
          <span className="rx-share-mark"><RotaryWheel decorative /></span>
          <span className="rx-share-meta"><strong>Rotaract Nuevo Medellín</strong><small>Reuniones, actas, fechas y tesorería del club</small></span>
        </div>
        <div className="rx-share-url">
          <Icon name="link" /><span>{url.replace(/^https?:\/\/(www\.)?/, "")}</span>
          <button type="button" onClick={() => void copy()}>Copiar</button>
        </div>
        <div className="rx-share-grid">
          <a href={`https://wa.me/?text=${encodeURIComponent(`${TEXT}\n${url}`)}`} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}><span className="rx-share-ic wa"><Icon name="whatsapp" /></span>WhatsApp</a>
          <button type="button" onClick={() => void copy()}><span className="rx-share-ic"><Icon name="copy" /></span>Copiar</button>
          {native && <button type="button" onClick={() => void more()}><span className="rx-share-ic"><Icon name="more" /></span>Más</button>}
        </div>
      </section>
    </div></Portal>}
  </>;
}
