import type { Metadata, Viewport } from "next";
import { Fraunces } from "next/font/google";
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

export const viewport: Viewport = { width: "device-width", initialScale: 1, maximumScale: 1, userScalable: false, viewportFit: "cover", themeColor: "#f6f7fc" };

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Rotaract Nuevo Medellín",
  url: `${site.url}/rotaract`,
  logo: `${site.url}/images/clubs/rotaract-nuevo-medellin.png`,
  sameAs: ["https://www.instagram.com/rtc.nuevomedellin/"],
  address: { "@type": "PostalAddress", addressLocality: "Medellín", addressCountry: "CO" },
};

// Serifa para los números y títulos grandes de las tarjetas (se empaqueta con el sitio, sin llamadas externas).
const serif = Fraunces({ subsets: ["latin"], variable: "--font-rx-serif", display: "swap" });

export default function RotaractPage() {
  return <div className={serif.variable}>
    {/* Texto para buscadores y lectores de pantalla: la app en sí requiere cuenta. */}
    <h1 className="rx-sr">Rotaract Nuevo Medellín</h1>
    <p className="rx-sr">{description}</p>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    <RotaractApp />
  </div>;
}
