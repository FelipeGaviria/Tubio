"use client";

import { FormEvent, useMemo, useState } from "react";
import { AttendanceReportButton } from "@/components/AttendanceReportButton";
import { MeetingMinutes } from "@/components/MeetingMinutes";
import { TYPES, itemsOn } from "@/components/rotaract/agenda";
import { Icon } from "@/components/rotaract/Icon";
import { absenceRun, level, levelLabel } from "@/components/rotaract/Members";
import { Fold } from "@/components/rotaract/ui";
import { initials, pretty, shift, today, uid } from "@/lib/rotaract/dates";
import type { Minutes } from "@/lib/rotaract-minutes";
import { alias, type ClubData, type Mark, type Meeting, type Module } from "@/lib/rotaract/types";

type Mutate = (module: Module, fn: (d: ClubData) => ClubData, opts?: { typing?: boolean }) => boolean;
const MARKS: { id: Mark; short: string; label: string }[] = [{ id: "present", short: "P", label: "Asistió" }, { id: "excused", short: "E", label: "Excusa / no aplica" }, { id: "absent", short: "A", label: "No asistió" }];
/** Orden del día habitual del club: el acta arranca armada y solo se llena. */
const AGENDA = ["Invocación de Rotaract", "Lectura y aprobación del acta anterior", "Informe de tesorería", "Proyectos, eventos y obras", "Proposiciones y varios"];

/**
 * Actas: pensada para quien las hace reunión tras reunión.
 * Cada acta queda unida a su fecha y a lo que el calendario tenga ese día (reunión, evento u obra).
 */
export function Actas({ data, can, mutate, onToast, date, setDate, onOpenMember }: {
  data: ClubData; can: (m: Module) => boolean; mutate: Mutate; onToast: (m: string) => void;
  date: string; setDate: (d: string) => void; onOpenMember: (id: string) => void;
}) {
  const [sort, setSort] = useState<"az" | "aspirantes" | "mas" | "menos">("az");
  const [reasonOpen, setReasonOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const editCal = can("reuniones"), editActas = can("actas"), editSocios = can("socios");

  const meeting: Meeting = data.sessions.find((s) => s.date === date) ?? { date, held: true, marks: {} };
  const future = date > today();
  const linked = itemsOn(data, date).filter((x) => x.type !== "cumple");
  const sessions = useMemo(() => [...data.sessions].sort((a, b) => a.date.localeCompare(b.date)), [data.sessions]);
  const freq = (id: string) => sessions.reduce((n, s) => n + (s.held && s.marks[id] === "present" ? 1 : 0), 0);
  const people = data.members.filter((m) => m.joined <= date && (!m.retired || m.retired > date)).sort((a, b) =>
    sort === "aspirantes" ? Number(!!b.applicant) - Number(!!a.applicant) || alias(a).localeCompare(alias(b), "es")
      : sort === "mas" ? freq(b.id) - freq(a.id) || alias(a).localeCompare(alias(b), "es")
        : sort === "menos" ? freq(a.id) - freq(b.id) || alias(a).localeCompare(alias(b), "es") : alias(a).localeCompare(alias(b), "es"));
  const count = (k: Mark) => people.filter((m) => (meeting.marks[m.id] ?? "excused") === k).length;
  const summary = `Asistencia incluida: ${count("present")} asistieron, ${count("excused")} con excusa o no aplica, ${count("absent")} no asistieron`;

  // Fechas para saltar: las sesiones guardadas y lo del calendario (reuniones, eventos, obras) hasta la próxima semana.
  const jumps = useMemo(() => {
    const until = shift(today(), 7);
    const m = new Map<string, string>();
    for (const s of data.sessions) if (s.date <= until) m.set(s.date, s.minutes?.title || (s.held ? "Reunión" : "Sin reunión"));
    for (const e of data.events) if (e.date <= until && e.date >= shift(today(), -120)) m.set(e.date, e.title);
    return [...m.entries()].sort((a, b) => b[0].localeCompare(a[0])).slice(0, 12);
  }, [data.sessions, data.events]);
  const done = sessions.filter((s) => s.minutes && (s.minutes.agenda?.length || s.minutes.notes)).reverse();

  const upsert = (d: ClubData, fn: (m: Meeting) => Meeting): ClubData => ({ ...d, sessions: d.sessions.some((s) => s.date === date) ? d.sessions.map((s) => s.date === date ? fn(s) : s) : [...d.sessions, fn({ date, held: true, marks: {} })] });
  const editMeeting = (patch: Partial<Meeting>, typing = false) => mutate("reuniones", (d) => upsert(d, (m) => ({ ...m, ...patch })), { typing });
  const setMark = (id: string, mark: Mark) => { if (!future && meeting.held) editMeeting({ marks: { ...meeting.marks, [id]: mark } }); };
  const allPresent = () => { if (!future && meeting.held) editMeeting({ marks: Object.fromEntries(people.map((m) => [m.id, meeting.marks[m.id] ?? "present"])) }); };
  function addPerson(e: FormEvent) {
    e.preventDefault();
    const name = newName.trim();
    if (name.length < 2) return;
    if (mutate("socios", (d) => ({ ...d, members: [...d.members, { id: uid(), name, joined: date }] }))) { setNewName(""); onToast(`${name} agregado`); }
  }
  function template() {
    const minutes: Minutes = {
      title: linked[0]?.title ?? `Reunión del ${pretty(date, true)}`,
      agenda: AGENDA.map((title) => ({ id: uid(), title, details: "" })),
      responsibilities: [],
    };
    if (mutate("actas", (d) => upsert(d, (m) => ({ ...m, minutes })))) onToast("Acta lista con el orden del día");
  }
  const empty = !meeting.minutes || (!meeting.minutes.agenda?.length && !meeting.minutes.notes);

  return <div className="rx-actas">
    <div className="rx-head"><h1>Actas</h1><p>Asistencia y acta de cada reunión, unidas a su fecha del calendario.</p></div>

    <section className="rx-card rx-acta-date">
      <div className="rx-stepper"><button type="button" onClick={() => setDate(shift(date, -7))} aria-label="Semana anterior"><Icon name="left" /></button>
        <div><small>{future ? "Próxima" : date === today() ? "Hoy" : "Reunión"}</small><strong>{pretty(date)}</strong></div>
        <button type="button" onClick={() => setDate(shift(date, 7))} aria-label="Semana siguiente"><Icon name="right" /></button></div>
      {linked.length > 0 && <div className="rx-linked">{linked.map((x) => <span key={x.key} style={{ "--c": TYPES[x.type].color } as React.CSSProperties}><Icon name={TYPES[x.type].icon} />{x.title}<small>{TYPES[x.type].label}</small></span>)}</div>}
      <div className="rx-chips-row rx-hscroll">{jumps.map(([d, t]) => <button type="button" key={d} className={d === date ? "on" : ""} onClick={() => setDate(d)}><b>{pretty(d, true)}</b><span>{t}</span></button>)}</div>
      <div className="rx-seg"><button type="button" disabled={!editCal || future} className={meeting.held ? "on" : ""} onClick={() => editMeeting({ held: true })}>Hubo reunión</button><button type="button" disabled={!editCal || future} className={!meeting.held ? "on" : ""} onClick={() => editMeeting({ held: false })}>No hubo reunión</button></div>
    </section>

    {!meeting.held ? <section className="rx-card rx-noheld">
      <p>Esta fecha no cuenta como asistencia ni ausencia.</p>
      {meeting.reason && !reasonOpen && <p><strong>Motivo:</strong> {meeting.reason}</p>}
      {editCal && (reasonOpen ? <textarea className="rx-textarea" value={meeting.reason ?? ""} maxLength={300} placeholder="¿Por qué no hubo reunión?" onChange={(e) => editMeeting({ reason: e.target.value }, true)} onBlur={() => setReasonOpen(false)} autoFocus />
        : <button type="button" className="rx-link-btn" onClick={() => setReasonOpen(true)}><Icon name="edit" />{meeting.reason ? "Editar motivo" : "Añadir motivo"}</button>)}
    </section> : <>
      <section className="rx-card rx-acta-main">
        <h3><Icon name="pen" />Acta</h3>
        {empty && editActas && <button type="button" className="rx-tile rx-acta-start" onClick={template}><Icon name="spark" /><span>Empezar con el orden del día<small>Invocación, acta anterior, tesorería, proyectos y varios. Solo llenas.</small></span></button>}
        <div className="rx-docs">
          <MeetingMinutes key={date} autosave label="Acta" value={meeting.minutes} editable={editActas} summary={summary}
            lockedText="Tu cuenta puede leer el acta, pero no editarla. Un admin puede darte el permiso de Actas."
            onChange={(minutes) => mutate("actas", (d) => upsert(d, (m) => ({ ...m, minutes })), { typing: true })} />
          <AttendanceReportButton report={{ minutes: meeting.minutes, club: "rotaract", title: "Rotaract Nuevo Medellín", date, held: true, meetingLabel: linked[0]?.title ?? "Reunión del club", syncPending: false, people: people.map((m) => ({ name: m.name, role: m.applicant ? "Aspirante" : m.cargo || "Socio", mark: meeting.marks[m.id] })) }} />
        </div>
      </section>

      <Fold icon="meeting" title="Asistencia" open={!future && !Object.keys(meeting.marks).length && editCal}
        aside={<span className="rx-att-mini"><b className="p">{count("present")}</b><b className="a">{count("absent")}</b><b>{count("excused")}</b></span>}>
        {future ? <div className="rx-lock"><Icon name="lock" /><div><strong>Esta fecha aún no llega</strong><p>La asistencia se habilita ese día.</p></div></div> : <>
          <div className="rx-att-tools">
            <label>Ordenar<select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}><option value="az">Alfabético</option><option value="aspirantes">Aspirantes primero</option><option value="mas">Más asistencia</option><option value="menos">Menos asistencia</option></select></label>
            {editCal && <button type="button" className="rx-mini ok" onClick={allPresent}><Icon name="check" />Marcar presentes a los demás</button>}
          </div>
          <div className="rx-att-list">{people.map((m) => { const mark = meeting.marks[m.id] ?? "excused"; const lv = level(absenceRun(data.sessions, m.id, date)); return <div className="rx-row" key={m.id}>
            <button type="button" className="rx-person-btn" onClick={() => onOpenMember(m.id)}><span className={`rx-av ${lv}`}>{initials(m.name)}</span><span className="rx-grow">{alias(m)}<small>{[m.applicant ? "Aspirante" : m.cargo, lv !== "active" ? levelLabel[lv] : null].filter(Boolean).join(" · ") || "Socio"}</small></span></button>
            <span className="rx-marks" role="radiogroup" aria-label={`Asistencia de ${alias(m)}`}>{MARKS.map((k) => <button type="button" key={k.id} role="radio" aria-checked={mark === k.id} title={k.label} disabled={!editCal} className={mark === k.id ? k.id : ""} onClick={() => setMark(m.id, k.id)}>{k.short}</button>)}</span>
          </div>; })}
            {!people.length && <p className="rx-muted">No hay socios activos en esta fecha.</p>}</div>
          {editSocios && <form className="rx-add-person" onSubmit={addPerson}><input value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={80} placeholder="Agregar persona nueva (nombre)" /><button className="rx-tool" aria-label="Agregar persona"><Icon name="plus" /></button></form>}
        </>}
      </Fold>
    </>}

    <Fold icon="doc" title="Actas anteriores" aside={done.length ? String(done.length) : "Ninguna"}>
      {done.length ? done.slice(0, 40).map((s) => <button type="button" className="rx-row" key={s.date} onClick={() => { setDate(s.date); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
        <span className="rx-type-ic"><Icon name="doc" /></span><span className="rx-grow">{s.minutes?.title || "Acta"}<small>{s.minutes?.agenda?.length ?? 0} puntos del orden del día</small></span><span className="rx-pill">{pretty(s.date, true)}</span>
      </button>) : <p className="rx-muted">Aún no hay actas escritas.</p>}
    </Fold>
  </div>;
}
