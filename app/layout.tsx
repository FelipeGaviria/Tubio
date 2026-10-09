import type { Metadata, Viewport } from "next";
import { Bebas_Neue, Inter, Oswald, Roboto } from "next/font/google";
import Script from "next/script";

import { site } from "@/content/site";
import { InstallPromptProvider } from "@/components/InstallPromptProvider";

import "./globals.css";
import "./club-app.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const bebasNeue = Bebas_Neue({ weight: "400", subsets: ["latin"], variable: "--font-display", display: "swap" });
const oswald = Oswald({ subsets: ["latin"], variable: "--font-mero-display", display: "swap" });
const roboto = Roboto({ subsets: ["latin"], variable: "--font-mero-body", display: "swap" });

export const metadata: Metadata = {
  applicationName: "TuBio",
  appleWebApp: {
    capable: true,
    title: "TuBio",
    statusBarStyle: "default",
  },
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} | ${site.tagline}`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  keywords: ["diseno web", "landing pages", "paginas web", "Next.js", "Vercel", "Colombia", "TuBio"],
  authors: [{ name: "TuBio" }],
  creator: "TuBio",
  publisher: "TuBio",
  category: "technology",
  robots: { index: true, follow: true },
  openGraph: {
    title: `${site.name} | ${site.tagline}`,
    description: site.description,
    type: "website",
    locale: "es_CO",
    siteName: site.name,
    url: site.url,
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} | ${site.tagline}`,
    description: site.description,
  },
};

export const viewport: Viewport = {
  themeColor: "#080808",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${inter.variable} ${bebasNeue.variable} ${oswald.variable} ${roboto.variable}`}>
      <body>
        <InstallPromptProvider>{children}</InstallPromptProvider>
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-H4HYSL5QGX"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-H4HYSL5QGX');
          `}
        </Script>
      </body>
    </html>
  );
}
