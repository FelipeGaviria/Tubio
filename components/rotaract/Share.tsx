"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/rotaract/Icon";
import { Portal } from "@/components/rotaract/ui";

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
    try { await navigator.clipboard.writeText(url); onToast("Enlace del club copiado"); }
    catch { onToast("No se pudo copiar. Mantén presionado el enlace para copiarlo."); return; }
    setOpen(false);
  }
  async function more() {
    try { await navigator.share({ title: "Rotaract Nuevo Medellín", text: TEXT, url }); setOpen(false); } catch { /* el menú se cerró sin compartir */ }
  }

  return <>
    <button type="button" className="rx-tool" onClick={() => setOpen(true)} aria-label="Compartir el club" title="Compartir"><Icon name="share" /></button>
    {open && <Portal><div className="rx-sheet-bg" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
      <section className="rx-sheet rx-share" role="dialog" aria-modal="true" aria-labelledby="rx-share-t">
        <div className="rx-grab" />
        <h2 id="rx-share-t">Compartir el club</h2>
        <button type="button" className="rx-share-url" onClick={() => void copy()} title="Copiar enlace"><Icon name="link" /><span>{url.replace(/^https?:\/\//, "")}</span></button>
        <div className="rx-share-grid">
          <button type="button" onClick={() => void copy()}><span className="rx-share-ic"><Icon name="copy" /></span>Copiar enlace</button>
          <a href={`https://wa.me/?text=${encodeURIComponent(`${TEXT}\n${url}`)}`} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}><span className="rx-share-ic wa"><Icon name="whatsapp" /></span>WhatsApp</a>
          {native && <button type="button" onClick={() => void more()}><span className="rx-share-ic"><Icon name="more" /></span>Más opciones</button>}
        </div>
        <button type="button" className="rx-btn rx-btn-alt" onClick={() => setOpen(false)}>Cerrar</button>
      </section>
    </div></Portal>}
  </>;
}
