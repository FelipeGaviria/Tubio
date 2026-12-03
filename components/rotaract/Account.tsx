"use client";

import { FormEvent, useEffect, useState } from "react";
import { Icon } from "@/components/rotaract/Icon";
import { Fold, Modal } from "@/components/rotaract/ui";
import { CARGOS_ELEGIBLES, CARGOS_REPETIBLES, cargoPeriod, DEV, SIN_CARGO, type Me } from "@/lib/rotaract/types";

type Action = (b: Record<string, unknown>) => Promise<{ error?: string }>;
const years = (b: string | null) => { if (!b) return null; const d = new Date(`${b}T12:00:00`), n = new Date(); return n.getFullYear() - d.getFullYear() - (n < new Date(n.getFullYear(), d.getMonth(), d.getDate()) ? 1 : 0); };

/** Editar usuario: nombre, apellido, apodo, cargo, datos opcionales (ID de Rotary, teléfono) y contraseña. */
export function EditUser({ me, action, onClose, onToast, onSaved }: { me: Me; action: Action; onClose: () => void; onToast: (m: string) => void; onSaved: () => void }) {
  const dev = me.cargo === DEV;
  const [f, setF] = useState({ name: me.name ?? "", lastName: me.lastName ?? "", nickname: me.nickname ?? "", birthday: me.birthday ?? "", phone: me.phone ?? "", rotaryId: me.rotaryId ?? "", cargo: me.cargo ?? SIN_CARGO });
  const [taken, setTaken] = useState<string[]>([]);
  const [pw, setPw] = useState(""); const [pw2, setPw2] = useState("");
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  useEffect(() => {
    if (dev) return;
    let alive = true;
    fetch("/api/rotaract/auth?cargos=1", { cache: "no-store", credentials: "same-origin" }).then((r) => r.json()).then((j) => { if (alive && Array.isArray(j.taken)) setTaken(j.taken); }).catch(() => { /* sin lista: el servidor valida igual */ });
    return () => { alive = false; };
  }, [dev]);
  const age = years(f.birthday);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (pw && (pw.length < 8 || pw !== pw2)) return setError(pw.length < 8 ? "La contraseña nueva necesita mínimo 8 caracteres" : "Las contraseñas no coinciden");
    setBusy(true); setError("");
    const r = await action({ action: "edit", ...f, ...(dev ? { cargo: undefined } : {}) });
    const r2 = !r.error && pw ? await action({ action: "password", password: pw, confirm: pw2 }) : {};
    setBusy(false);
    if (r.error || r2.error) return setError(r.error ?? r2.error ?? "");
    onToast("Tus datos quedaron guardados"); onSaved(); onClose();
  }

  return <Modal title="Editar usuario" onClose={onClose} as="form" onSubmit={save}>
    <div className="rx-edit-who">
      <span className="rx-av rx-av-lg">{(f.nickname || f.name || "?").slice(0, 1).toUpperCase()}</span>
      <span>{f.nickname || [f.name, f.lastName].filter(Boolean).join(" ") || me.email}<small>{me.email}{age !== null && age >= 0 ? ` · ${age} años` : ""}</small></span>
    </div>
    <div className="rx-form-2">
      <label className="rx-field"><span>Nombre</span><input value={f.name} onChange={set("name")} maxLength={60} autoComplete="given-name" required /></label>
      <label className="rx-field"><span>Apellido</span><input value={f.lastName} onChange={set("lastName")} maxLength={60} autoComplete="family-name" placeholder="Opcional" /></label>
    </div>
    <label className="rx-field"><span>Apodo <em>si lo pones, así te verán en la app</em></span><input value={f.nickname} onChange={set("nickname")} maxLength={30} placeholder="Opcional" /></label>
    <div className="rx-form-2">
      <label className="rx-field"><span>Cumpleaños</span><input type="date" value={f.birthday} onChange={set("birthday")} min="1920-01-01" max={new Date().toISOString().slice(0, 10)} required /></label>
      {dev ? <label className="rx-field"><span>Cargo</span><input value="Desarrollador" disabled /></label>
        : <label className="rx-field"><span>Cargo {cargoPeriod().replace("-", "–")}</span><select value={f.cargo} onChange={set("cargo")}>
          {CARGOS_ELEGIBLES.map((c) => { const busyC = c !== me.cargo && !CARGOS_REPETIBLES.has(c) && taken.includes(c); return <option key={c} value={c} disabled={busyC}>{c}{busyC ? " · ocupado" : ""}</option>; })}
        </select></label>}
    </div>
    <Fold icon="idcard" title="Datos para más adelante" aside={[f.rotaryId, f.phone].filter(Boolean).length ? "Completos" : "Opcional"} className="rx-fold-flat">
      <label className="rx-field"><span>ID de Rotary <em>solo socios activos</em></span><input value={f.rotaryId} onChange={set("rotaryId")} maxLength={30} inputMode="numeric" placeholder="Ej. 12345678" /></label>
      <label className="rx-field"><span>Celular <em>para cobros y avisos por WhatsApp</em></span><input value={f.phone} onChange={set("phone")} maxLength={20} inputMode="tel" autoComplete="tel" placeholder="300 000 0000" /></label>
    </Fold>
    <Fold icon="key" title="Cambiar contraseña" aside={pw ? "Nueva" : "Opcional"} className="rx-fold-flat">
      <label className="rx-field"><span>Nueva contraseña</span><input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Mínimo 8 caracteres" maxLength={72} /></label>
      <label className="rx-field"><span>Confirmar</span><input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} maxLength={72} /></label>
      {pw2 && pw !== pw2 && <p className="rx-hint bad"><Icon name="close" />No coinciden</p>}
    </Fold>
    {error && <p className="rx-error" role="alert">{error}</p>}
    <button className="rx-btn" disabled={busy || f.name.trim().length < 2 || !f.birthday}>{busy ? "Guardando…" : "Guardar cambios"}</button>
  </Modal>;
}

/** Ver mi perfil: los datos de la cuenta y de la ficha, sin entrar a editar. El lápiz abre «Editar usuario». */
export function Profile({ me, onEdit, onClose }: { me: Me; onEdit: () => void; onClose: () => void }) {
  const full = [me.name, me.lastName].filter(Boolean).join(" ") || me.email;
  const shown = me.nickname || full;
  const age = years(me.birthday);
  const bday = me.birthday ? new Date(`${me.birthday}T12:00:00`).toLocaleDateString("es-CO", { day: "numeric", month: "long" }) : null;
  const ini = shown.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const rows: [string, string | null][] = [
    ["Nombre completo", full],
    ["Apodo", me.nickname],
    ["Cumpleaños", bday ? `${bday}${age !== null ? ` · ${age} años` : ""}` : null],
    ["Correo", me.email],
    ["Celular", me.phone],
    ["ID de Rotary", me.rotaryId],
  ];
  return <Modal title="Mi perfil" onClose={onClose} small>
    <div className="rx-profile-hero">
      <span className="rx-profile-av">{ini}</span>
      <span className="rx-profile-id"><strong>{shown}</strong><small>{[me.cargo && me.cargo !== SIN_CARGO ? me.cargo : "Socio/a", me.isAdmin && me.cargo !== DEV ? "Admin" : null].filter(Boolean).join(" · ")}</small></span>
      <button type="button" className="rx-profile-edit" onClick={onEdit} aria-label="Editar usuario" title="Editar usuario"><Icon name="edit" /></button>
    </div>
    <dl className="rx-profile-list">
      {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd className={v ? "" : "rx-faint"}>{v || "Sin llenar"}</dd></div>)}
    </dl>
  </Modal>;
}
