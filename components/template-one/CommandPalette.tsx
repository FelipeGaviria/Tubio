"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

type Action = { label: string; hint: string; kind: "section" | "whatsapp" | "copy" | "top"; href?: string };

const noop = () => () => {};
const normalize = (text: string) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

// Paleta de comandos (⌘K / Ctrl K), al estilo de Linear o Raycast:
// navegar la página, escribir por WhatsApp o copiar el correo sin buscar botones.
export function CommandPalette({ sections, whatsappHref, email }: { sections: { label: string; href: string }[]; whatsappHref: string; email: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const mac = useSyncExternalStore(noop, () => /Mac|iPhone|iPad/.test(navigator.userAgent), () => false);
  const [copied, setCopied] = useState(false);

  const close = useCallback(() => dialogRef.current?.close(), []);
  const open = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    setQuery("");
    setActive(0);
    setCopied(false);
    dialog.showModal();
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }, []);

  const actions: Action[] = [
    ...sections.map((s) => ({ label: `Ir a ${s.label}`, hint: "Sección", kind: "section" as const, href: s.href })),
    { label: "Escribir por WhatsApp", hint: "Contacto", kind: "whatsapp" },
    { label: "Copiar correo", hint: email, kind: "copy" },
    { label: "Volver arriba", hint: "Inicio", kind: "top" },
  ];
  const filtered = actions.filter((a) => normalize(`${a.label} ${a.hint}`).includes(normalize(query)));

  const run = (action: Action) => {
    if (action.kind === "copy") { void navigator.clipboard?.writeText(email).then(() => setCopied(true)); return; }
    close();
    if (action.kind === "section" && action.href) document.querySelector(action.href)?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (action.kind === "whatsapp") window.open(whatsappHref, "_blank", "noopener,noreferrer");
    if (action.kind === "top") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (dialogRef.current?.open) close(); else open();
      }
    };
    const onOpen = () => open();
    window.addEventListener("keydown", onKey);
    window.addEventListener("t1:command", onOpen);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("t1:command", onOpen); };
  }, [open, close]);

  const onListKey = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown") { event.preventDefault(); setActive((i) => Math.min(i + 1, filtered.length - 1)); }
    if (event.key === "ArrowUp") { event.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    if (event.key === "Enter") { event.preventDefault(); if (filtered[active]) run(filtered[active]); }
  };

  return (
    <>
      <button className="t1-cmd-trigger" type="button" onClick={open} aria-label="Abrir paleta de comandos">
        <span>Buscar</span><kbd>{mac ? "⌘" : "Ctrl"} K</kbd>
      </button>
      <dialog ref={dialogRef} className="t1-cmd" aria-label="Paleta de comandos" onClick={(event) => { if (event.target === dialogRef.current) close(); }}>
        <div className="t1-cmd-box" onKeyDown={onListKey}>
          <input ref={inputRef} type="text" placeholder="¿Qué quieres hacer?" value={query} onChange={(event) => { setQuery(event.target.value); setActive(0); }} aria-label="Buscar acción" />
          <ul role="listbox" aria-label="Acciones">
            {filtered.map((action, index) => (
              <li key={action.label} role="option" aria-selected={index === active}>
                <button type="button" className={index === active ? "is-active" : ""} onMouseEnter={() => setActive(index)} onClick={() => run(action)}>
                  <span>{action.label === "Copiar correo" && copied ? "¡Correo copiado!" : action.label}</span>
                  <small>{action.hint}</small>
                </button>
              </li>
            ))}
            {!filtered.length && <li className="t1-cmd-empty">Nada por aquí. Prueba «WhatsApp» o «simulador».</li>}
          </ul>
          <footer><span><kbd>↑</kbd><kbd>↓</kbd> moverse</span><span><kbd>Enter</kbd> elegir</span><span><kbd>Esc</kbd> cerrar</span></footer>
        </div>
      </dialog>
    </>
  );
}
