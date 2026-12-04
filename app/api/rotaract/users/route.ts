import { randomInt } from "node:crypto";
import {
  adminDeleteUser, failMessage, adminSetPassword, configured, getSession, isActive, isTaken, linkProfile, listProfiles, readBody, readClub, relink, takenCargos, toMe, updateProfile,
} from "@/lib/rotaract/server";
import { cargoPeriod, CARGOS_ELEGIBLES, CARGOS_REPETIBLES, DEV, MODULES, type Perms } from "@/lib/rotaract/types";

const err = (error: string, status = 400) => Response.json({ error }, { status, headers: { "cache-control": "no-store" } });
const ok = (body: unknown) => Response.json(body, { headers: { "cache-control": "no-store" } });

async function admin() {
  if (!configured()) return null;
  const s = await getSession();
  return isActive(s) && s.me.isAdmin ? s : null;
}

/** Contraseña temporal legible: sin 0/O ni 1/l para dictarla sin errores. */
function tempPassword() {
  const chars = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 12 }, () => chars[randomInt(chars.length)]).join("");
}

export async function GET(request: Request) {
  try {
    if (!await admin()) return err("Solo administradores", 403);
    const [rows, club] = await Promise.all([listProfiles(), readClub(request)]);
    // memberName: la ficha de Socios con la que está (o dice estar) enlazada la cuenta.
    const names = new Map((club?.data.members ?? []).map((m) => [m.id, m.name]));
    // Fichas para el selector «Ficha en Socios» (sin retirados), con la cuenta que ya la tiene.
    const owner = new Map(rows.filter((r) => r.member_id).map((r) => [r.member_id, r.user_id]));
    const members = (club?.data.members ?? []).filter((m) => !m.retired).sort((a, b) => a.name.localeCompare(b.name, "es")).map((m) => ({ id: m.id, name: m.name, owner: owner.get(m.id) ?? null }));
    return ok({ members, users: rows.map((r) => ({ ...toMe(r), createdAt: r.created_at, memberName: r.member_id ? names.get(r.member_id) ?? null : null })) });
  } catch { return err("No fue posible cargar los usuarios", 503); }
}

export async function POST(request: Request) {
  try {
    const s = await admin();
    if (!s) return err("Solo administradores", 403);
    const body = await readBody(request);
    if (!body || typeof body.userId !== "string") return err("Solicitud inválida");
    const all = await listProfiles();
    const target = all.find((r) => r.user_id === body.userId);
    if (!target) return err("Usuario no encontrado", 404);
    const self = target.user_id === s.me.id;
    const activeAdmins = all.filter((r) => r.is_admin && r.status === "activo").length;
    // La cuenta del desarrollador no la puede tocar ningún otro admin.
    if (target.cargo === DEV && !self && body.action !== "approve") return err("La cuenta del desarrollador no se puede modificar");

    switch (body.action) {
      case "approve": {
        const memberId = await linkProfile(request, target);
        const row = await updateProfile(target.user_id, { status: "activo", ...(memberId ? { member_id: memberId } : {}) });
        return ok({ user: row && toMe(row) });
      }
      case "reject": {
        if (target.status !== "pendiente") return err("Solo se rechazan solicitudes pendientes");
        return await adminDeleteUser(target.user_id) ? ok({ ok: true }) : err("No fue posible rechazarla", 503);
      }
      case "status": {
        if (body.status !== "activo" && body.status !== "inactivo") return err("Estado inválido");
        if (self) return err("No puedes desactivar tu propia cuenta");
        if (body.status === "inactivo" && target.is_admin && activeAdmins <= 1) return err("Debe quedar al menos un admin");
        const row = await updateProfile(target.user_id, { status: body.status });
        return ok({ user: row && toMe(row) });
      }
      case "perms": {
        const perms: Perms = {};
        const input = body.perms && typeof body.perms === "object" ? body.perms as Record<string, unknown> : {};
        for (const m of MODULES) if (input[m.id] === true) perms[m.id] = true;
        const isAdmin = body.isAdmin === true;
        if (self && !isAdmin) return err("No puedes quitarte tu propio admin");
        if (target.is_admin && !isAdmin && activeAdmins <= 1) return err("Debe quedar al menos un admin");
        const row = await updateProfile(target.user_id, { perms, is_admin: isAdmin });
        return ok({ user: row && toMe(row) });
      }
      case "cargo": {
        const cargo = body.cargo;
        if (typeof cargo !== "string" || !CARGOS_ELEGIBLES.includes(cargo)) return err("Cargo inválido");
        if (self && s.me.cargo === DEV) return err("Tu cargo es Desarrollador");
        if (!CARGOS_REPETIBLES.has(cargo) && (await takenCargos(target.user_id)).includes(cargo)) return err(`${cargo} ya lo tiene otra persona este año`);
        let row;
        try { row = await updateProfile(target.user_id, { cargo, cargo_period: cargoPeriod() }); }
        catch (e) { if (isTaken(e)) return err(`${cargo} ya lo tiene otra persona este año`); throw e; }
        if (row && row.status === "activo") {
          const memberId = await linkProfile(request, row, true, false);
          if (memberId && memberId !== row.member_id) row = await updateProfile(target.user_id, { member_id: memberId }) ?? row;
        }
        return ok({ user: row && toMe(row) });
      }
      case "link": {
        // Ficha en Socios: el admin une (o corrige) la cuenta con el registro correcto.
        const to = typeof body.memberId === "string" ? body.memberId : "";
        if (!to) return err("Elige una ficha");
        if (all.some((r) => r.user_id !== target.user_id && r.member_id === to)) return err("Esa ficha ya es de otra cuenta");
        if (target.status === "activo" && !await relink(request, target, to, false)) return err("No se encontró esa ficha", 404);
        const row = await updateProfile(target.user_id, { member_id: to, link_checked: true });
        return ok({ user: row && toMe(row) });
      }
      case "delete": {
        // Borra la cuenta (no la ficha en Socios: su historial de asistencia y pagos se conserva).
        if (self) return err("No puedes eliminar tu propia cuenta");
        if (target.is_admin && target.status === "activo" && activeAdmins <= 1) return err("Debe quedar al menos un admin");
        return await adminDeleteUser(target.user_id) ? ok({ ok: true }) : err("No fue posible eliminarla", 503);
      }
      case "resetPassword": {
        if (self) return err("Cambia tu propia contraseña desde tu menú");
        const password = tempPassword();
        if (!await adminSetPassword(target.user_id, password)) return err("No fue posible cambiarla", 503);
        await updateProfile(target.user_id, { must_change_password: true });
        return ok({ password });
      }
      default: return err("Acción desconocida");
    }
  } catch (e) { console.error("rotaract", e); return err(failMessage(e), 503); }
}
