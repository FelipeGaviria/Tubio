import { randomInt } from "node:crypto";
import {
  adminDeleteUser, adminSetPassword, configured, getSession, isActive, isTaken, linkProfile, listProfiles, readBody, takenCargos, toMe, updateProfile,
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

export async function GET() {
  try {
    if (!await admin()) return err("Solo administradores", 403);
    return ok({ users: (await listProfiles()).map((r) => ({ ...toMe(r), createdAt: r.created_at })) });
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
          const memberId = await linkProfile(request, row);
          if (memberId && memberId !== row.member_id) row = await updateProfile(target.user_id, { member_id: memberId }) ?? row;
        }
        return ok({ user: row && toMe(row) });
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
  } catch { return err("El servidor no respondió. Inténtalo de nuevo.", 503); }
}
