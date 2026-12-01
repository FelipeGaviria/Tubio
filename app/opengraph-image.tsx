import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// Imagen que aparece al compartir TuBio en WhatsApp, LinkedIn, X, etc.
export const alt = "TuBio · Diseño de páginas web y landings en Colombia";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const asDataUrl = async (file: string, mime: string) =>
  `data:${mime};base64,${(await readFile(join(process.cwd(), "public", file))).toString("base64")}`;

export default async function OpengraphImage() {
  const [guy, logo] = await Promise.all([asDataUrl("guy-pro-max.png", "image/png"), asDataUrl("logo-tubio.png", "image/png")]);
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "radial-gradient(circle at 70% 45%, #3a4240 0%, #262b2a 45%, #161a19 100%)", color: "#eef1ee", padding: "64px 72px", position: "relative" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "60%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} width={64} height={64} alt="" />
            <span style={{ fontSize: 34, fontWeight: 700, letterSpacing: 2 }}>TUBIO</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 92, fontWeight: 800, lineHeight: 0.95, letterSpacing: -2 }}>
            <span>Tu idea.</span>
            <span>Tu estilo.</span>
            <span>TuBio.</span>
          </div>
          <span style={{ fontSize: 28, color: "#aeb6b2" }}>Páginas web y landings en Colombia</span>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={guy} alt="" height={600} style={{ position: "absolute", right: 40, bottom: -20 }} />
      </div>
    ),
    size,
  );
}
