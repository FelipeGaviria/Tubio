import { cookies } from "next/headers";
import { checkPrivateAccess } from "@/lib/check-private-access";
import { normalizeData, type ClubData, type Me, type Module, type Perms } from "@/lib/rotaract/types";

/**
 * Cuentas de Rotaract con Supabase Auth (correo + contraseña) llamadas por REST desde el servidor.
 * El navegador solo guarda una cookie httpOnly: nunca ve los tokens ni la llave secreta.
 */
const URL_BASE = process.env.SUPABASE_URL ?? "https://qdxapfnjizissxgkhpxi.supabase.co";
const ANON = process.env.SUPABASE_ANON_KEY ?? "sb_publishable_VBhZcIj3KS9r1nxTaovmBA_QrVQzNzC";
const SECRET = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const ADMIN_EMAIL = (process.env.ROTARACT_ADMIN_EMAIL ?? "").trim().toLowerCase();
const SYNC_URL = `${URL_BASE}/functions/v1/rotaract-sync`;
export const COOKIE = "tubio_rotaract_auth";
const COOKIE_AGE = 60 * 60 * 24 * 90; // 90 días: la sesión queda abierta en ese dispositivo

export const configured = () => Boolean(SECRET && ADMIN_EMAIL && process.env.ROTARACT_SYNC_CODE);

// Las llaves nuevas (sb_secret_…) van solo en apikey; las antiguas (JWT) también como Bearer.
const serviceHeaders = (): Record<string, string> => SECRET.startsWith("eyJ") ? { apikey: SECRET, Authorization: `Bearer ${SECRET}` } : { apikey: SECRET };
const json = { "content-type": "application/json" };

type Tokens = { a: string; r: string; e: number };
type Row = { user_id: string; email: string; name: string | null; birthday: string | null; status: Me["status"]; is_admin: boolean; perms: Perms | null; member_id: string | null; must_change_password: boolean; created_at?: string };

export const toMe = (r: Row): Me => ({ id: r.user_id, email: r.email, name: r.name, birthday: r.birthday, status: r.status, isAdmin: r.is_admin, perms: r.perms ?? {}, memberId: r.member_id, mustChangePassword: r.must_change_password });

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
  if (!r.ok) throw new Error(`perfiles ${r.status}`);
  return await r.json().catch(() => []) as Row[];
}
export const getProfile = async (userId: string) => (await rest(`?user_id=eq.${encodeURIComponent(userId)}&select=*`))[0] ?? null;
export const listProfiles = () => rest("?select=*&order=created_at.asc");
export const updateProfile = async (userId: string, patch: Partial<Row>) => (await rest(`?user_id=eq.${encodeURIComponent(userId)}`, { method: "PATCH", body: JSON.stringify(patch) }))[0] ?? null;
export async function createProfile(userId: string, email: string) {
  const first = email === ADMIN_EMAIL;
  const rows = await rest("", { method: "POST", headers: { Prefer: "return=representation,resolution=ignore-duplicates" }, body: JSON.stringify({ user_id: userId, email, status: first ? "activo" : "pendiente", is_admin: first }) });
  return rows[0] ?? await getProfile(userId);
}
export const countPending = async () => (await rest("?status=eq.pendiente&select=user_id")).length;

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
  const row = await getProfile(userId);
  return row ? { me: toMe(row), access: t.a } : null;
}

export const isActive = (s: Session | null): s is Session => !!s && s.me.status === "activo";
export const can = (s: Session, m: Module) => s.me.isAdmin || !!s.me.perms[m];

/* ---------- Puente a la Edge Function rotaract-sync ---------- */
let syncToken = "";
async function syncAuth(request: Request, retry = false) {
  if (syncToken && !retry) return syncToken;
  const code = process.env.ROTARACT_SYNC_CODE ?? "";
  if (!code) return "";
  // Solo para probar en local contra un Supabase simulado (nunca en producción).
  if (code === "mock" && process.env.NODE_ENV !== "production") return "mock";
  const v = await checkPrivateAccess(request, "rotaract", code);
  syncToken = v.response.ok && "token" in v.result && v.result.token ? v.result.token : "";
  return syncToken;
}
/** Llama a rotaract-sync con el token del servidor; si venció, lo renueva una vez. */
export async function callSync(request: Request, init: { method: "GET" | "POST"; body?: string }) {
  for (const retry of [false, true]) {
    const token = await syncAuth(request, retry);
    const r = await fetch(SYNC_URL, { method: init.method, body: init.body, cache: "no-store", headers: { ...(init.body ? json : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
    if (r.status !== 401 || retry) return r;
  }
  throw new Error("inalcanzable");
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

/**
 * Al aprobar: enlaza la cuenta con su ficha en Socios (por id, por correo o por nombre si esa ficha aún no tiene correo).
 * Si no existe, la crea (aspirante; el admin queda como socio). El cumpleaños pasa al calendario.
 */
export function linkMember(d: ClubData, p: { email: string; name: string | null; birthday: string | null; is_admin?: boolean }, id: string): { data: ClubData; id: string } {
  const found = d.members.find((m) => m.id === id)
    ?? d.members.find((m) => m.email?.toLowerCase() === p.email)
    ?? (p.name ? d.members.find((m) => !m.email && !m.retired && plain(m.name) === plain(p.name)) : undefined);
  if (found) return { id: found.id, data: { ...d, members: d.members.map((m) => m.id === found.id ? { ...m, email: m.email || p.email, birthday: m.birthday || p.birthday || undefined, name: m.name || p.name || p.email } : m) } };
  return { id, data: { ...d, members: [...d.members, { id, name: p.name || p.email, joined: new Date().toISOString().slice(0, 10), applicant: !p.is_admin, email: p.email, ...(p.birthday ? { birthday: p.birthday } : {}) }] } };
}
/** Enlaza un perfil con su ficha y devuelve el id de la ficha (o null si el club no respondió). */
export async function linkProfile(request: Request, p: { email: string; name: string | null; birthday: string | null; member_id: string | null; is_admin?: boolean }) {
  let linked = p.member_id ?? crypto.randomUUID();
  const ok = await editClub(request, (d) => { const r = linkMember(d, p, linked); linked = r.id; return r.data; });
  return ok ? linked : null;
}

