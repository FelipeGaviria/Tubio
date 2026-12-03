"use client";

import Image from "next/image";
import { InteractiveRotaryWheel } from "@/components/InteractiveRotaryWheel";
import { Icon } from "@/components/rotaract/Icon";
import { PCard } from "@/components/rotaract/PCard";
import { itemsBetween, TYPES, proximity } from "@/components/rotaract/agenda";
import { memberDebt } from "@/components/rotaract/Treasury";
import { at, currentMonth, daysUntil, fmt, money, pretty, timeLabel, today } from "@/lib/rotaract/dates";
import type { ClubData, Me } from "@/lib/rotaract/types";

function greeting() { const h = new Date().getHours(); return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches"; }
const when = (date: string) => { const n = daysUntil(date); return n === 0 ? "Hoy" : n === 1 ? "Mañana" : `En ${n} días`; };

export function Home({ data, me, onGo }: { data: ClubData; me: Me; onGo: (s: "reuniones" | "tesoreria" | "socios") => void }) {
  const upcoming = itemsBetween(data, today(), 21);
  const first = upcoming[0];
  const rest = upcoming.slice(1, 5);
  const member = data.members.find((m) => m.id === me.memberId);
  const debt = member && !member.applicant && !member.retired ? memberDebt(data.treasury, member, currentMonth()) : null;
  const name = (me.name ?? "").split(" ")[0];
  const active = data.members.filter((m) => !m.retired).length;

  return <div className="rx-home">
    <section className="rx-hero">
      <div className="rx-hero-tx">
        <span className="rx-eyebrow">{fmt(today(), { weekday: "long", day: "numeric", month: "long" })}</span>
        <h1>{greeting()}{name ? `, ${name}` : ""}</h1>
        <p>Esto es lo que pasa en el club.</p>
        <div className="rx-hero-stats">
          <button type="button" onClick={() => onGo("socios")}><b>{active}</b><span>personas</span></button>
          <button type="button" onClick={() => onGo("reuniones")}><b>{upcoming.length}</b><span>fechas en 3 semanas</span></button>
        </div>
      </div>
      <div className="rx-home-wheel"><InteractiveRotaryWheel /></div>
    </section>

    <div className="rx-pgrid">
      {first ? <PCard tone={TYPES[first.type].color} onClick={() => onGo("reuniones")} label={`Próxima fecha: ${first.title}`}
        media={<span className="rx-bigdate"><b>{at(first.date).getDate()}</b><span>{fmt(first.date, { month: "long" })}</span><em><Icon name={TYPES[first.type].icon} />{when(first.date)}</em></span>}
        title={first.title} meta={TYPES[first.type].label} sub={[timeLabel(first.time), first.place].filter(Boolean).join(" · ") || pretty(first.date, true)} />
        : <PCard tone="var(--rx-c-evento)" onClick={() => onGo("reuniones")} media={<span className="rx-bigdate"><Icon name="calendar" /></span>} title="Sin fechas" meta="Próximas 3 semanas" sub="Agrega una en Reuniones" />}

      {debt && <PCard tone={debt.months.length ? "var(--rx-c-obra)" : "var(--rx-ok)"} onClick={() => onGo("tesoreria")} label="Tu estado de cuenta"
        media={<span className="rx-bigmoney"><Icon name="coins" /><b>{debt.months.length ? money.format(debt.total) : "Al día"}</b></span>}
        title="Tu cuota" meta={debt.months.length ? (debt.months.length === 1 ? "Un mes" : `${debt.months.length} meses`) : "Gracias"} sub={debt.months.length ? "por pagar" : "este año rotario"} />}

      <PCard className="rx-pcard-photo" media={<Image src="/images/clubs/rotafriends.png" alt="Integrantes de Rotaract Nuevo Medellín" width={854} height={480} sizes="(max-width: 700px) 100vw, 420px" />}
        title="Gente de acción" meta="Rotaract" sub="Nuevo Medellín" />
    </div>

    <section className="rx-card">
      <h3><Icon name="calendar" />Después</h3>
      {rest.length ? rest.map((x) => <div className={`rx-row ${proximity(x.date)}`} key={x.key} style={{ "--c": TYPES[x.type].color } as React.CSSProperties}>
        <span className="rx-type-ic"><Icon name={TYPES[x.type].icon} /></span><span className="rx-grow">{x.title}<small>{[timeLabel(x.time), x.place].filter(Boolean).join(" · ") || TYPES[x.type].label}</small></span><span className="rx-pill">{pretty(x.date, true)}</span>
      </div>) : <p className="rx-muted">Nada más en las próximas 3 semanas.</p>}
      <button type="button" className="rx-link-btn" onClick={() => onGo("reuniones")}>Ver calendario<Icon name="right" /></button>
    </section>
  </div>;
}
