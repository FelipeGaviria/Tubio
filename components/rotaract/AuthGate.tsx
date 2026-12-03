"use client";

import { FormEvent, useState } from "react";
import Image from "next/image";
import { Icon } from "@/components/rotaract/Icon";
import type { Me } from "@/lib/rotaract/types";

type Action = (body: Record<string, unknown>) => Promise<{ error?: string }>;

function Card({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return <div className="rx-auth"><div className="rx-auth-card">
    <Image src="/images/clubs/rotaract-nuevo-medellin.png" alt="Rotaract Nuevo Medellín" width={182} height={63} priority />
    <h1>{title}</h1><p className="rx-auth-sub">{sub}</p>{children}
  </div></div>;
}

function PasswordPair({ pw, pw2, setPw, setPw2, label = "Contraseña" }: { pw: string; pw2: string; setPw: (v: string) => void; setPw2: (v: string) => void; label?: string }) {
  const [show, setShow] = useState(false);
  const len = pw.length >= 8, match = pw2.length > 0 && pw === pw2;
  return <>
    <label className="rx-field"><span>{label}</span><div className="rx-pw"><input type={show ? "text" : "password"} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Mínimo 8 caracteres" maxLength={72} required />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}><Icon name={show ? "eyeOff" : "eye"} /></button></div></label>
    <p className={`rx-hint ${pw ? (len ? "ok" : "bad") : ""}`}><Icon name={len ? "check" : "close"} />Mínimo 8 caracteres</p>
    <label className="rx-field"><span>Confirmar contraseña</span><input type={show ? "text" : "password"} autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} placeholder="Escríbela otra vez" maxLength={72} required /></label>
    <p className={`rx-hint ${pw2 ? (match ? "ok" : "bad") : ""}`}><Icon name={match ? "check" : "close"} />{pw2 && !match ? "No coinciden" : "Las contraseñas coinciden"}</p>
  </>;
}

/** Entrar, crear cuenta, completar perfil, espera de aprobación y cambio de contraseña temporal. */
export function AuthGate({ me, configured, action, onLogout }: { me: Me | null; configured: boolean; action: Action; onLogout: () => void }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [name, setName] = useState("");
  const [birthday, setBirthday] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(e: FormEvent, body: Record<string, unknown>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError("");
    const r = await action(body);
    setBusy(false);
    if (r.error) setError(r.error); else { setPw(""); setPw2(""); }
  }
  const err = error && <p className="rx-error" role="alert">{error}</p>;
  const out = <button type="button" className="rx-link" onClick={onLogout}>Salir de esta cuenta</button>;

  if (!configured) return <Card title="Estamos preparando las cuentas" sub="La app del club se está actualizando. Vuelve a intentarlo en un rato."><span /></Card>;

  if (!me) {
    if (mode === "signup") {
      const ready = pw.length >= 8 && pw === pw2;
      return <Card title="Crea tu cuenta" sub="Solo la primera vez. Después entras con tu correo y tu contraseña.">
        <form onSubmit={(e) => run(e, { action: "signup", email, password: pw, confirm: pw2 })}>
          <label className="rx-field"><span>Correo</span><input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" required /></label>
          <PasswordPair pw={pw} pw2={pw2} setPw={setPw} setPw2={setPw2} />
          {err}
          <button className="rx-btn" disabled={!ready || busy}>{busy ? "Creando…" : "Crear cuenta"}</button>
        </form>
        <button type="button" className="rx-link" onClick={() => { setMode("login"); setError(""); }}>Ya tengo cuenta</button>
      </Card>;
    }
    return <Card title="Entrar" sub="Usa el correo y la contraseña de tu cuenta del club.">
      <form onSubmit={(e) => run(e, { action: "login", email, password: pw })}>
        <label className="rx-field"><span>Correo</span><input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" required /></label>
        <label className="rx-field"><span>Contraseña</span><input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="••••••••" required /></label>
        {err}
        <button className="rx-btn" disabled={busy}>{busy ? "Entrando…" : "Entrar"}</button>
      </form>
      <button type="button" className="rx-link" onClick={() => { setMode("signup"); setError(""); }}>¿Primera vez? Crea tu cuenta</button>
      <p className="rx-auth-foot">¿Olvidaste tu contraseña? Pídele al administrador del club una temporal.</p>
    </Card>;
  }

  if (!me.name || !me.birthday) return <Card title="Completa tu perfil" sub="Dos datos y listo. Tu cumpleaños aparecerá en el calendario del club.">
    <form onSubmit={(e) => run(e, { action: "profile", name, birthday })}>
      <label className="rx-field"><span>Nombre</span><input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Como te conocen en el club" maxLength={80} required /></label>
      <label className="rx-field"><span>Fecha de cumpleaños</span><input type="date" value={birthday} max={new Date().toISOString().slice(0, 10)} min="1920-01-01" onChange={(e) => setBirthday(e.target.value)} required /></label>
      {err}
      <button className="rx-btn" disabled={busy || name.trim().length < 2 || !birthday}>{busy ? "Guardando…" : "Guardar"}</button>
    </form>{out}
  </Card>;

  if (me.mustChangePassword) return <Card title="Crea tu nueva contraseña" sub="Entraste con una contraseña temporal. Elige una tuya para seguir.">
    <form onSubmit={(e) => run(e, { action: "password", password: pw, confirm: pw2 })}>
      <PasswordPair pw={pw} pw2={pw2} setPw={setPw} setPw2={setPw2} label="Nueva contraseña" />
      {err}
      <button className="rx-btn" disabled={busy || pw.length < 8 || pw !== pw2}>{busy ? "Guardando…" : "Guardar contraseña"}</button>
    </form>
  </Card>;

  if (me.status === "pendiente") return <Card title="Tu cuenta espera aprobación" sub="El administrador del club la revisa y la activa. Cuando eso pase, al abrir la app verás todo. No tienes que hacer nada más.">
    <div className="rx-auth-pending"><Icon name="clock" /></div>{out}
  </Card>;

  return <Card title="Tu cuenta está desactivada" sub="Si crees que es un error, habla con el administrador del club."><span />{out}</Card>;
}
