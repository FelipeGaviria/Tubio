import {
  changeOwnPassword, clearTokens, configured, countPending, createProfile, getProfile, getSession, isTaken, linkProfile, readBody,
  signIn, signOut, signUp, takenCargos, toMe, updateProfile, validEmail, validPassword, writeTokens, type Session,
} from "@/lib/rotaract/server";
import { cargoPeriod, CARGOS_ELEGIBLES, CARGOS_REPETIBLES, DEV } from "@/lib/rotaract/types";

/** Valida el cargo elegido: que exista y que nadie más lo tenga este año rotario. Devuelve el error o null. */
async function cargoError(s: Session, cargo: unknown) {
  if (typeof cargo !== "string" || !CARGOS_ELEGIBLES.includes(cargo)) return "Elige tu cargo en el club";
  if (!CARGOS_REPETIBLES.has(cargo) && (await takenCargos(s.me.id)).includes(cargo)) return `${cargo} ya lo tiene otra persona este año. Elige otro.`;
  return null;
}
const TAKEN = "Alguien acaba de tomar ese cargo. Elige otro.";

// Freno propio contra intentos repetidos (además del de Supabase): 10 fallos por IP cada 15 min.
const fails = new Map<string, { n: number; until: number }>();
const ipOf = (r: Request) => r.headers.get("x-real-ip") ?? r.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
const blocked = (ip: string) => { const f = fails.get(ip); return !!f && f.until > Date.now() && f.n >= 10; };
const fail = (ip: string) => { const f = fails.get(ip); const fresh = !f || f.until < Date.now(); fails.set(ip, { n: fresh ? 1 : f.n + 1, until: fresh ? Date.now() + 15 * 60_000 : f.until }); if (fails.size > 1000) fails.clear(); };

const err = (error: string, status = 400) => Response.json({ error }, { status, headers: { "cache-control": "no-store" } });
const ok = (body: unknown) => Response.json(body, { headers: { "cache-control": "no-store" } });

export async function GET(request: Request) {
  if (!configured()) return ok({ configured: false, user: null });
  try {
    const s = await getSession();
    if (!s) return ok({ configured: true, user: null });
    // Cargos ya tomados este año (solo los nombres de los cargos, sin datos de nadie).
    if (new URL(request.url).searchParams.has("cargos")) return ok({ period: cargoPeriod(), taken: await takenCargos(s.me.id) });
    return ok({ configured: true, user: s.me, pendingCount: s.me.isAdmin && s.me.status === "activo" ? await countPending() : 0 });
  } catch { return err("No fue posible consultar tu cuenta", 503); }
}

export async function POST(request: Request) {
  if (!configured()) return err("Las cuentas aún no están configuradas en el servidor", 503);
  const body = await readBody(request);
  if (!body) return err("Solicitud inválida");
  const ip = ipOf(request);
  try {
    switch (body.action) {
      case "signup": {
        const email = String(body.email ?? "").trim().toLowerCase();
        if (!validEmail(email)) return err("Escribe un correo válido");
        if (!validPassword(body.password)) return err("La contraseña debe tener entre 8 y 72 caracteres");
        if (body.password !== body.confirm) return err("Las contraseñas no coinciden");
        if (blocked(ip)) return err("Demasiados intentos. Espera unos minutos.", 429);
        const r = await signUp(email, body.password);
        if (!r.ok) { fail(ip); return err(r.code === "user_already_exists" || r.status === 422 ? "Ese correo ya tiene cuenta. Entra con tu contraseña." : "No fue posible crear la cuenta", r.status === 429 ? 429 : 400); }
        if (!r.tokens || !r.userId) return err("Falta desactivar «Confirm email» en Supabase", 503);
        await writeTokens(r.tokens);
        const row = await createProfile(r.userId, email);
        return ok({ user: row ? toMe(row) : null });
      }
      case "login": {
        const email = String(body.email ?? "").trim().toLowerCase();
        if (blocked(ip)) return err("Demasiados intentos. Espera unos minutos.", 429);
        if (!validEmail(email) || typeof body.password !== "string") { fail(ip); return err("Correo o contraseña incorrectos", 401); }
        const r = await signIn(email, body.password);
        if (!r.ok || !r.tokens || !r.userId) { fail(ip); return err("Correo o contraseña incorrectos", 401); }
        await writeTokens(r.tokens);
        const row = await getProfile(r.userId) ?? await createProfile(r.userId, email);
        return ok({ user: row ? toMe(row) : null });
      }
      case "logout": {
        const s = await getSession().catch(() => null);
        if (s) await signOut(s.access);
        await clearTokens();
        return ok({ ok: true });
      }
      case "profile": {
        const s = await getSession();
        if (!s) return err("Tu sesión terminó", 401);
        const name = String(body.name ?? "").trim().replace(/\s+/g, " ");
        const birthday = String(body.birthday ?? "");
        if (name.length < 2 || name.length > 80) return err("Escribe tu nombre");
        if (!/^\d{4}-\d{2}-\d{2}$/.test(birthday) || birthday > new Date().toISOString().slice(0, 10) || birthday < "1920-01-01") return err("Elige una fecha de cumpleaños válida");
        const dev = s.me.cargo === DEV;
        if (!dev) { const e = await cargoError(s, body.cargo); if (e) return err(e); }
        let row;
        try { row = await updateProfile(s.me.id, { name, birthday, ...(dev ? {} : { cargo: body.cargo as string, cargo_period: cargoPeriod() }) }); }
        catch (e) { if (isTaken(e)) return err(TAKEN); throw e; }
        // Una cuenta ya activa (p. ej. el admin inicial) se enlaza de una vez con su ficha en Socios.
        if (row && row.status === "activo") {
          const memberId = await linkProfile(request, row);
          if (memberId && memberId !== row.member_id) row = await updateProfile(s.me.id, { member_id: memberId }) ?? row;
        }
        return ok({ user: row ? toMe(row) : s.me });
      }
      case "cargo": {
        // Cada 1 de julio empieza un año rotario nuevo y cada quien vuelve a elegir su cargo.
        const s = await getSession();
        if (!s) return err("Tu sesión terminó", 401);
        if (s.me.cargo === DEV) return ok({ user: s.me });
        const e = await cargoError(s, body.cargo);
        if (e) return err(e);
        let row;
        try { row = await updateProfile(s.me.id, { cargo: body.cargo as string, cargo_period: cargoPeriod() }); }
        catch (x) { if (isTaken(x)) return err(TAKEN); throw x; }
        if (row && row.status === "activo") {
          const memberId = await linkProfile(request, row);
          if (memberId && memberId !== row.member_id) row = await updateProfile(s.me.id, { member_id: memberId }) ?? row;
        }
        return ok({ user: row ? toMe(row) : s.me });
      }
      case "password": {
        const s = await getSession();
        if (!s) return err("Tu sesión terminó", 401);
        if (!validPassword(body.password)) return err("La contraseña debe tener entre 8 y 72 caracteres");
        if (body.password !== body.confirm) return err("Las contraseñas no coinciden");
        if (!await changeOwnPassword(s.access, body.password)) return err("No fue posible cambiar la contraseña");
        const row = await updateProfile(s.me.id, { must_change_password: false });
        return ok({ user: row ? toMe(row) : s.me });
      }
      default: return err("Acción desconocida");
    }
  } catch { return err("El servidor no respondió. Inténtalo de nuevo.", 503); }
}
