"use client";

import { FormEvent, useMemo, useState } from "react";
import { Icon } from "@/components/rotaract/Icon";
import { Fold, Modal } from "@/components/rotaract/ui";
import { currentMonth, initials, money, monthLabel, pretty, shiftMonth, today, uid } from "@/lib/rotaract/dates";
import { alias, type ClubData, type Member, type Movement, type Product, type TreasuryData, type TreasuryPayment, type TreasuryPlan } from "@/lib/rotaract/types";

/* ---------- Reglas de cuotas (las mismas de la versión anterior) ---------- */
export const PAYMENT = [["BANCOLOMBIA", "23013750785"], ["Nequi", "3046518891"], ["NU · Cuenta de ahorros", "21329881"], ["Nu Placa", "COR223"]] as const;
const rotaryStartYear = (month: string) => Number(month.slice(5, 7)) >= 8 ? Number(month.slice(0, 4)) : Number(month.slice(0, 4)) - 1;
const rotaryYear = (month: string) => { const s = rotaryStartYear(month); return `${s}-${s + 1}`; };
const semester = (month: string) => { const v = Number(month.slice(5, 7)); return v >= 8 || v === 1 ? 1 : 2; };
const periodFor = (plan: TreasuryPlan, month: string) => plan === "monthly" ? month : plan === "annual" ? rotaryYear(month) : `${rotaryStartYear(month)}-S${semester(month)}`;
const covers = (p: TreasuryPayment, month: string) => p.period === periodFor(p.plan, month) || (p.plan === "annual" && p.period === month.slice(0, 4));
const lateNow = () => new Date().getDate() > 15;
const planPrice = (plan: TreasuryPlan, month: string) => plan === "annual" ? 276000 : plan === "semester" ? 138000 : month === currentMonth() && lateNow() ? 27000 : 25000;
const cycleMonths = (month: string) => { const s = rotaryStartYear(month); return Array.from({ length: 12 }, (_, i) => `${s + Math.floor((7 + i) / 12)}-${String(((7 + i) % 12) + 1).padStart(2, "0")}`); };
const payingMembers = (members: Member[]) => members.filter((m) => !m.applicant && !m.retired).sort((a, b) => a.name.localeCompare(b.name, "es"));

/** Meses sin pagar del año rotario hasta el mes dado (o hasta hoy) y su total. */
export function memberDebt(t: TreasuryData, m: Member, month: string) {
  const latest = month < currentMonth() ? month : currentMonth();
  const months = cycleMonths(month).filter((x) => x <= latest && x >= (m.joined?.slice(0, 7) ?? x) && !t.payments.some((p) => p.memberId === m.id && covers(p, x)));
  const total = months.reduce((sum, x) => sum + (x < currentMonth() || (x === currentMonth() && lateNow()) ? 27000 : 25000), 0);
  return { months, total };
}
function statusOf(t: TreasuryData, m: Member, month: string): "paid" | "pending" | "late" {
  if (t.payments.some((p) => p.memberId === m.id && covers(p, month))) return "paid";
  return memberDebt(t, m, month).months.some((x) => x < month) ? "late" : "pending";
}
function cashAt(t: TreasuryData, until = today()) {
  const from = t.settings.opening?.date ?? "";
  const pays = t.payments.filter((p) => p.paidAt >= from && p.paidAt <= until).reduce((s, p) => s + p.amount, 0);
  const moves = t.movements.filter((m) => m.date >= from && m.date <= until).reduce((s, m) => s + (m.kind === "in" ? m.amount : -m.amount), 0);
  const sold = t.sales.filter((x) => x.date >= from && x.date <= until).reduce((s, x) => s + x.amount, 0);
  return (t.settings.opening?.amount ?? 0) + pays + moves + sold;
}
function incomeOfYear(t: TreasuryData, month: string) {
  const s = rotaryStartYear(month), from = `${s}-08-01`, to = `${s + 1}-07-31`;
  return t.payments.filter((p) => p.paidAt >= from && p.paidAt <= to).reduce((x, p) => x + p.amount, 0)
    + t.movements.filter((m) => m.kind === "in" && m.date >= from && m.date <= to).reduce((x, m) => x + m.amount, 0)
    + t.sales.filter((v) => v.date >= from && v.date <= to).reduce((x, v) => x + v.amount, 0);
}
function waLink(m: Member, debt: { months: string[]; total: number }) {
  let phone = (m.phone ?? "").replace(/\D/g, "");
  if (phone.length === 10 && phone.startsWith("3")) phone = `57${phone}`;
  const text = `Hola ${alias(m).split(" ")[0]}, te escribo de la tesorería de Rotaract Nuevo Medellín. Tienes pendiente ${money.format(debt.total)} (${debt.months.map((x) => monthLabel(x)).join(", ")}). Puedes pagar en:\n${PAYMENT.map(([l, n]) => `${l}: ${n}`).join("\n")}\n¡Gracias!`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

/* ---------- Ventas activas: inventario y ventas (cada venta entra a la caja) ---------- */
type PDraft = { id: string | null; name: string; price: string; stock: string };
function Sales({ t, canEdit, onChange, onToast }: { t: TreasuryData; canEdit: boolean; onChange: (t: TreasuryData) => void; onToast: (m: string) => void }) {
  const [pd, setPd] = useState<PDraft | null>(null);
  const [sell, setSell] = useState<{ p: Product; qty: number } | null>(null);
  const active = t.products.filter((p) => !p.archived).sort((a, b) => a.name.localeCompare(b.name, "es"));
  const name = (id: string) => t.products.find((p) => p.id === id)?.name ?? "Producto";
  const sales = [...t.sales].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const total = t.sales.reduce((x, v) => x + v.amount, 0);
  const num = (v: string) => Math.max(0, Math.round(Number(v.replace(/\D/g, "")) || 0));

  function saveProduct(e: FormEvent) {
    e.preventDefault();
    if (!pd || pd.name.trim().length < 2) return onToast("Escribe el nombre del producto");
    const p: Product = { id: pd.id ?? uid(), name: pd.name.trim().slice(0, 60), price: num(pd.price), stock: num(pd.stock) };
    onChange({ ...t, products: pd.id ? t.products.map((x) => x.id === pd.id ? { ...x, ...p } : x) : [...t.products, p] });
    setPd(null); onToast(pd.id ? "Producto actualizado" : "Producto agregado");
  }
  function registerSale() {
    if (!sell) return;
    const { p, qty } = sell;
    if (qty < 1 || qty > p.stock) return onToast(`Solo quedan ${p.stock}`);
    onChange({ ...t, products: t.products.map((x) => x.id === p.id ? { ...x, stock: x.stock - qty } : x), sales: [...t.sales, { id: uid(), productId: p.id, qty, amount: qty * p.price, date: today() }] });
    setSell(null); onToast(`Venta registrada: ${qty} × ${p.name}`);
  }
  function undoSale(id: string) {
    const v = t.sales.find((x) => x.id === id); if (!v) return;
    onChange({ ...t, sales: t.sales.filter((x) => x.id !== id), products: t.products.map((x) => x.id === v.productId ? { ...x, stock: x.stock + v.qty } : x) });
    onToast("Venta anulada: el inventario volvió");
  }
  function archive(id: string) { const p = t.products.find((x) => x.id === id); if (!p) return; onChange({ ...t, products: t.products.map((x) => x.id === id ? { ...x, archived: true } : x) }); setPd(null); onToast(`${p.name} salió de ventas activas`); }

  return <Fold icon="bag" title="Ventas activas" tone="var(--rx-c-obra)" aside={active.length ? <>{active.length} {active.length === 1 ? "producto" : "productos"} · {money.format(total)}</> : "Sin productos"}>
    <div className="rx-products">{active.map((p) => <div className={`rx-product ${p.stock === 0 ? "out" : p.stock <= 3 ? "low" : ""}`} key={p.id}>
      <span className="rx-product-stock"><b>{p.stock}</b><small>{p.stock === 1 ? "queda" : "quedan"}</small></span>
      <span className="rx-grow">{p.name}<small>{money.format(p.price)} c/u · vendidos {t.sales.filter((v) => v.productId === p.id).reduce((x, v) => x + v.qty, 0)}</small></span>
      {canEdit && <><button type="button" className="rx-mini ok" disabled={!p.stock} onClick={() => setSell({ p, qty: 1 })}>Vender</button>
        <button type="button" className="rx-tool rx-tool-sm" aria-label={`Editar ${p.name}`} onClick={() => setPd({ id: p.id, name: p.name, price: String(p.price), stock: String(p.stock) })}><Icon name="edit" /></button></>}
    </div>)}</div>
    {!active.length && <p className="rx-muted">Agrega lo que el club esté vendiendo (bonos, camisetas, rifas…) con su precio y cuántos hay.</p>}
    {canEdit && <button type="button" className="rx-btn rx-btn-alt" onClick={() => setPd({ id: null, name: "", price: "", stock: "" })}><Icon name="plus" />Agregar producto</button>}
    {sales.length > 0 && <div className="rx-sales"><h4>Últimas ventas</h4>{sales.slice(0, 12).map((v) => <div className="rx-row" key={v.id}>
      <span className="rx-grow">{v.qty} × {name(v.productId)}<small>{pretty(v.date, true)}</small></span><strong className="rx-in">+{money.format(v.amount)}</strong>
      {canEdit && <button type="button" className="rx-tool rx-tool-sm" aria-label="Anular venta" onClick={() => undoSale(v.id)}><Icon name="close" /></button>}
    </div>)}</div>}

    {pd && <Modal small title={pd.id ? "Editar producto" : "Nuevo producto"} onClose={() => setPd(null)} as="form" onSubmit={saveProduct}>
      <label className="rx-field"><span>Producto</span><input value={pd.name} maxLength={60} onChange={(e) => setPd({ ...pd, name: e.target.value })} placeholder="Ej. Bono rifa navideña" autoFocus /></label>
      <div className="rx-form-2">
        <label className="rx-field"><span>Precio</span><input inputMode="numeric" value={pd.price} onChange={(e) => setPd({ ...pd, price: e.target.value })} placeholder="10000" /></label>
        <label className="rx-field"><span>Cantidad disponible</span><input inputMode="numeric" value={pd.stock} onChange={(e) => setPd({ ...pd, stock: e.target.value })} placeholder="50" /></label>
      </div>
      <div className="rx-two">{pd.id ? <button type="button" className="rx-btn rx-btn-alt" onClick={() => archive(pd.id!)}>Terminar venta</button> : <button type="button" className="rx-btn rx-btn-alt" onClick={() => setPd(null)}>Cancelar</button>}<button className="rx-btn">Guardar</button></div>
    </Modal>}
    {sell && <Modal small title={`Vender ${sell.p.name}`} onClose={() => setSell(null)}>
      <div className="rx-qty"><button type="button" className="rx-tool" aria-label="Menos" onClick={() => setSell({ ...sell, qty: Math.max(1, sell.qty - 1) })}><Icon name="minus" /></button>
        <b>{sell.qty}</b><button type="button" className="rx-tool" aria-label="Más" onClick={() => setSell({ ...sell, qty: Math.min(sell.p.stock, sell.qty + 1) })}><Icon name="plus" /></button></div>
      <p className="rx-qty-total">{money.format(sell.qty * sell.p.price)}<small>Quedarán {sell.p.stock - sell.qty}</small></p>
      <button type="button" className="rx-btn" onClick={registerSale}><Icon name="check" />Registrar venta</button>
    </Modal>}
  </Fold>;
}

export function Treasury({ data, canEdit, onChange, onToast }: { data: ClubData; canEdit: boolean; onChange: (t: TreasuryData, typing?: boolean) => void; onToast: (m: string) => void }) {
  const t = data.treasury;
  const [month, setMonth] = useState(currentMonth);
  const [payInfo, setPayInfo] = useState(false);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"todos" | "paid" | "pending" | "late">("todos");
  const [mv, setMv] = useState<null | { kind: "in" | "out"; amount: string; concept: string; date: string }>(null);
  const [settings, setSettings] = useState<null | { opening: string; date: string; goal: string }>(null);
  const socios = useMemo(() => payingMembers(data.members), [data.members]);
  const rows = socios.map((m) => ({ m, s: statusOf(t, m, month), debt: memberDebt(t, m, month) }));
  const count = (s: string) => rows.filter((r) => r.s === s).length;
  const total = Math.max(rows.length, 1);
  const paidPct = count("paid") / total * 100, pendPct = count("pending") / total * 100;
  const cash = cashAt(t);
  const yearKey = rotaryYear(month);
  const goal = t.settings.goals?.[yearKey] ?? 0;
  const income = incomeOfYear(t, month);
  const late = rows.filter((r) => r.debt.total > 0).sort((a, b) => b.debt.total - a.debt.total);
  const shown = rows.filter((r) => (filter === "todos" || r.s === filter) && r.m.name.toLowerCase().includes(q.trim().toLowerCase()));
  const moves = [...t.movements].sort((a, b) => b.date.localeCompare(a.date));

  function togglePayment(m: Member) {
    const existing = t.payments.find((p) => p.memberId === m.id && covers(p, month));
    if (existing) return onChange({ ...t, payments: t.payments.filter((p) => p.id !== existing.id) });
    const plan = t.plans[m.id] ?? "monthly";
    onChange({ ...t, payments: [...t.payments, { id: uid(), memberId: m.id, plan, period: periodFor(plan, month), amount: planPrice(plan, month), paidAt: today() }] });
  }
  function saveMovement(e: FormEvent) {
    e.preventDefault();
    if (!mv) return;
    const amount = Math.round(Number(mv.amount.replace(/\D/g, "")));
    if (!amount || !mv.concept.trim() || !mv.date) return onToast("Completa monto, concepto y fecha");
    const item: Movement = { id: uid(), kind: mv.kind, amount, concept: mv.concept.trim().slice(0, 120), date: mv.date };
    onChange({ ...t, movements: [...t.movements, item] });
    setMv(null); onToast(mv.kind === "in" ? "Ingreso registrado" : "Gasto registrado");
  }
  function saveSettings(e: FormEvent) {
    e.preventDefault();
    if (!settings) return;
    const opening = Math.round(Number(settings.opening.replace(/\D/g, "")) || 0);
    const g = Math.round(Number(settings.goal.replace(/\D/g, "")) || 0);
    onChange({ ...t, settings: { ...t.settings, opening: settings.date ? { amount: opening, date: settings.date } : undefined, goals: { ...(t.settings.goals ?? {}), [yearKey]: g } } });
    setSettings(null); onToast("Ajustes de tesorería guardados");
  }
  async function copy(v: string) { try { await navigator.clipboard.writeText(v); onToast("Copiado"); } catch { onToast("No se pudo copiar"); } }

  return <div className="rx-treasury">
    <div className="rx-head rx-head-row"><div><h1>Tesorería</h1><p>Caja del club, cuotas y estado de pago de cada socio.</p></div>
      <div className="rx-head-actions"><button type="button" className="rx-btn rx-btn-alt rx-btn-sm" onClick={() => setPayInfo(true)}><Icon name="coins" />Datos para pagar</button>
        <button type="button" className="rx-btn rx-btn-alt rx-btn-sm rx-only-desk" onClick={() => window.print()}><Icon name="print" />Imprimir</button></div></div>

    <div className="rx-rates">
      <article><span>Pronto pago</span><strong>{money.format(25000)}</strong><small>Hasta el 15 de cada mes</small></article>
      <article><span>Después del 15</span><strong>{money.format(27000)}</strong><small>Cuota mensual</small></article>
      <article><span>Semestral</span><strong>{money.format(138000)}</strong><small>Pago anticipado</small></article>
      <article><span>Anual</span><strong>{money.format(276000)}</strong><small>Pago anticipado</small></article>
    </div>

    <div className="rx-stepper"><button type="button" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Mes anterior"><Icon name="left" /></button><div><small>Año rotario {yearKey.replace("-", "–")}</small><strong>{monthLabel(month)}</strong></div><button type="button" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Mes siguiente"><Icon name="right" /></button></div>

    <div className="rx-grid">
      <section className="rx-card">
        <h3><Icon name="coins" />Caja y recaudo del mes</h3>
        <div className="rx-donut" style={{ background: `conic-gradient(var(--rx-ok) 0 ${paidPct}%, var(--rx-warn) ${paidPct}% ${paidPct + pendPct}%, var(--rx-bad) ${paidPct + pendPct}% 100%)` }}>
          <div><strong>{money.format(cash)}</strong><span>en caja hoy</span></div>
        </div>
        <div className="rx-legend rx-center">
          <span style={{ "--c": "var(--rx-ok)" } as React.CSSProperties}><i className="rx-dot" />Al día {count("paid")}</span>
          <span style={{ "--c": "var(--rx-warn)" } as React.CSSProperties}><i className="rx-dot" />Pendiente {count("pending")}</span>
          <span style={{ "--c": "var(--rx-bad)" } as React.CSSProperties}><i className="rx-dot" />En mora {count("late")}</span>
        </div>
        {!t.settings.opening && canEdit && <p className="rx-note">Tip: registra el saldo inicial en Ajustes para que la caja sea exacta.</p>}
      </section>

      <section className="rx-card">
        <h3><Icon name="target" />Meta del año rotario</h3>
        <div className="rx-row"><span className="rx-grow">Recaudado</span><strong>{money.format(income)}</strong></div>
        <div className="rx-row"><span className="rx-grow">Meta</span><span>{goal ? money.format(goal) : "Sin definir"}</span></div>
        {goal > 0 && <div className="rx-bar"><i style={{ width: `${Math.min(100, income / goal * 100)}%` }} /></div>}
        {canEdit && <button type="button" className="rx-link-btn" onClick={() => setSettings({ opening: String(t.settings.opening?.amount ?? ""), date: t.settings.opening?.date ?? "", goal: goal ? String(goal) : "" })}><Icon name="edit" />Ajustes: saldo inicial y meta</button>}
      </section>

    </div>

    <Fold icon="clock" title="Quién debe" tone="var(--rx-bad)" aside={late.length ? <><b>{late.length}</b> · {money.format(late.reduce((x, r) => x + r.debt.total, 0))}</> : "Todos al día"}>
      {late.length ? late.map(({ m, debt }) => <div className="rx-row" key={m.id}>
        <span className="rx-av">{initials(m.name)}</span><span className="rx-grow">{alias(m)}<small>{debt.months.length === 1 ? monthLabel(debt.months[0]) : `${debt.months.length} meses`}</small></span>
        <span className="rx-badge bad">{money.format(debt.total)}</span>
        {canEdit && m.phone && <a className="rx-wa" href={waLink(m, debt)} target="_blank" rel="noopener noreferrer" aria-label={`Cobrar a ${alias(m)} por WhatsApp`}><Icon name="whatsapp" /></a>}
      </div>) : <p className="rx-muted">Todos están al día.</p>}
      {canEdit && late.some(({ m }) => !m.phone) && <p className="rx-note">Para cobrar por WhatsApp, agrega el teléfono del socio en Socios.</p>}
    </Fold>

    <Fold icon="list" title={`Pagos de ${monthLabel(month).toLowerCase()}`} aside={`${count("paid")} de ${rows.length} al día`}>
      <div className="rx-filters">
        <div className="rx-search"><Icon name="search" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar socio" /></div>
        <div className="rx-seg">{([["todos", "Todos"], ["paid", "Al día"], ["pending", "Pendiente"], ["late", "Mora"]] as const).map(([k, l]) => <button type="button" key={k} className={filter === k ? "on" : ""} onClick={() => setFilter(k)}>{l}</button>)}</div>
      </div>
      {shown.map(({ m, s, debt }) => { const pay = t.payments.find((p) => p.memberId === m.id && covers(p, month)); return <div className="rx-row rx-pay" key={m.id}>
        <span className="rx-av">{initials(m.name)}</span>
        <span className="rx-grow">{alias(m)}<small>{pay ? `Pagó ${money.format(pay.amount)} · ${pretty(pay.paidAt, true)}` : canEdit && debt.total ? `Debe ${money.format(debt.total)}` : "Pago pendiente"}</small></span>
        <span className={`rx-badge ${s === "paid" ? "" : s === "late" ? "bad" : "warn"}`}>{s === "paid" ? "Al día" : s === "late" ? "Mora" : "Pendiente"}</span>
        {canEdit && <span className="rx-pay-actions">
          <select aria-label={`Plan de ${m.name}`} value={t.plans[m.id] ?? "monthly"} onChange={(e) => onChange({ ...t, plans: { ...t.plans, [m.id]: e.target.value as TreasuryPlan } })}><option value="monthly">Mensual</option><option value="semester">Semestral</option><option value="annual">Anual</option></select>
          <button type="button" className={`rx-mini ${pay ? "no" : "ok"}`} onClick={() => togglePayment(m)}>{pay ? "Desmarcar" : "Marcar pago"}</button>
        </span>}
      </div>; })}
      {!socios.length && <p className="rx-muted">Aún no hay socios activos. Agrégalos en Socios.</p>}
      <p className="rx-note">Los aspirantes no pagan cuota. Pago anticipado: primer semestre hasta el 30 de septiembre; segundo semestre hasta el 28 de febrero.</p>
    </Fold>

    <Sales t={t} canEdit={canEdit} onChange={onChange} onToast={onToast} />

    <Fold icon="arrowUp" title="Movimientos de la caja" aside={moves.length ? String(moves.length) : "Ninguno"}>
      {canEdit && !mv && <div className="rx-two"><button type="button" className="rx-btn rx-btn-alt" onClick={() => setMv({ kind: "in", amount: "", concept: "", date: today() })}><Icon name="arrowDown" />Ingreso</button><button type="button" className="rx-btn rx-btn-alt" onClick={() => setMv({ kind: "out", amount: "", concept: "", date: today() })}><Icon name="arrowUp" />Gasto</button></div>}
      {mv && <form className="rx-form" onSubmit={saveMovement}>
        <div className="rx-seg"><button type="button" className={mv.kind === "in" ? "on" : ""} onClick={() => setMv({ ...mv, kind: "in" })}>Ingreso</button><button type="button" className={mv.kind === "out" ? "on" : ""} onClick={() => setMv({ ...mv, kind: "out" })}>Gasto</button></div>
        <label className="rx-field"><span>Monto</span><input inputMode="numeric" value={mv.amount} onChange={(e) => setMv({ ...mv, amount: e.target.value })} placeholder="50000" /></label>
        <label className="rx-field"><span>Concepto</span><input value={mv.concept} maxLength={120} onChange={(e) => setMv({ ...mv, concept: e.target.value })} placeholder="Ej. Rifa de noviembre" /></label>
        <label className="rx-field"><span>Fecha</span><input type="date" value={mv.date} onChange={(e) => setMv({ ...mv, date: e.target.value })} /></label>
        <div className="rx-two"><button type="button" className="rx-btn rx-btn-alt" onClick={() => setMv(null)}>Cancelar</button><button className="rx-btn">Guardar</button></div>
      </form>}
      {moves.map((m) => <div className="rx-row" key={m.id}>
        <span className={`rx-mv ${m.kind}`}><Icon name={m.kind === "in" ? "arrowDown" : "arrowUp"} /></span>
        <span className="rx-grow">{m.concept}<small>{pretty(m.date, true)}</small></span>
        <strong className={m.kind === "in" ? "rx-in" : "rx-out"}>{m.kind === "in" ? "+" : "−"}{money.format(m.amount)}</strong>
        {canEdit && <button type="button" className="rx-tool rx-tool-sm" aria-label={`Eliminar ${m.concept}`} onClick={() => onChange({ ...t, movements: t.movements.filter((x) => x.id !== m.id) })}><Icon name="trash" /></button>}
      </div>)}
      {!moves.length && <p className="rx-muted">Sin movimientos registrados. Las cuotas y las ventas se suman solas a la caja.</p>}
    </Fold>

    {payInfo && <div className="rx-modal-bg" onMouseDown={(e) => e.target === e.currentTarget && setPayInfo(false)}><section className="rx-modal rx-modal-sm" role="dialog" aria-modal="true" aria-labelledby="rx-pay-t">
      <header><strong id="rx-pay-t">Datos para pagar</strong><button type="button" className="rx-tool" onClick={() => setPayInfo(false)} aria-label="Cerrar"><Icon name="close" /></button></header>
      {PAYMENT.map(([label, number]) => <div className="rx-row" key={label}><span className="rx-grow">{label}<small>{number}</small></span><button type="button" className="rx-mini no" onClick={() => void copy(number)}><Icon name="copy" />Copiar</button></div>)}
    </section></div>}

    {settings && <div className="rx-modal-bg" onMouseDown={(e) => e.target === e.currentTarget && setSettings(null)}><form className="rx-modal rx-modal-sm" role="dialog" aria-modal="true" aria-labelledby="rx-set-t" onSubmit={saveSettings}>
      <header><strong id="rx-set-t">Ajustes de tesorería</strong><button type="button" className="rx-tool" onClick={() => setSettings(null)} aria-label="Cerrar"><Icon name="close" /></button></header>
      <fieldset className="rx-fs"><legend>Dinero con el que cuenta el club</legend>
        <label className="rx-field"><span>Saldo inicial</span><input inputMode="numeric" value={settings.opening} onChange={(e) => setSettings({ ...settings, opening: e.target.value })} placeholder="0" /></label>
        <label className="rx-field"><span>Desde la fecha</span><input type="date" value={settings.date} onChange={(e) => setSettings({ ...settings, date: e.target.value })} /></label>
      </fieldset>
      <fieldset className="rx-fs"><legend>Meta del año rotario {yearKey.replace("-", "–")}</legend>
        <label className="rx-field"><span>Meta de recaudo</span><input inputMode="numeric" value={settings.goal} onChange={(e) => setSettings({ ...settings, goal: e.target.value })} placeholder="6000000" /></label>
      </fieldset>
      <button className="rx-btn">Guardar ajustes</button>
    </form></div>}
  </div>;
}
