"use client";

import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/rotaract/Icon";
import { NudgeList } from "@/components/rotaract/Nudges";
import { initials, pretty } from "@/lib/rotaract/dates";
import { Modal } from "@/components/rotaract/ui";
import { CARGO_PERMS, CARGOS_ELEGIBLES, DEV, MODULES, SIN_CARGO, type Me, type Perms, type Nudge } from "@/lib/rotaract/types";

type Ficha = { id: string; name: string; owner: string | null };
type User = Me & { createdAt?: string; memberName?: string | null };
const full = (u: User) => [u.name, u.lastName].filter(Boolean).join(" ") || u.email;

function useUsers(onChange: () => void, onToast: (m: string) => void) {
  const [users, setUsers] = useState<User[] | null>(null);
  const [members, setMembers] = useState<Ficha[]>([]);
  const load = useCallback(async () => {
    try { const r = await fetch("/api/rotaract/users", { cache: "no-store", credentials: "same-origin" }); if (!r.ok) throw new Error(); const j = await r.json(); setUsers(j.users); setMembers(j.members ?? []); }
    catch { onToast("No fue posible cargar los usuarios"); }
  }, [onToast]);
  const act = useCallback(async (body: Record<string, unknown>) => {
    const r = await fetch("/api/rotaract/users", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { onToast(j.error ?? "No se pudo hacer el cambio"); return null; }
    await load(); onChange();
    return j as { password?: string };
  }, [load, onChange, onToast]);
  return { users, members, load, act };
}

const age = (d?: string) => { if (!d) return ""; const h = Math.round((Date.now() - new Date(d).getTime()) / 3_600_000); return h < 1 ? "hace un momento" : h < 24 ? `hace ${h} h` : `hace ${Math.round(h / 24)} d`; };

function Requests({ list, act, onToast }: { list: User[]; act: (b: Record<string, unknown>) => Promise<unknown>; onToast: (m: string) => void }) {
  return <>{list.map((u) => <div className="rx-req" key={u.id}>
    <span className="rx-av">{initials(u.name || u.email)}</span>
    <span className="rx-req-tx">{u.name ? full(u) : "Sin nombre aún"}<small>{u.cargo ? `${u.cargo} · ` : ""}{u.email} · {age(u.createdAt)}</small>{u.memberName && <small className="rx-req-claim">Dice ser <b>{u.memberName}</b> de la lista del club</small>}{u.birthday && <small>Cumpleaños: {pretty(u.birthday, true)}</small>}</span>
    <button type="button" className="rx-mini no" onClick={async () => { if (await act({ action: "reject", userId: u.id })) onToast(`Solicitud de ${u.name || u.email} rechazada`); }}>Rechazar</button>
    <button type="button" className="rx-mini ok" onClick={async () => { if (await act({ action: "approve", userId: u.id })) onToast(`${u.name || u.email} ya puede entrar`); }}>Aprobar</button>
  </div>)}</>;
}

/** Campanita: los detalles que te mandan (abrazos, amenazas…) y, si eres admin, las solicitudes de ingreso. */
export function Bell({ admin, count, inbox, unseen, onSeen, onChange, onToast }: { admin: boolean; count: number; inbox: Nudge[]; unseen: number; onSeen: () => void; onChange: () => void; onToast: (m: string) => void }) {
  const [open, setOpen] = useState(false);
  const { users, load, act } = useUsers(onChange, onToast);
  useEffect(() => { if (!open || !admin) return; const t = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(t); }, [open, admin, load, count]);
  const pending = (users ?? []).filter((u) => u.status === "pendiente");
  const badge = (admin ? count : 0) + unseen;
  return <div className="rx-bell-wrap">
    <button type="button" className="rx-tool" onClick={() => { if (!open) onSeen(); setOpen(!open); }} aria-expanded={open} aria-label={`Notificaciones: ${badge}`} title="Notificaciones">
      <Icon name="bell" />{badge > 0 && <i className="rx-badge-count">{badge}</i>}
    </button>
    {open && <>
      <div className="rx-pop-bg" onClick={() => setOpen(false)} />
      <div className="rx-pop" role="dialog" aria-label="Notificaciones">
        <h4>Para ti</h4>
        <NudgeList list={inbox} />
        {admin && <>
          <h4 className="rx-pop-sep">Solicitudes de ingreso</h4>
          <p>{users === null ? "Cargando…" : pending.length ? "Personas que crearon su cuenta y esperan tu aprobación." : "No hay solicitudes pendientes."}</p>
          <Requests list={pending} act={act} onToast={onToast} />
        </>}
      </div>
    </>}
  </div>;
}

/** Módulo Roles: aprobar cuentas, permisos por módulo, nombrar admins y contraseñas temporales. */
export function Roles({ me, onChange, onToast }: { me: Me; onChange: () => void; onToast: (m: string) => void }) {
  const { users, members, load, act } = useUsers(onChange, onToast);
  const [q, setQ] = useState("");
  const [temp, setTemp] = useState<{ name: string; password: string } | null>(null);
  const [bye, setBye] = useState<User | null>(null);
  useEffect(() => { const t = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(t); }, [load]);
  if (!users) return <p className="rx-muted">Cargando usuarios…</p>;
  const match = (u: User) => `${u.name ?? ""} ${u.email}`.toLowerCase().includes(q.trim().toLowerCase());
  const pending = users.filter((u) => u.status === "pendiente");
  const rest = users.filter((u) => u.status !== "pendiente" && match(u));

  function toggle(u: User, mod: keyof Perms | "admin") {
    if (mod === "admin") {
      if (u.id === me.id) return onToast("No puedes quitarte tu propio admin");
      void act({ action: "perms", userId: u.id, perms: u.perms, isAdmin: !u.isAdmin }).then((r) => r && onToast(!u.isAdmin ? `${u.name || u.email} ahora es admin` : `${u.name || u.email} ya no es admin`));
      return;
    }
    if (u.isAdmin) return onToast("Un admin ya puede editar todo");
    if (u.cargo && CARGO_PERMS[u.cargo]?.includes(mod)) return onToast(`Viene con el cargo ${u.cargo}`);
    void act({ action: "perms", userId: u.id, perms: { ...u.perms, [mod]: !u.perms[mod] }, isAdmin: false });
  }

  return <div className="rx-roles">
    <div className="rx-head"><h1>Roles</h1></div>
    {pending.length > 0 && <><h3 className="rx-grp-t">Solicitudes de ingreso ({pending.length})</h3><div className="rx-card"><Requests list={pending} act={act} onToast={onToast} /></div></>}
    <div className="rx-search"><Icon name="search" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre o correo" /></div>
    <div className="rx-card">{rest.map((u) => { const dev = u.cargo === DEV; const locked = dev && u.id !== me.id; return <div className={`rx-user ${u.status === "inactivo" ? "off" : ""}`} key={u.id}>
      <div className="rx-user-id"><span className="rx-av">{initials(u.name || u.email)}</span><span>{full(u)}{u.nickname && <em className="rx-nick"> «{u.nickname}»</em>}<small>{u.id === me.id ? "Tú · " : ""}{u.email}{u.status === "inactivo" ? " · Desactivada" : ""}</small></span>
        {dev ? <span className="rx-badge dev">Desarrollador</span> : <select className="rx-cargo-sel" value={u.cargo ?? SIN_CARGO} aria-label={`Cargo de ${u.name || u.email}`} onChange={(e) => void act({ action: "cargo", userId: u.id, cargo: e.target.value }).then((r) => r && onToast(`${u.name || u.email}: ${e.target.value}`))}>
          {CARGOS_ELEGIBLES.map((c) => <option key={c}>{c}</option>)}</select>}
      </div>
      {!locked && <label className="rx-ficha-sel"><span><Icon name="idcard" />Ficha en Socios</span>
        <select value={u.memberId ?? ""} onChange={(e) => e.target.value && void act({ action: "link", userId: u.id, memberId: e.target.value }).then((r) => r && onToast(`${full(u)} quedó unida a su ficha`))}>
          {!u.memberId && <option value="">Sin ficha: elige su registro</option>}
          {u.memberId && !members.some((m) => m.id === u.memberId) && <option value={u.memberId}>{u.memberName ?? "Ficha retirada"}</option>}
          {members.filter((m) => !m.owner || m.owner === u.id).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>{!u.linkChecked && <em>Aún no ha confirmado cuál es</em>}</label>}
      {!locked && <div className="rx-chips">
        {MODULES.map((m) => { const byCargo = !!(u.cargo && CARGO_PERMS[u.cargo]?.includes(m.id)); const on = u.isAdmin || !!u.perms[m.id] || byCargo; return <button type="button" key={m.id} className={`${on ? "on" : ""} ${byCargo && !u.isAdmin ? "cargo" : ""}`} onClick={() => toggle(u, m.id)} aria-pressed={on} title={byCargo ? "Viene con el cargo" : undefined}>{m.label}</button>; })}
        <button type="button" className={`adm ${u.isAdmin ? "on" : ""}`} onClick={() => toggle(u, "admin")} aria-pressed={u.isAdmin}>Admin</button>
      </div>}
      {u.id !== me.id && !locked && <div className="rx-user-actions">
        <button type="button" className="rx-mini no" onClick={async () => { const r = await act({ action: "resetPassword", userId: u.id }); if (r?.password) setTemp({ name: u.name || u.email, password: r.password }); }}><Icon name="key" />Contraseña temporal</button>
        <button type="button" className="rx-mini no" onClick={() => void act({ action: "status", userId: u.id, status: u.status === "inactivo" ? "activo" : "inactivo" })}>{u.status === "inactivo" ? "Reactivar" : "Desactivar"}</button>
        <button type="button" className="rx-mini bad" onClick={() => setBye(u)}><Icon name="trash" />Eliminar</button>
      </div>}
    </div>; })}{!rest.length && <p className="rx-muted">No hay usuarios con ese nombre.</p>}</div>
    <p className="rx-note">Toca un módulo para dar o quitar el permiso de editar. Tesorería viene con el cargo de tesorero/a, y Actas y Reuniones con el de secretario/a. Todos los usuarios activos pueden ver. Siempre queda al menos un admin y nadie puede quitarse el suyo.</p>
    {bye && <Modal small title="Eliminar cuenta" onClose={() => setBye(null)}>
      <p className="rx-muted">Se borra la cuenta de <b>{full(bye)}</b> ({bye.email}). Ya no podrá entrar. Su ficha en Socios, su asistencia y sus pagos se conservan. No se puede deshacer.</p>
      <div className="rx-two"><button type="button" className="rx-btn rx-btn-alt" onClick={() => setBye(null)}>Cancelar</button>
        <button type="button" className="rx-btn rx-btn-bad" onClick={async () => { const u = bye; setBye(null); if (await act({ action: "delete", userId: u.id })) onToast(`Cuenta de ${full(u)} eliminada`); }}><Icon name="trash" />Eliminar</button></div>
    </Modal>}
    {temp && <div className="rx-modal-bg" onMouseDown={(e) => e.target === e.currentTarget && setTemp(null)}><section className="rx-modal rx-modal-sm" role="dialog" aria-modal="true" aria-labelledby="rx-temp-t">
      <header><strong id="rx-temp-t">Contraseña temporal</strong><button type="button" className="rx-tool" onClick={() => setTemp(null)} aria-label="Cerrar"><Icon name="close" /></button></header>
      <p className="rx-muted">Envíasela a {temp.name}. Al entrar, la app le pedirá crear una propia. No se volverá a mostrar.</p>
      <code className="rx-temp">{temp.password}</code>
      <button type="button" className="rx-btn" onClick={async () => { try { await navigator.clipboard.writeText(temp.password); onToast("Contraseña copiada"); } catch { onToast("No se pudo copiar"); } }}><Icon name="copy" />Copiar</button>
    </section></div>}
  </div>;
}
