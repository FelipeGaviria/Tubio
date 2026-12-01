"use client";

import { useRef, useState } from "react";

import { profile } from "@/app/template-5/content";

// Guardar contacto (vCard que el teléfono abre directo en la agenda) + compartir.
function vCard() {
  const [first, ...rest] = profile.name.split(" ");
  return [
    "BEGIN:VCARD", "VERSION:3.0",
    `N:${rest.join(" ")};${first};;;`, `FN:${profile.name}`, `TITLE:${profile.role}`,
    `TEL;TYPE=CELL:${profile.phone}`, `EMAIL;TYPE=INTERNET:${profile.email}`, `URL:${profile.website}`,
    `ADR;TYPE=WORK:;;;${profile.location};;;`, "END:VCARD",
  ].join("\r\n");
}

export function Actions() {
  const [toast, setToast] = useState("");
  const timer = useRef<number | undefined>(undefined);

  const show = (text: string) => {
    setToast(text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(""), 2200);
  };

  const save = () => {
    const url = URL.createObjectURL(new Blob([vCard()], { type: "text/vcard;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${profile.name.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/\s+/g, "-")}.vcf`;
    a.click();
    URL.revokeObjectURL(url);
    show("Contacto listo para guardar");
  };

  const share = async () => {
    const data = { title: profile.name, text: `${profile.name} · ${profile.role}`, url: window.location.href };
    if (navigator.share) {
      await navigator.share(data).catch(() => undefined);
      return;
    }
    await navigator.clipboard?.writeText(window.location.href);
    show("Enlace copiado");
  };

  return (
    <>
      <div className="t5-actions">
        <button type="button" className="t5-btn t5-btn-primary" onClick={save}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="8" r="3.5" /><path d="M3.5 19c.6-3.4 3-5 6.5-5 1.4 0 2.6.3 3.6.8M18 13v6m-3-3h6" /></svg>
          Guardar contacto
        </button>
        <button type="button" className="t5-btn" onClick={share} aria-label="Compartir este perfil">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3m0 0L8 7m4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>
        </button>
      </div>
      <p className={`t5-toast${toast ? " is-on" : ""}`} role="status" aria-live="polite">{toast}</p>
    </>
  );
}
