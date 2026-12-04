import { same, type ClubData } from "@/lib/rotaract/types";

/**
 * Fusión de 3 vías (portada del handoff): base = lo último guardado, mine = este dispositivo, theirs = el servidor.
 * Se fusiona por elemento (socio, evento, reunión, pago, movimiento): si dos personas editan cosas distintas, nadie pierde lo suyo.
 * Si editan el mismo elemento, gana el último en guardar.
 */
export function mergeList<T extends object>(base: T[] = [], mine: T[] = [], theirs: T[] = [], key: keyof T): T[] {
  const B = new Map(base.map((x) => [x[key], x])), M = new Map(mine.map((x) => [x[key], x]));
  const out = new Map(theirs.map((x) => [x[key], x]));
  for (const [k, v] of M) if (!B.has(k) || !same(B.get(k), v)) out.set(k, v);
  for (const k of B.keys()) if (!M.has(k)) out.delete(k);
  return [...out.values()];
}

export function mergeObj<T>(base: Record<string, T> = {}, mine: Record<string, T> = {}, theirs: Record<string, T> = {}): Record<string, T> {
  const out = { ...theirs };
  for (const k of new Set([...Object.keys(base), ...Object.keys(mine)])) {
    if (!(k in mine)) delete out[k];
    else if (!same(base[k], mine[k])) out[k] = mine[k];
  }
  return out;
}

export function merge3(base: ClubData, mine: ClubData, theirs: ClubData): ClubData {
  const bt = base.treasury, mt = mine.treasury, tt = theirs.treasury;
  return {
    members: mergeList(base.members, mine.members, theirs.members, "id"),
    events: mergeList(base.events, mine.events, theirs.events, "id"),
    sessions: mergeList(base.sessions, mine.sessions, theirs.sessions, "date"),
    nudges: mergeList(base.nudges ?? [], mine.nudges ?? [], theirs.nudges ?? [], "id"),
    treasury: {
      plans: mergeObj(bt.plans, mt.plans, tt.plans),
      payments: mergeList(bt.payments, mt.payments, tt.payments, "id"),
      movements: mergeList(bt.movements, mt.movements, tt.movements, "id"),
      settings: same(bt.settings, mt.settings) ? tt.settings : mt.settings,
      products: mergeList(bt.products, mt.products, tt.products, "id"),
      sales: mergeList(bt.sales, mt.sales, tt.sales, "id"),
    },
  };
}
