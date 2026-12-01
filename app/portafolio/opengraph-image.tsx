import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// Imagen que aparece al compartir el portafolio.
export const alt = "Portafolio de Felipe Gaviria Vásquez";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function PortfolioOpengraphImage() {
  const photo = `data:image/jpeg;base64,${(await readFile(join(process.cwd(), "public/images/portfolio/pfp.jpeg"))).toString("base64")}`;
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#f4f4f0", color: "#11151b", padding: "70px 80px", alignItems: "center", gap: 70 }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 26 }}>
          <span style={{ fontSize: 26, letterSpacing: 4, color: "#5b6470" }}>PORTAFOLIO · MEDELLÍN</span>
          <span style={{ fontSize: 84, fontWeight: 800, lineHeight: 1, letterSpacing: -2 }}>Felipe Gaviria</span>
          <span style={{ fontSize: 32, lineHeight: 1.35, color: "#2c333d" }}>Estrategia de marca · Dirección creativa · Producción audiovisual</span>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo} width={340} height={340} alt="" style={{ borderRadius: 999, objectFit: "cover" }} />
      </div>
    ),
    size,
  );
}
