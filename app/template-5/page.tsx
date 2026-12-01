import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";

import { Actions } from "@/components/template-five/Actions";
import { Icon } from "@/components/template-five/Icon";
import { featured, links, profile, socials } from "./content";

import "./template-five.css";

const geist = Geist({ subsets: ["latin"], variable: "--t5-font", display: "swap" });

export const metadata: Metadata = {
  title: `${profile.name} · ${profile.role} (Template 5)`,
  description: "Template 5 de TuBio: biolink limpio con enlaces, guardar contacto y compartir.",
  // Perfil de muestra: no debe aparecer en Google como si fuera real.
  robots: { index: false, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f5f3" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0c0d" },
  ],
};

const external = (href: string) => (href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {});

export default function TemplateFivePage() {
  return (
    <div className={`t5 ${geist.variable}`} style={{ "--t5-accent": profile.accent } as React.CSSProperties}>
      <div className="t5-bg" aria-hidden="true" />
      <main className="t5-card">
        <header className="t5-head">
          <div className="t5-avatar" aria-hidden="true"><span>{profile.initials}</span></div>
          <p className="t5-status"><i aria-hidden="true" />{profile.status}</p>
          <h1>
            {profile.name}
            {profile.verified && (
              <svg className="t5-verified" viewBox="0 0 24 24" role="img" aria-label="Perfil verificado"><path d="M12 2.5 14.4 4l2.8-.2 1.1 2.6 2.4 1.5-.6 2.8L21 13l-1.9 2.1.1 2.8-2.7.9-1.5 2.4-2.8-.6L9.9 21.5 8 19.6l-2.8.1-.9-2.7-2.4-1.5.6-2.8L1.5 10l1.9-2.1L3.3 5l2.7-.9L7.5 1.8l2.8.6L12 2.5Z" /><path className="t5-check" d="m8.2 12.2 2.6 2.5 5-5.2" /></svg>
            )}
          </h1>
          <p className="t5-role">{profile.role}</p>
          <p className="t5-location">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></svg>
            {profile.location}
          </p>
          <p className="t5-bio">{profile.bio}</p>
        </header>

        <nav className="t5-socials" aria-label="Redes y contacto">
          {socials.map((s) => (
            <a key={s.label} href={s.href} aria-label={s.label} title={s.label} {...external(s.href)}><Icon name={s.icon} /></a>
          ))}
        </nav>

        <Actions />

        <a className="t5-featured" href={featured.href} {...external(featured.href)}>
          <span className="t5-featured-art" aria-hidden="true"><i /><i /><i /></span>
          <span className="t5-featured-copy">
            <span className="t5-badge">{featured.badge}</span>
            <strong>{featured.title}</strong>
            <small>{featured.body}</small>
          </span>
          <span className="t5-featured-cta">{featured.cta} <span aria-hidden="true">→</span></span>
        </a>

        <ul className="t5-links">
          {links.map((link, i) => (
            <li key={link.title} style={{ "--i": i } as React.CSSProperties}>
              <a href={link.href} {...external(link.href)}>
                <span className="t5-link-icon"><Icon name={link.icon} /></span>
                <span className="t5-link-copy"><strong>{link.title}</strong><small>{link.note}</small></span>
                <svg className="t5-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8" /></svg>
              </a>
            </li>
          ))}
        </ul>

        <footer className="t5-footer">
          <Link href="/">Hecho con <b>TuBio</b></Link>
        </footer>
      </main>
    </div>
  );
}
