import { cookies } from "next/headers";
import { canEdit, cargoPeriod, CARGOS, CARGOS_REPETIBLES, DEV, SIN_CARGO, normalizeData, type ClubData, type Me, type Member, type Module, type Perms } from "@/lib/rotaract/types";

/**
 * Cuentas de Rotaract con Supabase Auth (correo + contraseña) llamadas por REST desde el servidor.
 * El navegador solo guarda una cookie httpOnly: nunca ve los tokens ni la llave secreta.
 */
const URL_BASE = process.env.SUPABASE_URL ?? "https://qdxapfnjizissxgkhpxi.supabase.co";
const ANON = process.env.SUPABASE_ANON_KEY ?? "sb_publishable_VBhZcIj3KS9r1nxTaovmBA_QrVQzNzC";
const SECRET = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const ADMIN_EMAIL = (process.env.ROTARACT_ADMIN_EMAIL ?? "").trim().toLowerCase();
export const COOKIE = "tubio_rotaract_auth";
const COOKIE_AGE = 60 * 60 * 24 * 90; // 90 días: la sesión queda abierta en ese dispositivo

export const configured = () => Boolean(SECRET && ADMIN_EMAIL);

// Las llaves nuevas (sb_secret_…) van solo en apikey; las antiguas (JWT) también como Bearer.
const serviceHeaders = (): Record<string, string> => SECRET.startsWith("eyJ") ? { apikey: SECRET, Authorization: `Bearer ${SECRET}` } : { apikey: SECRET };
const json = { "content-type": "application/json" };

type Tokens = { a: string; r: string; e: number };
type Row = { user_id: string; email: string; name: string | null; birthday: string | null; status: Me["status"]; is_admin: boolean; perms: Perms | null; member_id: string | null; must_change_password: boolean; created_at?: string; cargo?: string | null; cargo_period?: string | null;
  last_name?: string | null; nickname?: string | null; phone?: string | null; rotary_id?: string | null; link_checked?: boolean | null; extra?: Record<string, string> | null };
export type ProfileRow = Row;

export const toMe = (r: Row): Me => ({ id: r.user_id, email: r.email, name: r.name, birthday: r.birthday, status: r.status, isAdmin: r.is_admin, perms: r.perms ?? {}, memberId: r.member_id, mustChangePassword: r.must_change_password, cargo: r.cargo ?? null, cargoPeriod: r.cargo_period ?? null,
  lastName: r.last_name ?? null, nickname: r.nickname ?? null, phone: r.phone ?? null, rotaryId: r.rotary_id ?? null,
  linkChecked: r.link_checked !== false, extra: r.extra && typeof r.extra === "object" ? r.extra : {} });

/* ---------- Supabase Auth ---------- */
async function auth(path: string, body: unknown, token?: string, method = "POST") {
  const r = await fetch(`${URL_BASE}/auth/v1/${path}`, { method, cache: "no-store", headers: { ...json, apikey: ANON, ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { ok: r.ok, status: r.status, body: await r.json().catch(() => ({})) as Record<string, unknown> };
}
const tokensFrom = (b: Record<string, unknown>): Tokens | null => typeof b.access_token === "string" && typeof b.refresh_token === "string"
  ? { a: b.access_token, r: b.refresh_token, e: Date.now() + (Number(b.expires_in) || 3600) * 1000 } : null;

export async function signUp(email: string, password: string) {
  const r = await auth("signup", { email, password });
  const user = r.body.user as { id?: string } | undefined;
  return { ok: r.ok, tokens: tokensFrom(r.body), userId: user?.id ?? (r.body.id as string | undefined), status: r.status, code: r.body.error_code as string | undefined };
}
export async function signIn(email: string, password: string) {
  const r = await auth("token?grant_type=password", { email, password });
  return { ok: r.ok, tokens: tokensFrom(r.body), userId: (r.body.user as { id?: string } | undefined)?.id, status: r.status };
}
export async function changeOwnPassword(access: string, password: string) { return (await auth("user", { password }, access, "PUT")).ok; }
export async function signOut(access: string) { await auth("logout", {}, access).catch(() => undefined); }

/* ---------- Admin API ---------- */
export async function adminSetPassword(userId: string, password: string) {
  const r = await fetch(`${URL_BASE}/auth/v1/admin/users/${userId}`, { method: "PUT", cache: "no-store", headers: { ...json, ...serviceHeaders() }, body: JSON.stringify({ password }) });
  return r.ok;
}
export async function adminDeleteUser(userId: string) {
  const r = await fetch(`${URL_BASE}/auth/v1/admin/users/${userId}`, { method: "DELETE", cache: "no-store", headers: serviceHeaders() });
  return r.ok;
}

/* ---------- Perfiles (tabla rotaract_profiles, solo con la llave secreta) ---------- */
async function rest(query: string, init: RequestInit = {}) {
  const r = await fetch(`${URL_BASE}/rest/v1/rotaract_profiles${query}`, { cache: "no-store", ...init, headers: { ...json, ...serviceHeaders(), Prefer: "return=representation", ...(init.headers ?? {}) } });
  if (!r.ok) {
    // PGRST204 = columna que no existe: falta correr el SQL nuevo en Supabase.
    const body = await r.text().catch(() => "");
    console.error("rotaract_profiles", r.status, body.slice(0, 300));
    throw new Error(r.status === 400 && /PGRST204|column/i.test(body) ? "perfiles sin columnas" : `perfiles ${r.status}`);
  }
  return await r.json().catch(() => []) as Row[];
}
export const getProfile = async (userId: string) => (await rest(`?user_id=eq.${encodeURIComponent(userId)}&select=*`))[0] ?? null;
export const listProfiles = () => rest("?select=*&order=created_at.asc");
export const updateProfile = async (userId: string, patch: Partial<Row>) => (await rest(`?user_id=eq.${encodeURIComponent(userId)}`, { method: "PATCH", body: JSON.stringify(patch) }))[0] ?? null;
export async function createProfile(userId: string, email: string) {
  const first = email === ADMIN_EMAIL;
  const rows = await rest("", { method: "POST", headers: { Prefer: "return=representation,resolution=ignore-duplicates" }, body: JSON.stringify({ user_id: userId, email, status: first ? "activo" : "pendiente", is_admin: first, ...(first ? { cargo: DEV } : {}) }) });
  return rows[0] ?? await getProfile(userId);
}
export const countPending = async () => (await rest("?status=eq.pendiente&select=user_id")).length;
/** Cargos de junta ya tomados este año rotario (por cuentas pendientes o activas), sin contar la propia. */
export async function takenCargos(exceptUserId = "") {
  const rows = await rest(`?cargo_period=eq.${cargoPeriod()}&status=neq.inactivo&select=user_id,cargo`);
  return rows.filter((r) => r.user_id !== exceptUserId && r.cargo && !CARGOS_REPETIBLES.has(r.cargo)).map((r) => r.cargo as string);
}
/** Error del índice único de la base (dos personas eligieron el mismo cargo al mismo tiempo). */
export const isTaken = (e: unknown) => e instanceof Error && e.message === "perfiles 409";
/** Mensaje claro cuando algo falla con la base de datos. */
export const failMessage = (e: unknown) => e instanceof Error && e.message === "perfiles sin columnas"
  ? "Falta actualizar la base de datos del club (el SQL nuevo en Supabase). Avísale al desarrollador."
  : "El servidor no respondió. Inténtalo de nuevo.";

/* ---------- Sesión en cookie ---------- */
async function readTokens(): Promise<Tokens | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  try { const t = JSON.parse(raw) as Tokens; return t.a && t.r ? t : null; } catch { return null; }
}
export async function writeTokens(t: Tokens) {
  (await cookies()).set(COOKIE, JSON.stringify(t), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/api", maxAge: COOKIE_AGE, priority: "high" });
}
export async function clearTokens() {
  (await cookies()).set(COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/api", maxAge: 0 });
}

// Caché corto en memoria para no consultar Supabase en cada sondeo de 5 s.
const seen = new Map<string, { userId: string; until: number }>();

export type Session = { me: Me; access: string };
/** Lee la cookie, renueva el token si venció y devuelve el perfil. null = no hay sesión válida. */
export async function getSession(): Promise<Session | null> {
  let t = await readTokens();
  if (!t) return null;
  if (t.e - 60_000 < Date.now()) {
    const r = await auth("token?grant_type=refresh_token", { refresh_token: t.r });
    const next = r.ok ? tokensFrom(r.body) : null;
    if (!next) { await clearTokens(); return null; }
    t = next;
    await writeTokens(t);
  }
  const cached = seen.get(t.a);
  let userId = cached && cached.until > Date.now() ? cached.userId : undefined;
  if (!userId) {
    const r = await auth("user", undefined, t.a, "GET");
    if (!r.ok || typeof r.body.id !== "string") { await clearTokens(); return null; }
    userId = r.body.id;
    seen.set(t.a, { userId, until: Date.now() + 60_000 });
    if (seen.size > 200) seen.clear();
  }
  let row = await getProfile(userId);
  // La cuenta del desarrollador siempre es admin con cargo oculto (también si se creó antes de existir los cargos).
  if (row && row.email === ADMIN_EMAIL && (row.cargo !== DEV || !row.is_admin || row.status !== "activo")) row = await updateProfile(userId, { cargo: DEV, is_admin: true, status: "activo" }) ?? row;
  return row ? { me: toMe(row), access: t.a } : null;
}

export const isActive = (s: Session | null): s is Session => !!s && s.me.status === "activo";
export const can = (s: Session, m: Module) => canEdit(s.me, m);

/* ---------- Datos del club: tabla rotaract_club_state (fila "main"), solo con la llave secreta ---------- */
const STATE_URL = `${URL_BASE}/rest/v1/rotaract_club_state?id=eq.main`;
/**
 * Lee o guarda el estado del club directo en la base. Responde igual que la antigua Edge Function:
 * GET → {data, updated_at}; POST save → fila nueva, o 409 {error:"conflict", latest} si alguien guardó antes.
 */
export async function callSync(request: Request, init: { method: "GET" | "POST"; body?: string }): Promise<Response> {
  const headers = { ...serviceHeaders(), ...json };
  const latest = async () => {
    const r = await fetch(`${STATE_URL}&select=data,updated_at`, { headers, cache: "no-store" });
    return { r, row: r.ok ? ((await r.json().catch(() => [])) as unknown[])[0] ?? null : null };
  };
  if (init.method === "GET") {
    const { r, row } = await latest();
    return r.ok ? Response.json(row) : Response.json({ error: "No fue posible leer el club" }, { status: 502 });
  }
  const body = (() => { try { return JSON.parse(init.body ?? "") as { data?: ClubData; baseUpdatedAt?: string }; } catch { return null; } })();
  const d = body?.data;
  if (!d || !Array.isArray(d.members) || !Array.isArray(d.sessions) || !Array.isArray(d.events) || !d.treasury) return Response.json({ error: "Datos inválidos" }, { status: 400 });
  const stamp = typeof body.baseUpdatedAt === "string" && body.baseUpdatedAt ? `&updated_at=eq.${encodeURIComponent(body.baseUpdatedAt)}` : "";
  const r = await fetch(`${STATE_URL}${stamp}`, { method: "PATCH", cache: "no-store", headers: { ...headers, Prefer: "return=representation" }, body: JSON.stringify({ data: d, updated_at: new Date().toISOString() }) });
  if (!r.ok) return Response.json({ error: "No fue posible guardar" }, { status: 502 });
  const rows = (await r.json().catch(() => [])) as { data: unknown; updated_at: string }[];
  if (rows[0]) return Response.json({ data: rows[0].data, updated_at: rows[0].updated_at });
  return Response.json({ error: "conflict", latest: (await latest()).row }, { status: 409 });
}
export async function readClub(request: Request): Promise<{ data: ClubData; updated_at: string } | null> {
  const r = await callSync(request, { method: "GET" });
  if (!r.ok) return null;
  const j = await r.json().catch(() => null) as { data?: unknown; updated_at?: string } | null;
  return j ? { data: normalizeData(j.data), updated_at: j.updated_at ?? "" } : { data: normalizeData(null), updated_at: "" };
}
/** Cambia los datos del club desde el servidor (p. ej. enlazar el cumpleaños de un perfil), con reintento si otro guardó antes. */
export async function editClub(request: Request, fn: (d: ClubData) => ClubData) {
  for (let i = 0; i < 3; i++) {
    const current = await readClub(request);
    if (!current) return false;
    const r = await callSync(request, { method: "POST", body: JSON.stringify({ action: "save", data: fn(current.data), baseUpdatedAt: current.updated_at, editorId: "servidor-tubio-rotaract" }) });
    if (r.ok) return true;
    if (r.status !== 409) return false;
  }
  return false;
}

export const validEmail = (v: unknown): v is string => typeof v === "string" && v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
export const validPassword = (v: unknown): v is string => typeof v === "string" && v.length >= 8 && v.length <= 72;
export async function readBody(request: Request, limit = 10_000): Promise<Record<string, unknown> | null> {
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > limit) return null;
  try { const v = JSON.parse(text); return v && typeof v === "object" ? v : null; } catch { return null; }
}

const plain = (s: string | null | undefined) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();

type LinkInput = Pick<Row, "email" | "name" | "birthday"> & Partial<Pick<Row, "is_admin" | "cargo" | "last_name" | "nickname" | "phone" | "rotary_id">>;
const fullName = (p: LinkInput) => [p.name, p.last_name].filter(Boolean).join(" ").trim();
/** Cómo queda la ficha según el cargo: aspirante, socio o junta. «Sin cargo» no cambia nada al aprobar; al editar, quita el cargo. */
const cargoFields = (c: string | null | undefined, edit: boolean): { applicant?: boolean; cargo?: string } | null =>
  c === "Aspirante" ? { applicant: true, cargo: undefined } : c === "Socio/a" ? { applicant: false, cargo: undefined }
    : c && CARGOS.includes(c) ? { applicant: false, cargo: c } : c === SIN_CARGO && edit ? { cargo: undefined } : null;
const clean = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== "")) as Partial<T>;

/**
 * Enlaza la cuenta con su ficha en Socios: por la ficha que la persona eligió («soy de la lista»), por correo,
 * o por nombre si esa ficha aún no tiene correo. Si no existe, la crea (aspirante, salvo admins).
 * edit = true (Editar usuario): los datos de la cuenta mandan sobre la ficha. Si no, solo completan lo que falte.
 */
export function linkMember(d: ClubData, p: LinkInput, id: string, edit = false): { data: ClubData; id: string } {
  const name = fullName(p);
  const found = d.members.find((m) => m.id === id)
    ?? d.members.find((m) => m.email?.toLowerCase() === p.email)
    ?? (name ? d.members.find((m) => !m.email && !m.retired && plain(m.name) === plain(name)) : undefined);
  const byCargo = cargoFields(p.cargo, edit);
  const mid = found?.id ?? id;
  const mine: Partial<Member> = clean({ name, email: p.email, birthday: p.birthday ?? undefined, nickname: p.nickname ?? undefined, phone: p.phone?.replace(/\D/g, ""), rotaryId: p.rotary_id ?? undefined });
  // Un cargo de junta lo tiene una sola ficha: se le quita a quien lo tenía antes.
  const others = byCargo?.cargo ? d.members.map((m) => m.id !== mid && m.cargo === byCargo.cargo ? { ...m, cargo: undefined } : m) : d.members;
  if (found) return { id: mid, data: { ...d, members: others.map((m) => m.id !== mid ? m : edit
    ? { ...m, ...mine, nickname: p.nickname || undefined, rotaryId: p.rotary_id || undefined, ...(byCargo ?? {}) }
    : { ...mine, ...clean(m), ...(byCargo ?? {}) } as Member) } };
  return { id, data: { ...d, members: [...others, { id, joined: new Date().toISOString().slice(0, 10), applicant: !p.is_admin, ...mine, name: name || p.email, ...(byCargo ?? {}) }] } };
}

/** Fichas de Socios que aún no tienen cuenta (ni la reclamó alguien que espera aprobación): «¿eres una de estas personas?». */
export function unclaimed(d: ClubData, profiles: Row[], exceptUserId = "") {
  const taken = new Set(profiles.filter((r) => r.user_id !== exceptUserId && r.member_id).map((r) => r.member_id));
  const emails = new Set(profiles.filter((r) => r.user_id !== exceptUserId).map((r) => r.email));
  return d.members.filter((m) => !m.retired && !taken.has(m.id) && !(m.email && emails.has(m.email.toLowerCase())))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
}
/**
 * Une todo lo de una ficha (asistencia, pagos, plan, datos que falten) en otra y borra la primera.
 * Se usa cuando la cuenta había quedado con una ficha repetida creada al aprobarla.
 */
export function mergeMember(d: ClubData, from: string, to: string): ClubData {
  const old = d.members.find((m) => m.id === from);
  if (!old || from === to) return d;
  const plans = { ...d.treasury.plans };
  if (plans[from] && !plans[to]) plans[to] = plans[from];
  delete plans[from];
  return {
    ...d,
    members: d.members.filter((m) => m.id !== from).map((m) => m.id === to ? { ...clean(old), ...clean(m), id: to } as Member : m),
    sessions: d.sessions.map((s) => {
      if (!(from in s.marks)) return s;
      const marks = { ...s.marks };
      if (!(to in marks)) marks[to] = marks[from];
      delete marks[from];
      return { ...s, marks };
    }),
    treasury: { ...d.treasury, plans, payments: d.treasury.payments.map((p) => p.memberId === from ? { ...p, memberId: to } : p) },
  };
}

/**
 * Vincula una cuenta con la ficha elegida (por la persona o por un admin).
 * La ficha anterior se fusiona solo si era un duplicado de esta cuenta: tiene su correo y se creó
 * cuando la cuenta ya existía. Si no, solo se le quita el correo. Devuelve false si el club no respondió.
 */
/**
 * Copias de la misma persona: fichas sin dueño (ninguna otra cuenta las tiene) con su correo, su nombre completo
 * o su apodo exactos. Se funden en su ficha (asistencia, pagos y plan pasan a la buena) y desaparecen.
 */
export function absorbTwins(d: ClubData, keep: string, p: LinkInput, profiles: Row[], userId: string, skip?: string): ClubData {
  const others = profiles.filter((r) => r.user_id !== userId);
  const ownedIds = new Set(others.map((r) => r.member_id).filter(Boolean));
  const ownedEmails = new Set(others.map((r) => r.email.toLowerCase()));
  const names = new Set([plain(fullName(p)), plain(p.nickname)].filter((x) => x.length >= 3));
  const twins = d.members.filter((m) => m.id !== keep && m.id !== skip && !ownedIds.has(m.id) && !(m.email && ownedEmails.has(m.email.toLowerCase()))
    && ((m.email && m.email.toLowerCase() === p.email) || names.has(plain(m.name)) || (m.nickname && names.has(plain(m.nickname)))));
  return twins.reduce((acc, m) => mergeMember(acc, m.id, keep), d);
}

/** absorb = false cuando corrige un admin: el nombre de la cuenta puede ser justo el equivocado. */
export async function relink(request: Request, row: Row, to: string, absorb = true) {
  const since = (row.created_at ?? "").slice(0, 10);
  const profiles = absorb ? await listProfiles() : null;
  let found = false;
  const ok = await editClub(request, (d) => {
    if (!d.members.some((m) => m.id === to)) return d;
    found = true;
    let data = d;
    const from = row.member_id;
    const old = from && from !== to ? d.members.find((m) => m.id === from) : undefined;
    if (old) {
      const mine = old.email?.toLowerCase() === row.email;
      data = mine && since && old.joined >= since ? mergeMember(data, old.id, to)
        : { ...data, members: data.members.map((m) => m.id === old.id && mine ? { ...m, email: undefined } : m) };
    }
    const me = { ...row, cargo: row.cargo === DEV ? null : row.cargo };
    const linked = linkMember(data, me, to, true).data;
    return profiles ? absorbTwins(linked, to, me, profiles, row.user_id, old?.id) : linked;
  });
  return ok && found;
}
/** Enlaza un perfil con su ficha y devuelve el id de la ficha (o null si el club no respondió). */
export async function linkProfile(request: Request, p: LinkInput & { member_id: string | null }, edit = false, absorb = edit) {
  if (p.cargo === DEV && !p.member_id) return null; // el desarrollador solo tiene ficha si él mismo la eligió
  let linked = p.member_id ?? crypto.randomUUID();
  const q = p.cargo === DEV ? { ...p, cargo: null } : p;
  // Al editar (o cambiar cargo) también se limpian copias de la misma persona.
  const profiles = absorb && "user_id" in p ? await listProfiles() : null;
  const ok = await editClub(request, (d) => {
    const r = linkMember(d, q, linked, edit); linked = r.id;
    return profiles ? absorbTwins(r.data, r.id, q, profiles, String((p as { user_id?: string }).user_id)) : r.data;
  });
  return ok ? linked : null;
}

