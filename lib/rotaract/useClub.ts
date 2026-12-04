"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { merge3 } from "@/lib/rotaract/merge";
import { canEdit, normalizeData, same, type ClubData, type Me, type Module } from "@/lib/rotaract/types";
import { uid } from "@/lib/rotaract/dates";

const SYNC = "/api/club-sync/rotaract";
const AUTH = "/api/rotaract/auth";
const KEY = "tubio-rotaract-state-v2";
const LEGACY = "tubio-rotaract-state-v1";
const LEGACY_DRAFTS = "tubio-rotaract-minutes-drafts-v1";

export type SyncState = "connecting" | "saving" | "saved" | "offline" | "error";
export type AuthState = { ready: boolean; configured: boolean; me: Me | null; pending: number };

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const post = (url: string, body: unknown) => fetch(url, { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

/** Datos guardados en este navegador (para abrir rápido y no perder cambios sin conexión). */
function loadLocal(): { data: ClubData; saved: ClubData; stamp: string } | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const p = JSON.parse(raw); return { data: normalizeData(p.data), saved: normalizeData(p.saved ?? p.data), stamp: p.stamp ?? "" }; }
    const legacy = localStorage.getItem(LEGACY);
    if (!legacy) return null;
    // Migración desde v1: los borradores de actas se pasan a su reunión.
    const data = normalizeData(JSON.parse(legacy));
    const saved = clone(data);
    for (const [date, minutes] of Object.entries(JSON.parse(localStorage.getItem(LEGACY_DRAFTS) ?? "{}"))) {
      const m = data.sessions.find((s) => s.date === date);
      if (m) m.minutes = minutes as never; else data.sessions.push({ date, held: true, marks: {}, minutes: minutes as never });
    }
    return { data, saved, stamp: "" };
  } catch { return null; }
}

export function useClub() {
  const [auth, setAuth] = useState<AuthState>({ ready: false, configured: true, me: null, pending: 0 });
  const [data, setData] = useState<ClubData | null>(null);
  const [sync, setSync] = useState<SyncState>("connecting");
  const [toast, setToastState] = useState("");
  const st = useRef({ data: null as ClubData | null, saved: null as ClubData | null, stamp: "", saving: false, again: false, editor: "" });
  const timers = useRef<{ save?: number; retry?: number; toast?: number }>({});
  const meRef = useRef<Me | null>(null);
  const saveRef = useRef<() => Promise<void>>(async () => undefined);

  const showToast = useCallback((msg: string) => {
    setToastState(msg);
    window.clearTimeout(timers.current.toast);
    timers.current.toast = window.setTimeout(() => setToastState(""), 2600);
  }, []);

  const persist = useCallback(() => {
    const s = st.current;
    try { localStorage.setItem(KEY, JSON.stringify({ data: s.data, saved: s.saved, stamp: s.stamp })); } catch { /* sin espacio: sigue en memoria */ }
  }, []);
  const publish = useCallback(() => { setData(st.current.data ? { ...st.current.data } : null); }, []);
  const dirty = () => !!st.current.data && !!st.current.saved && !same(st.current.data, st.current.saved);

  /* ---------- Cuenta ---------- */
  const refreshMe = useCallback(async () => {
    try {
      const r = await fetch(AUTH, { cache: "no-store", credentials: "same-origin" });
      const j = await r.json() as { configured?: boolean; user?: Me | null; pendingCount?: number };
      meRef.current = j.user ?? null;
      setAuth({ ready: true, configured: j.configured !== false, me: j.user ?? null, pending: j.pendingCount ?? 0 });
      return j.user ?? null;
    } catch {
      setAuth((a) => ({ ...a, ready: true }));
      return meRef.current;
    }
  }, []);

  const authAction = useCallback(async (body: Record<string, unknown>) => {
    const r = await post(AUTH, body);
    const j = await r.json().catch(() => ({})) as { user?: Me | null; error?: string };
    if (!r.ok) return { error: j.error ?? "Algo salió mal. Inténtalo de nuevo." };
    if (body.action === "logout") {
      meRef.current = null;
      try { localStorage.removeItem(KEY); localStorage.removeItem(LEGACY); localStorage.removeItem(LEGACY_DRAFTS); } catch { /* nada */ }
      st.current = { ...st.current, data: null, saved: null, stamp: "" };
      setData(null);
      setAuth((a) => ({ ...a, me: null, pending: 0 }));
      return {};
    }
    await refreshMe();
    return {};
  }, [refreshMe]);

  const can = useCallback((m: Module | "admin") => {
    const me = meRef.current;
    if (!me || me.status !== "activo") return false;
    if (me.isAdmin) return true;
    return m !== "admin" && canEdit(me, m);
  }, []);

  /* ---------- Guardado automático con fusión ---------- */
  const save = useCallback(async () => {
    const s = st.current;
    if (!dirty()) return;
    if (s.saving) { s.again = true; return; }
    s.saving = true; window.clearTimeout(timers.current.retry); setSync("saving");
    const original = clone(s.data!), sent = clone(s.data!);
    try {
      let r: Response, tries = 0;
      while (true) {
        r = await post(SYNC, { action: "save", data: sent, baseUpdatedAt: s.stamp, editorId: s.editor });
        if (r.status !== 409 || ++tries > 3) break;
        // Otro dispositivo guardó antes: se juntan los cambios y se reintenta.
        const remote = await (await fetch(SYNC, { cache: "no-store", credentials: "same-origin" })).json() as { data: unknown; updated_at: string };
        const theirs = normalizeData(remote.data);
        Object.assign(sent, merge3(s.saved!, sent, theirs));
        s.stamp = remote.updated_at; s.saved = theirs;
      }
      if (r.status === 401) { await refreshMe(); setSync("saved"); showToast("Tu sesión terminó. Vuelve a entrar para guardar."); return; }
      if (r.status === 403) {
        // Sin permiso: se descarta lo que no se pudo guardar para no insistir.
        s.data = clone(s.saved!); persist(); publish(); setSync("saved"); await refreshMe();
        showToast("Tu cuenta no tiene permiso para ese cambio."); return;
      }
      if (!r.ok) throw new Error();
      const saved = await r.json() as { data: unknown; updated_at: string };
      s.stamp = saved.updated_at; s.saved = normalizeData(saved.data);
      // Si nada cambió aquí mientras se guardaba, se adopta lo del servidor; si no, se conservan los cambios nuevos encima.
      s.data = same(s.data, original) ? clone(s.saved) : merge3(original, s.data!, s.saved);
      persist(); publish(); setSync("saved");
    } catch {
      setSync(navigator.onLine ? "error" : "offline");
      timers.current.retry = window.setTimeout(() => void saveRef.current(), 5000);
    } finally {
      s.saving = false;
      if (s.again || dirty()) { s.again = false; window.clearTimeout(timers.current.save); timers.current.save = window.setTimeout(() => void saveRef.current(), 300); }
    }
  }, [persist, publish, refreshMe, showToast]);
  useEffect(() => { saveRef.current = save; }, [save]);

  /** Aplica un cambio si la cuenta tiene permiso en ese módulo. Se guarda solo. */
  /** module = null: cualquier cuenta activa puede hacerlo (por ejemplo, mandar un abrazo). */
  const mutate = useCallback((module: Module | null, fn: (d: ClubData) => ClubData, { typing = false } = {}) => {
    const s = st.current;
    if (!s.data || (module ? !can(module) : meRef.current?.status !== "activo")) { if (s.data) showToast("Tu cuenta no tiene permiso para editar aquí."); return false; }
    s.data = fn(s.data);
    persist(); publish();
    window.clearTimeout(timers.current.save);
    timers.current.save = window.setTimeout(() => void save(), typing ? 900 : 150);
    return true;
  }, [can, persist, publish, save, showToast]);

  /* ---------- Arranque ---------- */
  useEffect(() => {
    const t = window.setTimeout(() => {
      try { st.current.editor = sessionStorage.getItem("tubio-rotaract-editor-id") ?? uid(); sessionStorage.setItem("tubio-rotaract-editor-id", st.current.editor); } catch { st.current.editor = uid(); }
      void refreshMe();
    }, 0);
    return () => window.clearTimeout(t);
  }, [refreshMe]);

  const active = auth.me?.status === "activo";
  useEffect(() => {
    if (!active) return;
    const local = loadLocal();
    if (local) { st.current = { ...st.current, ...local }; publish(); }
    let alive = true;
    async function pull() {
      if (document.hidden) return;
      try {
        const r = await fetch(SYNC, { cache: "no-store", credentials: "same-origin" });
        if (r.status === 401) { await refreshMe(); return; }
        if (!r.ok) throw new Error();
        const remote = await r.json() as { data?: unknown; updated_at?: string } | null;
        if (!alive) return;
        const s = st.current;
        if (!remote) { if (!s.data) { s.data = normalizeData(null); s.saved = clone(s.data); publish(); } setSync("saved"); return; }
        if (!s.saving && remote.updated_at !== s.stamp) {
          const theirs = normalizeData(remote.data);
          // Si hay cambios locales pendientes (p. ej. sin conexión), se fusionan; si no, se adopta lo remoto.
          s.data = s.data && s.saved && dirty() ? merge3(s.saved, s.data, theirs) : theirs;
          s.saved = theirs; s.stamp = remote.updated_at ?? "";
          persist(); publish();
          if (dirty()) void save();
        }
        setSync("saved");
      } catch { if (alive) setSync(navigator.onLine ? "error" : "offline"); }
    }
    void pull();
    const poll = window.setInterval(() => void pull(), 5000);
    const back = () => { if (!document.hidden) void pull(); };
    document.addEventListener("visibilitychange", back);
    window.addEventListener("online", back);
    // Al salir de la página, intenta enviar lo pendiente.
    const leave = () => { const s = st.current; if (dirty()) void fetch(SYNC, { method: "POST", keepalive: true, credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "save", data: s.data, baseUpdatedAt: s.stamp, editorId: s.editor }) }).catch(() => undefined); };
    window.addEventListener("pagehide", leave);
    return () => { alive = false; window.clearInterval(poll); document.removeEventListener("visibilitychange", back); window.removeEventListener("online", back); window.removeEventListener("pagehide", leave); };
  }, [active, persist, publish, refreshMe, save]);

  // La campanita del admin se actualiza cada 30 s.
  useEffect(() => {
    if (!auth.me?.isAdmin || !active) return;
    const t = window.setInterval(() => { if (!document.hidden) void refreshMe(); }, 30_000);
    return () => window.clearInterval(t);
  }, [auth.me?.isAdmin, active, refreshMe]);

  return { auth, data, sync, toast, showToast, can, mutate, refreshMe, authAction };
}
