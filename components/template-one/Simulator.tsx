"use client";

import { useId, useMemo, useState } from "react";

type Config = {
  billMin: number;
  billMax: number;
  billStep: number;
  billDefault: number;
  tariffCopPerKwh: number;
  coverage: number;
  kwhPerKwpMonth: number;
  panelKw: number;
  costCopPerKwp: number;
  co2KgPerKwh: number;
  disclaimer: string;
};

const cop = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
const millions = (v: number) => (v >= 1_000_000 ? `$${(v / 1_000_000).toLocaleString("es-CO", { maximumFractionDigits: 1 })} M` : cop.format(v));

// Simulador de ahorro: un control, resultados al instante y salida directa a WhatsApp con el resumen.
export function Simulator({ config, whatsapp, brandName }: { config: Config; whatsapp: string; brandName: string }) {
  const [bill, setBill] = useState(config.billDefault);
  const id = useId();

  const r = useMemo(() => {
    const kwhMonth = bill / config.tariffCopPerKwh;
    const kwp = (kwhMonth * config.coverage) / config.kwhPerKwpMonth;
    const panels = Math.max(1, Math.ceil(kwp / config.panelKw));
    const investment = kwp * config.costCopPerKwp;
    const savingsMonth = bill * config.coverage;
    const payback = investment / (savingsMonth * 12);
    const co2Tons = (kwhMonth * config.coverage * 12 * config.co2KgPerKwh) / 1000;
    return { kwp, panels, investment, savingsMonth, savingsYear: savingsMonth * 12, payback, co2Tons, savings25: savingsMonth * 12 * 25 };
  }, [bill, config]);

  const progress = ((bill - config.billMin) / (config.billMax - config.billMin)) * 100;
  const message = `Hola ${brandName}, usé el simulador: mi factura es de ${cop.format(bill)} al mes. El estimado dice ${r.kwp.toLocaleString("es-CO", { maximumFractionDigits: 1 })} kWp, unos ${r.panels} paneles y ahorro de ${cop.format(r.savingsMonth)} al mes. ¿Me ayudan con una propuesta?`;
  const href = `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`;

  return (
    <div className="t1-sim">
      <div className="t1-sim-input">
        <label htmlFor={id}>Tu factura mensual de energía</label>
        <output htmlFor={id} className="t1-sim-bill">{cop.format(bill)}</output>
        <input
          id={id}
          type="range"
          min={config.billMin}
          max={config.billMax}
          step={config.billStep}
          value={bill}
          onChange={(event) => setBill(Number(event.target.value))}
          style={{ "--p": `${progress}%` } as React.CSSProperties}
          aria-valuetext={cop.format(bill)}
        />
        <div className="t1-sim-range" aria-hidden="true"><span>{millions(config.billMin)}</span><span>{millions(config.billMax)}</span></div>
      </div>

      <div className="t1-sim-results" aria-live="polite">
        <div className="t1-sim-hero">
          <p>Ahorro estimado al mes</p>
          <strong>{cop.format(r.savingsMonth)}</strong>
          <span>{cop.format(r.savingsYear)} al año · {millions(r.savings25)} en 25 años</span>
        </div>
        <dl>
          <div><dt>Sistema</dt><dd>{r.kwp.toLocaleString("es-CO", { maximumFractionDigits: 1 })} kWp</dd></div>
          <div><dt>Paneles</dt><dd>{r.panels}</dd></div>
          <div><dt>Inversión aprox.</dt><dd>{millions(r.investment)}</dd></div>
          <div><dt>Retorno</dt><dd>{r.payback.toLocaleString("es-CO", { maximumFractionDigits: 1 })} años</dd></div>
          <div><dt>CO₂ evitado</dt><dd>{r.co2Tons.toLocaleString("es-CO", { maximumFractionDigits: 1 })} t/año</dd></div>
        </dl>
        <a className="t1-btn t1-btn-primary" href={href} target="_blank" rel="noopener noreferrer">Quiero esta propuesta</a>
        <small>{config.disclaimer}</small>
      </div>
    </div>
  );
}
