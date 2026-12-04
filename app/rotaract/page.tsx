import type { Metadata, Viewport } from "next";
import fs from "node:fs";
import path from "node:path";
import localFont from "next/font/local";
import { RotaractApp } from "@/components/RotaractApp";
import { site } from "@/content/site";

import "./rotaract.css";

const title = "Rotaract Nuevo Medellín · La app del club";
const description = "Reuniones, actas, eventos, obras, cumpleaños y tesorería de Rotaract Nuevo Medellín en un solo lugar. Instálala en tu celular.";

export const metadata: Metadata = {
  applicationName: "Rotaract Nuevo Medellín",
  manifest: "/icons/rotaract/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Rotaract", statusBarStyle: "default" },
  title: { absolute: title },
  description,
  keywords: ["Rotaract", "Rotaract Nuevo Medellín", "Rotaract Medellín", "club Rotaract", "Rotary Medellín", "voluntariado Medellín", "jóvenes Medellín"],
  alternates: { canonical: "/rotaract" },
  robots: { index: true, follow: true },
  openGraph: { title, description, url: "/rotaract", siteName: "Rotaract Nuevo Medellín", locale: "es_CO", type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, maximumScale: 1, userScalable: false, viewportFit: "cover", themeColor: "#f5f4f7" };

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Rotaract Nuevo Medellín",
  url: `${site.url}/rotaract`,
  logo: `${site.url}/images/clubs/rotaract-nuevo-medellin.png`,
  sameAs: ["https://www.instagram.com/rtc.nuevomedellin/"],
  address: { "@type": "PostalAddress", addressLocality: "Medellín", addressCountry: "CO" },
};

// Tipografías guardadas en el proyecto (licencia OFL): la compilación no depende de descargarlas de Google.
// Exo 2 para títulos y cifras, Work Sans para leer, Playfair Display itálica solo para las frases del inicio.
const display = localFont({ src: "./fonts/exo2.woff2", variable: "--font-rx-display", display: "swap", weight: "400 800" });
const body = localFont({ src: "./fonts/worksans.woff2", variable: "--font-rx-body", display: "swap", weight: "400 600" });
const quote = localFont({ src: "./fonts/playfair-italic.woff2", variable: "--font-rx-quote", display: "swap", weight: "400", style: "italic" });

/** Fotos de la espiral del inicio: todo lo que haya en public/images/clubs/rotaract-espiral (se lee al compilar). */
function spiralPhotos() {
  const dir = path.join(process.cwd(), "public/images/clubs/rotaract-espiral");
  try { return fs.readdirSync(dir).filter((f) => /\.(png|jpe?g|webp|avif)$/i.test(f)).sort().map((f) => `/images/clubs/rotaract-espiral/${f}`); }
  catch { return []; }
}

export default function RotaractPage() {
  return <div className={`${display.variable} ${body.variable} ${quote.variable}`}>
    {/* Texto para buscadores y lectores de pantalla: la app en sí requiere cuenta. */}
    <h1 className="rx-sr">Rotaract Nuevo Medellín</h1>
    <p className="rx-sr">{description}</p>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    <RotaractApp photos={spiralPhotos()} />
  </div>;
}
