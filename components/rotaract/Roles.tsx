"use client";

import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/rotaract/Icon";
import { initials, pretty } from "@/lib/rotaract/dates";
import { CARGO_PERMS, CARGOS_ELEGIBLES, DEV, MODULES, type Me, type Perms } from "@/lib/rotaract/types";

type User = Me & { createdAt?: string };

function useUsers(onChange: () => void, onToast: (m: string) => void) {
  const [users, setUsers] = useState<User[] | null>(null);
  const load = useCallback(async () => {
    try { const r = await fetch("/api/rotaract/users", { cache: "no-store", credentials: "same-origin" }); if (!r.ok) throw new Error(); setUsers((await r.json()).users); }
    catch { onToast("No fue posible cargar los usuarios"); }
  }, [onToast]);
  const act = useCallback(async (body: Record<string, unknown>) => {
    const r = await fetch("/api/rotaract/users", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { onToast(j.error ?? "No se pudo hacer el cambio"); return null; }
    await load(); onChange();
    return j as { password?: string };
  }, [load, onChange, onToast]);
  return { users, load, act };
}

const age = (d?: string) => { if (!d) return ""; const h = Math.round((Date.now() - new Date(d).getTime()) / 3_600_000); return h < 1 ? "hace un momento" : h < 24 ? `hace ${h} h` : `hace ${Math.round(h / 24)} d`; };

function Requests({ list, act, onToast }: { list: User[]; act: (b: Record<string, unknown>) => Promise<unknown>; onToast: (m: string) => void }) {
  return <>{list.map((u) => <div className="rx-req" key={u.id}>
    <span className="rx-av">{initials(u.name || u.email)}</span>
    <span className="rx-req-tx">{u.name || "Sin nombre aún"}<small>{u.cargo ? `${u.cargo} · ` : ""}{u.email} · {age(u.createdAt)}</small>{u.birthday && <small>Cumpleaños: {pretty(u.birthday, true)}</small>}</span>
    <button type="button" className="rx-mini no" onClick={async () => { if (await act({ action: "reject", userId: u.id })) onToast(`Solicitud de ${u.name || u.email} rechazada`); }}>Rechazar</button>
    <button type="button" className="rx-mini ok" onClick={async () => { if (await act({ action: "approve", userId: u.id })) onToast(`${u.name || u.email} ya puede entrar`); }}>Aprobar</button>
  </div>)}</>;
}

/** Campanita del admin: cuántas solicitudes de ingreso esperan y aprobarlas ahí mismo. */
export function Bell({ count, onChange, onToast }: { count: number; onChange: () => void; onToast: (m: string) => void }) {
  const [open, setOpen] = useState(false);
  const { users, load, act } = useUsers(onChange, onToast);
  useEffect(() => { if (!open) return; const t = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(t); }, [open, load, count]);
  const pending = (users ?? []).filter((u) => u.status === "pendiente");
  return <div className="rx-bell-wrap">
    <button type="button" className="rx-tool" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`Solicitudes de ingreso: ${count}`} title="Solicitudes de ingreso">
      <Icon name="bell" />{count > 0 && <i className="rx-badge-count">{count}</i>}
    </button>
    {open && <>
      <div className="rx-pop-bg" onClick={() => setOpen(false)} />
      <div className="rx-pop" role="dialog" aria-label="Solicitudes de ingreso">
        <h4>Solicitudes de ingreso</h4>
        <p>{users === null ? "Cargando…" : pending.length ? "Personas que crearon su cuenta y esperan tu aprobación." : "No hay solicitudes pendientes."}</p>
        <Requests list={pending} act={act} onToast={onToast} />
      </div>
    </>}
  </div>;
}

/** Módulo Roles: aprobar cuentas, permisos por módulo, nombrar admins y contraseñas temporales. */
export function Roles({ me, onChange, onToast }: { me: Me; onChange: () => void; onToast: (m: string) => void }) {
  const { users, load, act } = useUsers(onChange, onToast);
  const [q, setQ] = useState("");
  const [temp, setTemp] = useState<{ name: string; password: string } | null>(null);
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
    <div className="rx-head"><h1>Roles</h1><p>Aprueba cuentas y define qué puede editar cada persona.</p></div>
    {pending.length > 0 && <><h3 className="rx-grp-t">Solicitudes de ingreso ({pending.length})</h3><div className="rx-card"><Requests list={pending} act={act} onToast={onToast} /></div></>}
    <div className="rx-search"><Icon name="search" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre o correo" /></div>
    <div className="rx-card">{rest.map((u) => { const dev = u.cargo === DEV; const locked = dev && u.id !== me.id; return <div className={`rx-user ${u.status === "inactivo" ? "off" : ""}`} key={u.id}>
      <div className="rx-user-id"><span className="rx-av">{initials(u.name || u.email)}</span><span>{u.name || u.email}<small>{u.id === me.id ? "Tú · " : ""}{u.email}{u.status === "inactivo" ? " · Desactivada" : ""}</small></span>
        {dev ? <span className="rx-badge dev">Desarrollador</span> : <select className="rx-cargo-sel" value={u.cargo ?? ""} aria-label={`Cargo de ${u.name || u.email}`} onChange={(e) => void act({ action: "cargo", userId: u.id, cargo: e.target.value }).then((r) => r && onToast(`${u.name || u.email}: ${e.target.value}`))}>
          {!u.cargo && <option value="">Sin cargo</option>}{CARGOS_ELEGIBLES.map((c) => <option key={c}>{c}</option>)}</select>}
      </div>
      {!locked && <div className="rx-chips">
        {MODULES.map((m) => { const byCargo = !!(u.cargo && CARGO_PERMS[u.cargo]?.includes(m.id)); const on = u.isAdmin || !!u.perms[m.id] || byCargo; return <button type="button" key={m.id} className={`${on ? "on" : ""} ${byCargo && !u.isAdmin ? "cargo" : ""}`} onClick={() => toggle(u, m.id)} aria-pressed={on} title={byCargo ? "Viene con el cargo" : undefined}>{m.label}</button>; })}
        <button type="button" className={`adm ${u.isAdmin ? "on" : ""}`} onClick={() => toggle(u, "admin")} aria-pressed={u.isAdmin}>Admin</button>
      </div>}
      {u.id !== me.id && !locked && <div className="rx-user-actions">
        <button type="button" className="rx-mini no" onClick={async () => { const r = await act({ action: "resetPassword", userId: u.id }); if (r?.password) setTemp({ name: u.name || u.email, password: r.password }); }}><Icon name="key" />Contraseña temporal</button>
        <button type="button" className="rx-mini no" onClick={() => void act({ action: "status", userId: u.id, status: u.status === "inactivo" ? "activo" : "inactivo" })}>{u.status === "inactivo" ? "Reactivar" : "Desactivar"}</button>
      </div>}
    </div>; })}{!rest.length && <p className="rx-muted">No hay usuarios con ese nombre.</p>}</div>
    <p className="rx-note">Toca un módulo para dar o quitar el permiso de editar. Tesorería viene con el cargo de tesorero/a, y Actas y Reuniones con el de secretario/a. Todos los usuarios activos pueden ver. Siempre queda al menos un admin y nadie puede quitarse el suyo.</p>
    {temp && <div className="rx-modal-bg" onMouseDown={(e) => e.target === e.currentTarget && setTemp(null)}><section className="rx-modal rx-modal-sm" role="dialog" aria-modal="true" aria-labelledby="rx-temp-t">
      <header><strong id="rx-temp-t">Contraseña temporal</strong><button type="button" className="rx-tool" onClick={() => setTemp(null)} aria-label="Cerrar"><Icon name="close" /></button></header>
      <p className="rx-muted">Envíasela a {temp.name}. Al entrar, la app le pedirá crear una propia. No se volverá a mostrar.</p>
      <code className="rx-temp">{temp.password}</code>
      <button type="button" className="rx-btn" onClick={async () => { try { await navigator.clipboard.writeText(temp.password); onToast("Contraseña copiada"); } catch { onToast("No se pudo copiar"); } }}><Icon name="copy" />Copiar</button>
    </section></div>}
  </div>;
}
