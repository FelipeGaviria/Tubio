import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// Imagen que aparece al compartir el enlace del club en WhatsApp, Instagram, LinkedIn, X, etc.
export const alt = "Rotaract Nuevo Medellín · La app del club";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const asDataUrl = async (file: string) => `data:image/png;base64,${(await readFile(join(process.cwd(), "public", file))).toString("base64")}`;

export default async function RotaractOpengraphImage() {
  const [logo, icon, friends] = await Promise.all([
    asDataUrl("images/clubs/rotaract-nuevo-medellin.png"),
    asDataUrl("icons/rotaract/icon-192.png"),
    asDataUrl("images/clubs/rotafriends.png"),
  ]);
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", background: "linear-gradient(135deg, #ffffff 0%, #fff4f9 55%, #fde7f1 100%)", padding: "56px 64px", fontFamily: "sans-serif" }}>
        <div style={{ position: "absolute", right: -120, top: -160, width: 520, height: 520, borderRadius: 520, background: "#d41367", opacity: 0.08, display: "flex" }} />
        <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} width={364} height={127} alt="" />
            <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "10px 20px 10px 10px", borderRadius: 999, background: "#ffffff", boxShadow: "0 8px 24px rgba(212,19,103,.15)" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={icon} width={52} height={52} alt="" style={{ borderRadius: 14 }} />
              <span style={{ fontSize: 24, fontWeight: 700, color: "#151a2d" }}>Instálala en tu celular</span>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: 36, width: 560 }}>
            <span style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.02, color: "#151a2d", letterSpacing: -2 }}>La app del club</span>
            <span style={{ fontSize: 30, lineHeight: 1.3, color: "#5d6480", marginTop: 16 }}>Reuniones, actas, eventos y tesorería en un solo lugar.</span>
            <span style={{ display: "flex", marginTop: 26, fontSize: 24, fontWeight: 700, color: "#d41367" }}>Gente de acción · Medellín</span>
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={friends} alt="" width={600} height={288} style={{ position: "absolute", right: 36, bottom: 0 }} />
      </div>
    ),
    size,
  );
}
