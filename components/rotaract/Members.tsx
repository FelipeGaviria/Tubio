"use client";

import { FormEvent, useState } from "react";
import { Icon } from "@/components/rotaract/Icon";
import { Modal } from "@/components/rotaract/ui";
import { PCard } from "@/components/rotaract/PCard";
import { initials, norm, pretty, today, uid } from "@/lib/rotaract/dates";
import { alias, CARGOS, type ClubData, type Meeting, type Member } from "@/lib/rotaract/types";

type Group = "junta" | "socio" | "aspirante" | "inactivo";
const GROUPS: { id: Group; label: string; desc: string }[] = [
  { id: "junta", label: "Junta directiva", desc: "Equipo que lidera el club este periodo" },
  { id: "socio", label: "Socios", desc: "Miembros del club" },
  { id: "aspirante", label: "Aspirantes", desc: "Personas en proceso de vinculación" },
  { id: "inactivo", label: "Inactivos", desc: "Ya no participan" },
];
const rank = (c?: string) => { const i = CARGOS.indexOf(c ?? ""); return i < 0 ? 99 : i; };
const TONES = ["var(--rx-c-reunion)", "var(--rx-c-cumple)", "var(--rx-c-evento)", "var(--rx-c-obra)", "#0891b2", "#059669"];
export const groupOf = (m: Member): Group => m.retired ? "inactivo" : m.applicant ? "aspirante" : m.cargo ? "junta" : "socio";

/** Ausencias seguidas hasta una fecha (2 = atención, 3 = necesita acompañamiento). */
export function absenceRun(sessions: Meeting[], id: string, upTo = today()) {
  let n = 0;
  for (const s of [...sessions].filter((x) => x.date <= upTo && x.held).sort((a, b) => b.date.localeCompare(a.date))) {
    const mark = s.marks[id];
    if (mark === "absent") n++; else if (mark === "present") break;
  }
  return n;
}
export const level = (run: number) => run >= 3 ? "danger" : run >= 2 ? "warning" : "active";
export const levelLabel = { danger: "Necesita acompañamiento", warning: "Atención", active: "Activo" } as const;

type Draft = { id: string | null; name: string; group: "junta" | "socio" | "aspirante"; cargo: string; cc: string; phone: string; email: string; birthday: string; joined: string };
const emptyDraft = (): Draft => ({ id: null, name: "", group: "socio", cargo: "", cc: "", phone: "", email: "", birthday: "", joined: today() });

export function Members({ data, canEdit, canSeePrivate, onChange, onToast, openId, setOpenId }: {
  data: ClubData; canEdit: boolean; canSeePrivate: boolean; onChange: (members: Member[], typing?: boolean) => void; onToast: (m: string) => void;
  openId: string | null; setOpenId: (id: string | null) => void;
}) {
  const [q, setQ] = useState("");
  const [group, setGroup] = useState<Group | "todos">("todos");
  const [form, setForm] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({});
  const list = data.members.filter((m) => (group === "todos" ? groupOf(m) !== "inactivo" : groupOf(m) === group)
    && (!q.trim() || [m.name, m.cc, m.phone, m.email, m.cargo].some((v) => norm(v ?? "").includes(norm(q)))));
  const profile = data.members.find((m) => m.id === openId) ?? null;

  function edit(m: Member) {
    setErrors({});
    setForm({ id: m.id, name: m.name, group: m.applicant ? "aspirante" : m.cargo ? "junta" : "socio", cargo: m.cargo ?? "", cc: m.cc ?? "", phone: m.phone ?? "", email: m.email ?? "", birthday: m.birthday ?? "", joined: m.joined });
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    const errs: typeof errors = {};
    if (form.name.trim().length < 2) errs.name = "Escribe el nombre";
    if (form.cc && !/^\d{5,12}$/.test(form.cc)) errs.cc = "Solo números (5 a 12)";
    if (form.phone && !/^\d{7,13}$/.test(form.phone.replace(/\D/g, ""))) errs.phone = "Teléfono no válido";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = "Correo no válido";
    if (form.group === "junta" && !form.cargo) errs.cargo = "Elige el cargo";
    if (!form.joined) errs.joined = "Elige la fecha de ingreso";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const fields: Partial<Member> = { name: form.name.trim(), applicant: form.group === "aspirante", cargo: form.group === "junta" ? form.cargo : undefined, cc: form.cc || undefined, phone: form.phone.replace(/\D/g, "") || undefined, email: form.email.trim().toLowerCase() || undefined, birthday: form.birthday || undefined, joined: form.joined };
    if (form.id) onChange(data.members.map((m) => m.id === form.id ? { ...m, ...fields } : m));
    else onChange([...data.members, { id: uid(), ...fields } as Member]);
    onToast(form.id ? "Ficha actualizada" : "Persona agregada");
    setForm(null);
  }
  const [bye, setBye] = useState<Member | null>(null);
  const setMember = (id: string, patch: Partial<Member>) => onChange(data.members.map((m) => m.id === id ? { ...m, ...patch } : m));
  const F = (k: keyof Draft) => ({ value: form?.[k] ?? "", onChange: (e: { target: { value: string } }) => form && setForm({ ...form, [k]: e.target.value }) });
  const err = (k: keyof Draft) => errors[k] && <small className="rx-field-err">{errors[k]}</small>;

  return <div className="rx-members">
    <div className="rx-head rx-head-row"><div><h1>Socios</h1></div>
      {canEdit && <button type="button" className="rx-btn rx-btn-sm" onClick={() => { setErrors({}); setForm(emptyDraft()); }}><Icon name="plus" />Agregar</button>}</div>
    <div className="rx-filters">
      <div className="rx-search"><Icon name="search" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={canSeePrivate ? "Buscar por nombre, cédula o teléfono" : "Buscar por nombre"} /></div>
      <div className="rx-seg">{([["todos", "Todos"], ["junta", "Junta"], ["socio", "Socios"], ["aspirante", "Aspirantes"], ["inactivo", "Inactivos"]] as const).map(([k, l]) => <button type="button" key={k} className={group === k ? "on" : ""} onClick={() => setGroup(k)}>{l}</button>)}</div>
    </div>
    {GROUPS.filter((g) => group === "todos" ? g.id !== "inactivo" : g.id === group).map((g) => { const people = list.filter((m) => groupOf(m) === g.id).sort((a, b) => g.id === "junta" ? rank(a.cargo) - rank(b.cargo) : a.name.localeCompare(b.name, "es")); return people.length ? <section key={g.id}>
      <h3 className="rx-grp-t">{g.label} <span>{people.length}</span></h3>
      {g.id === "junta" ? <div className="rx-pgrid rx-pgrid-people">{people.map((m, i) => { const lv = level(absenceRun(data.sessions, m.id)); const [first, ...last] = m.name.split(" "); const nick = m.nickname?.trim(); return <PCard key={m.id} onClick={() => setOpenId(m.id)} label={`${m.name}, ${m.cargo}`} tone={TONES[i % TONES.length]}
        media={<span className="rx-face"><b>{initials(m.name)}</b>{lv !== "active" && <em className={lv}>{levelLabel[lv]}</em>}</span>}
        title={nick || first} meta={m.cargo} sub={nick ? m.name : last.join(" ") || undefined} />; })}</div>
      : <div className="rx-card">{people.map((m) => { const lv = level(absenceRun(data.sessions, m.id)); return <button type="button" className="rx-row rx-person" key={m.id} onClick={() => setOpenId(m.id)}>
        <span className={`rx-av ${lv}`}>{initials(m.name)}</span>
        <span className="rx-grow">{alias(m)}<small>{[m.nickname ? m.name : null, m.cargo, m.applicant ? "Aspirante" : null, m.birthday ? `Cumple ${pretty(m.birthday, true)}` : null].filter(Boolean).join(" · ") || `Desde ${pretty(m.joined, true)}`}</small></span>
        {g.id !== "inactivo" && lv !== "active" && <span className={`rx-badge ${lv === "danger" ? "bad" : "warn"}`}>{levelLabel[lv]}</span>}
        {m.applicant && <span className="rx-badge warn">{(m.applicantMeetings ?? []).filter(Boolean).length}/5 reuniones</span>}
      </button>; })}</div>}
    </section> : null; })}
    {!list.length && <p className="rx-muted">No hay personas con ese filtro.</p>}

    {profile && <div className="rx-modal-bg" onMouseDown={(e) => e.target === e.currentTarget && setOpenId(null)}><section className="rx-modal" role="dialog" aria-modal="true" aria-labelledby="rx-prof-t">
      <header><strong id="rx-prof-t">{profile.applicant ? "Aspirante" : profile.cargo || "Socio"}</strong><button type="button" className="rx-tool" onClick={() => setOpenId(null)} aria-label="Cerrar"><Icon name="close" /></button></header>
      <div className="rx-prof-head"><span className={`rx-av big ${level(absenceRun(data.sessions, profile.id))}`}>{initials(profile.name)}</span><div><h2>{alias(profile)}</h2><p className="rx-muted">{profile.nickname ? `${profile.name} · ` : ""}Desde {pretty(profile.joined)}{profile.retired ? ` · Inactivo desde ${pretty(profile.retired, true)}` : ""}</p></div></div>
      <div className="rx-prof-data">
        {profile.birthday && <span><Icon name="cake" />{pretty(profile.birthday, true)}</span>}
        {canSeePrivate && profile.phone && <a href={`tel:${profile.phone}`}><Icon name="whatsapp" />{profile.phone}</a>}
        {canSeePrivate && profile.email && <a href={`mailto:${profile.email}`}><Icon name="link" />{profile.email}</a>}
        {canSeePrivate && profile.cc && <span><Icon name="idcard" />C.C. {profile.cc}</span>}
        {profile.rotaryId && <span><Icon name="shield" />ID Rotary {profile.rotaryId}</span>}
      </div>
      {profile.applicant && <section className="rx-route"><h3>Ruta del aspirante</h3>
        {([["Reuniones", "applicantMeetings", 5], ["Obras", "applicantWorks", 3]] as const).map(([label, field, total]) => <fieldset key={field}><legend>{label}</legend><div>
          {Array.from({ length: total }, (_, i) => <label key={i} className={profile[field]?.[i] ? "on" : ""}><input type="checkbox" disabled={!canEdit} checked={!!profile[field]?.[i]} onChange={(e) => { const v = [...(profile[field] ?? [])]; v[i] = e.target.checked; setMember(profile.id, { [field]: v }); }} /><Icon name="check" /><small>{i + 1}</small></label>)}
        </div></fieldset>)}
      </section>}
      <h3 className="rx-grp-t">Historial de asistencia</h3>
      <div className="rx-history">{[...data.sessions].filter((s) => s.date >= profile.joined && s.date <= today()).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 24).map((s) => { const mark = s.held ? (s.marks[profile.id] ?? "excused") : null; return <div key={s.date}>
        <span className={`rx-mark ${mark ?? "skip"}`}>{mark === "present" ? "P" : mark === "absent" ? "A" : mark === "excused" ? "E" : "—"}</span>
        <span>{pretty(s.date, true)}<small>{!s.held ? "No hubo reunión" : mark === "present" ? "Asistió" : mark === "absent" ? "No asistió" : "Excusa / no aplica"}</small></span>
      </div>; })}</div>
      {canEdit && <div className="rx-two">
        <button type="button" className="rx-btn rx-btn-alt" onClick={() => { edit(profile); setOpenId(null); }}><Icon name="edit" />Editar ficha</button>
        {profile.retired && <button type="button" className="rx-btn rx-btn-bad" onClick={() => setBye(profile)}><Icon name="trash" />Eliminar ficha</button>}
        <button type="button" className="rx-btn rx-btn-alt" onClick={() => { setMember(profile.id, { retired: profile.retired ? undefined : today() }); onToast(profile.retired ? "Persona reactivada" : "Persona marcada como inactiva"); setOpenId(null); }}>{profile.retired ? "Reactivar" : <><Icon name="trash" />Marcar inactivo</>}</button>
      </div>}
    </section></div>}

    {bye && <Modal small title="Eliminar ficha" onClose={() => setBye(null)}>
      <p>¿Eliminar la ficha de <b>{bye.name}</b>? Desaparece de Socios y de las listas de asistencia. Los pagos que ya registró se quedan en la caja.</p>
      <div className="rx-two"><button type="button" className="rx-btn rx-btn-alt" onClick={() => setBye(null)}>Cancelar</button>
        <button type="button" className="rx-btn rx-btn-bad" onClick={() => { const m = bye; setBye(null); setOpenId(null); onChange(data.members.filter((x) => x.id !== m.id)); onToast(`Ficha de ${m.name} eliminada`); }}><Icon name="trash" />Eliminar</button></div>
    </Modal>}
    {form && <div className="rx-modal-bg" onMouseDown={(e) => e.target === e.currentTarget && setForm(null)}><form className="rx-modal" role="dialog" aria-modal="true" aria-labelledby="rx-mf-t" onSubmit={submit} noValidate>
      <header><strong id="rx-mf-t">{form.id ? "Editar ficha" : "Agregar persona"}</strong><button type="button" className="rx-tool" onClick={() => setForm(null)} aria-label="Cerrar"><Icon name="close" /></button></header>
      <fieldset className="rx-fs"><legend><Icon name="meeting" />Datos personales</legend>
        <label className="rx-field"><span>Nombre completo</span><input {...F("name")} maxLength={80} autoFocus />{err("name")}</label>
        <div className="rx-form-2">
          <label className="rx-field"><span>Cédula</span><input inputMode="numeric" {...F("cc")} maxLength={12} />{err("cc")}</label>
          <label className="rx-field"><span>Cumpleaños</span><input type="date" {...F("birthday")} /></label>
        </div>
      </fieldset>
      <fieldset className="rx-fs"><legend><Icon name="whatsapp" />Contacto</legend>
        <div className="rx-form-2">
          <label className="rx-field"><span>Celular</span><input inputMode="tel" {...F("phone")} maxLength={16} placeholder="3001234567" />{err("phone")}</label>
          <label className="rx-field"><span>Correo</span><input type="email" {...F("email")} maxLength={254} />{err("email")}</label>
        </div>
      </fieldset>
      <fieldset className="rx-fs"><legend><Icon name="idcard" />Membresía en el club</legend>
        <div className="rx-seg">{([["junta", "Junta"], ["socio", "Socio"], ["aspirante", "Aspirante"]] as const).map(([k, l]) => <button type="button" key={k} className={form.group === k ? "on" : ""} onClick={() => setForm({ ...form, group: k })}>{l}</button>)}</div>
        <div className="rx-form-2">
          {form.group === "junta" && <label className="rx-field"><span>Cargo</span><select {...F("cargo")}><option value="">Elige el cargo</option>{[...new Set([...CARGOS, form.cargo].filter(Boolean))].map((c) => <option key={c}>{c}</option>)}</select>{err("cargo")}</label>}
          <label className="rx-field"><span>Fecha de ingreso</span><input type="date" {...F("joined")} />{err("joined")}</label>
        </div>
      </fieldset>
      <button className="rx-btn">{form.id ? "Guardar cambios" : "Agregar"}</button>
    </form></div>}
  </div>;
}
