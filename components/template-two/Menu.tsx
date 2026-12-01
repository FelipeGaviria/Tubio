"use client";

import { useMemo, useRef, useState } from "react";

import { cop, menu, place, waLink, type Dish } from "@/app/template-2/content";
import { Plate } from "./Plate";

type Filter = "todo" | "veg" | "picante" | "favorito";
const filters: { id: Filter; label: string }[] = [
  { id: "todo", label: "Todo" },
  { id: "favorito", label: "★ Favoritos" },
  { id: "veg", label: "🌱 Vegetariano" },
  { id: "picante", label: "🌶 Picante" },
];
const tagLabel = { veg: "Vegetariano", picante: "Picante", favorito: "Favorito" } as const;
const allDishes = menu.flatMap((c) => c.dishes);

// Carta con filtros + pedido que se arma ahí mismo y sale por WhatsApp con el total.
export function Menu() {
  const [category, setCategory] = useState(menu[0].id);
  const [filter, setFilter] = useState<Filter>("todo");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [mode, setMode] = useState<"domicilio" | "recoger">("domicilio");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [bump, setBump] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const dishes = (menu.find((c) => c.id === category)?.dishes ?? []).filter((d) => filter === "todo" || d.tags?.includes(filter));
  const lines = useMemo(() => allDishes.filter((d) => cart[d.id]).map((d) => ({ dish: d, qty: cart[d.id] })), [cart]);
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const total = lines.reduce((n, l) => n + l.qty * l.dish.price, 0);

  const change = (dish: Dish, delta: number) => {
    setCart((current) => {
      const qty = Math.max(0, (current[dish.id] ?? 0) + delta);
      const next = { ...current, [dish.id]: qty };
      if (!qty) delete next[dish.id];
      return next;
    });
    if (delta > 0) setBump((b) => b + 1);
  };

  const message = [
    `¡Hola, ${place.name}! 👋 Quiero hacer un pedido:`,
    "",
    ...lines.map((l) => `• ${l.qty} × ${l.dish.name} — ${cop(l.qty * l.dish.price)}`),
    "",
    `*Total: ${cop(total)}*`,
    `Entrega: ${mode === "domicilio" ? `Domicilio${address ? ` a ${address}` : ""}` : "Paso a recoger"}`,
    name ? `A nombre de: ${name}` : null,
    notes ? `Notas: ${notes}` : null,
  ].filter((line): line is string => line !== null).join("\n");

  return (
    <div className="t2-menu">
      <div className="t2-menu-bar">
        <div className="t2-tabs" role="tablist" aria-label="Categorías de la carta">
          {menu.map((c) => (
            <button key={c.id} role="tab" aria-selected={c.id === category} className={c.id === category ? "is-on" : undefined} onClick={() => setCategory(c.id)} type="button">{c.label}</button>
          ))}
        </div>
        <div className="t2-filters" aria-label="Filtrar platos">
          {filters.map((f) => (
            <button key={f.id} type="button" aria-pressed={f.id === filter} className={f.id === filter ? "is-on" : undefined} onClick={() => setFilter(f.id)}>{f.label}</button>
          ))}
        </div>
      </div>

      <div className="t2-dishes" key={`${category}-${filter}`}>
        {dishes.map((dish, i) => {
          const qty = cart[dish.id] ?? 0;
          return (
            <article key={dish.id} className={`t2-dish${qty ? " is-picked" : ""}`} style={{ animationDelay: `${i * 60}ms` }}>
              <Plate blobs={dish.plate} label={`Ilustración de ${dish.name}`} className="t2-dish-plate" />
              <div className="t2-dish-copy">
                <div className="t2-dish-tags">{dish.tags?.map((t) => <span key={t} className={`t2-tag t2-tag-${t}`}>{tagLabel[t]}</span>)}</div>
                <h3>{dish.name}</h3>
                <p>{dish.desc}</p>
              </div>
              <div className="t2-dish-foot">
                <strong>{cop(dish.price)}</strong>
                {qty ? (
                  <div className="t2-stepper" aria-label={`Cantidad de ${dish.name}`}>
                    <button type="button" onClick={() => change(dish, -1)} aria-label={`Quitar un ${dish.name}`}>−</button>
                    <output aria-live="polite">{qty}</output>
                    <button type="button" onClick={() => change(dish, 1)} aria-label={`Agregar otro ${dish.name}`}>+</button>
                  </div>
                ) : (
                  <button type="button" className="t2-add" onClick={() => change(dish, 1)}>Agregar <span aria-hidden="true">+</span></button>
                )}
              </div>
            </article>
          );
        })}
        {!dishes.length && <p className="t2-empty">Nada con ese filtro en esta sección. Prueba otra pestaña. 🍽️</p>}
      </div>

      <div className={`t2-orderbar${count ? " is-visible" : ""}`} aria-hidden={!count}>
        <button type="button" onClick={() => dialogRef.current?.showModal()} tabIndex={count ? 0 : -1}>
          <span className="t2-orderbar-count" key={bump}>{count}</span>
          <span>Ver mi pedido</span>
          <strong>{cop(total)}</strong>
        </button>
      </div>

      <dialog ref={dialogRef} className="t2-drawer" aria-label="Tu pedido" onClick={(e) => { if (e.target === dialogRef.current) dialogRef.current?.close(); }}>
        <div className="t2-drawer-box">
          <header>
            <h3>Tu pedido</h3>
            <button type="button" className="t2-close" onClick={() => dialogRef.current?.close()} aria-label="Cerrar">×</button>
          </header>
          <ul className="t2-lines">
            {lines.map(({ dish, qty }) => (
              <li key={dish.id}>
                <Plate blobs={dish.plate} className="t2-line-plate" />
                <span><b>{dish.name}</b><small>{cop(dish.price)} c/u</small></span>
                <div className="t2-stepper t2-stepper-small">
                  <button type="button" onClick={() => change(dish, -1)} aria-label={`Quitar un ${dish.name}`}>−</button>
                  <output>{qty}</output>
                  <button type="button" onClick={() => change(dish, 1)} aria-label={`Agregar otro ${dish.name}`}>+</button>
                </div>
              </li>
            ))}
            {!lines.length && <li className="t2-empty">Tu pedido está vacío.</li>}
          </ul>
          <div className="t2-mode" role="radiogroup" aria-label="Tipo de entrega">
            {(["domicilio", "recoger"] as const).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={mode === m} className={mode === m ? "is-on" : undefined} onClick={() => setMode(m)}>{m === "domicilio" ? "🛵 Domicilio" : "🥡 Paso a recoger"}</button>
            ))}
          </div>
          <div className="t2-fields">
            <label>Tu nombre<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej.: Camila" autoComplete="name" /></label>
            {mode === "domicilio" && <label>Dirección<input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Calle, número, apto, barrio" autoComplete="street-address" /></label>}
            <label>Notas<input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Sin cebolla, ají aparte…" /></label>
          </div>
          {mode === "domicilio" && <p className="t2-delivery">{place.deliveryNote}</p>}
          <footer>
            <span>Total <strong>{cop(total)}</strong></span>
            <a className={`t2-btn t2-btn-wa${lines.length ? "" : " is-disabled"}`} href={lines.length ? waLink(message) : undefined} target="_blank" rel="noopener noreferrer" aria-disabled={!lines.length}>Enviar por WhatsApp</a>
          </footer>
        </div>
      </dialog>
    </div>
  );
}
