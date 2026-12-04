import type { Minutes } from "@/lib/rotaract-minutes";

/** Datos del club v2. Todo campo nuevo es opcional: los datos v1 se leen sin pérdida. */
export type Mark = "present" | "absent" | "excused";
export type Member = {
  id: string; name: string; joined: string; retired?: string;
  applicant?: boolean; applicantMeetings?: boolean[]; applicantWorks?: boolean[];
  cargo?: string; cc?: string; phone?: string; email?: string; birthday?: string;
  nickname?: string; rotaryId?: string;
};
/** Cómo se muestra a una persona: su apodo si lo tiene. */
export const alias = (m: { name: string; nickname?: string }) => m.nickname?.trim() || m.name;
export type Meeting = { date: string; held: boolean; marks: Record<string, Mark>; minutes?: Minutes; reason?: string };
export type EventType = "reunion" | "evento" | "obra";
export type ClubEvent = { id: string; title: string; date: string; time: string; place: string; note: string; type?: EventType };
export type TreasuryPlan = "monthly" | "semester" | "annual";
export type TreasuryPayment = { id: string; memberId: string; plan: TreasuryPlan; period: string; amount: number; paidAt: string };
export type Movement = { id: string; date: string; kind: "in" | "out"; amount: number; concept: string };
export type TreasurySettings = { opening?: { amount: number; date: string }; goals?: Record<string, number> };
/** Ventas activas: productos con inventario y cada venta registrada (suma a la caja). */
export type Product = { id: string; name: string; price: number; stock: number; archived?: boolean };
export type Sale = { id: string; productId: string; qty: number; amount: number; date: string };
export type TreasuryData = { plans: Record<string, TreasuryPlan>; payments: TreasuryPayment[]; movements: Movement[]; settings: TreasurySettings; products: Product[]; sales: Sale[] };
/** Detalle entre socios (abrazo, amenaza por convivencia, aires navideños): le llega a la otra persona en sus notificaciones. */
export type NudgeKind = "abrazo" | "amenaza" | "navidad" | "susto";
export type Nudge = { id: string; kind: NudgeKind; from: string; fromName: string; to: string; at: string };
export const NUDGE: Record<NudgeKind, { action: string; got: string; icon: "heart" | "skull" | "tree" | "ghost"; tone: string }> = {
  abrazo: { action: "Enviar un abrazo", got: "te ha enviado un abrazo", icon: "heart", tone: "#e0335f" },
  amenaza: { action: "Amenazar por convivencia", got: "te ha amenazado por convivencia", icon: "skull", tone: "#6d3fd1" },
  navidad: { action: "Enviar aires navideños", got: "te ha enviado aires navideños", icon: "tree", tone: "#1f7a45" },
  susto: { action: "Mandar un susto", got: "te ha mandado un susto", icon: "ghost", tone: "#7a1022" },
};
export type ClubData = { members: Member[]; sessions: Meeting[]; events: ClubEvent[]; treasury: TreasuryData; nudges: Nudge[] };

export type Module = "reuniones" | "actas" | "tesoreria" | "socios";
export const MODULES: { id: Module; label: string }[] = [
  { id: "reuniones", label: "Reuniones" }, { id: "actas", label: "Actas" }, { id: "tesoreria", label: "Tesorería" }, { id: "socios", label: "Socios" },
];
export type Perms = Partial<Record<Module, boolean>>;
export type Me = { id: string; email: string; name: string | null; birthday: string | null; status: "pendiente" | "activo" | "inactivo"; isAdmin: boolean; perms: Perms; memberId: string | null; mustChangePassword: boolean; cargo: string | null; cargoPeriod: string | null;
  lastName: string | null; nickname: string | null; phone: string | null; rotaryId: string | null;
  /** false = cuenta de antes de la lista de personas: aún debe confirmar cuál ficha es suya. */
  linkChecked: boolean;
  /** Datos personales nuevos (clave → texto) sin tener que tocar la base de datos. */
  extra: Record<string, string> };
/** Nombre para saludar: apodo o primer nombre. */
export const callName = (me: Pick<Me, "name" | "nickname">) => me.nickname?.trim() || (me.name ?? "").split(" ")[0];

/** Cargos de la junta: uno por persona y por año rotario. */
export const CARGOS = ["Presidente/a", "Vicepresidente/a", "Secretario/a", "Tesorero/a", "Macero/a", "ICO"];
/** Lo que se puede elegir al crear la cuenta. Socio/a y Aspirante los pueden tener varias personas. */
export const SIN_CARGO = "Sin cargo";
export const CARGOS_ELEGIBLES = [SIN_CARGO, ...CARGOS, "Socio/a", "Aspirante"];
export const CARGOS_REPETIBLES = new Set([SIN_CARGO, "Socio/a", "Aspirante"]);
/** Cargo oculto: no se elige, no aparece en Socios y tiene acceso total. Solo la cuenta del desarrollador. */
export const DEV = "Desarrollador";
/** Qué edita cada cargo además de lo que el admin le dé en Roles. */
export const CARGO_PERMS: Record<string, Module[]> = { "Tesorero/a": ["tesoreria"], "Secretario/a": ["actas", "reuniones"] };

/** Año rotario de cargos: cambia cada 1 de julio (el primero, el 1 de julio de 2027). */
export function cargoPeriod(d = new Date()) {
  const y = d.getFullYear(), start = d.getMonth() >= 6 ? y : y - 1;
  return `${start}-${start + 1}`;
}
/** ¿Le falta elegir cargo para este año rotario? (el desarrollador nunca) */
export const needsCargo = (me: Pick<Me, "cargo" | "cargoPeriod">) => me.cargo !== DEV && (!me.cargo || me.cargoPeriod !== cargoPeriod());
/** Permiso efectivo: admin, permiso dado en Roles o el que trae el cargo. */
export const canEdit = (me: Pick<Me, "isAdmin" | "perms" | "cargo">, m: Module) => me.isAdmin || !!me.perms[m] || !!(me.cargo && CARGO_PERMS[me.cargo]?.includes(m));

const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const arr = <T,>(v: unknown): T[] => Array.isArray(v) ? v as T[] : [];

export function emptyTreasury(): TreasuryData { return { plans: {}, payments: [], movements: [], settings: {}, products: [], sales: [] }; }
export function normalizeTreasury(v: unknown): TreasuryData {
  const t = obj(v) ? v : {};
  const s = obj(t.settings) ? t.settings : {};
  const opening = obj(s.opening) ? { amount: Math.max(0, Number(s.opening.amount) || 0), date: String(s.opening.date || "") } : undefined;
  return {
    plans: obj(t.plans) ? t.plans as Record<string, TreasuryPlan> : {},
    payments: arr<TreasuryPayment>(t.payments),
    movements: arr<Movement>(t.movements),
    settings: { ...(opening ? { opening } : {}), ...(obj(s.goals) ? { goals: s.goals as Record<string, number> } : {}) },
    products: arr<Product>(t.products).filter((p) => p && typeof p.id === "string"),
    sales: arr<Sale>(t.sales).filter((x) => x && typeof x.id === "string"),
  };
}
export function normalizeData(v: unknown): ClubData {
  const d = obj(v) ? v : {};
  return {
    members: arr<Member>(d.members).filter((m) => m && typeof m.id === "string"),
    sessions: arr<Meeting>(d.sessions).filter((s) => s && typeof s.date === "string").map((s) => ({ ...s, marks: obj(s.marks) ? s.marks : {} })),
    events: arr<ClubEvent>(d.events).filter((e) => e && typeof e.id === "string").map((e) => ({ ...e, time: e.time ?? "", place: e.place ?? "", note: e.note ?? "" })),
    treasury: normalizeTreasury(d.treasury),
    nudges: arr<Nudge>(d.nudges).filter((n) => n && typeof n.id === "string" && typeof n.to === "string" && typeof n.at === "string" && n.kind in NUDGE),
  };
}
export const emptyData = (): ClubData => ({ members: [], sessions: [], events: [], treasury: emptyTreasury(), nudges: [] });

/** Comparación estable: ignora el orden de claves y los indefinidos. */
export function canon(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canon).join(",")}]`;
  if (obj(v)) return `{${Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(",")}}`;
  return JSON.stringify(v ?? null);
}
export const same = (a: unknown, b: unknown) => canon(a) === canon(b);

/** Qué módulos tocó un cambio. Lo usa el servidor para validar permisos. */
export function touchedModules(before: ClubData, after: ClubData): Set<Module> {
  const out = new Set<Module>();
  if (!same(before.members, after.members)) out.add("socios");
  if (!same(before.treasury, after.treasury)) out.add("tesoreria");
  if (!same(before.events, after.events)) out.add("reuniones");
  // Una reunión vacía (creada solo para guardar su acta) no cuenta como cambio de Reuniones.
  const strip = (s: Meeting[]) => s.filter((x) => !x.held || x.reason || Object.keys(x.marks).length)
    .map((x) => ({ date: x.date, held: x.held, marks: x.marks, reason: x.reason })).sort((a, b) => a.date.localeCompare(b.date));
  const mins = (s: Meeting[]) => s.filter((x) => x.minutes).map((x) => [x.date, x.minutes]).sort();
  if (!same(strip(before.sessions), strip(after.sessions))) out.add("reuniones");
  if (!same(mins(before.sessions), mins(after.sessions))) out.add("actas");
  return out;
}
