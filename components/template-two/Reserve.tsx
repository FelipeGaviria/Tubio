"use client";

import { useState } from "react";

import { place, waLink } from "@/app/template-2/content";

const times = ["12:30", "1:30", "2:30", "6:30", "7:30", "8:30"];

// Reserva en tres toques: personas, día y hora → mensaje listo en WhatsApp.
export function Reserve() {
  const [people, setPeople] = useState(2);
  const [date, setDate] = useState("");
  const [time, setTime] = useState(times[1]);

  const when = date ? ` el ${new Date(`${date}T12:00:00`).toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" })}` : "";
  const message = `¡Hola, ${place.name}! Quiero reservar una mesa para ${people} ${people === 1 ? "persona" : "personas"}${when} a las ${time} p. m. ¿Tienen disponibilidad?`;

  return (
    <form className="t2-reserve" onSubmit={(e) => e.preventDefault()}>
      <div className="t2-reserve-row">
        <span className="t2-reserve-label">Personas</span>
        <div className="t2-stepper t2-stepper-big">
          <button type="button" onClick={() => setPeople((p) => Math.max(1, p - 1))} aria-label="Una persona menos">−</button>
          <output aria-live="polite">{people}</output>
          <button type="button" onClick={() => setPeople((p) => Math.min(20, p + 1))} aria-label="Una persona más">+</button>
        </div>
      </div>
      <label className="t2-reserve-row">
        <span className="t2-reserve-label">Día</span>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <div className="t2-reserve-row t2-reserve-times">
        <span className="t2-reserve-label">Hora</span>
        <div className="t2-chips" role="radiogroup" aria-label="Hora de la reserva">
          {times.map((t) => <button key={t} type="button" role="radio" aria-checked={t === time} className={t === time ? "is-on" : undefined} onClick={() => setTime(t)}>{t} p. m.</button>)}
        </div>
      </div>
      <a className="t2-btn t2-btn-dark" href={waLink(message)} target="_blank" rel="noopener noreferrer">Pedir mi mesa por WhatsApp</a>
    </form>
  );
}
