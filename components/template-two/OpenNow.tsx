"use client";

import { useSyncExternalStore } from "react";

import { dayNames, schedule } from "@/app/template-2/content";

// «Abierto ahora» calculado con la hora de Colombia (America/Bogota), se actualiza cada minuto.
const hourLabel = (h: number) => (h === 12 ? "12 m." : h < 12 ? `${h} a. m.` : `${h - 12} p. m.`);

function bogotaNow() {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Bogota", weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { day, hour: Number(get("hour")) + Number(get("minute")) / 60 };
}

// Devuelve un texto estable («estado|detalle») para que React no re-renderice en bucle.
function status() {
  const { day, hour } = bogotaNow();
  const today = schedule[day];
  if (today && hour >= today.open && hour < today.close) return `open|Cierra a las ${hourLabel(today.close)}`;
  if (today && hour < today.open) return `soon|Abre hoy a las ${hourLabel(today.open)}`;
  for (let i = 1; i <= 7; i++) {
    const next = schedule[(day + i) % 7];
    if (next) return `closed|Abre ${i === 1 ? "mañana" : `el ${dayNames[(day + i) % 7].toLowerCase()}`} a las ${hourLabel(next.open)}`;
  }
  return "closed|Horario por confirmar";
}

const subscribe = (cb: () => void) => { const id = window.setInterval(cb, 60_000); return () => window.clearInterval(id); };

export function OpenNow({ compact = false }: { compact?: boolean }) {
  const value = useSyncExternalStore(subscribe, status, () => null);
  if (!value) return <span className="t2-open is-loading">Consultando horario…</span>;
  const [state, detail] = value.split("|");
  const label = state === "open" ? "Abierto ahora" : state === "soon" ? "Abrimos pronto" : "Cerrado ahora";
  return (
    <span className={`t2-open is-${state}`}>
      <i aria-hidden="true" />
      <b>{label}</b>
      {!compact && <span>· {detail}</span>}
    </span>
  );
}

export function TodayRow() {
  const day = useSyncExternalStore(subscribe, () => bogotaNow().day, () => -1);
  return (
    <ul className="t2-hours">
      {[1, 2, 3, 4, 5, 6, 0].map((d) => {
        const s = schedule[d];
        return (
          <li key={d} className={d === day ? "is-today" : undefined}>
            <span>{dayNames[d]}{d === day && <em> · hoy</em>}</span>
            <span>{s ? `${hourLabel(s.open)} – ${hourLabel(s.close)}` : "Cerrado"}</span>
          </li>
        );
      })}
    </ul>
  );
}
