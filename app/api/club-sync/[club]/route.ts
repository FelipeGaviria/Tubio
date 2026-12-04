import { cookies } from "next/headers";
import { clubCookieName } from "@/lib/club-access";
import { checkPrivateAccess } from "@/lib/check-private-access";
import { callSync, can, configured, getSession, isActive, readClub } from "@/lib/rotaract/server";
import { normalizeData, touchedModules, type Module } from "@/lib/rotaract/types";

const endpoints = {
  attendance: "https://qdxapfnjizissxgkhpxi.supabase.co/functions/v1/attendance-sync",
};

type ClubRouteContext = { params: Promise<{ club: string }> };
let attendanceViewerToken = "";
const noStore = { "content-type": "application/json", "cache-control": "no-store" };
const MAX = 1_000_000;

/* ---------- Rotaract: solo con cuenta activa; los permisos por módulo se validan aquí ---------- */
async function rotaractGet(request: Request) {
  if (!configured()) return Response.json({ error: "Cuentas sin configurar" }, { status: 503 });
  const s = await getSession().catch(() => null);
  if (!isActive(s)) return Response.json({ error: "Inicia sesión" }, { status: 401 });
  const r = await callSync(request, { method: "GET" });
  return new Response(await r.text(), { status: r.status, headers: noStore });
}

async function rotaractPost(request: Request) {
  if (!configured()) return Response.json({ error: "Cuentas sin configurar" }, { status: 503 });
  const s = await getSession().catch(() => null);
  if (!isActive(s)) return Response.json({ error: "Inicia sesión" }, { status: 401 });
  const body = await request.text();
  if (new TextEncoder().encode(body).byteLength > MAX) return Response.json({ error: "Datos demasiado grandes" }, { status: 413 });
  let parsed: { action?: string; data?: unknown; baseUpdatedAt?: string; editorId?: string };
  try { parsed = JSON.parse(body); } catch { return Response.json({ error: "Solicitud inválida" }, { status: 400 }); }
  if (parsed.action !== "save") return Response.json({ error: "Acción no permitida" }, { status: 400 });
  const current = await readClub(request);
  if (!current) return Response.json({ error: "No fue posible consultar el club" }, { status: 503 });
  // Se compara contra lo que hay en el servidor: si el cambio toca un módulo sin permiso, se rechaza entero.
  const incoming = normalizeData(parsed.data);
  const denied = [...touchedModules(current.data, incoming)].filter((m: Module) => !can(s, m));
  if (denied.length) return Response.json({ error: "Sin permiso", modules: denied }, { status: 403 });
  // Detalles entre socios: cada quien solo puede mandar a su nombre.
  const old = new Set(current.data.nudges.map((n) => n.id));
  if (incoming.nudges.some((n) => !old.has(n.id) && n.from !== (s.me.memberId ?? s.me.id))) return Response.json({ error: "Sin permiso" }, { status: 403 });
  const r = await callSync(request, { method: "POST", body: JSON.stringify({ action: "save", data: incoming, baseUpdatedAt: parsed.baseUpdatedAt ?? "", editorId: /^[a-zA-Z0-9-]{16,80}$/.test(String(parsed.editorId)) ? parsed.editorId : s.me.id }) });
  return new Response(await r.text(), { status: r.status, headers: noStore });
}

/* ---------- Toastmasters (attendance): sin cambios ---------- */
async function target(editing = false) {
  const gate = editing ? "attendance-edit" : "attendance";
  const token = (await cookies()).get(clubCookieName(gate))?.value;
  return token ? { url: endpoints.attendance, token } : null;
}

export async function GET(request: Request, context: ClubRouteContext) {
  const { club } = await context.params;
  if (club === "rotaract") return rotaractGet(request);
  if (club !== "attendance") return Response.json({ error: "Club inválido" }, { status: 404 });
  let access = await target();
  if (!access) {
    if (!attendanceViewerToken) {
      const validation = await checkPrivateAccess(request, "attendance", process.env.ATTENDANCE_VIEW_CODE ?? "1234");
      if (validation.response.ok && "token" in validation.result && validation.result.token) attendanceViewerToken = validation.result.token;
    }
    if (attendanceViewerToken) access = { url: endpoints.attendance, token: attendanceViewerToken };
  }
  if (!access) return Response.json({ error: "No fue posible consultar el club" }, { status: 503 });
  const response = await fetch(access.url, { headers: { Authorization: `Bearer ${access.token}` }, cache: "no-store" });
  if (response.status === 401) attendanceViewerToken = "";
  return new Response(await response.text(), { status: response.status, headers: noStore });
}

export async function POST(request: Request, context: ClubRouteContext) {
  const { club } = await context.params;
  if (club === "rotaract") return rotaractPost(request);
  if (club !== "attendance") return Response.json({ error: "Club inválido" }, { status: 404 });
  const access = await target(true);
  if (!access) return Response.json({ error: "Acceso denegado" }, { status: 401 });
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX) return Response.json({ error: "Datos demasiado grandes" }, { status: 413 });
  const body = await request.text();
  if (new TextEncoder().encode(body).byteLength > MAX) return Response.json({ error: "Datos demasiado grandes" }, { status: 413 });
  const response = await fetch(access.url, { method: "POST", headers: { Authorization: `Bearer ${access.token}`, "content-type": "application/json" }, body, cache: "no-store" });
  return new Response(await response.text(), { status: response.status, headers: noStore });
}
