import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import Link from "next/link";

import { Aurora } from "@/components/template-one/Aurora";
import { CommandPalette } from "@/components/template-one/CommandPalette";
import { Effects } from "@/components/template-one/Effects";
import { LiveDashboard } from "@/components/template-one/LiveDashboard";
import { Simulator } from "@/components/template-one/Simulator";
import { brand, clients, dashboard, faqs, features, finalCta, hero, metrics, nav, process, simulator, testimonials, waLink } from "./content";

import "./template-one.css";

const display = Space_Grotesk({ subsets: ["latin"], variable: "--t1-font-display", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--t1-font-mono", display: "swap" });

export const metadata: Metadata = {
  title: `${brand.name} · ${brand.descriptor} (Template 1)`,
  description: "Template 1 de TuBio: landing futurista y práctica para marcas técnicas, con simulador, panel en vivo y paleta de comandos.",
  // Es una marca de muestra: no debe aparecer en Google como si fuera real.
  robots: { index: false, follow: true },
};

export const viewport: Viewport = { themeColor: "#05070d", colorScheme: "dark" };

const contactHref = waLink(`Hola ${brand.name}, quiero agendar un diagnóstico solar para mi empresa.`);

function FeatureVisual({ kind }: { kind: string }) {
  switch (kind) {
    case "monitor":
      return <div className="t1-viz-bars" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ "--h": `${18 + Math.round(78 * Math.sin((i / 23) * Math.PI) ** 1.4)}%`, "--i": i } as React.CSSProperties} />)}</div>;
    case "panels":
      return <div className="t1-viz-panels" aria-hidden="true">{Array.from({ length: 40 }, (_, i) => <i key={i} className={i === 13 ? "is-warn" : undefined} style={{ "--i": (i % 8) + Math.floor(i / 8) } as React.CSSProperties} />)}<span className="t1-viz-tag">Panel C-6 · sombra detectada</span></div>;
    case "finance":
      return <div className="t1-viz-pills" aria-hidden="true"><span>Compra</span><span className="is-on">Leasing</span><span>Pago por energía</span></div>;
    case "incentives":
      return <div className="t1-viz-law" aria-hidden="true">Ley<b>1715</b></div>;
    case "maintenance":
      return <div className="t1-viz-thermal" aria-hidden="true"><i /></div>;
    case "warranty":
      return <div className="t1-viz-ring" aria-hidden="true"><b>25</b><span>años</span></div>;
    default:
      return null;
  }
}

export default function TemplateOnePage() {
  return (
    <div className={`t1 ${display.variable} ${mono.variable}`} style={{ "--t1-a": brand.accent.from, "--t1-b": brand.accent.to } as React.CSSProperties}>
      <Effects />
      <div className="t1-progress" aria-hidden="true" />

      <header className="t1-nav">
        <a className="t1-logo" href="#top" aria-label={`${brand.name}, inicio`}>
          <span className="t1-logo-mark" aria-hidden="true" />
          {brand.name}
        </a>
        <nav aria-label="Secciones">
          {nav.map((item) => <a key={item.href} href={item.href}>{item.label}</a>)}
        </nav>
        <div className="t1-nav-actions">
          <CommandPalette sections={nav} whatsappHref={contactHref} email={brand.email} />
          <a className="t1-btn t1-btn-small" href={contactHref} target="_blank" rel="noopener noreferrer">Cotizar</a>
        </div>
      </header>

      <main id="top">
        <section className="t1-hero">
          <Aurora from={brand.accent.from} to={brand.accent.to} />
          <div className="t1-hero-grid" aria-hidden="true" />
          <div className="t1-wrap t1-hero-inner">
            <div className="t1-hero-copy">
              <p className="t1-kicker"><span aria-hidden="true" />{hero.kicker}</p>
              <h1>
                <span className="t1-h1-line">{hero.titleTop}</span>
                <span className="t1-h1-line t1-gradient-text">{hero.titleAccent}</span>
              </h1>
              <p className="t1-lead">{hero.body}</p>
              <div className="t1-actions">
                <a className="t1-btn t1-btn-primary" href="#simulador">{hero.primary}<span aria-hidden="true">→</span></a>
                <a className="t1-btn t1-btn-ghost" href={contactHref} target="_blank" rel="noopener noreferrer">{hero.secondary}</a>
              </div>
            </div>
            <LiveDashboard {...dashboard} />
          </div>

          <div className="t1-clients" aria-label="Empresas que confían en nosotros">
            <p>Empresas que ya producen su energía</p>
            <div className="t1-marquee">
              <div className="t1-marquee-track">
                {[...clients, ...clients].map((client, i) => <span key={`${client}-${i}`} aria-hidden={i >= clients.length}>{client}</span>)}
              </div>
            </div>
          </div>
        </section>

        <section className="t1-metrics t1-wrap" aria-label="Resultados">
          {metrics.map((m) => (
            <div key={m.label} className="t1-metric t1-reveal">
              <p className="t1-metric-value"><span data-count={m.value} data-decimals={m.decimals ?? 0}>{m.value.toLocaleString("es-CO", { minimumFractionDigits: m.decimals ?? 0 })}</span>{m.suffix}</p>
              <p className="t1-metric-label">{m.label}</p>
            </div>
          ))}
        </section>

        <section id="plataforma" className="t1-section t1-wrap">
          <header className="t1-section-head t1-reveal">
            <p className="t1-eyebrow">Plataforma</p>
            <h2>{features.title}</h2>
            <p>{features.body}</p>
          </header>
          <div className="t1-bento">
            {features.items.map((item) => (
              <article key={item.key} className={`t1-card t1-spot t1-reveal t1-bento-${item.key}`}>
                <FeatureVisual kind={item.key} />
                <div className="t1-card-copy">
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="proceso" className="t1-section t1-wrap">
          <header className="t1-section-head t1-reveal">
            <p className="t1-eyebrow">Cómo funciona</p>
            <h2>De la factura al sol en cuatro pasos.</h2>
          </header>
          <div className="t1-steps-wrap">
            <span className="t1-steps-line" aria-hidden="true" />
            <ol className="t1-steps">
              {process.map((s) => (
                <li key={s.step} className="t1-step t1-reveal">
                  <span className="t1-step-n">{s.step}</span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="simulador" className="t1-section t1-wrap">
          <header className="t1-section-head t1-reveal">
            <p className="t1-eyebrow">Simulador</p>
            <h2>{simulator.title}</h2>
            <p>{simulator.body}</p>
          </header>
          <div className="t1-reveal">
            <Simulator config={simulator} whatsapp={brand.whatsapp} brandName={brand.name} />
          </div>
        </section>

        <section className="t1-section t1-wrap" aria-labelledby="t1-voces">
          <header className="t1-section-head t1-reveal">
            <p className="t1-eyebrow">Clientes</p>
            <h2 id="t1-voces">Lo que dicen quienes ya ahorran.</h2>
          </header>
          <div className="t1-quotes">
            {testimonials.map((t) => (
              <figure key={t.name} className="t1-card t1-spot t1-quote t1-reveal">
                <blockquote>“{t.quote}”</blockquote>
                <figcaption><b>{t.name}</b><span>{t.role}</span></figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section id="preguntas" className="t1-section t1-wrap t1-faq-wrap">
          <header className="t1-section-head t1-reveal">
            <p className="t1-eyebrow">Preguntas</p>
            <h2>Lo que todos preguntan primero.</h2>
          </header>
          <div className="t1-faq">
            {faqs.map((f) => (
              <details key={f.q} className="t1-reveal">
                <summary>{f.q}<span aria-hidden="true" /></summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="t1-final t1-wrap">
          <div className="t1-final-ring" aria-hidden="true" />
          <h2>{finalCta.title}</h2>
          <p>{finalCta.body}</p>
          <div className="t1-actions t1-actions-center">
            <a className="t1-btn t1-btn-primary" href={contactHref} target="_blank" rel="noopener noreferrer">{finalCta.primary}<span aria-hidden="true">→</span></a>
            <a className="t1-btn t1-btn-ghost" href={`mailto:${brand.email}`}>{brand.email}</a>
          </div>
        </section>
      </main>

      <footer className="t1-footer t1-wrap">
        <span>© 2026 {brand.name} · {brand.city}</span>
        <Link href="/" className="t1-made">Plantilla creada por <b>TuBio</b></Link>
      </footer>
    </div>
  );
}
