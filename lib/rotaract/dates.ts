/** Fechas en hora local (no UTC), como YYYY-MM-DD. */
const pad = (n: number) => String(n).padStart(2, "0");
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const at = (s: string) => new Date(`${s}T12:00:00`);
export const today = () => iso(new Date());
export const currentMonth = () => today().slice(0, 7);
export const shift = (date: string, days: number) => { const d = at(date); d.setDate(d.getDate() + days); return iso(d); };
export const shiftMonth = (month: string, delta: number) => { const d = at(`${month}-01`); d.setMonth(d.getMonth() + delta); return iso(d).slice(0, 7); };
export function lastSaturday() { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 1) % 7)); return iso(d); }
const cap = (s: string) => s ? s[0].toUpperCase() + s.slice(1) : s;
export const fmt = (date: string, opts: Intl.DateTimeFormatOptions) => cap(new Intl.DateTimeFormat("es-CO", opts).format(at(date)));
export const pretty = (date: string, short = false) => fmt(date, short ? { day: "numeric", month: "short" } : { weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const monthLabel = (month: string) => fmt(`${month}-01`, { month: "long", year: "numeric" });
export const timeLabel = (t: string) => { if (!t) return ""; const [h, m] = t.split(":").map(Number); return new Intl.DateTimeFormat("es-CO", { hour: "numeric", minute: "2-digit" }).format(new Date(2000, 0, 1, h, m)); };
export const daysUntil = (date: string) => Math.round((at(date).getTime() - at(today()).getTime()) / 86_400_000);
export const initials = (n: string) => n.trim().split(/\s+/).map((p) => p[0] || "").slice(0, 2).join("").toUpperCase();
export const money = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
export const norm = (s: string) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
export const uid = () => typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);

/** 42 días (6 semanas, lunes primero) para pintar un mes. */
export function monthGrid(month: string) {
  const first = at(`${month}-01`);
  const start = new Date(first);
  start.setDate(first.getDate() - ((first.getDay() + 6) % 7));
  return Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return iso(d); });
}
