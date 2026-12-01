import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import Link from "next/link";

import { Menu } from "@/components/template-two/Menu";
import { OpenNow, TodayRow } from "@/components/template-two/OpenNow";
import { Plate } from "@/components/template-two/Plate";
import { Reserve } from "@/components/template-two/Reserve";
import { hero, menu, place, reviews, story, waLink } from "./content";

import "./template-two.css";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--t2-font", display: "swap" });

export const metadata: Metadata = {
  title: `${place.name} · ${place.tagline} (Template 2)`,
  description: "Template 2 de TuBio: landing para restaurante con carta, pedidos y reservas por WhatsApp y horario en vivo.",
  // Restaurante de muestra: no debe aparecer en Google como si fuera real.
  robots: { index: false, follow: true },
};

export const viewport: Viewport = { themeColor: "#f4ead5", colorScheme: "light" };

const heroDish = menu[1].dishes[0];
const ribbon = ["Bandeja de leña", "Empanadas de pipián", "Ajiaco de la abuela", "Arepa de chócolo", "Postre de natas", "Café de Jardín"];

function Flame() {
  return <svg viewBox="0 0 32 40" aria-hidden="true"><path d="M16 2c2 7 10 11 10 22a10 10 0 0 1-20 0c0-6 3-9 5-12 0 4 2 6 4 7-1-6 0-12 1-17Z" /></svg>;
}

export default function TemplateTwoPage() {
  return (
    <div className={`t2 ${bricolage.variable}`}>
      <div className="t2-strip">
        <OpenNow />
        <span className="t2-strip-sep" aria-hidden="true">✺</span>
        <span>{place.deliveryNote}</span>
        <span className="t2-strip-sep" aria-hidden="true">✺</span>
        <a href={`tel:${place.phone.replaceAll(" ", "")}`}>{place.phone}</a>
      </div>

      <header className="t2-header">
        <a href="#top" className="t2-logo" aria-label={`${place.name}, inicio`}><Flame />{place.name}</a>
        <nav aria-label="Secciones">
          <a href="#carta">Carta</a>
          <a href="#historia">Historia</a>
          <a href="#reservas">Reservas</a>
        </nav>
        <a href="#carta" className="t2-btn t2-btn-red t2-btn-small">Pedir a domicilio</a>
      </header>

      <main id="top">
        <section className="t2-hero">
          <div className="t2-hero-copy">
            <p className="t2-kicker">{hero.kicker}</p>
            <h1>{hero.title.map((line, i) => <span key={line} className={i ? "t2-h1-accent" : undefined}>{line}</span>)}</h1>
            <p className="t2-lead">{hero.body}</p>
            <div className="t2-actions">
              <a className="t2-btn t2-btn-red" href="#carta">Ver la carta y pedir</a>
              <a className="t2-btn t2-btn-line" href="#reservas">Reservar mesa</a>
            </div>
            <p className="t2-rating"><span aria-hidden="true">★★★★★</span> <b>{place.rating.toLocaleString("es-CO")}</b> · {place.reviews.toLocaleString("es-CO")} reseñas en Google</p>
          </div>

          <div className="t2-hero-art">
            <div className="t2-sun" aria-hidden="true" />
            <Plate blobs={heroDish.plate} label={`Ilustración de la ${heroDish.name}`} className="t2-hero-plate" />
            <svg className="t2-sticker" viewBox="0 0 200 200" aria-hidden="true">
              <defs><path id="t2-circle" d="M100,100 m-72,0 a72,72 0 1,1 144,0 a72,72 0 1,1 -144,0" /></defs>
              <circle cx="100" cy="100" r="96" />
              <g className="t2-sticker-spin">
                <text><textPath href="#t2-circle" textLength="452">{`${place.since.toUpperCase()} ✺ COCINA DE LEÑA ✺ MEDELLÍN ✺ `}</textPath></text>
              </g>
              <g className="t2-sticker-flame" transform="translate(84 80)"><path d="M16 2c2 7 10 11 10 22a10 10 0 0 1-20 0c0-6 3-9 5-12 0 4 2 6 4 7-1-6 0-12 1-17Z" /></g>
            </svg>
            <span className="t2-callout t2-callout-a">Frijoles <b>6 h</b> en leña</span>
            <span className="t2-callout t2-callout-b">Arepa de maíz <b>molido en casa</b></span>
          </div>
        </section>

        <div className="t2-ribbon" aria-hidden="true">
          <div className="t2-ribbon-track">
            {[...ribbon, ...ribbon].map((item, i) => <span key={`${item}-${i}`}>{item}<i>✺</i></span>)}
          </div>
        </div>

        <section id="carta" className="t2-section">
          <header className="t2-section-head">
            <p className="t2-kicker">La carta</p>
            <h2>Escoge, suma y te llega <em>calientico</em>.</h2>
            <p>Arma tu pedido aquí y lo recibimos por WhatsApp con el total ya calculado.</p>
          </header>
          <Menu />
        </section>

        <section id="historia" className="t2-story">
          <div className="t2-story-art" aria-hidden="true">
            <div className="t2-fogon">
              <i /><i /><i />
              <div className="t2-fogon-pot" />
              <div className="t2-fogon-base" />
            </div>
          </div>
          <div className="t2-story-copy">
            <p className="t2-kicker">Nuestra historia</p>
            <h2>{story.title}</h2>
            <p>{story.body}</p>
            <dl>
              {story.facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}
            </dl>
          </div>
        </section>

        <section className="t2-section t2-reviews" aria-labelledby="t2-reviews-title">
          <header className="t2-section-head">
            <p className="t2-kicker">Lo que dice la gente</p>
            <h2 id="t2-reviews-title">Mesas llenas, platos <em>limpios</em>.</h2>
          </header>
          <div className="t2-notes">
            {reviews.map((r, i) => (
              <figure key={r.author} className={`t2-note t2-note-${i}`}>
                <blockquote>“{r.text}”</blockquote>
                <figcaption>{r.author} · <span>{r.source}</span></figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section id="reservas" className="t2-section t2-visit">
          <div className="t2-visit-card t2-visit-reserve">
            <p className="t2-kicker">Reservas</p>
            <h2>Te guardamos la mesa.</h2>
            <Reserve />
          </div>
          <div className="t2-visit-card t2-visit-info">
            <p className="t2-kicker">Visítanos</p>
            <h2>{place.address}</h2>
            <OpenNow />
            <TodayRow />
            <div className="t2-actions">
              <a className="t2-btn t2-btn-line" href={place.mapsUrl} target="_blank" rel="noopener noreferrer">Cómo llegar ↗</a>
              <a className="t2-btn t2-btn-line" href={waLink(`¡Hola, ${place.name}! Tengo una pregunta.`)} target="_blank" rel="noopener noreferrer">Escríbenos</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="t2-footer">
        <p className="t2-footer-word" aria-hidden="true">{place.name}</p>
        <div className="t2-footer-row">
          <span>{place.tagline} · {place.since}</span>
          <a href={place.instagram} target="_blank" rel="noopener noreferrer">Instagram ↗</a>
          <Link href="/">Plantilla creada por <b>TuBio</b></Link>
        </div>
      </footer>
    </div>
  );
}
