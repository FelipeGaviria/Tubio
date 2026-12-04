import type { IconName } from "@/components/rotaract/Icon";
import { daysUntil, shift } from "@/lib/rotaract/dates";
import type { ClubData, EventType } from "@/lib/rotaract/types";

export type ItemType = EventType | "cumple";
export const TYPES: Record<ItemType, { label: string; plural: string; color: string; icon: IconName }> = {
  reunion: { label: "Reunión", plural: "Reuniones", color: "var(--rx-c-reunion)", icon: "meeting" },
  evento: { label: "Evento", plural: "Eventos", color: "var(--rx-c-evento)", icon: "spark" },
  obra: { label: "Obra", plural: "Obras", color: "var(--rx-c-obra)", icon: "hammer" },
  cumple: { label: "Cumpleaños", plural: "Cumpleaños", color: "var(--rx-c-cumple)", icon: "cake" },
};
export type AgendaItem = { key: string; type: ItemType; title: string; date: string; time: string; place: string; note: string; eventId?: string; memberId?: string };

/** Todo lo que pasa un día: eventos (por tipo), reuniones registradas y cumpleaños de socios activos. */
export function itemsOn(data: ClubData, day: string): AgendaItem[] {
  const out: AgendaItem[] = data.events.filter((e) => e.date === day).map((e) => ({ key: e.id, type: e.type ?? "evento", title: e.title, date: day, time: e.time, place: e.place, note: e.note, eventId: e.id }));
  const session = data.sessions.find((s) => s.date === day && s.held && Object.keys(s.marks).length);
  if (session && !out.some((x) => x.type === "reunion")) out.push({ key: `s-${day}`, type: "reunion", title: "Reunión del club", date: day, time: "", place: "", note: "" });
  for (const m of data.members) {
    if (!m.birthday || m.retired || m.birthday.slice(5) !== day.slice(5)) continue;
    out.push({ key: `b-${m.id}-${day}`, type: "cumple", title: `Cumpleaños de ${m.name.split(" ")[0]}`, date: day, time: "", place: "", note: "", memberId: m.id });
  }
  return out.sort((a, b) => a.time.localeCompare(b.time));
}
export function itemsBetween(data: ClubData, from: string, days: number) {
  const out: AgendaItem[] = [];
  for (let i = 0; i <= days; i++) out.push(...itemsOn(data, shift(from, i)));
  return out;
}
export function itemsOfYear(data: ClubData, year: number, type: ItemType) {
  const out: AgendaItem[] = [];
  for (let d = `${year}-01-01`; d <= `${year}-12-31`; d = shift(d, 1)) out.push(...itemsOn(data, d).filter((x) => x.type === type));
  return out;
}
/** Color según qué tan cerca está (como en la versión anterior). */
export function proximity(date: string) { const d = daysUntil(date); return d < 0 ? "rx-past" : d <= 3 ? "rx-imminent" : d <= 7 ? "rx-soon" : d <= 21 ? "rx-near" : "rx-later"; }

/** Ícono y color de cada fecha según su naturaleza. */
export function kindOf(x: AgendaItem): { icon: IconName; color: string } {
  if (/navidad|novena|pesebre|aguinaldo/i.test(x.title)) return { icon: "tree", color: "#1f7a45" };
  if (x.type === "cumple") return { icon: "cake", color: "#d62839" };
  if (x.type === "obra") return { icon: "dog", color: "#d69e00" };
  if (x.type === "reunion") return { icon: "meeting", color: "#2f5bd3" };
  return { icon: "sun", color: "#7c3aed" };
}
