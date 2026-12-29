import * as S from './solitaire.js';
import { SEEDS } from './seeds.js';
import { SUITS, cardName } from './deck.js';
import { Board } from './board.js';

const NAMES = { klondike: 'Pasjans', pajak: 'Pająk', freecell: 'FreeCell' };
const mark = s => `<svg viewBox="0 0 100 100"><use href="#${SUITS[s]}"/></svg>`;

export function solo(g, app) {
  const { el } = app, board = new Board(el);
  let st, past = [], start = 0, spent = 0, over = false, drag = null, auto = 0, dead = false;
  const optKey = g + '.opt';
  let opt = app.load(optKey) ?? { klondike: 1, pajak: 1, freecell: 0 }[g];

  const fresh = (seed, counted = true) => {
    if (st && st.n && !over && counted) app.stat(g, false);
    clearTimeout(auto);
    if (seed === undefined) {
      const pool = SEEDS[opt];
      do seed = g === 'klondike' ? pool[Math.floor(Math.random() * pool.length)] : 1 + Math.floor(Math.random() * 32000); while (g === 'freecell' && seed === 11982);
    }
    st = S.deal(g, opt, seed); past = []; spent = 0; start = Date.now(); over = false;
    app.say(''); draw(); save();
  };
  const save = () => app.save(g, over ? null : { st, spent: time() });
  const time = () => spent + (start ? Date.now() - start : 0);
  const clock = () => { const s = Math.floor(time() / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  function layout() {
    const cols = S.GAMES[g].cols, W = board.W, gap = Math.max(3, Math.min(16, W * .012));
    board.size(Math.min(112, (W - gap * (cols - 1)) / cols));
    const full = cols * board.w + gap * (cols - 1), x0 = (W - full) / 2;
    const X = i => x0 + i * (board.w + gap), top = 2, y1 = board.h + 22;
    const list = [], live = (k, i) => !over && !!S.grab(st, k, i);
    const flat = (name, x) => st.p[name].forEach((c, i, a) => { if (i >= a.length - 3) list.push({ c, x, y: top, up: c.up, pile: name, i, live: live(name, i) }); });
    if (g === 'klondike') {
      board.slot('s', X(0), top, '<span class="again">↻</span>', stock);
      const fan = Math.min(board.w * .28, 26), w = st.p.w;
      w.forEach((c, i) => { const k = Math.max(0, i - Math.max(0, w.length - 3)); if (i >= w.length - 4) list.push({ c, x: X(1) + k * fan, y: top, up: true, pile: 'w', i, live: live('w', i) }); });
      flat('s', X(0));
      for (let f = 0; f < 4; f++) { board.slot('f' + f, X(3 + f), top, mark(f)); }
    } else if (g === 'freecell') {
      for (let i = 0; i < 4; i++) { board.slot('c' + i, X(i), top); flat('c' + i, X(i)); board.slot('f' + i, X(4 + i), top, mark(i)); }
    } else {
      board.slot('s', X(0), top, '', stock);
      const packs = Math.ceil(st.p.s.length / 10);
      st.p.s.forEach((c, i) => { if (i % 10 === 0) list.push({ c, x: X(0) + Math.floor(i / 10) * Math.min(9, board.w * .1), y: top, up: false, pile: 's', i }); });
      app.set('packs', packs ? `Dobrania: ${packs}` : '');
      st.p.d.forEach((c, i) => list.push({ c, x: X(9) - (7 - Math.floor(i / 13)) * board.w * .22, y: top, up: true, pile: 'd', i }));
    }
    if (st.p.f0) for (let i = 0; i < 4; i++) flat('f' + i, board.slots.get('f' + i).pos.x);
    const room = Math.max(app.room() - y1, board.h * 2.1);
    let deepest = 0;
    for (let i = 0; i < cols; i++) {
      board.slot('t' + i, X(i), y1);
      const a = st.p['t' + i], down = a.filter(c => !c.up).length, ups = a.length - down;
      let u = board.h * (board.w < 62 ? .3 : .24), d = board.h * .11;
      const need = down * d + Math.max(0, ups - 1) * u + board.h, k = need > room ? Math.max(.45, (room - board.h) / (need - board.h)) : 1;
      u *= k; d *= k;
      let y = y1;
      a.forEach((c, j) => { list.push({ c, x: X(i), y, up: c.up, pile: 't' + i, i: j, live: live('t' + i, j) }); if (j < a.length - 1) y += c.up ? u : d; });
      deepest = Math.max(deepest, y + board.h);
    }
    el.style.height = Math.max(deepest + 24, y1 + board.h * 2) + 'px';
    return list;
  }
  function draw() {
    board.draw(layout());
    app.set('info', `${st.n} ${plural(st.n, 'ruch', 'ruchy', 'ruchów')}`);
    app.set('deal', g === 'freecell' ? `Rozdanie nr ${st.seed}` : '');
    app.enable('undo', past.length > 0 && !over);
    app.enable('hint', !over);
  }
  const after = () => {
    draw(); save();
    if (S.won(st)) return finish();
    const f = S.finishing(st);
    if (f) auto = setTimeout(() => { if (!dead) { S.move(st, f.from, f.i, f.to); after(); } }, 90);
  };
  function finish() {
    over = true; spent = time(); start = 0; save(); draw(); app.set('time', clock());
    app.stat(g, true, spent);
    app.end('Ułożone', `${clock()} i ${st.n} ${plural(st.n, 'ruch', 'ruchy', 'ruchów')}.`, () => fresh());
  }
  function act(fn) {
    clearTimeout(auto);
    const before = S.clone(st), r = fn();
    if (r === true) { past.push(before); if (past.length > 300) past.shift(); app.say(''); after(); }
    return r;
  }
  function stock() {
    if (over || !st.p.s) return;
    const r = act(() => S.draw(st));
    if (r === 'dziura') app.say('Najpierw połóż jakąś kartę na każdej pustej kolumnie. Dopiero potem można dobrać.');
    if (r === 'pusto') app.say('Nie ma już kart do dobrania.');
  }
  function tap(e) {
    const { pile, i } = e.o;
    if (pile === 's') return stock();
    const to = S.target(st, pile, i);
    if (to) act(() => S.move(st, pile, i, to));
    else if (S.grab(st, pile, i)) { e.classList.add('no'); setTimeout(() => e.classList.remove('no'), 350); }
  }

  const down = ev => {
    const e = ev.target.closest('.card');
    if (!e || over || drag || ev.button) return;
    clearTimeout(auto);
    const cards = S.grab(st, e.o.pile, e.o.i);
    drag = { e, x: ev.clientX, y: ev.clientY, on: false, id: ev.pointerId,
      els: cards ? cards.map(c => board.cards.get(c.id)) : [], cards };
    if (cards) e.setPointerCapture(ev.pointerId);
  };
  const moveTo = ev => {
    if (!drag || ev.pointerId !== drag.id) return;
    const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    if (!drag.on && drag.cards && Math.hypot(dx, dy) > 6) { drag.on = true; drag.els.forEach((x, k) => { x.classList.add('drag'); x.style.zIndex = 500 + k; }); }
    if (!drag.on) return;
    drag.dx = dx; drag.dy = dy;
    for (const x of drag.els) x.style.transform = `translate(${x.o.x + dx}px,${x.o.y + dy}px)`;
    const to = nearest();
    board.slots.forEach((s, k) => s.classList.toggle('aim', k === to));
    board.cards.forEach(c => c.classList.toggle('aim', !!to && c.o.pile === to && c.o.i === st.p[to].length - 1));
  };
  function nearest() {
    const { x, y } = drag.els[0].o, cx = x + drag.dx, cy = y + drag.dy;
    let best = null, bd = board.w * 1.05;
    for (const [k, s] of board.slots) {
      if (!S.canDrop(st, drag.cards, drag.e.o.pile, k)) continue;
      const a = st.p[k], tail = k[0] === 't' && a.length ? board.cards.get(a[a.length - 1].id).o.y : s.pos.y;
      const d = Math.hypot(cx - s.pos.x, Math.max(0, cy - tail - board.h * .5, s.pos.y - board.h * .5 - cy));
      if (d < bd) { bd = d; best = k; }
    }
    return best;
  }
  const up = ev => {
    if (!drag || ev.pointerId !== drag.id) return;
    const d = drag, to = d.on && ev.type === 'pointerup' ? nearest() : null;
    drag = null; d.els.forEach(x => x.classList.remove('drag'));
    board.slots.forEach(s => s.classList.remove('aim'));
    if (!d.on) { if (ev.type === 'pointerup') tap(d.e); return; }
    if (!to || act(() => S.move(st, d.e.o.pile, d.e.o.i, to)) !== true) draw();
  };
  const key = ev => {
    const e = ev.target.closest('.card');
    if (e && !over && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); tap(e); }
  };
  el.addEventListener('pointerdown', down); el.addEventListener('pointermove', moveTo);
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('keydown', key);

  const undo = () => { if (past.length && !over) { clearTimeout(auto); st = past.pop(); app.say(''); draw(); save(); } };
  const hint = () => {
    if (over) return;
    const h = S.hint(st);
    if (!h) return app.say('Nie widzę już przydatnego ruchu. Cofnij kilka ruchów albo rozdaj od nowa.');
    if (h.draw) { app.say('Dobierz karty z talii.'); return flash(st.p.s.length ? board.cards.get(st.p.s[g === 'pajak' ? st.p.s.length - 10 : st.p.s.length - 1].id) : board.slots.get('s')); }
    const cards = S.grab(st, h.from, h.i), a = st.p[h.to], b = a[a.length - 1];
    const where = h.to[0] === 'f' ? 'na stos u góry' : h.to[0] === 'c' ? 'na wolne pole' : b ? `na kartę ${cardName(b)}` : 'na pustą kolumnę';
    app.say(`Przełóż kartę ${cardName(cards[0])} ${where}.`);
    cards.forEach(c => flash(board.cards.get(c.id)));
    flash(b ? board.cards.get(b.id) : board.slots.get(h.to));
  };
  const flash = e => { if (e) { e.classList.add('hint'); setTimeout(() => e.classList.remove('hint'), 1600); } };

  const choices = { klondike: [[1, 'Po jednej'], [3, 'Po trzy']], pajak: [[1, '1 kolor'], [2, '2 kolory'], [4, '4 kolory']], freecell: [] }[g];
  app.bar([
    { id: 'new', text: 'Nowe rozdanie', on: () => fresh() },
    { id: 'again', text: 'Od początku', on: () => fresh(st.seed, false) },
    { id: 'undo', text: 'Cofnij', on: undo }, { id: 'hint', text: 'Podpowiedź', on: hint },
  ], choices.length && { value: opt, choices, label: g === 'klondike' ? 'Dobieranie' : 'Trudność', on: v => { app.save(optKey, v); const o = v; if (st.n && !over) app.stat(g, false); over = true; opt = o; fresh(); } });
  const old = app.load(g);
  if (old?.st?.p) { st = old.st; opt = st.opt; spent = old.spent; start = Date.now(); app.pick(opt); draw(); after(); } else fresh();
  const tick = setInterval(() => { if (!over) app.set('time', clock()); }, 500);
  const vis = () => { if (document.hidden) { spent = time(); start = 0; save(); } else if (!over) start = Date.now(); };
  document.addEventListener('visibilitychange', vis);
  return {
    title: NAMES[g], resize: draw, undo, hint, debug: () => st,
    stop() { dead = true; clearTimeout(auto); clearInterval(tick); if (!over) save(); document.removeEventListener('visibilitychange', vis);
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', moveTo); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('keydown', key); },
  };
}
export function plural(n, a, b, c) { return n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c; }
