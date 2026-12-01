"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  site: string;
  nowKw: number;
  todayKwh: number;
  savingsToday: number;
  co2Kg: number;
  curve: number[];
};

const cop = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
const num = (v: number, d = 0) => v.toLocaleString("es-CO", { minimumFractionDigits: d, maximumFractionDigits: d });

// Panel «en vivo»: cifras que respiran, curva del día y leve inclinación 3D con el cursor.
export function LiveDashboard({ site, nowKw, todayKwh, savingsToday, co2Kg, curve }: Props) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1600);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const card = cardRef.current;
    if (!card || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onMove = (event: PointerEvent) => {
      const x = event.clientX / window.innerWidth - 0.5;
      const y = event.clientY / window.innerHeight - 0.5;
      card.style.setProperty("--rx", `${(-y * 8).toFixed(2)}deg`);
      card.style.setProperty("--ry", `${(x * 10).toFixed(2)}deg`);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  // Variación suave y determinista para que las cifras «vivan».
  const wobble = Math.sin(tick * 1.7) * 0.6 + Math.sin(tick * 0.9) * 0.4;
  const kw = nowKw + wobble * 2.8;
  const kwh = todayKwh + tick * 0.06;
  const savings = savingsToday + tick * 55;

  // Curva: área + línea en un viewBox 300x110.
  const W = 300, H = 110;
  const pts = curve.map((v, i) => [(i / (curve.length - 1)) * W, H - 8 - v * (H - 20)] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const area = `${line} L${W} ${H} L0 ${H} Z`;
  const nowIndex = 8;
  const [nx, ny] = pts[nowIndex];

  return (
    <div className="t1-dash-wrap">
      <div ref={cardRef} className="t1-dash" role="group" aria-label="Ejemplo del panel de monitoreo en vivo">
        <header className="t1-dash-head">
          <span className="t1-live"><i aria-hidden="true" />En vivo</span>
          <span className="t1-dash-site">{site}</span>
        </header>

        <div className="t1-dash-main">
          <p className="t1-dash-label">Potencia ahora</p>
          <p className="t1-dash-big"><span>{num(kw, 1)}</span><small>kW</small></p>
        </div>

        <svg className="t1-dash-chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="t1-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--t1-a)" stopOpacity=".45" />
              <stop offset="1" stopColor="var(--t1-a)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="t1-line" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="var(--t1-b)" />
              <stop offset="1" stopColor="var(--t1-a)" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((g) => <line key={g} x1="0" x2={W} y1={H * g} y2={H * g} className="t1-dash-grid" />)}
          <path d={area} fill="url(#t1-area)" />
          <path d={line} fill="none" stroke="url(#t1-line)" strokeWidth="2" className="t1-dash-line" vectorEffect="non-scaling-stroke" />
          <line x1={nx} x2={nx} y1="0" y2={H} className="t1-dash-now" />
          <circle cx={nx} cy={ny} r="4" className="t1-dash-dot" />
        </svg>
        <div className="t1-dash-hours" aria-hidden="true"><span>5 a. m.</span><span>12 m.</span><span>7 p. m.</span></div>

        <dl className="t1-dash-stats">
          <div><dt>Hoy</dt><dd>{num(kwh)} kWh</dd></div>
          <div><dt>Ahorro hoy</dt><dd>{cop.format(savings)}</dd></div>
          <div><dt>CO₂ evitado</dt><dd>{num(co2Kg)} kg</dd></div>
        </dl>
      </div>
      <div className="t1-dash-glow" aria-hidden="true" />
    </div>
  );
}
