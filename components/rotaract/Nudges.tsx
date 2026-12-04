"use client";

import { useState } from "react";
import { Icon } from "@/components/rotaract/Icon";
import { PCard } from "@/components/rotaract/PCard";
import { Modal } from "@/components/rotaract/ui";
import { alias, callName, NUDGE, type ClubData, type Me, type Module, type Nudge, type NudgeKind } from "@/lib/rotaract/types";

type Mutate = (m: Module | null, fn: (d: ClubData) => ClubData) => boolean;
const KEEP_DAYS = 45, KEEP_MAX = 300;
/** Se guardan solo los detalles de los últimos 45 días (máximo 300). */
const keep = (list: Nudge[], n: Nudge) => { const since = new Date(Date.now() - KEEP_DAYS * 864e5).toISOString(); return [...list.filter((x) => x.at >= since), n].slice(-KEEP_MAX); };

/** El detalle del momento: de día un abrazo, de noche una amenaza por convivencia, en navidad aires navideños. */
export const nudgeKind = (mode: "day" | "night" | "xmas"): NudgeKind => mode === "night" ? "amenaza" : mode === "xmas" ? "navidad" : "abrazo";

/** Tarjeta de Varios + ventanita para elegir a quién mandárselo. */
export function SendNudge({ mode, data, me, mutate, onToast }: { mode: "day" | "night" | "xmas"; data: ClubData; me: Me; mutate: Mutate; onToast: (m: string) => void }) {
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState("");
  const kind = nudgeKind(mode), info = NUDGE[kind];
  const people = data.members.filter((m) => !m.retired && m.id !== me.memberId).sort((a, b) => alias(a).localeCompare(alias(b), "es"));
  const tone = kind === "amenaza" ? "#6d3fd1" : kind === "navidad" ? "#c8102e" : "#e8590c";

  function send() {
    const target = people.find((m) => m.id === to);
    if (!target) return;
    const n: Nudge = { id: crypto.randomUUID(), kind, from: me.memberId ?? me.id, fromName: callName(me) || me.email, to: target.id, at: new Date().toISOString() };
    if (mutate(null, (d) => ({ ...d, nudges: keep(d.nudges, n) }))) {
      onToast(`${info.emoji} Listo, le llegó a ${alias(target)}`);
      setOpen(false); setTo("");
    }
  }

  return <>
    <PCard tone={tone} onClick={() => setOpen(true)} label={info.action} media={<span className="rx-bigicon rx-emoji">{info.emoji}</span>} title={info.action} meta="A alguien del club" sub="Le llega en sus notificaciones" />
    {open && <Modal small title={`${info.emoji} ${info.action}`} onClose={() => setOpen(false)}>
      <label className="rx-field"><span>¿A quién?</span>
        <select value={to} onChange={(e) => setTo(e.target.value)}>
          <option value="">Elige a alguien</option>
          {people.map((m) => <option key={m.id} value={m.id}>{alias(m)}{m.nickname ? ` (${m.name})` : ""}</option>)}
        </select>
      </label>
      <button type="button" className="rx-btn" disabled={!to} onClick={send}><Icon name="send" />Enviar</button>
    </Modal>}
  </>;
}

/** Lista de detalles recibidos (va dentro de la campanita). */
export function NudgeList({ list }: { list: Nudge[] }) {
  if (!list.length) return <p>Nada por aquí todavía.</p>;
  return <ul className="rx-nudges">{list.slice(0, 20).map((n) => <li key={n.id}>
    <span className="rx-nudge-emoji">{NUDGE[n.kind].emoji}</span>
    <span><b>{n.fromName}</b> {NUDGE[n.kind].got}<small>{new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(n.at))}</small></span>
  </li>)}</ul>;
}
