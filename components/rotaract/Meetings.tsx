"use client";

import { FormEvent, useMemo, useState } from "react";
import { AttendanceReportButton } from "@/components/AttendanceReportButton";
import { MeetingMinutes } from "@/components/MeetingMinutes";
import { Icon } from "@/components/rotaract/Icon";
import { TYPES, itemsOfYear, itemsOn, proximity, type ItemType } from "@/components/rotaract/agenda";
import { absenceRun, level, levelLabel } from "@/components/rotaract/Members";
import { at, currentMonth, initials, monthGrid, monthLabel, pretty, shift, shiftMonth, timeLabel, today, uid } from "@/lib/rotaract/dates";
import type { ClubData, ClubEvent, EventType, Mark, Meeting, Module } from "@/lib/rotaract/types";

type Mutate = (module: Module, fn: (d: ClubData) => ClubData, opts?: { typing?: boolean }) => boolean;
type View = "calendario" | ItemType;
type Draft = { id: string | null; type: EventType; title: string; date: string; time: string; place: string; note: string };
const isSaturday = (d: string) => at(d).getDay() === 6;
const MARKS: { id: Mark; short: string; label: string }[] = [{ id: "present", short: "P", label: "Asistió" }, { id: "excused", short: "E", label: "Excusa / no aplica" }, { id: "absent", short: "A", label: "No asistió" }];

export function Meetings({ data, can, mutate, onToast, meetingDate, setMeetingDate, onOpenMember }: {
  data: ClubData; can: (m: Module) => boolean; mutate: Mutate; onToast: (m: string) => void;
  meetingDate: string; setMeetingDate: (d: string) => void; onOpenMember: (id: string) => void;
}) {
  const [view, setView] = useState<View>("calendario");
  const [month, setMonth] = useState(currentMonth);
  const [selected, setSelected] = useState(today);
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [form, setForm] = useState<Draft | null>(null);
  const [sort, setSort] = useState<"az" | "aspirantes" | "mas" | "menos">("az");
  const [reasonOpen, setReasonOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const editCal = can("reuniones"), editActas = can("actas"), editSocios = can("socios");

  const date = meetingDate;
  const meeting: Meeting = data.sessions.find((s) => s.date === date) ?? { date, held: true, marks: {} };
  const future = date > today();
  const sessions = useMemo(() => [...data.sessions].sort((a, b) => a.date.localeCompare(b.date)), [data.sessions]);
  const freq = (id: string) => sessions.reduce((n, s) => n + (s.held && s.marks[id] === "present" ? 1 : 0), 0);
  const people = data.members.filter((m) => m.joined <= date && (!m.retired || m.retired > date)).sort((a, b) =>
    sort === "aspirantes" ? Number(!!b.applicant) - Number(!!a.applicant) || a.name.localeCompare(b.name, "es")
      : sort === "mas" ? freq(b.id) - freq(a.id) || a.name.localeCompare(b.name, "es")
        : sort === "menos" ? freq(a.id) - freq(b.id) || a.name.localeCompare(b.name, "es") : a.name.localeCompare(b.name, "es"));
  const count = (k: Mark) => people.filter((m) => (meeting.marks[m.id] ?? "excused") === k).length;
  const summary = `Asistencia incluida: ${count("present")} asistieron, ${count("excused")} con excusa o no aplica, ${count("absent")} no asistieron`;
  const recent = [...sessions].filter((s) => s.date <= today() || !s.held || Object.keys(s.marks).length).reverse().slice(0, 8);

  const upsert = (d: ClubData, fn: (m: Meeting) => Meeting): ClubData => ({ ...d, sessions: d.sessions.some((s) => s.date === date) ? d.sessions.map((s) => s.date === date ? fn(s) : s) : [...d.sessions, fn({ date, held: true, marks: {} })] });
  const editMeeting = (patch: Partial<Meeting>, typing = false) => mutate("reuniones", (d) => upsert(d, (m) => ({ ...m, ...patch })), { typing });
  const setMark = (id: string, mark: Mark) => { if (!future && meeting.held) editMeeting({ marks: { ...meeting.marks, [id]: mark } }); };

  function pickDay(day: string) {
    setSelected(day);
    if (day.slice(0, 7) !== month) setMonth(day.slice(0, 7));
    if (isSaturday(day)) setMeetingDate(day);
  }
  function saveItem(e: FormEvent) {
    e.preventDefault();
    if (!form || !form.title.trim() || !form.date) return onToast("Escribe el nombre y la fecha");
    const item: ClubEvent = { id: form.id ?? uid(), type: form.type, title: form.title.trim().slice(0, 100), date: form.date, time: form.time, place: form.place.trim().slice(0, 100), note: form.note.trim().slice(0, 500) };
    if (mutate("reuniones", (d) => ({ ...d, events: form.id ? d.events.map((x) => x.id === form.id ? item : x) : [...d.events, item] }))) {
      onToast(form.id ? "Fecha actualizada" : "Fecha agregada"); setForm(null); pickDay(item.date);
    }
  }
  function removeItem(id: string) { if (mutate("reuniones", (d) => ({ ...d, events: d.events.filter((x) => x.id !== id) }))) { onToast("Fecha eliminada"); setForm(null); } }
  function addPerson(e: FormEvent) {
    e.preventDefault();
    const name = newName.trim();
    if (name.length < 2) return;
    if (mutate("socios", (d) => ({ ...d, members: [...d.members, { id: uid(), name, joined: date }] }))) { setNewName(""); onToast(`${name} agregado`); }
  }

  const dayItems = itemsOn(data, selected);
  const legend = <div className="rx-legend">{(Object.keys(TYPES) as ItemType[]).map((k) => <span key={k} style={{ "--c": TYPES[k].color } as React.CSSProperties}><i className="rx-dot" />{TYPES[k].plural}</span>)}</div>;

  return <div className="rx-meetings">
    <div className="rx-head rx-head-row"><div><h1>Reuniones</h1><p>Calendario del club, asistencia de cada reunión y su acta.</p></div>
      {editCal && <button type="button" className="rx-btn rx-btn-sm" onClick={() => setForm({ id: null, type: "evento", title: "", date: selected, time: "", place: "", note: "" })}><Icon name="plus" />Agregar fecha</button>}</div>

    <div className="rx-meet-grid">
      {/* ---------- Calendario ---------- */}
      <section className="rx-card rx-cal-card">
        <div className="rx-seg rx-seg-scroll">{(["calendario", "reunion", "evento", "obra", "cumple"] as View[]).map((v) => <button type="button" key={v} className={view === v ? "on" : ""} onClick={() => setView(v)}>{v === "calendario" ? "Mes" : TYPES[v].plural}</button>)}</div>
        {view === "calendario" ? <>
          <div className="rx-stepper"><button type="button" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Mes anterior"><Icon name="left" /></button><div><strong>{monthLabel(month)}</strong></div><button type="button" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Mes siguiente"><Icon name="right" /></button></div>
          {legend}
          <div className="rx-cal" role="grid" aria-label={monthLabel(month)}>
            {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => <b key={i} aria-hidden="true">{d}</b>)}
            {monthGrid(month).map((day) => { const its = itemsOn(data, day); return <button type="button" key={day} onClick={() => pickDay(day)}
              className={`${day.slice(0, 7) !== month ? "out" : ""} ${day === today() ? "today" : ""} ${day === selected ? "sel" : ""} ${day === date ? "meet" : ""}`} aria-label={`${pretty(day)}${its.length ? `: ${its.map((x) => x.title).join(", ")}` : ""}`}>
              {Number(day.slice(-2))}<i>{its.slice(0, 4).map((x) => <u key={x.key} style={{ "--c": TYPES[x.type].color } as React.CSSProperties} />)}</i>
            </button>; })}
          </div>
          <div className="rx-day">
            <h3>{pretty(selected)}</h3>
            {dayItems.length ? dayItems.map((x) => <div className={`rx-row ${proximity(x.date)}`} key={x.key} style={{ "--c": TYPES[x.type].color } as React.CSSProperties}>
              <span className="rx-type-ic"><Icon name={TYPES[x.type].icon} /></span>
              <span className="rx-grow">{x.title}<small>{[TYPES[x.type].label, timeLabel(x.time), x.place].filter(Boolean).join(" · ")}</small>{x.note && <small className="rx-note-inline">{x.note}</small>}</span>
              {editCal && x.eventId && <button type="button" className="rx-tool rx-tool-sm" aria-label={`Editar ${x.title}`} onClick={() => { const ev = data.events.find((e) => e.id === x.eventId)!; setForm({ id: ev.id, type: ev.type ?? "evento", title: ev.title, date: ev.date, time: ev.time, place: ev.place, note: ev.note }); }}><Icon name="edit" /></button>}
            </div>) : <p className="rx-muted">Nada programado este día.</p>}
            {isSaturday(selected) && <button type="button" className="rx-link-btn" onClick={() => setMeetingDate(selected)}>Ver la reunión de este sábado<Icon name="right" /></button>}
          </div>
        </> : <>
          <div className="rx-stepper"><button type="button" onClick={() => setYear(year - 1)} aria-label="Año anterior"><Icon name="left" /></button><div><strong>{TYPES[view].plural} {year}</strong></div><button type="button" onClick={() => setYear(year + 1)} aria-label="Año siguiente"><Icon name="right" /></button></div>
          {(() => { const list = itemsOfYear(data, year, view); return list.length ? list.map((x) => <button type="button" className={`rx-row ${proximity(x.date)}`} key={x.key} style={{ "--c": TYPES[x.type].color } as React.CSSProperties} onClick={() => { setView("calendario"); pickDay(x.date); }}>
            <i className="rx-dot" /><span className="rx-grow">{x.title}<small>{[timeLabel(x.time), x.place].filter(Boolean).join(" · ")}</small></span><span className="rx-pill">{pretty(x.date, true)}</span>
          </button>) : <p className="rx-muted">No hay {TYPES[view].plural.toLowerCase()} en {year}.</p>; })()}
        </>}
      </section>

      {/* ---------- Reunión del sábado ---------- */}
      <section className="rx-card rx-meeting">
        <div className="rx-stepper"><button type="button" onClick={() => setMeetingDate(shift(date, -7))} aria-label="Sábado anterior"><Icon name="left" /></button><div><small>Reunión del sábado</small><strong>{pretty(date)}</strong></div><button type="button" onClick={() => setMeetingDate(shift(date, 7))} aria-label="Sábado siguiente"><Icon name="right" /></button></div>
        <div className="rx-chips-row">{recent.map((s) => <button type="button" key={s.date} className={s.date === date ? "on" : ""} onClick={() => setMeetingDate(s.date)}>{pretty(s.date, true)}{!s.held && " · sin reunión"}</button>)}</div>
        <div className="rx-seg"><button type="button" disabled={!editCal || future} className={meeting.held ? "on" : ""} onClick={() => editMeeting({ held: true })}>Reunión normal</button><button type="button" disabled={!editCal || future} className={!meeting.held ? "on" : ""} onClick={() => editMeeting({ held: false })}>No hubo reunión</button></div>

        {future && <div className="rx-lock"><Icon name="lock" /><div><strong>Esta reunión está en el futuro</strong><p>La asistencia se habilita el sábado correspondiente.</p></div></div>}

        {!meeting.held ? <div className="rx-noheld">
          <p>Esta fecha no cuenta como asistencia ni ausencia.</p>
          {meeting.reason && !reasonOpen && <p><strong>Motivo:</strong> {meeting.reason}</p>}
          {editCal && (reasonOpen ? <textarea className="rx-textarea" value={meeting.reason ?? ""} maxLength={300} placeholder="¿Por qué no hubo reunión?" onChange={(e) => editMeeting({ reason: e.target.value }, true)} onBlur={() => setReasonOpen(false)} autoFocus />
            : <button type="button" className="rx-link-btn" onClick={() => setReasonOpen(true)}><Icon name="edit" />{meeting.reason ? "Editar motivo" : "Añadir motivo"}</button>)}
        </div> : <>
          <div className="rx-att-sum">
            <div><strong>{people.length}</strong><span>Personas</span></div>
            <div className="p"><strong>{count("present")}</strong><span>Asistieron</span></div>
            <div className="a"><strong>{count("absent")}</strong><span>No asistieron</span></div>
            <div><strong>{count("excused")}</strong><span>Excusa</span></div>
          </div>
          <div className="rx-att-tools"><label>Ordenar<select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}><option value="az">Alfabético</option><option value="aspirantes">Aspirantes primero</option><option value="mas">Más asistencia</option><option value="menos">Menos asistencia</option></select></label></div>
          <div className="rx-att-list">{people.map((m) => { const mark = meeting.marks[m.id] ?? "excused"; const lv = level(absenceRun(data.sessions, m.id, date)); return <div className="rx-row" key={m.id}>
            <button type="button" className="rx-person-btn" onClick={() => onOpenMember(m.id)}><span className={`rx-av ${lv}`}>{initials(m.name)}</span><span className="rx-grow">{m.name}<small>{[m.applicant ? "Aspirante" : m.cargo, lv !== "active" ? levelLabel[lv] : null].filter(Boolean).join(" · ") || "Socio"}</small></span></button>
            <span className="rx-marks" role="radiogroup" aria-label={`Asistencia de ${m.name}`}>{MARKS.map((k) => <button type="button" key={k.id} role="radio" aria-checked={mark === k.id} title={k.label} disabled={!editCal || future} className={mark === k.id ? k.id : ""} onClick={() => setMark(m.id, k.id)}>{k.short}</button>)}</span>
          </div>; })}
            {!people.length && <p className="rx-muted">No hay socios activos en esta fecha.</p>}</div>
          {editSocios && !future && <form className="rx-add-person" onSubmit={addPerson}><input value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={80} placeholder="Agregar persona nueva (nombre)" /><button className="rx-tool" aria-label="Agregar persona"><Icon name="plus" /></button></form>}
        </>}

        <div className="rx-docs">
          <MeetingMinutes key={date} autosave label="Acta" value={meeting.minutes} editable={editActas && meeting.held} summary={meeting.held ? summary : undefined}
            lockedText={meeting.held ? "Tu cuenta puede leer el acta, pero no editarla. El admin puede darte el permiso de Actas." : "No hubo reunión en esta fecha."}
            onChange={(minutes) => mutate("actas", (d) => upsert(d, (m) => ({ ...m, minutes })), { typing: true })} />
          <AttendanceReportButton disabled={!meeting.held} report={{ minutes: meeting.minutes, club: "rotaract", title: "Rotaract Nuevo Medellín", date, held: meeting.held, meetingLabel: meeting.held ? "Reunión del club" : "No hubo reunión", syncPending: false, people: people.map((m) => ({ name: m.name, role: m.applicant ? "Aspirante" : m.cargo || "Socio", mark: meeting.marks[m.id] })) }} />
        </div>
      </section>
    </div>

    {form && <div className="rx-modal-bg" onMouseDown={(e) => e.target === e.currentTarget && setForm(null)}><form className="rx-modal rx-modal-sm" role="dialog" aria-modal="true" aria-labelledby="rx-ev-t" onSubmit={saveItem}>
      <header><strong id="rx-ev-t">{form.id ? "Editar fecha" : "Agregar fecha"}</strong><button type="button" className="rx-tool" onClick={() => setForm(null)} aria-label="Cerrar"><Icon name="close" /></button></header>
      <div className="rx-seg">{(["reunion", "evento", "obra"] as EventType[]).map((k) => <button type="button" key={k} className={form.type === k ? "on" : ""} onClick={() => setForm({ ...form, type: k })}><Icon name={TYPES[k].icon} />{TYPES[k].label}</button>)}</div>
      <label className="rx-field"><span>Nombre</span><input value={form.title} maxLength={100} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder={form.type === "obra" ? "Ej. Navidad en el hogar" : form.type === "reunion" ? "Ej. Reunión ordinaria" : "Ej. Fiesta de fin de año"} autoFocus /></label>
      <div className="rx-form-2">
        <label className="rx-field"><span>Fecha</span><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
        <label className="rx-field"><span>Hora</span><input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></label>
      </div>
      <label className="rx-field"><span>Lugar</span><input value={form.place} maxLength={100} onChange={(e) => setForm({ ...form, place: e.target.value })} /></label>
      <label className="rx-field"><span>Nota</span><textarea className="rx-textarea" value={form.note} maxLength={500} onChange={(e) => setForm({ ...form, note: e.target.value })} /></label>
      <div className="rx-two">{form.id ? <button type="button" className="rx-btn rx-btn-alt" onClick={() => removeItem(form.id!)}><Icon name="trash" />Eliminar</button> : <button type="button" className="rx-btn rx-btn-alt" onClick={() => setForm(null)}>Cancelar</button>}<button className="rx-btn">Guardar</button></div>
    </form></div>}
  </div>;
}
