"use client";

import { FormEvent, useEffect, useState } from "react";
import Image from "next/image";
import { FooterInstallButton } from "@/components/FooterInstallButton";
import { RotaryWheel } from "@/components/RotaryWheel";
import { Icon, type IconName } from "@/components/rotaract/Icon";
import { Bell } from "@/components/rotaract/Roles";
import { ShareButton } from "@/components/rotaract/Share";
import { initials } from "@/lib/rotaract/dates";
import type { Me } from "@/lib/rotaract/types";
import type { SyncState } from "@/lib/rotaract/useClub";

export type Section = "inicio" | "reuniones" | "tesoreria" | "socios" | "varios" | "roles";
export const SECTIONS: { id: Section; label: string; hint: string; icon: IconName; admin?: boolean }[] = [
  { id: "inicio", label: "Inicio", hint: "Resumen del club", icon: "home" },
  { id: "reuniones", label: "Reuniones", hint: "Calendario, asistencia y actas", icon: "meeting" },
  { id: "tesoreria", label: "Tesorería", hint: "Cuotas, pagos y caja", icon: "coins" },
  { id: "socios", label: "Socios", hint: "Junta, socios y aspirantes", icon: "idcard" },
  { id: "varios", label: "Varios", hint: "Invocación, diapositivas y redes", icon: "apps" },
  { id: "roles", label: "Roles", hint: "Cuentas y permisos", icon: "shield", admin: true },
];
const SYNC_LABEL: Record<SyncState, string> = { connecting: "Conectando…", saving: "Guardando…", saved: "Todo guardado", offline: "Sin conexión: se guardará al volver", error: "Reintentando guardar…" };

type Props = {
  section: Section; onSelect: (s: Section) => void; me: Me; pending: number; sync: SyncState;
  night: boolean; onTheme: () => void; onLogout: () => void; onRefreshMe: () => void; onToast: (m: string) => void;
  action: (b: Record<string, unknown>) => Promise<{ error?: string }>; children: React.ReactNode;
};

function PasswordModal({ onClose, action, onToast }: { onClose: () => void; action: Props["action"]; onToast: (m: string) => void }) {
  const [pw, setPw] = useState(""); const [pw2, setPw2] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true);
    const r = await action({ action: "password", password: pw, confirm: pw2 });
    setBusy(false);
    if (r.error) setError(r.error); else { onToast("Contraseña actualizada"); onClose(); }
  }
  return <div className="rx-modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><form className="rx-modal rx-modal-sm" role="dialog" aria-modal="true" aria-labelledby="rx-pw-t" onSubmit={submit}>
    <header><strong id="rx-pw-t">Cambiar contraseña</strong><button type="button" className="rx-tool" onClick={onClose} aria-label="Cerrar"><Icon name="close" /></button></header>
    <label className="rx-field"><span>Nueva contraseña</span><input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Mínimo 8 caracteres" maxLength={72} /></label>
    <label className="rx-field"><span>Confirmar contraseña</span><input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} maxLength={72} /></label>
    {pw2 && pw !== pw2 && <p className="rx-hint bad"><Icon name="close" />No coinciden</p>}
    {error && <p className="rx-error" role="alert">{error}</p>}
    <button className="rx-btn" disabled={busy || pw.length < 8 || pw !== pw2}>{busy ? "Guardando…" : "Guardar"}</button>
  </form></div>;
}

/** Menú lateral en PC, barra abajo en el celular (con la rueda al centro) y hoja «Más». */
export function Shell(p: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  useEffect(() => { const t = window.setTimeout(() => { try { setCollapsed(localStorage.getItem("tubio-rotaract-nav") === "1"); } catch { /* nada */ } }, 0); return () => window.clearTimeout(t); }, []);
  const collapse = () => { const v = !collapsed; setCollapsed(v); try { localStorage.setItem("tubio-rotaract-nav", v ? "1" : "0"); } catch { /* nada */ } };
  const visible = SECTIONS.filter((s) => !s.admin || p.me.isAdmin);
  const go = (s: Section) => { p.onSelect(s); setSheet(false); setMenu(false); };
  const role = p.me.isAdmin ? "Admin" : Object.values(p.me.perms).some(Boolean) ? "Editor" : "Lectura";

  const tools = <div className="rx-tools">
    <span className={`rx-sync ${p.sync}`} role="status" title={SYNC_LABEL[p.sync]} aria-label={SYNC_LABEL[p.sync]}><i /></span>
    <ShareButton onToast={p.onToast} />
    <span className="rx-only-desk"><FooterInstallButton appName="Rotaract Nuevo Medellín" className="rx-tool" /></span>
    <button type="button" className="rx-tool rx-only-desk" onClick={p.onTheme} aria-label={p.night ? "Activar modo día" : "Activar modo noche"} title={p.night ? "Modo día" : "Modo noche"}><Icon name={p.night ? "sun" : "moon"} /></button>
    {p.me.isAdmin && <Bell count={p.pending} onChange={p.onRefreshMe} onToast={p.onToast} />}
  </div>;

  const bottomBtn = (id: Section) => { const s = SECTIONS.find((x) => x.id === id)!; return <button type="button" className={p.section === id ? "on" : ""} aria-current={p.section === id ? "page" : undefined} onClick={() => go(id)}><Icon name={s.icon} />{s.label}</button>; };

  return <div className={`rx-app ${collapsed ? "collapsed" : ""}`} data-section={p.section}>
    <div className="rx-ambient" aria-hidden="true"><i /><i /><i /></div>
    <aside className="rx-side" aria-label="Secciones">
      <button type="button" className="rx-side-logo" onClick={() => window.location.reload()} aria-label="Actualizar Rotaract">
        <Image src="/images/clubs/rotaract-nuevo-medellin.png" alt="Rotaract Nuevo Medellín" width={150} height={52} priority />
        <span className="rx-side-wheel"><RotaryWheel decorative /></span>
      </button>
      <p className="rx-side-t">Secciones</p>
      <nav>{visible.map((s) => <button type="button" key={s.id} className={p.section === s.id ? "on" : ""} aria-current={p.section === s.id ? "page" : undefined} onClick={() => go(s.id)} title={collapsed ? s.label : undefined}>
        <span className="rx-ib"><Icon name={s.icon} /></span><span className="rx-tx"><strong>{s.label}</strong><small>{s.hint}</small></span></button>)}</nav>
      <div className="rx-side-foot">
        <button type="button" className="rx-ghost" onClick={collapse} aria-expanded={!collapsed}><Icon name="collapse" className={collapsed ? "flip" : ""} /><span className="rx-tx">Plegar menú</span></button>
        <div className="rx-chip-wrap">
          <button type="button" className="rx-chip" onClick={() => setMenu(!menu)} aria-expanded={menu}><span className="rx-av">{initials(p.me.name || p.me.email)}</span><span className="rx-tx">{p.me.name}<small>{role}</small></span></button>
          {menu && <><div className="rx-pop-bg" onClick={() => setMenu(false)} /><div className="rx-pop rx-pop-up">
            <button type="button" className="rx-menu-it" onClick={() => { setPwOpen(true); setMenu(false); }}><Icon name="key" />Cambiar contraseña</button>
            <button type="button" className="rx-menu-it" onClick={p.onLogout}><Icon name="logout" />Salir</button>
          </div></>}
        </div>
      </div>
    </aside>

    <div className="rx-main-wrap">
      <header className="rx-mtop">
        <button type="button" className="rx-mtop-logo" onClick={() => window.location.reload()} aria-label="Actualizar Rotaract"><Image src="/images/clubs/rotaract-nuevo-medellin.png" alt="Rotaract Nuevo Medellín" width={120} height={42} priority /></button>
        {tools}
      </header>
      <div className="rx-deskbar">{tools}</div>
      <main className="rx-main" data-section={p.section}><div className="rx-page" key={p.section}>{p.children}</div></main>
    </div>

    <nav className="rx-bottom" aria-label="Secciones">
      {bottomBtn("reuniones")}{bottomBtn("tesoreria")}
      <button type="button" className={`rx-wheel-btn ${p.section === "inicio" ? "on" : ""}`} aria-current={p.section === "inicio" ? "page" : undefined} onClick={() => go("inicio")}><span className="rx-wheel-face"><RotaryWheel decorative /></span>Inicio</button>
      {bottomBtn("socios")}
      <button type="button" className={["varios", "roles"].includes(p.section) ? "on" : ""} onClick={() => setSheet(true)} aria-expanded={sheet}><Icon name="more" />Más</button>
    </nav>

    {sheet && <div className="rx-sheet-bg" onMouseDown={(e) => e.target === e.currentTarget && setSheet(false)}><section className="rx-sheet" role="dialog" aria-modal="true" aria-label="Más opciones">
      <div className="rx-grab" />
      <div className="rx-sheet-me"><span className="rx-av">{initials(p.me.name || p.me.email)}</span><span>{p.me.name}<small>{p.me.email} · {role}</small></span></div>
      <button type="button" className="rx-sheet-it" onClick={() => go("varios")}><Icon name="apps" /><span>Varios<small>Invocación, diapositivas y redes</small></span></button>
      {p.me.isAdmin && <button type="button" className="rx-sheet-it" onClick={() => go("roles")}><Icon name="shield" /><span>Roles<small>Cuentas y permisos{p.pending ? ` · ${p.pending} por aprobar` : ""}</small></span></button>}
      <button type="button" className="rx-sheet-it" onClick={() => { p.onTheme(); setSheet(false); }}><Icon name={p.night ? "sun" : "moon"} /><span>Modo {p.night ? "día" : "noche"}</span></button>
      <div className="rx-sheet-it rx-sheet-install"><FooterInstallButton appName="Rotaract Nuevo Medellín" className="rx-tool" /><span>Instalar la app<small>Queda como ícono en tu celular</small></span></div>
      <button type="button" className="rx-sheet-it" onClick={() => { setPwOpen(true); setSheet(false); }}><Icon name="key" /><span>Cambiar contraseña</span></button>
      <button type="button" className="rx-sheet-it" onClick={p.onLogout}><Icon name="logout" /><span>Salir</span></button>
    </section></div>}
    {pwOpen && <PasswordModal onClose={() => setPwOpen(false)} action={p.action} onToast={p.onToast} />}
  </div>;
}
