import { jsPDF } from "jspdf";
import type { AttendanceReport } from "@/lib/attendance-report";

/**
 * Acta de Rotaract en PDF: compacta y elegante. Encabezado con logo, bloque de asistencia arriba,
 * orden del día con el desarrollo de cada punto pegado, responsabilidades y firmas.
 * (Toastmasters sigue con su propio formato en lib/attendance-report.ts).
 */
const C = { brand: "#d41367", gold: "#c9a227", ink: "#1b1d26", muted: "#6b6f7d", faint: "#a3a7b3", line: "#e6e3ea", tint: "#fbf4f7", ok: "#15803d", warn: "#b45309", bad: "#c2261f" };
const M = 16, W = 210 - M * 2, BOTTOM = 276;

export function createActaPdf(report: AttendanceReport, logo?: string) {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const date = new Date(`${report.date}T12:00:00`);
  const longDate = new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(date);
  const shortDate = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", year: "numeric" }).format(date).replace(".", "");
  pdf.setProperties({ title: `${report.title} - Acta ${report.date}`, subject: "Acta de reunión", author: report.title });

  const font = (size: number, style: "normal" | "bold" | "italic" = "normal", color = C.ink) => { pdf.setFont("helvetica", style); pdf.setFontSize(size); pdf.setTextColor(color); };
  const wrap = (s: string, w: number) => pdf.splitTextToSize(s, w) as string[];
  let y = 0;

  function band(first: boolean) {
    pdf.setFillColor(C.brand); pdf.rect(0, 0, 210, 2.6, "F");
    pdf.setFillColor(C.gold); pdf.rect(0, 2.6, 210, 0.6, "F");
    if (!first) { font(8, "bold", C.muted); pdf.text(`${report.title.toUpperCase()}  ·  ACTA DEL ${shortDate.toUpperCase()}`, M, 11); y = 18; return; }
    if (logo) pdf.addImage(logo, "PNG", M, 10, 44, 15.3, "logo", "FAST");
    font(7.5, "bold", C.brand); pdf.text("ACTA DE REUNIÓN", 210 - M, 14, { align: "right", charSpace: 0.6 });
    font(15, "bold"); pdf.text(longDate.charAt(0).toUpperCase() + longDate.slice(1), 210 - M, 21.5, { align: "right" });
    font(9, "normal", C.muted); pdf.text(report.minutes?.title?.trim() || report.meetingLabel, 210 - M, 26.5, { align: "right" });
    pdf.setDrawColor(C.line); pdf.setLineWidth(0.3); pdf.line(M, 31, 210 - M, 31);
    y = 37;
  }
  const room = (h: number) => { if (y + h > BOTTOM) { pdf.addPage(); band(false); } };
  function section(title: string) {
    room(12);
    pdf.setFillColor(C.brand); pdf.rect(M, y - 3.2, 1.1, 4.2, "F");
    font(8, "bold", C.ink); pdf.text(title.toUpperCase(), M + 3.2, y, { charSpace: 0.5 });
    y += 5;
  }

  band(true);

  // ---- Asistencia: un bloque compacto arriba ----
  const present = report.people.filter((p) => p.mark === "present" || p.mark === "virtual");
  const excused = report.people.filter((p) => p.mark === "excused");
  const absent = report.people.filter((p) => p.mark === "absent");
  if (!report.held) {
    pdf.setFillColor(C.tint); pdf.roundedRect(M, y, W, 12, 2.5, 2.5, "F");
    font(9.5, "italic", C.muted); pdf.text("No hubo reunión en esta fecha: no suma asistencias ni ausencias.", M + 5, y + 7.5);
    y += 18;
  } else {
    const cols = 3, colW = (W - 10) / cols, rowH = 4.6;
    const rows = Math.max(1, Math.ceil(present.length / cols));
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(8);
    const others = [excused.length ? `Excusas: ${excused.map((p) => p.name).join(", ")}` : "", absent.length ? `Ausentes: ${absent.map((p) => p.name).join(", ")}` : ""].filter(Boolean).flatMap((s) => wrap(s, W - 10));
    const h = 15 + rows * rowH + (others.length ? others.length * 3.8 + 3 : 0) + 3;
    room(h);
    pdf.setFillColor(C.tint); pdf.setDrawColor("#f1dbe6"); pdf.setLineWidth(0.25); pdf.roundedRect(M, y, W, h, 3, 3, "FD");
    font(20, "bold", C.brand); pdf.text(String(present.length), M + 5, y + 10.5);
    const nW = pdf.getTextWidth(String(present.length));
    font(9, "bold"); pdf.text(present.length === 1 ? "asistente" : "asistentes", M + 7 + nW, y + 10.5);
    const chips: [string, number, string][] = [["Presentes", present.length, C.ok], ["Excusas", excused.length, C.warn], ["Ausentes", absent.length, C.bad]];
    let cx = 210 - M - 5;
    for (const [label, n, color] of [...chips].reverse()) {
      font(7.5, "bold", color); const t = `${label} ${n}`; const tw = pdf.getTextWidth(t);
      cx -= tw; pdf.text(t, cx, y + 9.5); pdf.setFillColor(color); pdf.circle(cx - 2.2, y + 8.6, 0.9, "F"); cx -= 7;
    }
    let ty = y + 17;
    if (!present.length) { font(8.5, "italic", C.muted); pdf.text("Sin asistencias registradas.", M + 5, ty); }
    present.forEach((p, i) => {
      const x = M + 5 + (i % cols) * colW, yy = ty + Math.floor(i / cols) * rowH;
      font(8.5, "bold"); const name = wrap(p.name, colW - 4)[0]; pdf.text(name, x, yy);
      if (p.role && !["socio", "socio/a", "sin cargo"].includes(p.role.toLowerCase())) { const nw = pdf.getTextWidth(name); font(6.8, "normal", C.faint); if (nw + 2 + pdf.getTextWidth(p.role) < colW - 3) pdf.text(p.role, x + nw + 1.6, yy); }
    });
    ty += rows * rowH;
    if (others.length) { ty += 1.5; pdf.setDrawColor("#efd9e3"); pdf.line(M + 5, ty - 2.2, 210 - M - 5, ty - 2.2); font(8, "normal", C.muted); others.forEach((l) => { ty += 3.8; pdf.text(l, M + 5, ty - 0.6); }); }
    y += h + 7;
  }

  // ---- Orden del día con su desarrollo pegado ----
  const mins = report.minutes;
  const agenda = (mins?.agenda ?? (mins?.points ?? []).map((title) => ({ title, details: "" }))).filter((a) => a.title.trim());
  if (agenda.length) {
    section("Orden del día");
    agenda.forEach((item, i) => {
      font(9.5, "bold"); const title = wrap(item.title.trim(), W - 10);
      font(9, "normal"); const body = item.details.trim() ? item.details.trim().split(/\n+/).flatMap((p) => wrap(p, W - 10)) : [];
      room(6 + title.length * 4.6 + Math.min(body.length, 3) * 4.3);
      pdf.setFillColor(C.brand); pdf.circle(M + 2.6, y - 1.2, 2.6, "F");
      font(7.5, "bold", "#ffffff"); pdf.text(String(i + 1), M + 2.6, y - 0.1, { align: "center" });
      font(9.5, "bold"); title.forEach((l, k) => pdf.text(l, M + 8, y + k * 4.6)); y += title.length * 4.6;
      font(9, "normal", "#3d4150");
      body.forEach((l) => { room(4.3); pdf.text(l, M + 8, y); y += 4.3; });
      y += 2.6;
    });
    y += 2;
  }

  if (mins?.notes?.trim()) {
    section("Notas");
    font(9, "normal", "#3d4150");
    mins.notes.trim().split(/\n+/).flatMap((p) => wrap(p, W)).forEach((l) => { room(4.3); pdf.text(l, M, y); y += 4.3; });
    y += 4;
  }

  const tasks = (mins?.responsibilities ?? []).filter((r) => r.trim());
  if (tasks.length) {
    section("Responsabilidades");
    tasks.forEach((t) => {
      font(9, "normal", "#3d4150"); const lines = wrap(t.trim(), W - 8);
      room(lines.length * 4.3 + 1.5);
      pdf.setDrawColor(C.gold); pdf.setLineWidth(0.35); pdf.roundedRect(M + 0.4, y - 3, 3, 3, 0.6, 0.6, "S");
      lines.forEach((l, k) => pdf.text(l, M + 6, y + k * 4.3)); y += lines.length * 4.3 + 1.5;
    });
    y += 4;
  }

  // ---- Firmas ----
  room(26);
  y += 14;
  pdf.setDrawColor("#c9ccd5"); pdf.setLineWidth(0.3);
  [[M, "Presidencia"], [M + W / 2 + 6, "Secretaría"]].forEach(([x, label]) => {
    pdf.line(x as number, y, (x as number) + W / 2 - 6, y);
    font(7.5, "bold", C.muted); pdf.text(String(label).toUpperCase(), x as number, y + 4.5, { charSpace: 0.4 });
  });

  // ---- Pie ----
  const total = pdf.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    pdf.setPage(i);
    pdf.setDrawColor(C.line); pdf.setLineWidth(0.25); pdf.line(M, 284, 210 - M, 284);
    font(7, "normal", C.faint); pdf.text(`${report.title}  ·  Acta del ${shortDate}`, M, 288.5);
    pdf.text(`${i} / ${total}`, 210 - M, 288.5, { align: "right" });
  }
  return pdf;
}
