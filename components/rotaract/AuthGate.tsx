"use client";

import { FormEvent, useEffect, useState } from "react";
import Image from "next/image";
import { Icon } from "@/components/rotaract/Icon";
import { CARGOS_ELEGIBLES, CARGOS_REPETIBLES, cargoPeriod, DEV, needsCargo, SIN_CARGO, type Me } from "@/lib/rotaract/types";

const CARGO_IC: Record<string, string> = { [SIN_CARGO]: "—", "Presidente/a": "P", "Vicepresidente/a": "VP", "Secretario/a": "S", "Tesorero/a": "T", "Macero/a": "M", ICO: "ICO", "Socio/a": "So", Aspirante: "A" };

/** Cargos en tarjetas: los de junta ya tomados este año salen bloqueados. */
export function CargoPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  const [taken, setTaken] = useState<string[] | null>(null);
  useEffect(() => {
    let alive = true;
    fetch("/api/rotaract/auth?cargos=1", { cache: "no-store", credentials: "same-origin" }).then((r) => r.json()).then((j) => { if (alive) setTaken(Array.isArray(j.taken) ? j.taken : []); }).catch(() => { if (alive) setTaken([]); });
    return () => { alive = false; };
  }, []);
  return <fieldset className="rx-cargos" aria-busy={taken === null}>
    <legend>Tu cargo en el club · {cargoPeriod().replace("-", "–")}</legend>
    <div>{CARGOS_ELEGIBLES.map((c, i) => { const busy = !!taken?.includes(c); return <label key={c} className={`rx-cargo ${value === c ? "on" : ""} ${busy ? "busy" : ""}`} style={{ "--i": i } as React.CSSProperties}>
      <input type="radio" name="cargo" value={c} checked={value === c} disabled={busy || taken === null} onChange={() => onChange(c)} />
      <b>{CARGO_IC[c]}</b><span>{c}<small>{busy ? "Ya lo tiene alguien" : c === SIN_CARGO ? "Por ahora ninguno" : CARGOS_REPETIBLES.has(c) ? "Varias personas" : "Uno por año"}</small></span>
    </label>; })}</div>
  </fieldset>;
}

type Person = { id: string; name: string; hasBirthday: boolean; mine?: boolean };
/** «Juan Pablo Ríos» → nombre «Juan Pablo», apellido «Ríos» (las dos últimas palabras si son 4 o más). */
export function splitName(full: string) {
  const w = full.trim().split(/ +/);
  const cut = w.length >= 4 ? w.length - 2 : w.length === 1 ? 1 : w.length - 1;
  return { first: w.slice(0, cut).join(" "), last: w.slice(cut).join(" ") };
}
/** Fichas del club que aún no tienen cuenta. Las que ya se enlazaron desaparecen solas. */
function PeopleList({ onPick, none = "No estoy en la lista, soy nuevo/a" }: { onPick: (p: Person | null) => void; none?: string }) {
  const [people, setPeople] = useState<Person[] | null>(null);
  const [q, setQ] = useState("");
  useEffect(() => {
    let alive = true;
    fetch("/api/rotaract/auth?people=1", { cache: "no-store", credentials: "same-origin" }).then((r) => r.json()).then((j) => { if (alive) setPeople(Array.isArray(j.people) ? j.people : []); }).catch(() => { if (alive) setPeople([]); });
    return () => { alive = false; };
  }, []);
  const shown = (people ?? []).filter((p) => p.name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(q.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")));
  return <div className="rx-claim">
    {people === null ? <p className="rx-muted">Cargando la lista…</p> : people.length > 0 && <>
      {people.length > 6 && <div className="rx-search"><Icon name="search" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca tu nombre" /></div>}
      <div className="rx-claim-list">{shown.map((p) => <button type="button" key={p.id} className="rx-person-row" onClick={() => onPick(p)}>
        <span className="rx-av">{p.name.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase()}</span><span className="rx-grow">{p.name}</span>{p.mine && <span className="rx-mine">tu ficha actual</span>}<Icon name="right" />
      </button>)}{!shown.length && <p className="rx-muted">Nadie con ese nombre.</p>}</div>
    </>}
    <button type="button" className="rx-btn rx-btn-alt" onClick={() => onPick(null)}>{people?.length ? none : "Continuar"}</button>
  </div>;
}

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
  const [cargo, setCargo] = useState("");
  const [lastName, setLastName] = useState("");
  const [nickname, setNickname] = useState("");
  const [claim, setClaim] = useState<Person | null | undefined>(undefined);
  // Al elegir a alguien de la lista: nombre y apellido salen de su ficha; si no está, de su cuenta.
  const pick = (p: Person | null) => {
    setClaim(p); setError("");
    if (p) { const n = splitName(p.name); setName(n.first); setLastName(n.last); setNickname(me?.nickname ?? ""); }
    else { setName(me?.name ?? ""); setLastName(me?.lastName ?? ""); setNickname(me?.nickname ?? ""); }
  };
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

  const dev = me.cargo === DEV;
  if (!me.name || !me.birthday) {
    // Paso 1: ¿ya estaba anotado/a en el club? Se enlaza con esa ficha y se ahorra datos.
    if (claim === undefined) return <Card title="¿Ya estabas en el club?" sub="Si tu nombre está en la lista, tócalo: tu cuenta se une con lo que ya había (asistencia, pagos, cumpleaños).">
      <PeopleList onPick={pick} />{out}
    </Card>;
    const skipBirthday = !!claim?.hasBirthday;
    return <Card title={claim ? `Hola, ${claim.name.split(" ")[0]}` : "Completa tu perfil"} sub={claim ? "Revisa tu nombre y elige tu cargo. Lo demás ya lo teníamos." : "Unos datos y listo. Tu cumpleaños aparecerá en el calendario del club."}>
      <form onSubmit={(e) => run(e, { action: "profile", name, lastName, nickname, birthday, cargo, memberId: claim?.id ?? null })}>
        <div className="rx-form-2">
          <label className="rx-field"><span>Nombre</span><input autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required /></label>
          <label className="rx-field"><span>Apellido</span><input autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} maxLength={60} placeholder="Opcional" /></label>
        </div>
        <label className="rx-field"><span>Apodo <em>opcional · si lo pones, así te verán en la app</em></span><input value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={30} placeholder="Ej. Pipe" /></label>
        {!skipBirthday && <label className="rx-field"><span>Fecha de cumpleaños</span><input type="date" value={birthday} max={new Date().toISOString().slice(0, 10)} min="1920-01-01" onChange={(e) => setBirthday(e.target.value)} required /></label>}
        {!dev && <CargoPicker value={cargo} onChange={setCargo} />}
        {err}
        <button className="rx-btn" disabled={busy || name.trim().length < 2 || (!skipBirthday && !birthday) || (!dev && !cargo)}>{busy ? "Guardando…" : "Guardar"}</button>
      </form>
      <button type="button" className="rx-link" onClick={() => { setClaim(undefined); setError(""); }}>{claim ? "No soy esta persona" : "Volver a la lista"}</button>
      {out}
    </Card>;
  }

  // Cuentas de antes de la lista: una sola vez, «¿cuál de estas personas eres?» + nombre completo y apodo.
  if (!me.linkChecked) {
    if (claim === undefined) return <Card title="¿Cuál de estas personas eres?" sub="Estas son las personas que el club ya tenía anotadas. Tócate para unir tu cuenta con tu historial (asistencia, pagos, cumpleaños).">
      <PeopleList onPick={pick} none="No estoy en la lista" />{out}
    </Card>;
    return <Card title={claim ? `Hola, ${claim.name.split(" ")[0]}` : "Tu nombre en el club"} sub="Escribe tu nombre completo. El apodo es opcional: si lo pones, así te verán en la app.">
      <form onSubmit={(e) => run(e, { action: "link", memberId: claim?.id ?? null, name, lastName, nickname })}>
        <div className="rx-form-2">
          <label className="rx-field"><span>Nombre</span><input autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required /></label>
          <label className="rx-field"><span>Apellido</span><input autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} maxLength={60} placeholder="Opcional" /></label>
        </div>
        <label className="rx-field"><span>Apodo <em>opcional</em></span><input value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={30} placeholder="Ej. Pipe" /></label>
        {err}
        <button className="rx-btn" disabled={busy || name.trim().length < 2}>{busy ? "Guardando…" : "Listo"}</button>
      </form>
      <button type="button" className="rx-link" onClick={() => { setClaim(undefined); setError(""); }}>{claim ? "No soy esta persona" : "Volver a la lista"}</button>
    </Card>;
  }

  if (needsCargo(me)) return <Card title="Nuevo año rotario" sub={`Empieza el periodo ${cargoPeriod().replace("-", "–")}. Elige tu cargo para este año: puede ser el mismo si sigue libre.`}>
    <form onSubmit={(e) => run(e, { action: "cargo", cargo })}>
      <CargoPicker value={cargo} onChange={setCargo} />
      {err}
      <button className="rx-btn" disabled={busy || !cargo}>{busy ? "Guardando…" : "Asumir cargo"}</button>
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
