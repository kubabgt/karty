import { make, isRed, rng, shuffle } from './deck.js';

// Stan pasjansa to zwykły obiekt: p to słownik stosów, każdy stos to tablica kart {id,s,r,up}.
// Nazwy stosów: t0.. kolumny, f0..f3 bazy, c0..c3 wolne pola, s talia, w odkryte, d zebrane ciągi.
export const GAMES = { klondike: { cols: 7 }, pajak: { cols: 10 }, freecell: { cols: 8 } };
const last = a => a[a.length - 1];
export const clone = st => structuredClone(st);
const colsOf = st => GAMES[st.g].cols;

// Numerowane rozdania FreeCell zgodne z klasyczną wersją z Windows.
export function msDeal(n) {
  let x = n;
  const rand = () => (x = Number((BigInt(x) * 214013n + 2531011n) & 0x7fffffffn)) >> 16;
  const deck = Array.from({ length: 52 }, (_, i) => i), out = [];
  for (let left = 52; left > 0; left--) {
    const j = rand() % left;
    out.push(deck[j]);
    deck[j] = deck[left - 1];
  }
  const suit = [2, 3, 1, 0]; // tam kolejność to trefl, karo, kier, pik
  return out.map(k => suit[k % 4] * 13 + Math.floor(k / 4));
}

export function deal(g, opt, seed) {
  const p = {}, st = { g, opt, seed, p, n: 0 };
  for (let i = 0; i < GAMES[g].cols; i++) p['t' + i] = [];
  if (g !== 'pajak') for (let i = 0; i < 4; i++) p['f' + i] = [];
  if (g === 'klondike') {
    const d = shuffle(Array.from({ length: 52 }, (_, i) => i), rng(seed)).map(make);
    for (let c = 0; c < 7; c++) for (let k = 0; k <= c; k++) p['t' + c].push({ ...d.pop(), up: k === c });
    p.s = d.map(c => ({ ...c, up: false }));
    p.w = [];
  } else if (g === 'pajak') {
    const d = shuffle(Array.from({ length: 104 }, (_, i) => i), rng(seed))
      .map(id => ({ id, r: id % 13 + 1, s: Math.floor(id / 13) % opt, up: false }));
    for (let i = 0; i < 54; i++) p['t' + i % 10].push(d.pop());
    for (let i = 0; i < 10; i++) last(p['t' + i]).up = true;
    p.s = d; p.d = [];
  } else {
    for (let i = 0; i < 4; i++) p['c' + i] = [];
    msDeal(seed).forEach((id, i) => p['t' + i % 8].push({ ...make(id), up: true }));
  }
  return st;
}

const follows = (g, a, b) => b.up && a.up && a.r === b.r + 1 && (g === 'pajak' ? a.s === b.s : isRed(a.s) !== isRed(b.s));

// Karty, które można podnieść razem z kartą i (albo null).
export function grab(st, from, i) {
  const a = st.p[from];
  if (!a || !a[i] || !a[i].up) return null;
  const k = from[0];
  if (k === 's' || k === 'd') return null;
  if (k !== 't') return i === a.length - 1 ? [a[i]] : null;
  for (let j = i; j < a.length - 1; j++) if (!follows(st.g, a[j], a[j + 1])) return null;
  return a.slice(i);
}

export function capacity(st, to) {
  let free = 0, empty = 0;
  for (let i = 0; i < 4; i++) if (!st.p['c' + i].length) free++;
  for (let i = 0; i < 8; i++) if (!st.p['t' + i].length && 't' + i !== to) empty++;
  return (free + 1) * 2 ** empty;
}

export function canDrop(st, cards, from, to) {
  const a = st.p[to], c = cards[0];
  if (!a || from === to) return false;
  if (to[0] === 'f') return cards.length === 1 && +to[1] === c.s && a.length + 1 === c.r;
  if (to[0] === 'c') return cards.length === 1 && !a.length;
  if (to[0] !== 't') return false;
  if (st.g === 'freecell' && cards.length > capacity(st, to)) return false;
  if (!a.length) return st.g !== 'klondike' || c.r === 13;
  const b = last(a);
  return b.up && b.r === c.r + 1 && (st.g === 'pajak' || isRed(b.s) !== isRed(c.s));
}

function settle(st) {
  if (st.g === 'pajak') for (let i = 0; i < 10; i++) {
    const a = st.p['t' + i], k = a.length - 13;
    if (k >= 0 && a[k].r === 13 && grab(st, 't' + i, k)) st.p.d.push(...a.splice(k).reverse());
  }
  for (let i = 0; i < colsOf(st); i++) { const c = last(st.p['t' + i]); if (c) c.up = true; }
}

export function move(st, from, i, to) {
  const cards = grab(st, from, i);
  if (!cards || !canDrop(st, cards, from, to)) return false;
  st.p[to].push(...st.p[from].splice(i));
  settle(st);
  st.n++;
  return true;
}

// Zwraca true, gdy się udało, albo powód odmowy.
export function draw(st) {
  const { p } = st;
  if (st.g === 'klondike') {
    if (!p.s.length) {
      if (!p.w.length) return 'pusto';
      p.s = p.w.reverse().map(c => ({ ...c, up: false }));
      p.w = [];
    } else for (let k = 0; k < st.opt && p.s.length; k++) p.w.push({ ...p.s.pop(), up: true });
  } else if (st.g === 'pajak') {
    if (!p.s.length) return 'pusto';
    for (let i = 0; i < 10; i++) if (!p['t' + i].length) return 'dziura';
    for (let i = 0; i < 10; i++) p['t' + i].push({ ...p.s.pop(), up: true });
    settle(st);
  } else return 'brak';
  st.n++;
  return true;
}

export const won = st => st.g === 'pajak' ? st.p.d.length === 104 : [0, 1, 2, 3].every(i => st.p['f' + i].length === 13);

// Ocena ruchu: 0 oznacza ruch, który niczego nie daje.
function value(st, from, i, to) {
  const a = st.p[from], b = st.p[to], c = a[i], under = a[i - 1];
  const reveals = from[0] === 't' && under && !under.up;
  if (to[0] === 'f') {
    if (from[0] === 'f') return 0;
    const low = Math.min(...[0, 1, 2, 3].map(k => st.p['f' + k].length));
    return c.r <= low + 2 ? 100 : 55 + (reveals ? 20 : 0);
  }
  if (from[0] === 'f') return 0;
  if (to[0] === 'c') return a.length === 1 ? 0 : 4;
  if (st.g === 'pajak') {
    if (!b.length) return i === 0 ? 0 : reveals ? 30 : 8;
    const same = last(b).s === c.s;
    if (under && under.up && under.r === c.r + 1) return under.s !== c.s && same ? 50 : 0;
    return (same ? 45 : 22) + (reveals ? 15 : 0) + (i === 0 ? 12 : 0);
  }
  if (from[0] === 'w') return b.length ? 40 : 48;
  if (st.g === 'klondike') {
    if (reveals) return 60 + i;
    return i === 0 && b.length ? 45 : 0;
  }
  if (from[0] === 'c') return b.length ? 50 : 3;
  if (!b.length) return i === 0 ? 0 : 6;
  if (under && follows(st.g, under, c)) return 0;
  return 30 + (i === 0 ? 15 : 0);
}

export function moves(st) {
  const out = [];
  for (const from in st.p) for (let i = st.p[from].length - 1; i >= 0; i--) {
    const cards = grab(st, from, i);
    if (!cards) break;
    let hole = false;
    for (const to in st.p) {
      if (!canDrop(st, cards, from, to)) continue;
      if (!st.p[to].length) { if (hole && to[0] === hole) continue; hole = to[0]; }
      out.push({ from, i, to, v: value(st, from, i, to) });
    }
  }
  return out;
}

export function hint(st) {
  const m = moves(st).filter(m => m.v > 0).sort((a, b) => b.v - a.v)[0];
  if (m && m.v > 10) return m;
  if (st.g !== 'freecell' && (st.p.s.length || st.p.w?.length) && !(st.g === 'pajak' && Array.from({ length: 10 }, (_, i) => st.p['t' + i]).some(t => !t.length))) return { draw: true };
  return m || null;
}

// Dokąd trafi karta po kliknięciu.
export function target(st, from, i) {
  const cards = grab(st, from, i);
  if (!cards) return null;
  let best = null, bv = -1;
  for (const to in st.p) if (canDrop(st, cards, from, to)) {
    let v = value(st, from, i, to);
    if (to[0] === 'f') v += 200;
    else if (st.p[to].length) v += 20;
    if (to[0] === 'c') v = 0;
    if (v > bv) { bv = v; best = to; }
  }
  return best;
}

// Następny ruch kończący grę, gdy wszystko już widać.
export function finishing(st) {
  if (st.g === 'pajak' || won(st)) return null;
  if (st.g === 'klondike' && (st.p.s.length || st.p.w.length)) return null;
  const ready = st.g === 'klondike'
    ? [0, 1, 2, 3, 4, 5, 6].every(i => st.p['t' + i].every(c => c.up))
    : Object.keys(st.p).every(k => k[0] !== 't' || st.p[k].every((c, i, a) => !i || a[i - 1].r > c.r));
  if (!ready) return null;
  for (const from in st.p) {
    if (from[0] === 'f' || !st.p[from].length) continue;
    const i = st.p[from].length - 1;
    for (let k = 0; k < 4; k++) if (canDrop(st, [st.p[from][i]], from, 'f' + k)) return { from, i, to: 'f' + k };
  }
  return null;
}

// Losowe rozgrywki z rozsądną strategią. Wygrana dowodzi, że rozdanie da się ułożyć.
export function solve(opt, seed, tries = 60) {
  for (let t = 0; t < tries; t++) {
    const rnd = rng(seed * 1000 + t), st = deal('klondike', opt, seed), log = [];
    for (let idle = 0, k = 0; k < 400 && idle < 40; k++) {
      let best = null, bv = 0;
      for (const m of moves(st)) if (m.v) { const v = m.v * (1 - rnd() * .5); if (v > bv) { bv = v; best = m; } }
      if (best && (best.from !== 'w' || rnd() < .85)) { move(st, best.from, best.i, best.to); log.push(best); idle = 0; }
      else { if (draw(st) !== true) break; log.push('s'); idle++; }
      if (won(st)) return log;
    }
  }
  return null;
}
