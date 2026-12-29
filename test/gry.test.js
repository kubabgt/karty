import test from 'node:test';
import assert from 'node:assert/strict';
import { make, rng } from '../js/deck.js';
import * as S from '../js/solitaire.js';
import * as M from '../js/makao.js';
import * as T from '../js/tysiac.js';
import { SEEDS } from '../js/seeds.js';

const C = (r, s) => make(s * 13 + r - 1);
const up = (r, s, u = true) => ({ ...C(r, s), up: u });
const count = st => Object.values(st.p).flat();
const blank = (g, opt) => { const st = S.deal(g, opt, 1); for (const k in st.p) st.p[k] = []; return st; };

test('rozdania mają komplet kart bez powtórzeń', () => {
  for (const [g, o, n] of [['klondike', 1, 52], ['pajak', 4, 104], ['freecell', 0, 52]]) {
    const ids = count(S.deal(g, o, 7)).map(c => c.id);
    assert.equal(ids.length, n); assert.equal(new Set(ids).size, n);
  }
});
test('FreeCell nr 1 zgadza się z klasycznym rozdaniem', () => {
  const st = S.deal('freecell', 0, 1), row = Array.from({ length: 8 }, (_, i) => st.p['t' + i][0]);
  // JD 2D 9H JC 5D 7H 7C 5H
  assert.deepEqual(row.map(c => [c.r, c.s]), [[11, 3], [2, 3], [9, 1], [11, 2], [5, 3], [7, 1], [7, 2], [5, 1]]);
});
test('Klondike: na pustą kolumnę tylko król, kolory na zmianę', () => {
  const st = blank('klondike', 1);
  st.p.t0 = [up(13, 0)]; st.p.t1 = [up(12, 2)]; st.p.t2 = [up(12, 1)];
  assert.equal(S.move(st, 't1', 0, 't5'), false);
  assert.equal(S.move(st, 't1', 0, 't0'), false);
  assert.equal(S.move(st, 't2', 0, 't0'), true);
  assert.equal(S.move(st, 't0', 0, 't5'), true);
  assert.equal(st.p.t5.length, 2);
});
test('Klondike: ruch odkrywa kartę, a talia wraca w tej samej kolejności', () => {
  const st = blank('klondike', 3);
  st.p.t0 = [up(5, 0, false), up(1, 1)]; st.p.s = [up(2, 0, false), up(3, 0, false), up(4, 0, false), up(9, 0, false)];
  assert.ok(S.move(st, 't0', 1, 'f1')); assert.ok(st.p.t0[0].up);
  const before = st.p.s.map(c => c.id);
  S.draw(st); assert.equal(st.p.w.length, 3); S.draw(st); S.draw(st);
  assert.deepEqual(st.p.s.map(c => c.id), before);
});
test('Pająk: pełny ciąg w kolorze znika, a pusta kolumna blokuje dobieranie', () => {
  const st = blank('pajak', 1);
  st.p.t0 = Array.from({ length: 12 }, (_, i) => up(13 - i, 0)); st.p.t1 = [up(4, 0, false), up(1, 0)];
  st.p.s = [up(2, 0, false)];
  assert.ok(S.move(st, 't1', 1, 't0'));
  assert.equal(st.p.d.length, 13); assert.equal(st.p.t0.length, 0); assert.ok(st.p.t1[0].up);
  assert.equal(S.draw(st), 'dziura');
});
test('FreeCell: liczba przenoszonych kart zależy od wolnych pól', () => {
  const st = blank('freecell', 0);
  st.p.t0 = [up(9, 0), up(8, 1), up(7, 0)]; st.p.t1 = [up(10, 1)];
  for (let i = 2; i < 8; i++) st.p['t' + i] = [up(2, 0)];
  st.p.c0 = [up(3, 0)]; st.p.c1 = [up(4, 0)]; st.p.c2 = [up(5, 0)];
  assert.equal(S.capacity(st, 't1'), 2);
  assert.equal(S.move(st, 't0', 0, 't1'), false);
  st.p.c2 = [];
  assert.equal(S.move(st, 't0', 0, 't1'), true);
});
test('oznaczone rozdania Klondike naprawdę da się ułożyć', () => {
  for (const [opt, tries] of [[1, 12], [3, 25]]) {
    assert.ok(SEEDS[opt].length >= 100);
    for (const seed of SEEDS[opt].slice(0, 25)) {
      const log = S.solve(opt, seed, tries), st = S.deal('klondike', opt, seed);
      for (const m of log) assert.equal(m === 's' ? S.draw(st) : S.move(st, m.from, m.i, m.to), true);
      assert.ok(S.won(st));
    }
  }
});
test('podpowiedzi są zawsze legalne, a karty nie giną', () => {
  for (const [g, o] of [['klondike', 1], ['klondike', 3], ['pajak', 1], ['pajak', 4], ['freecell', 0]]) for (let seed = 1; seed < 15; seed++) {
    const st = S.deal(g, o, seed), n = count(st).length;
    for (let k = 0; k < 150; k++) {
      const h = S.hint(st); if (!h) break;
      assert.equal(h.draw ? S.draw(st) : S.move(st, h.from, h.i, h.to), true);
    }
    assert.equal(new Set(count(st).map(c => c.id)).size, n);
  }
});

const makao = (hands, top) => ({ ...M.start(hands.length, 1), hands, pile: [top] });
test('Makao: kary się sumują i można je przebić', () => {
  const st = makao([[C(2, 0), C(9, 1)], [C(3, 0), C(9, 2)], [C(5, 0), C(6, 1)]], C(8, 0));
  assert.ok(M.play(st, [C(2, 0).id])); assert.equal(st.pen, 2);
  assert.ok(M.play(st, [C(3, 0).id])); assert.equal(st.pen, 5);
  assert.equal(M.canPlay(st, C(5, 0)), false);
  M.drawOrPass(st);
  assert.equal(st.hands[2].length, 7); assert.equal(st.turn, 0); assert.equal(st.pen, 0);
});
test('Makao: król pik cofa karę do poprzedniego gracza', () => {
  const st = makao([[C(13, 0), C(9, 1)], [C(9, 0)], [C(5, 0), C(6, 1)]], C(8, 0));
  M.play(st, [C(13, 0).id]); assert.equal(st.turn, 2); assert.equal(st.pen, 5);
});
test('Makao: czwórki zatrzymują, a postój się liczy', () => {
  const st = makao([[C(4, 0), C(4, 1), C(9, 1)], [C(9, 0), C(8, 0)]], C(8, 0));
  M.play(st, [C(4, 0).id, C(4, 1).id]); assert.equal(st.skip, 2);
  M.drawOrPass(st); assert.equal(st.turn, 0);
  st.pile.push(C(9, 2)); M.play(st, [C(9, 1).id]); assert.equal(st.winner, 0);
});
test('Makao: żądanie waleta wraca raz do żądającego', () => {
  const st = makao([[C(11, 0), C(7, 1), C(9, 1), C(5, 1)], [C(7, 0), C(9, 0), C(8, 0)], [C(7, 2), C(9, 2), C(8, 2)]], C(8, 0));
  M.play(st, [C(11, 0).id], 7);
  assert.equal(M.canPlay(st, C(9, 0)), false);
  M.play(st, [C(7, 0).id]); M.play(st, [C(7, 2).id]);
  assert.ok(st.demand); assert.equal(M.canPlay(st, C(9, 1)), false);
  M.play(st, [C(7, 1).id]); assert.equal(st.demand, null);
});
test('Makao: as zmienia kolor, a milczenie kosztuje 5 kart', () => {
  const st = makao([[C(1, 0), C(9, 1)], [C(9, 0), C(5, 1)]], C(8, 0));
  M.play(st, [C(1, 0).id], 1);
  assert.equal(M.canPlay(st, C(9, 0)), false); assert.ok(M.canPlay(st, C(5, 1)));
  assert.ok(M.catchSilent(st, 0)); assert.equal(st.hands[0].length, 6);
});
test('Makao: 300 partii botów kończy się i zachowuje 52 karty', () => {
  for (let s = 0; s < 300; s++) {
    const st = M.start(2 + s % 3, s);
    let k = 0;
    while (st.winner === null && k++ < 3000) M.bot(st);
    assert.notEqual(st.winner, null, 'partia ' + s);
    assert.equal(new Set([...st.hands.flat(), ...st.stock, ...st.pile].map(c => c.id)).size, 52);
  }
});

test('Tysiąc: trzeba dołożyć do koloru i przebić, potem atut', () => {
  const st = T.newGame(1);
  Object.assign(st, { phase: 'play', trump: 1, trick: [{ p: 0, c: C(13, 0) }], turn: 1 });
  st.hands[1] = [C(9, 0), C(10, 0), C(9, 1)];
  assert.deepEqual(T.legal(st).map(c => c.id), [C(10, 0).id]);
  st.hands[1] = [C(9, 2), C(9, 1), C(11, 1)]; assert.equal(T.legal(st).length, 2);
  st.trick.push({ p: 1, c: C(9, 1) }); st.turn = 2; st.hands[2] = [C(9, 0), C(1, 0)];
  assert.equal(T.legal(st).length, 2, 'po atucie nie trzeba przebijać kolorem');
});
test('Tysiąc: meldunek ustawia atut i daje punkty tylko na wyjściu', () => {
  const st = T.newGame(1);
  Object.assign(st, { phase: 'play', high: 0, turn: 0 });
  st.hands = [[C(12, 1), C(13, 1)], [C(12, 0), C(13, 0)], [C(9, 2), C(9, 3)]];
  assert.equal(T.play(st, C(12, 1).id).meld, 100); assert.equal(st.trump, 1);
  assert.equal(T.play(st, C(12, 0).id).meld, 0);
});
test('Tysiąc: limit licytacji bez meldunku to 120', () => {
  const st = T.newGame(1);
  st.hands[st.turn] = [C(1, 0), C(1, 1), C(1, 2), C(1, 3), C(10, 0), C(10, 1), C(10, 2)];
  assert.equal(T.bid(st, 130), false); assert.equal(T.bid(st, 120), true);
});
test('Tysiąc: całe partie botów, 120 punktów w lewach, sensowny wynik', () => {
  let made = 0, rounds = 0;
  const rnd = rng(5);
  for (let s = 1; s <= 12; s++) {
    let st = T.newGame(s);
    for (let r = 0; r < 80; r++) {
      let melds = 0;
      while (st.phase === 'bid') assert.ok(T.bid(st, T.botBid(st)));
      assert.ok(T.give(st, ...T.botGive(st)));
      assert.deepEqual(st.hands.map(h => h.length), [8, 8, 8]);
      while (st.phase === 'play') { const x = T.play(st, T.botPlay(st, 6, rnd)); assert.ok(x); melds += x.meld; }
      assert.equal(st.pts.reduce((a, b) => a + b), 120 + melds);
      rounds++; made += st.result.made;
      if (st.phase === 'over') break;
      st = T.newRound(st);
    }
    assert.equal(st.phase, 'over', 'partia ' + s);
  }
  console.log(`rozgrywający wygrywa ${made} z ${rounds} rozdań`);
  assert.ok(made / rounds > .4);
});
