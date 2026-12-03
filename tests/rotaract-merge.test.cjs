/* eslint-disable @typescript-eslint/no-require-imports */
// Pruebas de la fusión de 3 vías y de la detección de módulos (permisos) de Rotaract v2.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

// Carga los .ts sin compilar el proyecto: transpila y resuelve los imports "@/lib/rotaract/*".
function load(rel, cache = {}) {
  if (cache[rel]) return cache[rel];
  const file = path.join(__dirname, '..', rel);
  const out = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  cache[rel] = mod.exports;
  new Function('exports', 'require', 'module', out)(mod.exports, (name) => name.startsWith('@/') ? load(`${name.slice(2)}.ts`, cache) : require(name), mod);
  return mod.exports;
}
const { merge3 } = load('lib/rotaract/merge.ts');
const { normalizeData, touchedModules } = load('lib/rotaract/types.ts');

const base = normalizeData({
  members: [{ id: 'a', name: 'Ana', joined: '2026-01-01' }, { id: 'b', name: 'Beto', joined: '2026-01-01' }],
  sessions: [{ date: '2026-11-28', held: true, marks: { a: 'present' } }],
  events: [], treasury: { plans: {}, payments: [] },
});

test('dos dispositivos editan socios distintos: se conservan ambos cambios', () => {
  const mine = structuredClone(base); mine.members[0].name = 'Ana María';
  const theirs = structuredClone(base); theirs.members[1].phone = '3001234567';
  const merged = merge3(base, mine, theirs);
  assert.equal(merged.members.find((m) => m.id === 'a').name, 'Ana María');
  assert.equal(merged.members.find((m) => m.id === 'b').phone, '3001234567');
});

test('lo que uno agrega y lo que el otro borra se respeta', () => {
  const mine = structuredClone(base); mine.events.push({ id: 'e1', title: 'Obra', date: '2026-12-13', time: '', place: '', note: '', type: 'obra' });
  const theirs = structuredClone(base); theirs.members = theirs.members.filter((m) => m.id !== 'b');
  const merged = merge3(base, mine, theirs);
  assert.equal(merged.events.length, 1);
  assert.deepEqual(merged.members.map((m) => m.id), ['a']);
});

test('pagos y movimientos de tesorería se fusionan por elemento', () => {
  const mine = structuredClone(base); mine.treasury.payments.push({ id: 'p1', memberId: 'a', plan: 'monthly', period: '2026-12', amount: 25000, paidAt: '2026-12-03' });
  const theirs = structuredClone(base); theirs.treasury.movements.push({ id: 'm1', date: '2026-12-02', kind: 'in', amount: 50000, concept: 'Rifa' });
  const merged = merge3(base, mine, theirs);
  assert.equal(merged.treasury.payments.length, 1);
  assert.equal(merged.treasury.movements.length, 1);
});

test('permisos: cada bloque cuenta como su módulo', () => {
  const att = structuredClone(base); att.sessions[0].marks.b = 'absent';
  assert.deepEqual([...touchedModules(base, att)], ['reuniones']);
  const acta = structuredClone(base); acta.sessions[0].minutes = { title: 'Acta', agenda: [], responsibilities: [] };
  assert.deepEqual([...touchedModules(base, acta)], ['actas']);
  const pay = structuredClone(base); pay.treasury.plans.a = 'annual';
  assert.deepEqual([...touchedModules(base, pay)], ['tesoreria']);
  const soc = structuredClone(base); soc.members[0].cargo = 'Fiscal';
  assert.deepEqual([...touchedModules(base, soc)], ['socios']);
});

test('un acta en una fecha sin reunión registrada no exige permiso de Reuniones', () => {
  const acta = structuredClone(base); acta.sessions.push({ date: '2026-12-05', held: true, marks: {}, minutes: { title: 'Acta', agenda: [], responsibilities: [] } });
  assert.deepEqual([...touchedModules(base, acta)], ['actas']);
});

test('los datos v1 se leen sin pérdida', () => {
  const v1 = { members: [{ id: 'x', name: 'Xi', joined: '2025-08-01', applicant: true, applicantMeetings: [true] }], sessions: [{ date: '2025-08-02', held: false, reason: 'Festivo', marks: {} }], events: [{ id: 'e', title: 'Evento', date: '2026-01-01', time: '', place: '', note: '' }], treasury: { plans: { x: 'monthly' }, payments: [] } };
  const d = normalizeData(v1);
  assert.equal(d.members[0].applicantMeetings[0], true);
  assert.equal(d.sessions[0].reason, 'Festivo');
  assert.deepEqual(d.treasury.movements, []);
});

const { cargoPeriod, needsCargo, canEdit } = load('lib/rotaract/types.ts');

test('el año rotario de cargos cambia el 1 de julio (el primero, en 2027)', () => {
  assert.equal(cargoPeriod(new Date(2026, 11, 3)), '2026-2027');
  assert.equal(cargoPeriod(new Date(2027, 5, 30, 23, 59)), '2026-2027');
  assert.equal(cargoPeriod(new Date(2027, 6, 1, 0, 1)), '2027-2028');
});

test('quien tiene cargo de un año anterior debe elegir de nuevo; el desarrollador nunca', () => {
  assert.equal(needsCargo({ cargo: 'Tesorero/a', cargoPeriod: cargoPeriod() }), false);
  assert.equal(needsCargo({ cargo: 'Tesorero/a', cargoPeriod: '2020-2021' }), true);
  assert.equal(needsCargo({ cargo: null, cargoPeriod: null }), true);
  assert.equal(needsCargo({ cargo: 'Desarrollador', cargoPeriod: null }), false);
});

test('el cargo da permisos: tesorería al tesorero, actas a la secretaria', () => {
  const me = (cargo) => ({ isAdmin: false, perms: {}, cargo });
  assert.equal(canEdit(me('Tesorero/a'), 'tesoreria'), true);
  assert.equal(canEdit(me('Tesorero/a'), 'socios'), false);
  assert.equal(canEdit(me('Secretario/a'), 'actas'), true);
  assert.equal(canEdit(me('Macero/a'), 'actas'), false);
  assert.equal(canEdit({ isAdmin: true, perms: {}, cargo: 'Socio/a' }, 'socios'), true);
});
