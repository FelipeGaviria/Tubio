"use client";

import { FormEvent, useState } from "react";
import { Icon } from "@/components/rotaract/Icon";
import { kindOf, TYPES, itemsBetween, itemsOfYear, itemsOn, proximity, type ItemType } from "@/components/rotaract/agenda";
import { Fold, Modal } from "@/components/rotaract/ui";
import { at, currentMonth, fmt, monthGrid, monthLabel, pretty, shiftMonth, timeLabel, today, uid } from "@/lib/rotaract/dates";
import type { ClubData, ClubEvent, EventType, Module } from "@/lib/rotaract/types";

type Mutate = (module: Module, fn: (d: ClubData) => ClubData, opts?: { typing?: boolean }) => boolean;
type View = "calendario" | ItemType;
type Draft = { id: string | null; type: EventType; title: string; date: string; time: string; place: string; note: string };
export const isSaturday = (d: string) => at(d).getDay() === 6;

/** Calendario del club: mes, agenda del día, próximas fechas y listas por tipo. Las actas viven en su sección. */
export function Calendar({ data, can, mutate, onToast, onOpenActa }: {
  data: ClubData; can: (m: Module) => boolean; mutate: Mutate; onToast: (m: string) => void; onOpenActa: (date: string) => void;
}) {
  const [view, setView] = useState<View>("calendario");
  const [month, setMonth] = useState(currentMonth);
  const [selected, setSelected] = useState(today);
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [form, setForm] = useState<Draft | null>(null);
  const edit = can("reuniones");

  function pickDay(day: string) { setSelected(day); if (day.slice(0, 7) !== month) setMonth(day.slice(0, 7)); }
  function saveItem(e: FormEvent) {
    e.preventDefault();
    if (!form || !form.title.trim() || !form.date) return onToast("Escribe el nombre y la fecha");
    const item: ClubEvent = { id: form.id ?? uid(), type: form.type, title: form.title.trim().slice(0, 100), date: form.date, time: form.time, place: form.place.trim().slice(0, 100), note: form.note.trim().slice(0, 500) };
    if (mutate("reuniones", (d) => ({ ...d, events: form.id ? d.events.map((x) => x.id === form.id ? item : x) : [...d.events, item] }))) {
      onToast(form.id ? "Fecha actualizada" : "Fecha agregada"); setForm(null); setView("calendario"); pickDay(item.date);
    }
  }
  function removeItem(id: string) { if (mutate("reuniones", (d) => ({ ...d, events: d.events.filter((x) => x.id !== id) }))) { onToast("Fecha eliminada"); setForm(null); } }
  const openEdit = (eventId: string) => { const ev = data.events.find((e) => e.id === eventId); if (ev) setForm({ id: ev.id, type: ev.type ?? "evento", title: ev.title, date: ev.date, time: ev.time, place: ev.place, note: ev.note }); };

  const dayItems = itemsOn(data, selected);
  const upcoming = itemsBetween(data, today(), 60);
  const actaDay = isSaturday(selected) || dayItems.some((x) => x.type === "reunion");
  const tone = (t: ItemType) => ({ "--c": TYPES[t].color } as React.CSSProperties);

  return <div className="rx-calendar">
    <div className="rx-head rx-head-row"><div><h1>Calendario</h1></div>
      {edit && <button type="button" className="rx-btn rx-btn-sm" onClick={() => setForm({ id: null, type: "evento", title: "", date: selected, time: "", place: "", note: "" })}><Icon name="plus" />Agregar fecha</button>}</div>

    <div className="rx-seg rx-seg-scroll">{(["calendario", "reunion", "evento", "obra", "cumple"] as View[]).map((v) => <button type="button" key={v} className={view === v ? "on" : ""} onClick={() => setView(v)}>{v === "calendario" ? "Mes" : TYPES[v].plural}</button>)}</div>

    {view === "calendario" ? <div className="rx-cal-grid">
      <section className="rx-card rx-cal-card">
        <div className="rx-stepper"><button type="button" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Mes anterior"><Icon name="left" /></button><div><strong>{monthLabel(month)}</strong></div><button type="button" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Mes siguiente"><Icon name="right" /></button></div>
        <div className="rx-cal" role="grid" aria-label={monthLabel(month)}>
          {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => <b key={i} aria-hidden="true">{d}</b>)}
          {monthGrid(month).map((day) => { const its = itemsOn(data, day); return <button type="button" key={day} onClick={() => pickDay(day)}
            className={`${day.slice(0, 7) !== month ? "out" : ""} ${day === today() ? "today" : ""} ${day === selected ? "sel" : ""}`} aria-label={`${pretty(day)}${its.length ? `: ${its.map((x) => x.title).join(", ")}` : ""}`}>
            {Number(day.slice(-2))}<i>{its.slice(0, 3).map((x) => { const k = kindOf(x); return <u key={x.key} style={{ "--c": k.color } as React.CSSProperties}><Icon name={k.icon} /></u>; })}{its.length > 3 && <em>+{its.length - 3}</em>}</i>
          </button>; })}
        </div>
        <div className="rx-legend">{(Object.keys(TYPES) as ItemType[]).map((k) => <span key={k} style={tone(k)}><i className="rx-dot" />{TYPES[k].plural}</span>)}</div>
      </section>

      <div className="rx-cal-side">
        <section className="rx-card rx-day">
          <h3>{fmt(selected, { weekday: "long", day: "numeric", month: "long" })}</h3>
          {dayItems.length ? dayItems.map((x) => <div className={`rx-row ${proximity(x.date)}`} key={x.key} style={tone(x.type)}>
            <span className="rx-type-ic" style={{ "--c": kindOf(x).color } as React.CSSProperties}><Icon name={kindOf(x).icon} /></span>
            <span className="rx-grow">{x.title}<small>{[TYPES[x.type].label, timeLabel(x.time), x.place].filter(Boolean).join(" · ")}</small>{x.note && <small className="rx-note-inline">{x.note}</small>}</span>
            {edit && x.eventId && <button type="button" className="rx-tool rx-tool-sm" aria-label={`Editar ${x.title}`} onClick={() => openEdit(x.eventId!)}><Icon name="edit" /></button>}
          </div>) : <p className="rx-muted">Nada programado este día.</p>}
          {actaDay && <button type="button" className="rx-link-btn" onClick={() => onOpenActa(selected)}><Icon name="pen" />Asistencia y acta de este día<Icon name="right" /></button>}
        </section>

        <Fold icon="clock" title="Próximas fechas" aside={upcoming.length ? `${upcoming.length} en 60 días` : "Nada"} open>
          {upcoming.length ? upcoming.slice(0, 30).map((x) => <button type="button" className={`rx-row ${proximity(x.date)}`} key={x.key} style={tone(x.type)} onClick={() => pickDay(x.date)}>
            <i className="rx-dot" /><span className="rx-grow">{x.title}<small>{[TYPES[x.type].label, timeLabel(x.time)].filter(Boolean).join(" · ")}</small></span><span className="rx-pill">{pretty(x.date, true)}</span>
          </button>) : <p className="rx-muted">No hay fechas en los próximos dos meses.</p>}
        </Fold>
      </div>
    </div> : <section className="rx-card">
      <div className="rx-stepper"><button type="button" onClick={() => setYear(year - 1)} aria-label="Año anterior"><Icon name="left" /></button><div><strong>{TYPES[view].plural} {year}</strong></div><button type="button" onClick={() => setYear(year + 1)} aria-label="Año siguiente"><Icon name="right" /></button></div>
      {(() => { const list = itemsOfYear(data, year, view); return list.length ? list.map((x) => <button type="button" className={`rx-row ${proximity(x.date)}`} key={x.key} style={tone(x.type)} onClick={() => { setView("calendario"); pickDay(x.date); }}>
        <i className="rx-dot" /><span className="rx-grow">{x.title}<small>{[timeLabel(x.time), x.place].filter(Boolean).join(" · ")}</small></span><span className="rx-pill">{pretty(x.date, true)}</span>
      </button>) : <p className="rx-muted">No hay {TYPES[view].plural.toLowerCase()} en {year}.</p>; })()}
    </section>}

    {form && <Modal small title={form.id ? "Editar fecha" : "Agregar fecha"} onClose={() => setForm(null)} as="form" onSubmit={saveItem}>
      <div className="rx-seg">{(["reunion", "evento", "obra"] as EventType[]).map((k) => <button type="button" key={k} className={form.type === k ? "on" : ""} onClick={() => setForm({ ...form, type: k })}><Icon name={TYPES[k].icon} />{TYPES[k].label}</button>)}</div>
      <label className="rx-field"><span>Nombre</span><input value={form.title} maxLength={100} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder={form.type === "obra" ? "Ej. Navidad en el hogar" : form.type === "reunion" ? "Ej. Reunión ordinaria" : "Ej. Fiesta de fin de año"} autoFocus /></label>
      <div className="rx-form-2">
        <label className="rx-field"><span>Fecha</span><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
        <label className="rx-field"><span>Hora</span><input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></label>
      </div>
      <label className="rx-field"><span>Lugar</span><input value={form.place} maxLength={100} onChange={(e) => setForm({ ...form, place: e.target.value })} /></label>
      <label className="rx-field"><span>Nota</span><textarea className="rx-textarea" value={form.note} maxLength={500} onChange={(e) => setForm({ ...form, note: e.target.value })} /></label>
      <div className="rx-two">{form.id ? <button type="button" className="rx-btn rx-btn-alt" onClick={() => removeItem(form.id!)}><Icon name="trash" />Eliminar</button> : <button type="button" className="rx-btn rx-btn-alt" onClick={() => setForm(null)}>Cancelar</button>}<button className="rx-btn">Guardar</button></div>
    </Modal>}
  </div>;
}
