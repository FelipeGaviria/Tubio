"use client";

import { useCallback, useEffect, useState, useRef, useMemo } from "react";
import { RotaractSplash } from "@/components/RotaractSplash";
import { RotaryWheel } from "@/components/RotaryWheel";
import { AuthGate } from "@/components/rotaract/AuthGate";
import { Home } from "@/components/rotaract/Home";
import { Icon } from "@/components/rotaract/Icon";
import { Actas } from "@/components/rotaract/Actas";
import { Calendar } from "@/components/rotaract/Calendar";
import { Members } from "@/components/rotaract/Members";
import { PCard } from "@/components/rotaract/PCard";
import { Roles } from "@/components/rotaract/Roles";
import { SECTIONS, Shell, type Section } from "@/components/rotaract/Shell";
import { Treasury } from "@/components/rotaract/Treasury";
import { Fold, Haunt, Snow } from "@/components/rotaract/ui";
import { SendNudge } from "@/components/rotaract/Nudges";
import { lastSaturday } from "@/lib/rotaract/dates";
import { needsCargo, NUDGE } from "@/lib/rotaract/types";
import { useClub } from "@/lib/rotaract/useClub";

const INVOCATION = "Que en esta reunión se afiance la amistad y el compañerismo, quede impresa la huella del servicio en pro de la comunidad y se fortalezca la compresión entre nosotros para poder llevarla a todas las personas del mundo. Que contribuyamos a dignificar nuestro país, cultivando una personalidad ética y moralmente intachable, y ratifiquemos que nuestra juventud es símbolo de renovación dispuesta a aportar todo de sí en favor del progreso y el futuro de la patria, para que se cumplan nuestros anhelos de paz, justicia, solidaridad y respeto por los derechos humanos. Que así sea.";
const INTERACT = [
  "He llegado voluntariamente a prestar un desinteresado servicio,",
  "sin esperar más recompensa que la inmensa satisfacción del deber cumplido;",
  "mi propósito es el de llevar a cabo toda misión que me sea encomendada,",
  "encontrando siempre tiempo para cada labor,",
  "sin descuidar las obligaciones propias de mis estudios y las contraídas con mi familia, a la que tanto debo.",
  "Seré buen compañero y haré de la amistad el ideal de mi juventud; me formaré en un sano liderazgo cuyos principios aplicaré siempre en favor de la comunidad y de la patria.",
  "Tendré presente que mi fortaleza es la esperanza del mundo,",
  "mi sonrisa franca, mensaje de paz, y mi mente, campo fértil a la libertad y a la justicia. Así sea.",
];
const WA_GROUP = "https://chat.whatsapp.com/I7qiutssy6uJ1BmnJ912jQ";
const LEGACY_HASH: Record<string, Section> = { fechas: "calendario", reuniones: "calendario", asistencias: "actas" };

function Varios({ extra }: { extra?: React.ReactNode }) {
  return <div className="rx-varios">
    <div className="rx-head"><h1>Varios</h1></div>
    <div className="rx-pgrid">
      {extra}
      <PCard tone="#1fa855" onClick={() => window.open(WA_GROUP, "_blank", "noopener,noreferrer")} label="Abrir el grupo de WhatsApp del club"
        media={<span className="rx-bigicon"><Icon name="whatsapp" /></span>} title="WhatsApp" meta="Grupo del club" />
      <PCard tone="var(--rx-c-obra)" onClick={() => window.open("https://canva.link/cht51ie2z8dqz2w", "_blank", "noopener,noreferrer")} label="Abrir diapositivas de bienvenida en Canva"
        media={<span className="rx-bigicon"><Icon name="apps" /></span>} title="Diapositivas" meta="Bienvenida en Canva" />
      <PCard tone="var(--rx-c-cumple)" onClick={() => window.open("https://www.instagram.com/rtc.nuevomedellin/", "_blank", "noopener,noreferrer")} label="Abrir el Instagram del club"
        media={<span className="rx-bigicon"><Icon name="share" /></span>} title="Instagram" meta="@rtc.nuevomedellin" />
    </div>
    <Fold icon="doc" title="Invocación de Rotaract" aside="Para abrir cada reunión"><p className="rx-invocation">{INVOCATION}</p></Fold>
    <Fold icon="doc" title="Invocación de Interact" aside="Para reuniones con Interact"><p className="rx-invocation">{INTERACT.map((l, i) => <span key={i}>{l}<br /></span>)}</p></Fold>
  </div>;
}

export function RotaractApp({ photos = [] }: { photos?: string[] }) {
  const club = useClub();
  const { auth, data } = club;
  const [intro, setIntro] = useState(true);
  const [section, setSection] = useState<Section>("inicio");
  const [mode, setMode] = useState<"day" | "night" | "xmas" | "spooky">("day");
  const [meetingDate, setMeetingDate] = useState(lastSaturday);
  const [memberOpen, setMemberOpen] = useState<string | null>(null);

  useEffect(() => { const t = window.setTimeout(() => setIntro(false), 1600); return () => window.clearTimeout(t); }, []);
  useEffect(() => {
    const t = window.setTimeout(() => { try { const v = localStorage.getItem("tubio-rotaract-theme"); if (v === "night" || v === "xmas" || v === "spooky") setMode(v); } catch { /* modo día */ } }, 0);
    return () => window.clearTimeout(t);
  }, []);
  // La franja de la hora y la batería del celular toma el mismo color del fondo (negro de noche, claro de día).
  useEffect(() => {
    const bg = mode === "night" ? "#0d0e12" : mode === "xmas" ? "#f8f3ea" : mode === "spooky" ? "#08060b" : "#f5f4f7";
    document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => { m.setAttribute("content", bg); m.removeAttribute("media"); });
    document.documentElement.style.backgroundColor = bg;
    document.documentElement.style.colorScheme = mode === "night" || mode === "spooky" ? "dark" : "light";
  }, [mode]);
  useEffect(() => {
    const read = () => {
      const h = window.location.hash.slice(1);
      const s = LEGACY_HASH[h] ?? (SECTIONS.some((x) => x.id === h) ? h as Section : "inicio");
      setSection(s);
    };
    const t = window.setTimeout(read, 0);
    window.addEventListener("hashchange", read);
    return () => { window.clearTimeout(t); window.removeEventListener("hashchange", read); };
  }, []);

  const select = useCallback((s: Section) => {
    setSection(s); setMemberOpen(null);
    if (window.location.hash.slice(1) !== s) history.replaceState(null, "", `#${s}`);
    document.querySelector(".rx-main")?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }, []);
  // Día → noche → navidad → día.
  const jingle = useRef<HTMLAudioElement | null>(null);
  // Detalles recibidos: los que llegaron después de la última vez que abriste la campanita cuentan como nuevos.
  const [seen, setSeen] = useState("");
  useEffect(() => { const t = window.setTimeout(() => { try { setSeen(localStorage.getItem("tubio-rotaract-seen") ?? ""); } catch { /* nada */ } }, 0); return () => window.clearTimeout(t); }, []);
  const myId = auth.me?.memberId ?? auth.me?.id ?? "";
  const inbox = useMemo(() => (data?.nudges ?? []).filter((n) => n.to === myId).sort((a, b) => b.at.localeCompare(a.at)), [data?.nudges, myId]);
  const unseen = inbox.filter((n) => n.at > seen).length;
  const markSeen = () => { const now = new Date().toISOString(); setSeen(now); try { localStorage.setItem("tubio-rotaract-seen", now); } catch { /* nada */ } };
  const announced = useRef("");
  useEffect(() => {
    const last = inbox[0];
    if (!last || !seen || last.at <= seen || announced.current === last.id) return;
    announced.current = last.id;
    club.showToast(`${last.fromName} ${NUDGE[last.kind].got}`);
  }, [inbox, seen, club]);
  const [music, setMusic] = useState<null | "on" | "muted">(null); // null = no está sonando
  const theme = () => {
    const v = mode === "day" ? "night" : mode === "night" ? "xmas" : "day"; // del tétrico se vuelve al día
    setMode(v);
    try { localStorage.setItem("tubio-rotaract-theme", v); } catch { /* nada */ }
    // Al pasar a navidad suena la musiquita una vez (38 s); al salir del modo se calla.
    if (v === "xmas") {
      const a = jingle.current ?? (jingle.current = new Audio("/audio/rotaract/navidad.m4a"));
      a.currentTime = 0; a.volume = 0.7; a.muted = false; a.onended = () => setMusic(null);
      void a.play().then(() => setMusic("on")).catch(() => { /* el navegador no dejó sonar */ });
    } else { jingle.current?.pause(); setMusic(null); }
  };
  /** Easter egg: modo tétrico, con un zumbido fantasmal de unos segundos. */
  const spooky = () => {
    setMode("spooky"); jingle.current?.pause(); setMusic(null);
    try { localStorage.setItem("tubio-rotaract-theme", "spooky"); } catch { /* nada */ }
    if ("vibrate" in navigator) navigator.vibrate([40, 60, 40, 60, 160]);
    try {
      const ctx = new (window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext!)();
      const t = ctx.currentTime, out = ctx.createGain();
      out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(.16, t + .6); out.gain.exponentialRampToValueAtTime(.001, t + 3.6);
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900; lp.connect(out); out.connect(ctx.destination);
      [[220, 110], [233, 104], [330, 155]].forEach(([a, b], i) => { // tres voces desafinadas que bajan
        const o = ctx.createOscillator(); o.type = i === 2 ? "sine" : "sawtooth";
        o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + 3.4);
        const lfo = ctx.createOscillator(), depth = ctx.createGain(); lfo.frequency.value = 5 + i; depth.gain.value = 6; lfo.connect(depth).connect(o.frequency);
        o.connect(lp); o.start(t); lfo.start(t); o.stop(t + 3.7); lfo.stop(t + 3.7);
      });
      window.setTimeout(() => void ctx.close(), 4200);
    } catch { /* sin sonido */ }
  };
  const logout = () => { void club.authAction({ action: "logout" }); };
  const openMember = (id: string) => { setMemberOpen(id); setSection("socios"); history.replaceState(null, "", "#socios"); };
  const openActa = (date: string) => { setMeetingDate(date); select("actas"); };

  const me = auth.me;
  const ready = auth.ready && (!me || me.status !== "activo" || data);
  let body: React.ReactNode;
  if (!ready) body = <div className="rx-loading" role="status" aria-label="Cargando"><RotaryWheel decorative /></div>;
  else if (!me || me.status !== "activo" || !me.name || !me.birthday || !me.linkChecked || needsCargo(me) || me.mustChangePassword) body = <AuthGate me={me} configured={auth.configured} action={club.authAction} onLogout={logout} />;
  else if (data) {
    const s = section === "roles" && !me.isAdmin ? "inicio" : section;
    body = <Shell section={s} onSelect={select} me={me} pending={auth.pending} sync={club.sync} inbox={inbox} unseen={unseen} onSeen={markSeen} mode={mode} onTheme={theme} onSpooky={spooky} music={music} onMute={() => { const a = jingle.current; if (!a) return; a.muted = !a.muted; setMusic(a.muted ? "muted" : "on"); }} onLogout={logout} onRefreshMe={() => void club.refreshMe()} onToast={club.showToast} action={club.authAction}>
      {s === "inicio" && <Home data={data} me={me} photos={photos} onGo={select} spooky={mode === "spooky"} />}
      {s === "calendario" && <Calendar data={data} can={club.can} mutate={club.mutate} onToast={club.showToast} onOpenActa={openActa} />}
      {s === "actas" && <Actas data={data} can={club.can} mutate={club.mutate} onToast={club.showToast} date={meetingDate} setDate={setMeetingDate} onOpenMember={openMember} />}
      {s === "tesoreria" && <Treasury data={data} canEdit={club.can("tesoreria")} onChange={(t, typing) => club.mutate("tesoreria", (d) => ({ ...d, treasury: t }), { typing })} onToast={club.showToast} />}
      {s === "socios" && <Members data={data} canEdit={club.can("socios")} canSeePrivate={club.can("socios") || club.can("tesoreria")} onChange={(members) => club.mutate("socios", (d) => ({ ...d, members }))} onToast={club.showToast} openId={memberOpen} setOpenId={setMemberOpen} />}
      {s === "varios" && <Varios extra={<SendNudge mode={mode} data={data} me={me} mutate={club.mutate} onToast={club.showToast} />} />}
      {s === "roles" && <Roles me={me} onChange={() => void club.refreshMe()} onToast={club.showToast} />}
    </Shell>;
  }

  // El tétrico hereda todo lo del modo noche y le suma lo suyo encima.
  return <div className="rx" data-club="rotaract" data-theme={mode === "spooky" ? "night" : mode} data-spooky={mode === "spooky" ? "" : undefined}>
    {mode === "xmas" && <Snow />}
    {mode === "spooky" && <Haunt />}
    {body}
    {intro && <div className="rx-intro"><RotaractSplash /></div>}
    {club.toast && <div className="rx-toast" role="status">{club.toast}</div>}
  </div>;
}
