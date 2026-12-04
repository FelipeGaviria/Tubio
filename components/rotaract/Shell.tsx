"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { FooterInstallButton } from "@/components/FooterInstallButton";
import { RotaryWheel } from "@/components/RotaryWheel";
import { EditUser, Profile } from "@/components/rotaract/Account";
import { Icon, type IconName } from "@/components/rotaract/Icon";
import { Bell } from "@/components/rotaract/Roles";
import { ShareButton } from "@/components/rotaract/Share";
import { useBlob, useEscape } from "@/components/rotaract/ui";
import { initials } from "@/lib/rotaract/dates";
import { DEV, SIN_CARGO, type Me, type Nudge } from "@/lib/rotaract/types";
import type { SyncState } from "@/lib/rotaract/useClub";

export type Section = "inicio" | "calendario" | "actas" | "tesoreria" | "socios" | "varios" | "roles";
type Item = { id: Section; label: string; hint: string; icon: IconName; admin?: boolean; more?: boolean };
export const SECTIONS: Item[] = [
  { id: "inicio", label: "Inicio", hint: "El club hoy", icon: "home" },
  { id: "calendario", label: "Calendario", hint: "Reuniones, eventos, obras y cumpleaños", icon: "calendar" },
  { id: "actas", label: "Actas", hint: "Asistencia y acta de cada reunión", icon: "pen" },
  { id: "tesoreria", label: "Tesorería", hint: "Cuotas, caja y ventas", icon: "coins" },
  { id: "socios", label: "Socios", hint: "Junta, socios y aspirantes", icon: "idcard", more: true },
  { id: "varios", label: "Varios", hint: "Invocación, diapositivas y redes", icon: "apps", more: true },
  { id: "roles", label: "Roles", hint: "Cuentas y permisos", icon: "shield", admin: true, more: true },
];
/** El botón de tema muestra el modo al que se pasa: día → noche → navidad → día. */
const NEXT_MODE: Record<Props["mode"], { label: string; icon: IconName }> = { day: { label: "Modo noche", icon: "moon" }, night: { label: "Modo navideño", icon: "tree" }, xmas: { label: "Modo día", icon: "sun" }, spooky: { label: "Modo día", icon: "sun" } };
/** Modo tétrico (secreto): íconos de espanto. */
const SPOOKY_IC: Partial<Record<Section | "mas", IconName>> = { actas: "skull", socios: "ghost", varios: "skull", mas: "ghost" };
const secIcon = (mode: Props["mode"], id: Section | "mas", base: IconName) => (mode === "xmas" ? XMAS_IC[id] : mode === "spooky" ? SPOOKY_IC[id] : undefined) ?? base;
/** En modo navideño los íconos de las secciones se vuelven navideños. */
const XMAS_IC: Partial<Record<Section | "mas", IconName>> = { calendario: "gift", actas: "candy", tesoreria: "jbell", socios: "snow", varios: "tree", roles: "xstar", mas: "snow" };
const SYNC_LABEL: Record<SyncState, string> = { connecting: "Conectando…", saving: "Guardando…", saved: "Todo guardado", offline: "Sin conexión: se guardará al volver", error: "Reintentando guardar…" };

/** Botón de tema. Secreto: en modo día, dejar presionada la luna 5 segundos activa el modo tétrico. */
function ThemeButton({ mode, onTheme, onSpooky }: { mode: Props["mode"]; onTheme: () => void; onSpooky: () => void }) {
  const hold = useRef<number[]>([]);
  const fired = useRef(false);
  const [shake, setShake] = useState(0); // 0 nada, 1 tiembla, 2 tiembla más
  const stop = () => { hold.current.forEach(clearTimeout); hold.current = []; setShake(0); };
  const start = () => {
    stop(); fired.current = false;
    if (mode !== "day") return;
    hold.current = [window.setTimeout(() => setShake(1), 1800), window.setTimeout(() => setShake(2), 3600),
      window.setTimeout(() => { fired.current = true; setShake(0); onSpooky(); }, 5000)];
  };
  return <button type="button" className={`rx-tool rx-theme-btn ${shake ? `rx-hold${shake}` : ""}`} aria-label={`Activar ${NEXT_MODE[mode].label.toLowerCase()}`} title={NEXT_MODE[mode].label}
    onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()}
    onClick={() => { if (fired.current) { fired.current = false; return; } onTheme(); }}><Icon name={NEXT_MODE[mode].icon} /></button>;
}

type Props = {
  section: Section; onSelect: (s: Section) => void; me: Me; pending: number; sync: SyncState;
  mode: "day" | "night" | "xmas" | "spooky"; onTheme: () => void; onSpooky: () => void; music: null | "on" | "muted"; onMute: () => void; inbox: Nudge[]; unseen: number; onSeen: () => void; onLogout: () => void; onRefreshMe: () => void; onToast: (m: string) => void;
  action: (b: Record<string, unknown>) => Promise<{ error?: string }>; children: React.ReactNode;
};

/** Lo que se ve de una persona: su apodo o su nombre completo. Los permisos solo se nombran para admins. */
const shownName = (me: Me) => me.nickname || [me.name, me.lastName].filter(Boolean).join(" ") || me.email;
const subLine = (me: Me) => [me.isAdmin && me.cargo !== DEV ? "Admin" : null, me.cargo && me.cargo !== SIN_CARGO ? me.cargo : null].filter(Boolean).join(" · ") || "Rotaract";

/**
 * Menú lateral tipo ChatGPT en el celular: sale por la derecha deslizando a la izquierda (o con «Más»),
 * sigue al dedo y lo de atrás queda visible pero desenfocado.
 */
function useDrawer(appRef: React.RefObject<HTMLDivElement | null>) {
  const [open, setOpen] = useState(false);
  const openRef = useRef(false);
  const set = useCallback((v: boolean) => {
    openRef.current = v; setOpen(v);
    const el = appRef.current; if (!el) return;
    el.classList.remove("rx-dragging"); el.style.setProperty("--p", v ? "1" : "0");
    el.classList.toggle("rx-drawer-on", v);
  }, [appRef]);
  useEffect(() => {
    const el = appRef.current; if (!el) return;
    let x0 = 0, y0 = 0, mode: "" | "drag" | "skip" = "", p = 0;
    const W = () => Math.min(window.innerWidth * 0.84, 340);
    const SKIP = "input, textarea, select, .rx-modal-bg, .rx-sheet-bg, .rx-seg-scroll, .rx-chips-row, .interactive-rotary-wheel, .rx-cal, .rx-hscroll";
    const start = (e: TouchEvent) => {
      if (window.innerWidth > 900 || e.touches.length !== 1) { mode = "skip"; return; }
      const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; mode = "";
      if ((e.target as Element).closest(SKIP) && !openRef.current) mode = "skip";
    };
    const move = (e: TouchEvent) => {
      if (mode === "skip") return;
      const t = e.touches[0], dx = t.clientX - x0, dy = t.clientY - y0;
      if (!mode) {
        if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return;
        // Solo arrastres horizontales: abrir hacia la izquierda, cerrar hacia la derecha.
        if (Math.abs(dx) < Math.abs(dy) * 1.4 || (openRef.current ? dx < 0 : dx > 0)) { mode = "skip"; return; }
        mode = "drag"; el.classList.add("rx-dragging", "rx-drawer-on");
      }
      // El arrastre es del menú: que el navegador no lo tome como «atrás» ni desplace la página.
      if (e.cancelable) e.preventDefault();
      p = Math.max(0, Math.min(1, (openRef.current ? 1 : 0) - dx / W()));
      el.style.setProperty("--p", p.toFixed(3));
    };
    const end = () => { if (mode === "drag") set(openRef.current ? p > 0.7 : p > 0.3); mode = ""; };
    document.addEventListener("touchstart", start, { passive: true });
    document.addEventListener("touchmove", move, { passive: false });
    document.addEventListener("touchend", end);
    document.addEventListener("touchcancel", end);
    return () => { document.removeEventListener("touchstart", start); document.removeEventListener("touchmove", move); document.removeEventListener("touchend", end); document.removeEventListener("touchcancel", end); };
  }, [appRef, set]);
  return [open, set] as const;
}

export function Shell(p: Props) {
  const appRef = useRef<HTMLDivElement>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useDrawer(appRef);
  const [editOpen, setEditOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  // Cada toque a Inicio le da una vuelta entera a la rueda (abajo en el celular y en el menú de PC).
  const [turns, setTurns] = useState(0);
  const spin = { transform: `rotate(${turns * 360}deg)` };
  useBlob();
  const closeDrawer = useCallback(() => setDrawer(false), [setDrawer]);
  useEscape(drawer, closeDrawer);
  useEffect(() => { const t = window.setTimeout(() => { try { setCollapsed(localStorage.getItem("tubio-rotaract-nav") === "1"); } catch { /* nada */ } }, 0); return () => window.clearTimeout(t); }, []);
  const collapse = () => { const v = !collapsed; setCollapsed(v); try { localStorage.setItem("tubio-rotaract-nav", v ? "1" : "0"); } catch { /* nada */ } };
  const visible = SECTIONS.filter((s) => !s.admin || p.me.isAdmin);
  const go = (s: Section) => { if (s === "inicio") setTurns((t) => t + 1); p.onSelect(s); setDrawer(false); setMenu(false); };
  const edit = () => { setProfileOpen(false); setEditOpen(true); setDrawer(false); setMenu(false); };
  const [profileOpen, setProfileOpen] = useState(false);
  const profile = () => { setProfileOpen(true); setDrawer(false); setMenu(false); };

  const tools = <div className="rx-tools">
    <span className={`rx-sync ${p.sync}`} role="status" title={SYNC_LABEL[p.sync]} aria-label={SYNC_LABEL[p.sync]}><i /></span>
    <ShareButton onToast={p.onToast} />
    <span className="rx-only-desk"><FooterInstallButton appName="Rotaract Nuevo Medellín" className="rx-tool" /></span>
    <ThemeButton mode={p.mode} onTheme={p.onTheme} onSpooky={p.onSpooky} />
    {p.music && <button type="button" className="rx-tool rx-mute" onClick={p.onMute} aria-label={p.music === "muted" ? "Activar sonido" : "Silenciar"} title={p.music === "muted" ? "Activar sonido" : "Silenciar"}><Icon name={p.music === "muted" ? "volx" : "vol"} /></button>}
    <Bell admin={p.me.isAdmin && p.me.status === "activo"} count={p.pending} inbox={p.inbox} unseen={p.unseen} onSeen={p.onSeen} onChange={p.onRefreshMe} onToast={p.onToast} />
  </div>;

  const navBtn = (s: Item) => <button type="button" key={s.id} className={p.section === s.id ? "on" : ""} aria-current={p.section === s.id ? "page" : undefined} onClick={() => go(s.id)} title={collapsed ? s.label : undefined}>
    <span className="rx-ib">{s.id === "inicio" ? <span className="rx-ib-wheel" style={spin}><RotaryWheel decorative /></span> : <Icon name={secIcon(p.mode, s.id, s.icon)} />}</span><span className="rx-tx"><strong>{s.label}</strong><small>{s.hint}</small></span>
    {s.id === "roles" && p.pending > 0 && <i className="rx-badge-count">{p.pending}</i>}</button>;
  const bottomBtn = (id: Section) => { const s = SECTIONS.find((x) => x.id === id)!; return <button type="button" className={p.section === id ? "on" : ""} aria-current={p.section === id ? "page" : undefined} onClick={() => go(id)}><Icon name={secIcon(p.mode, id, s.icon)} /><span>{s.label}</span></button>; };
  const meBlock = <><span className="rx-av">{initials(shownName(p.me))}</span><span className="rx-tx">{shownName(p.me)}<small>{subLine(p.me)}</small></span></>;

  return <div ref={appRef} className={`rx-app ${collapsed ? "collapsed" : ""}`} data-section={p.section}>
    <aside className="rx-side" aria-label="Secciones">
      <button type="button" className="rx-side-logo" onClick={() => window.location.reload()} aria-label="Actualizar Rotaract">
        <Image src="/images/clubs/rotaract-nuevo-medellin.png" alt="Rotaract Nuevo Medellín" width={150} height={52} priority />
        <span className="rx-side-wheel"><RotaryWheel decorative /></span>
      </button>
      <nav>{visible.filter((s) => !s.more).map(navBtn)}<p className="rx-side-t">Más</p>{visible.filter((s) => s.more).map(navBtn)}</nav>
      <div className="rx-side-foot">
        <button type="button" className="rx-ghost rx-fold-nav" onClick={collapse} aria-expanded={!collapsed} aria-label={collapsed ? "Abrir menú" : "Plegar menú"} title={collapsed ? "Abrir menú" : "Plegar menú"}><Icon name="collapse" className={collapsed ? "flip" : ""} /></button>
        <div className="rx-chip-wrap">
          <button type="button" className="rx-chip" onClick={() => setMenu(!menu)} aria-expanded={menu}>{meBlock}</button>
          {menu && <><div className="rx-pop-bg" onClick={() => setMenu(false)} /><div className="rx-pop rx-pop-up">
            <button type="button" className="rx-menu-it" onClick={profile}><Icon name="user" />Mi perfil</button>
            <button type="button" className="rx-menu-it" onClick={edit}><Icon name="pen" />Editar usuario</button>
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
      {bottomBtn("calendario")}{bottomBtn("actas")}
      <button type="button" className={`rx-wheel-btn ${p.section === "inicio" ? "on" : ""}`} aria-current={p.section === "inicio" ? "page" : undefined} onClick={() => go("inicio")} aria-label="Inicio"><span className="rx-wheel-face"><span className="rx-wheel-spin" style={spin}><RotaryWheel decorative /></span></span></button>
      {bottomBtn("tesoreria")}
      <button type="button" className={SECTIONS.some((s) => s.more && s.id === p.section) ? "on" : ""} onClick={() => setDrawer(true)} aria-expanded={drawer}><Icon name={secIcon(p.mode, "mas", "menu")} /><span>Más</span></button>
    </nav>

    {/* Menú lateral: siempre montado para poder seguir el dedo; --p va de 0 (cerrado) a 1 (abierto). */}
    <div className="rx-drawer-bg" onClick={closeDrawer} aria-hidden="true" />
    <aside className={`rx-drawer ${drawer ? "open" : ""}`} aria-label="Menú" aria-hidden={!drawer} inert={!drawer}>
      <button type="button" className="rx-drawer-me" onClick={profile}>{meBlock}<Icon name="right" /></button>
      <nav>
        <p className="rx-side-t">Más del club</p>
        {visible.filter((s) => s.more).map(navBtn)}
      </nav>
      <div className="rx-drawer-foot">
        <button type="button" className="rx-menu-it" onClick={edit}><Icon name="pen" />Editar usuario</button>
        <button type="button" className="rx-menu-it" onClick={p.onLogout}><Icon name="logout" />Salir</button>
      </div>
    </aside>
    {profileOpen && <Profile me={p.me} onEdit={edit} onClose={() => setProfileOpen(false)} />}
    {editOpen && <EditUser me={p.me} action={p.action} onClose={() => setEditOpen(false)} onToast={p.onToast} onSaved={p.onRefreshMe} />}
  </div>;
}
