import { make, rng, shuffle } from './deck.js';

// 2 i 3: następny dobiera. 4: następny czeka. Walet żąda figury 5–10. As zmienia kolor.
// Król kier: 5 kart dla następnego, król pik: 5 kart dla poprzedniego. Dama pasuje na wszystko.
const last = a => a[a.length - 1];
export const isWar = c => c.r === 2 || c.r === 3 || (c.r === 13 && c.s < 2);
const next = (st, d = 1) => (st.turn + d + st.hands.length) % st.hands.length;

export function start(players, seed) {
  const rnd = rng(seed), deck = shuffle(Array.from({ length: 52 }, (_, i) => make(i)), rnd);
  const hands = Array.from({ length: players }, () => deck.splice(0, 5));
  const k = deck.findIndex(c => c.r >= 5 && c.r <= 10);
  const pile = deck.splice(k, 1);
  return { hands, stock: deck, pile, turn: 0, pen: 0, skip: 0, demand: null, suit: null, wait: hands.map(() => 0),
    said: hands.map(() => false), drawn: null, winner: null, seed, shuffles: 0 };
}

export function canPlay(st, c) {
  const top = last(st.pile);
  if (st.drawn !== null && c.id !== st.drawn) return false;
  if (st.pen) return isWar(c) && (c.s === top.s || c.r === top.r);
  if (st.skip) return c.r === 4;
  if (st.demand) return c.r === st.demand.r || c.r === 11;
  if (c.r === 12) return true;
  if (st.suit !== null) return c.s === st.suit || c.r === 1;
  return top.r === 12 || c.s === top.s || c.r === top.r;
}
// Kilka kart naraz: ta sama figura, pierwsza musi pasować.
export const canPlayAll = (st, cards) => cards.length > 0 && canPlay(st, cards[0]) && cards.every(c => c.r === cards[0].r)
  && (st.drawn === null || cards.length === 1);

function take(st, p, n) {
  for (let i = 0; i < n; i++) {
    if (!st.stock.length) {
      const top = st.pile.pop();
      st.stock = shuffle(st.pile, rng(st.seed + ++st.shuffles));
      st.pile = [top];
      if (!st.stock.length) return i;
    }
    st.hands[p].push(st.stock.pop());
  }
  if (st.hands[p].length > 1) st.said[p] = false;
  return n;
}

function pass(st, d = 1) {
  st.drawn = null;
  if (st.demand && --st.demand.left <= 0) st.demand = null;
  st.turn = next(st, d);
  while (st.wait[st.turn] > 0) {
    st.wait[st.turn]--;
    if (st.demand && --st.demand.left <= 0) st.demand = null;
    st.turn = next(st);
  }
}

// choice: figura dla waleta (0 = bez żądania) albo kolor dla asa.
export function play(st, ids, choice) {
  const p = st.turn, hand = st.hands[p], cards = ids.map(id => hand.find(c => c.id === id));
  if (st.winner !== null || cards.includes(undefined) || !canPlayAll(st, cards)) return false;
  st.hands[p] = hand.filter(c => !ids.includes(c.id));
  st.pile.push(...cards);
  st.suit = null;
  if (!st.hands[p].length) { st.winner = p; return true; }
  let dir = 1;
  for (const c of cards) {
    if (c.r === 2 || c.r === 3) st.pen += c.r;
    if (c.r === 4) st.skip++;
    if (c.r === 13 && c.s < 2) { st.pen += 5; dir = c.s === 0 ? -1 : 1; }
  }
  const r = cards[0].r;
  if (r === 1) st.suit = choice ?? last(cards).s;
  // Żądanie obejmuje pozostałych i raz wraca do żądającego; +1, bo pass() odlicza też tę turę.
  if (r === 11) st.demand = choice ? { r: choice, left: st.hands.length + 1, by: p } : null;
  pass(st, dir);
  return true;
}

// Dobranie, kara albo postój. Zwraca opis zdarzenia.
export function drawOrPass(st) {
  const p = st.turn;
  if (st.winner !== null) return null;
  if (st.pen) { const n = take(st, p, st.pen); st.pen = 0; pass(st); return { kind: 'kara', n }; }
  if (st.skip) { const n = st.skip; st.wait[p] += n - 1; st.skip = 0; pass(st); return { kind: 'postoj', n }; }
  if (st.drawn !== null) { pass(st); return { kind: 'pas' }; }
  const n = take(st, p, 1), c = last(st.hands[p]);
  if (n && canPlay(st, c)) { st.drawn = c.id; return { kind: 'dobral', n, can: true }; }
  pass(st);
  return { kind: 'dobral', n, can: false };
}

export const sayMakao = (st, p) => { st.said[p] = true; };
export function catchSilent(st, p) {
  if (st.winner !== null || st.hands[p].length !== 1 || st.said[p]) return false;
  take(st, p, 5);
  return true;
}

export function bot(st) {
  const p = st.turn, hand = st.hands[p], count = {}, suits = [0, 0, 0, 0];
  for (const c of hand) { count[c.r] = (count[c.r] || 0) + 1; suits[c.s]++; }
  let best = null, bv = -1;
  const danger = Math.min(...st.hands.filter((_, i) => i !== p).map(h => h.length)) <= 2;
  for (const c of hand) {
    if (!canPlay(st, c)) continue;
    const group = st.drawn !== null ? [c] : [c, ...hand.filter(o => o.r === c.r && o.id !== c.id)];
    // Ostatnia karta zostaje na wierzchu, więc powinna pasować do reszty ręki.
    const rest = group.slice(1).sort((a, b) => suits[a.s] - suits[b.s]);
    let v = 10 + group.length * 6 + suits[(rest[rest.length - 1] || c).s];
    if (group.length === hand.length) v += 1000;
    if (isWar(c) || c.r === 4) v += danger ? 25 : 2;
    if (c.r === 1 || c.r === 12) v -= 8;
    if (c.r === 11) v += danger ? 10 : -5;
    if (v > bv) { bv = v; best = [c, ...rest]; }
  }
  if (!best) return drawOrPass(st);
  const left = hand.filter(c => !best.includes(c));
  let choice;
  if (best[0].r === 1) { const n = [0, 0, 0, 0]; left.forEach(c => n[c.s]++); choice = n.indexOf(Math.max(...n)); }
  if (best[0].r === 11) {
    choice = 0;
    for (let r = 5; r <= 10; r++) if (left.some(c => c.r === r) && (!choice || count[r] > count[choice])) choice = r;
  }
  play(st, best.map(c => c.id), choice);
  if (st.hands[p].length === 1) sayMakao(st, p);
  return { kind: 'zagral', cards: best, choice };
}
