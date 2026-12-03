"use client";

import Image from "next/image";
import { InteractiveRotaryWheel } from "@/components/InteractiveRotaryWheel";
import { Icon } from "@/components/rotaract/Icon";
import { itemsBetween, TYPES, proximity } from "@/components/rotaract/agenda";
import { memberDebt } from "@/components/rotaract/Treasury";
import { currentMonth, money, pretty, timeLabel, today } from "@/lib/rotaract/dates";
import type { ClubData, Me } from "@/lib/rotaract/types";

function greeting() { const h = new Date().getHours(); return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches"; }

export function Home({ data, me, onGo }: { data: ClubData; me: Me; onGo: (s: "reuniones" | "tesoreria") => void }) {
  const upcoming = itemsBetween(data, today(), 21);
  const todays = upcoming.filter((x) => x.date === today());
  const next = upcoming.filter((x) => x.date !== today()).slice(0, 4);
  const member = data.members.find((m) => m.id === me.memberId);
  const debt = member && !member.applicant && !member.retired ? memberDebt(data.treasury, member, currentMonth()) : null;
  const first = (me.name ?? "").split(" ")[0];

  return <div className="rx-home">
    <div className="rx-head"><h1>{greeting()}{first ? `, ${first}` : ""}</h1><p>Esto es lo que pasa en el club.</p></div>
    <div className="rx-home-wheel"><InteractiveRotaryWheel /></div>
    <div className="rx-grid">
      {todays.length > 0 && <section className="rx-card rx-today">{todays.map((x) => <div key={x.key}>
        <h3><Icon name={TYPES[x.type].icon} />Hoy · {x.title}</h3>
        <p>{[timeLabel(x.time), x.place].filter(Boolean).join(" · ") || TYPES[x.type].label}</p>
      </div>)}</section>}
      <section className="rx-card">
        <h3><Icon name="calendar" />Próximas fechas</h3>
        {next.length ? next.map((x) => <div className={`rx-row ${proximity(x.date)}`} key={x.key} style={{ "--c": TYPES[x.type].color } as React.CSSProperties}>
          <i className="rx-dot" /><span className="rx-grow">{x.title}<small>{[timeLabel(x.time), x.place].filter(Boolean).join(" · ")}</small></span><span className="rx-pill">{pretty(x.date, true)}</span>
        </div>) : <p className="rx-muted">Sin fechas en las próximas 3 semanas.</p>}
        <button type="button" className="rx-link-btn" onClick={() => onGo("reuniones")}>Ver calendario<Icon name="right" /></button>
      </section>
      {debt && <section className="rx-card">
        <h3><Icon name="coins" />Tu estado de cuenta</h3>
        {debt.months.length ? <>
          <div className="rx-row"><span className="rx-grow">Pendiente</span><span className="rx-badge warn">{money.format(debt.total)}</span></div>
          <p className="rx-muted">{debt.months.length === 1 ? "Un mes" : `${debt.months.length} meses`} por pagar en este año rotario.</p>
        </> : <div className="rx-row"><span className="rx-grow">Estás al día</span><span className="rx-badge">Al día</span></div>}
        <button type="button" className="rx-link-btn" onClick={() => onGo("tesoreria")}>Ver datos para pagar<Icon name="right" /></button>
      </section>}
    </div>
    <Image className="rx-rotafriends" src="/images/clubs/rotafriends.png" alt="Integrantes de Rotaract Nuevo Medellín" width={854} height={480} sizes="(max-width: 700px) 100vw, 640px" />
  </div>;
}
