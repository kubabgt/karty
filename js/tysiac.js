import { make, rng, shuffle } from './deck.js';

const VAL = { 9: 0, 11: 2, 12: 3, 13: 4, 10: 10, 1: 11 };
const POW = { 9: 0, 11: 1, 12: 2, 13: 3, 10: 4, 1: 5 };
export const MELD = [40, 100, 60, 80]; // pik, kier, trefl, karo
export const value = c => VAL[c.r], power = c => POW[c.r];
const DECK = [0, 1, 2, 3].flatMap(s => [1, 9, 10, 11, 12, 13].map(r => make(s * 13 + r - 1)));
export const meldsIn = h => [0, 1, 2, 3].filter(s => h.some(c => c.s === s && c.r === 12) && h.some(c => c.s === s && c.r === 13));
export const maxBid = h => 120 + meldsIn(h).reduce((a, s) => a + MELD[s], 0);

export function newGame(seed) { return newRound({ scores: [0, 0, 0], seed, round: 0, dealer: 2 }); }
export function newRound(g) {
  const d = shuffle(DECK.slice(), rng(g.seed * 977 + g.round)), dealer = (g.dealer + 1) % 3, fore = (dealer + 1) % 3;
  return { scores: g.scores.slice(), seed: g.seed, round: g.round + 1, dealer,
    hands: [0, 1, 2].map(i => d.slice(i * 7, i * 7 + 7)), musik: d.slice(21), phase: 'bid',
    bid: 100, high: fore, passed: [false, false, false], turn: (fore + 1) % 3,
    trump: null, trick: [], played: [], pts: [0, 0, 0], result: null, lastTrick: null };
}

export function bid(st, amount) {
  const p = st.turn;
  if (st.phase !== 'bid') return false;
  if (amount) {
    if (amount <= st.bid || amount % 10 || amount > maxBid(st.hands[p])) return false;
    st.bid = amount; st.high = p;
  } else st.passed[p] = true;
  if (st.passed.filter(Boolean).length === 2) {
    st.phase = 'give'; st.turn = st.high;
    st.hands[st.high].push(...st.musik);
  } else do st.turn = (st.turn + 1) % 3; while (st.passed[st.turn]);
  return true;
}

export function raise(st, amount) {
  if (st.phase !== 'give' || amount < st.bid || amount % 10 || amount > maxBid(st.hands[st.high])) return false;
  st.bid = amount;
  return true;
}

// Rozgrywający oddaje po jednej karcie: pierwszą następnemu, drugą poprzedniemu graczowi.
export function give(st, idA, idB) {
  const h = st.hands[st.high], a = h.find(c => c.id === idA), b = h.find(c => c.id === idB);
  if (st.phase !== 'give' || !a || !b || a === b) return false;
  st.hands[st.high] = h.filter(c => c !== a && c !== b);
  st.hands[(st.high + 1) % 3].push(a);
  st.hands[(st.high + 2) % 3].push(b);
  st.phase = 'play'; st.turn = st.high;
  return true;
}

const beats = (a, b, trump) => a.s === b.s ? POW[a.r] > POW[b.r] : a.s === trump;
export function winning(trick, trump) {
  let w = trick[0];
  for (const t of trick) if (t !== w && beats(t.c, w.c, trump)) w = t;
  return w;
}
export function legal(st, p = st.turn) {
  const h = st.hands[p];
  if (!st.trick.length) return h;
  const lead = st.trick[0].c.s, top = winning(st.trick, st.trump).c;
  let set = h.filter(c => c.s === lead);
  if (!set.length) set = h.filter(c => c.s === st.trump);
  if (!set.length) return h;
  const over = set.filter(c => beats(c, top, st.trump));
  return over.length ? over : set;
}

export function play(st, id) {
  const p = st.turn, c = legal(st).find(c => c.id === id);
  if (st.phase !== 'play' || !c) return false;
  let meld = 0;
  if (!st.trick.length && (c.r === 12 || c.r === 13) && meldsIn(st.hands[p]).includes(c.s)) {
    st.trump = c.s; meld = MELD[c.s]; st.pts[p] += meld;
  }
  st.hands[p] = st.hands[p].filter(x => x !== c);
  st.trick.push({ p, c }); st.played.push(c);
  if (st.trick.length < 3) st.turn = (p + 1) % 3;
  else {
    const w = winning(st.trick, st.trump).p;
    st.pts[w] += st.trick.reduce((a, t) => a + VAL[t.c.r], 0);
    st.lastTrick = { cards: st.trick, winner: w };
    st.trick = []; st.turn = w;
    if (!st.hands[0].length && !st.hands[1].length && !st.hands[2].length) score(st);
  }
  return { meld };
}

export const round10 = n => Math.floor((n + 5) / 10) * 10;
function score(st) {
  const made = st.pts[st.high] >= st.bid;
  const delta = [0, 1, 2].map(p => p === st.high ? (made ? st.bid : -st.bid) : st.scores[p] >= 800 ? 0 : round10(st.pts[p]));
  delta.forEach((d, p) => st.scores[p] += d);
  st.result = { made, delta };
  const top = Math.max(...st.scores);
  st.phase = top >= 1000 ? 'over' : 'end';
  if (top >= 1000) st.winner = st.scores[st.high] >= 1000 ? st.high : st.scores.indexOf(top);
}

// ---- Przeciwnicy. Widzą tylko swoją rękę i zagrane karty; resztę losują. ----
export function estimate(h) {
  let e = 25;
  for (let s = 0; s < 4; s++) {
    const a = h.filter(c => c.s === s), has = r => a.some(c => c.r === r);
    if (has(1)) e += 15;
    if (has(1) && has(10)) e += 13; else if (has(10) && a.length > 1) e += 5;
    if (a.length > 3) e += (a.length - 3) * 8;
  }
  return e + meldsIn(h).reduce((a, s) => a + MELD[s] * .9, 0);
}
export function botBid(st) {
  const h = st.hands[st.turn], n = st.bid + 10;
  return n <= estimate(h) && n <= maxBid(h) ? n : 0;
}
export function botGive(st) {
  const h = st.hands[st.high];
  const keep = c => {
    const a = h.filter(x => x.s === c.s), melded = (c.r === 12 || c.r === 13) && a.some(x => x.r === 25 - c.r);
    return VAL[c.r] + (melded ? 40 + MELD[c.s] : 0) + (c.r === 1 ? 20 : 0) + (c.r === 10 && a.some(x => x.r === 1) ? 15 : 0)
      + (a.some(x => x.r === 1) ? 4 : 0) + a.length;
  };
  const [a, b] = h.slice().sort((x, y) => keep(x) - keep(y));
  return [a.id, b.id];
}

function quick(st, rnd) {
  const l = legal(st);
  if (l.length === 1) return l[0];
  const hi = l.reduce((a, c) => POW[c.r] > POW[a.r] ? c : a), lo = l.reduce((a, c) => POW[c.r] < POW[a.r] ? c : a);
  if (!st.trick.length) {
    const m = meldsIn(st.hands[st.turn]);
    if (m.length) return l.find(c => c.r === 12 && c.s === m[m.length - 1]);
    return hi.r === 1 ? hi : rnd() < .6 ? lo : l[Math.floor(rnd() * l.length)];
  }
  return beats(hi, winning(st.trick, st.trump).c, st.trump) ? (st.trick.length === 2 ? hi : rnd() < .5 ? hi : lo) : lo;
}

export function botPlay(st, samples = 60, rnd = Math.random) {
  const me = st.turn, l = legal(st);
  if (l.length === 1) return l[0].id;
  const gone = new Set([...st.played, ...st.hands[me]].map(c => c.id)), unseen = DECK.filter(c => !gone.has(c.id));
  const total = l.map(() => 0), sizes = st.hands.map(h => h.length);
  for (let k = 0; k < samples; k++) {
    const pool = shuffle(unseen.slice(), rnd);
    const hands = sizes.map((n, p) => p === me ? st.hands[me] : pool.splice(0, n));
    l.forEach((c, i) => {
      const s = { ...st, hands: hands.slice(), trick: st.trick.slice(), played: [], pts: st.pts.slice(), scores: [0, 0, 0] };
      play(s, c.id);
      while (s.phase === 'play') play(s, quick(s, rnd).id);
      const d = s.pts[st.high], made = d >= st.bid;
      total[i] += me === st.high ? (made ? 150 : 0) + d * .5 : (made ? 0 : 110) + s.pts[me] - d * .2;
    });
  }
  return l[total.indexOf(Math.max(...total))].id;
}
