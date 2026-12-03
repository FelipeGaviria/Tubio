import {
  changeOwnPassword, clearTokens, configured, countPending, createProfile, getProfile, getSession, isTaken, linkProfile, listProfiles, readBody, failMessage,
  readClub, relink, signIn, signOut, signUp, takenCargos, toMe, unclaimed, updateProfile, validEmail, validPassword, writeTokens, type ProfileRow, type Session,
} from "@/lib/rotaract/server";
import { cargoPeriod, CARGOS_ELEGIBLES, CARGOS_REPETIBLES, DEV } from "@/lib/rotaract/types";

/** Valida el cargo elegido: que exista y que nadie más lo tenga este año rotario. Devuelve el error o null. */
async function cargoError(s: Session, cargo: unknown) {
  if (typeof cargo !== "string" || !CARGOS_ELEGIBLES.includes(cargo)) return "Elige tu cargo en el club";
  if (!CARGOS_REPETIBLES.has(cargo) && (await takenCargos(s.me.id)).includes(cargo)) return `${cargo} ya lo tiene otra persona este año. Elige otro.`;
  return null;
}
const TAKEN = "Alguien acaba de tomar ese cargo. Elige otro.";

/** Texto limpio y corto. */
const txt = (v: unknown, max: number) => String(v ?? "").trim().replace(/\s+/g, " ").slice(0, max);
const validBirthday = (b: string) => /^\d{4}-\d{2}-\d{2}$/.test(b) && b <= new Date().toISOString().slice(0, 10) && b >= "1920-01-01";
/** Datos personales que llegan del formulario (perfil o editar usuario). Devuelve el error o los campos. */
function personal(body: Record<string, unknown>, fallbackBirthday?: string) {
  const name = txt(body.name, 60), lastName = txt(body.lastName, 60), nickname = txt(body.nickname, 30);
  const birthday = String(body.birthday || fallbackBirthday || "");
  const phone = String(body.phone ?? "").replace(/\D/g, "").slice(0, 15);
  const rotaryId = txt(body.rotaryId, 30);
  if (name.length < 2) return { error: "Escribe tu nombre" };
  if (!validBirthday(birthday)) return { error: "Elige una fecha de cumpleaños válida" };
  if (phone && phone.length < 7) return { error: "Revisa el teléfono" };
  if (rotaryId && !/^[\w-]+$/.test(rotaryId)) return { error: "El ID de Rotary solo lleva letras y números" };
  return { fields: { name, last_name: lastName || null, nickname: nickname || null, birthday, ...("phone" in body ? { phone: phone || null } : {}), ...("rotaryId" in body ? { rotary_id: rotaryId || null } : {}) } satisfies Partial<ProfileRow> };
}
/** Enlaza con Socios si la cuenta ya está activa. */
async function sync(request: Request, row: ProfileRow | null, edit = false) {
  if (!row || row.status !== "activo") return row;
  const memberId = await linkProfile(request, row, edit);
  return memberId && memberId !== row.member_id ? await updateProfile(row.user_id, { member_id: memberId }) ?? row : row;
}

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
    const q = new URL(request.url).searchParams;
    if (q.has("cargos")) return ok({ period: cargoPeriod(), taken: await takenCargos(s.me.id) });
    // «¿Ya estabas en la lista?»: solo nombres de fichas sin cuenta, y solo para quien aún no está enlazado.
    if (q.has("people")) {
      if (s.me.linkChecked && s.me.name && s.me.birthday) return ok({ people: [] });
      const club = await readClub(request);
      const list = club ? unclaimed(club.data, await listProfiles(), s.me.id) : [];
      return ok({ people: list.map((m) => ({ id: m.id, name: m.name, hasBirthday: !!m.birthday, mine: m.id === s.me.memberId })) });
    }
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
        // ¿Es una de las personas que ya estaban en Socios? Se enlaza con esa ficha (y se ahorra datos).
        const claim = typeof body.memberId === "string" && body.memberId ? body.memberId : null;
        let fallback: string | undefined;
        if (claim) {
          const club = await readClub(request);
          const m = club && unclaimed(club.data, await listProfiles(), s.me.id).find((x) => x.id === claim);
          if (!m) return err("Esa persona ya tiene cuenta o no está en la lista. Elige otra o sigue como nueva.");
          fallback = m.birthday;
        }
        const p = personal(body, fallback);
        if (p.error) return err(p.error);
        const dev = s.me.cargo === DEV;
        if (!dev) { const e = await cargoError(s, body.cargo); if (e) return err(e); }
        let row;
        try { row = await updateProfile(s.me.id, { ...p.fields, link_checked: true, ...(dev ? {} : { cargo: body.cargo as string, cargo_period: cargoPeriod() }), ...(claim ? { member_id: claim } : {}) }); }
        catch (e) { if (isTaken(e)) return err(TAKEN); throw e; }
        row = await sync(request, row);
        return ok({ user: row ? toMe(row) : s.me });
      }
      case "link": {
        // «¿Cuál de estas personas eres?» para cuentas de antes: elige su ficha (o ninguna) y ajusta nombre y apodo.
        const s = await getSession();
        if (!s) return err("Tu sesión terminó", 401);
        const name = txt(body.name, 60), lastName = txt(body.lastName, 60), nickname = txt(body.nickname, 30);
        if (name.length < 2) return err("Escribe tu nombre");
        const claim = typeof body.memberId === "string" && body.memberId ? body.memberId : null;
        if (claim && claim !== s.me.memberId) {
          const club = await readClub(request);
          if (!club || !unclaimed(club.data, await listProfiles(), s.me.id).some((m) => m.id === claim)) return err("Esa persona ya tiene cuenta. Elige otra o sigue sin ficha.");
        }
        let row: ProfileRow | null = await updateProfile(s.me.id, { name, last_name: lastName || null, nickname: nickname || null, link_checked: true });
        if (row && claim) {
          if (row.status === "activo") {
            if (!await relink(request, row, claim)) return err("No fue posible unirte con esa ficha. Inténtalo de nuevo.", 503);
          }
          row = await updateProfile(s.me.id, { member_id: claim }) ?? row;
        } else row = await sync(request, row, true);
        return ok({ user: row ? toMe(row) : s.me });
      }
      case "edit": {
        // Editar usuario: nombre, apellido, apodo, cumpleaños, teléfono, ID de Rotary y cargo.
        const s = await getSession();
        if (!s) return err("Tu sesión terminó", 401);
        const p = personal(body);
        if (p.error) return err(p.error);
        const dev = s.me.cargo === DEV;
        const cargo = typeof body.cargo === "string" && body.cargo !== s.me.cargo && !dev ? body.cargo : null;
        if (cargo) { const e = await cargoError(s, cargo); if (e) return err(e); }
        // Campos extra (futuros datos personales): solo textos cortos, se suman a los que ya había.
        let extra: Record<string, string> | undefined;
        if (body.extra && typeof body.extra === "object" && !Array.isArray(body.extra)) {
          extra = { ...s.me.extra };
          for (const [k, v] of Object.entries(body.extra as Record<string, unknown>).slice(0, 20)) {
            if (!/^[a-z][a-zA-Z0-9]{0,30}$/.test(k)) continue;
            const t = txt(v, 200); if (t) extra[k] = t; else delete extra[k];
          }
        }
        let row;
        try { row = await updateProfile(s.me.id, { ...p.fields, ...(extra ? { extra } : {}), ...(cargo ? { cargo, cargo_period: cargoPeriod() } : {}) }); }
        catch (e) { if (isTaken(e)) return err(TAKEN); throw e; }
        row = await sync(request, row, true);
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
        row = await sync(request, row, true);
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
  } catch (e) { console.error("rotaract", e); return err(failMessage(e), 503); }
}
