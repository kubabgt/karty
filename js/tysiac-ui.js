import * as T from './tysiac.js';
import { SUITS, cardName } from './deck.js';
import { Board, wait } from './board.js';

const WHO = ['Ty', 'Hela', 'Zenek'], FEM = [0, 1, 0];

export function tysiac(app) {
  const board = new Board(app.el);
  let st, sel = [], busy = false, dead = false, run = 0, show = null, showMusik = false;
  app.el.insertAdjacentHTML('beforeend', '<div class="seats"></div>');
  const seats = app.el.lastChild;
  const mine = () => st.turn === 0 && !busy, ms = n => wait(app.quick ? 4 : n);
  const save = () => app.save('tysiac', st.phase === 'over' ? null : { scores: st.scores, seed: st.seed, round: st.round - 1, dealer: (st.dealer + 2) % 3 });

  function begin(g) { run++; st = g; sel = []; show = null; showMusik = false; busy = false; app.say(''); save(); step(run); }
  function draw() {
    const W = board.W, H = Math.max(440, Math.min(app.room(), 680));
    app.el.style.height = H + 'px'; board.size(Math.min(108, W / 5));
    const { w, h } = board, list = [], place = [[W / 2, 0], [W * .2, 1], [W * .8, 2]];
    seats.innerHTML = '';
    for (const p of [1, 2]) {
      const a = st.hands[p], cx = place[p][0], g = Math.min(w * .2, W * .3 / 9);
      a.forEach((c, i) => list.push({ c, x: cx - w / 2 + (i - (a.length - 1) / 2) * g, y: 0, up: false, pile: 'h' + p }));
      seats.insertAdjacentHTML('beforeend', `<div class="seat${st.turn === p && ['bid', 'play', 'give'].includes(st.phase) ? ' on' : ''}" style="left:${cx}px;top:${h + 6}px"><b>${WHO[p]}</b> ${status(p)}</div>`);
    }
    const my = Math.max(h + 48, H * .36);
    if (st.phase === 'bid' || showMusik) st.musik.forEach((c, i) => list.push({ c, x: W / 2 + (i - 1.5) * w * 1.08 + w * .04, y: my, up: showMusik, pile: 'musik' }));
    if (!showMusik) (show || st.trick).forEach(t => list.push({ c: t.c, x: W / 2 - w / 2 + [0, -w * .72, w * .72][t.p], y: my + [h * .2, 0, 0][t.p], up: true, pile: 'trick', rot: [0, -5, 5][t.p] }));
    const order = [1, 3, 0, 2], hand = st.hands[0].filter(c => !(showMusik && st.musik.includes(c))).sort((a, b) => order[a.s] - order[b.s] || T.power(b) - T.power(a));
    const step = Math.min(w * .82, (W - w - 8) / Math.max(1, hand.length - 1)), x0 = (W - (hand.length - 1) * step - w) / 2;
    const ok = st.phase === 'play' && mine() ? T.legal(st, 0) : st.phase === 'give' && mine() ? hand : [];
    hand.forEach((c, i) => list.push({ c, x: x0 + i * step, y: H - h - 8 - (sel.includes(c.id) ? h * .16 : 0), up: true, pile: 'hand', live: ok.includes(c), cls: st.phase === 'play' && mine() && !ok.includes(c) ? 'dim' : '' }));
    board.draw(list);
    if (st.trump !== null) seats.insertAdjacentHTML('beforeend', `<div class="sign" style="left:${W / 2}px;top:4px">Atut: ${SUITS[st.trump]}</div>`);
    seats.insertAdjacentHTML('beforeend', `<table class="score" aria-label="Wynik partii"><tr>${WHO.map(n => `<th>${n}</th>`).join('')}</tr><tr>${st.scores.map(s => `<td class="${s >= 800 ? 'barrel' : ''}">${s}</td>`).join('')}</tr></table>`);
    app.set('info', st.phase === 'bid' ? `Licytacja: ${st.bid} (${WHO[st.high]})` : st.phase === 'play' || st.phase === 'give' ? `${WHO[st.high]} ${st.high ? 'gra' : 'grasz'} za ${st.bid}. Masz ${st.pts[0]} pkt` : '');
    actions();
  }
  const status = p => st.phase === 'bid' ? (st.passed[p] ? 'pas' : st.high === p ? String(st.bid) : '') : `${st.pts[p]} pkt`;
  function actions() {
    if (!mine() || showMusik) return app.actions([]);
    if (st.phase === 'bid') {
      const max = T.maxBid(st.hands[0]);
      return app.actions([...[10, 20].filter(d => st.bid + d <= max).map((d, i) => ({ text: String(st.bid + d), main: !i, on: () => bid(st.bid + d) })), { text: 'Pas', on: () => bid(0) }]);
    }
    if (st.phase === 'give') return app.actions([
      { text: 'Oddaj karty', main: true, off: sel.length !== 2, on: () => { T.give(st, sel[0], sel[1]); sel = []; app.say('Wychodzisz. Meldunek zgłaszasz, zagrywając damę lub króla z pary.'); step(run); } },
      { text: `Podnieś do ${st.bid + 10}`, off: st.bid + 10 > T.maxBid(st.hands[0]), on: () => { T.raise(st, st.bid + 10); draw(); } }]);
    app.actions([]);
  }
  function bid(n) { if (mine() && T.bid(st, n)) step(run); }

  async function step(me) {
    for (;;) {
      if (dead || me !== run) return;
      if (st.phase === 'bid') {
        if (st.turn === 0) { busy = false; app.say(st.passed[1] || st.passed[2] || st.bid > 100 ? 'Przebijasz czy pasujesz?' : `${WHO[st.high]} zaczyna od 100. Przebijasz?`); return draw(); }
        busy = true; draw(); await ms(850); if (dead || me !== run) return;
        const p = st.turn, n = T.botBid(st); T.bid(st, n);
        app.say(n ? `${WHO[p]}: ${n}.` : `${WHO[p]} pasuje.`);
      } else if (st.phase === 'give') {
        busy = true;
        if (!st.shown) {
          st.shown = showMusik = true; app.say(`Musik bierze ${st.high ? WHO[st.high] : 'gracz: Ty'}. Stawka: ${st.bid}.`); draw(); await ms(2200);
          if (dead || me !== run) return; showMusik = false;
        }
        if (st.high === 0) { busy = false; app.say('Wybierz dwie karty: pierwszą dostanie Hela, drugą Zenek.'); return draw(); }
        draw(); await ms(700); if (dead || me !== run) return;
        T.give(st, ...T.botGive(st));
      } else if (st.phase === 'play') {
        if (st.turn === 0) { busy = false; draw(); return; }
        busy = true; draw(); await ms(750); if (dead || me !== run) return;
        await put(T.botPlay(st)); if (dead || me !== run) return;
      } else return finish();
    }
  }
  async function put(id) {
    const p = st.turn, r = T.play(st, id);
    if (r.meld) app.say(`${p ? WHO[p] + (FEM[p] ? ' zameldowała' : ' zameldował') : 'Meldujesz'} ${r.meld}. Atut: ${SUITS[st.trump]}.`);
    if (!st.trick.length) {
      busy = true; show = st.lastTrick.cards; draw(); await ms(1300); show = null;
      const w = st.lastTrick.winner; app.say(w ? `Lewę bierze ${WHO[w]}.` : 'Bierzesz lewę.');
    }
  }
  function finish() {
    busy = true; draw(); save();
    const { made, delta } = st.result, d = delta.map((x, p) => `${WHO[p]}: ${x > 0 ? '+' : ''}${x}`).join(', ');
    if (st.phase === 'over') {
      app.stat('tysiac', st.winner === 0);
      return app.end(st.winner === 0 ? 'Masz tysiąc!' : `Wygrywa ${WHO[st.winner]}`, `Wynik końcowy: ${st.scores.map((x, p) => `${WHO[p]} ${x}`).join(', ')}.`, () => begin(T.newGame(Math.floor(Math.random() * 1e6))));
    }
    const g = st;
    app.end(st.high === 0 ? (made ? 'Ugrane' : 'Nie ugrane') : `${WHO[st.high]}: ${made ? 'ugrane' : 'nie ugrane'}`, `Stawka ${st.bid}, zdobyte ${st.pts[st.high]}. ${d}.`, () => begin(T.newRound(g)), 'Następne rozdanie');
  }
  const click = async ev => {
    const e = ev.target.closest('.card');
    if (!e || e.o.pile !== 'hand' || !mine()) return;
    const id = e.o.c.id;
    if (st.phase === 'give') { const k = sel.indexOf(id); if (k >= 0) sel.splice(k, 1); else { if (sel.length === 2) sel.pop(); sel.push(id); } return draw(); }
    if (st.phase !== 'play') return;
    if (!T.legal(st).some(c => c.id === id)) {
      e.classList.add('no'); setTimeout(() => e.classList.remove('no'), 350);
      const need = T.legal(st)[0];
      return app.say(need.s === st.trick[0].c.s ? `Musisz dołożyć ${SUITS[need.s]}${T.legal(st).length < st.hands[0].filter(c => c.s === need.s).length ? ' i przebić' : ''}.` : 'Nie masz koloru, więc musisz zagrać atutem.');
    }
    const me = run; busy = true; app.say(''); await put(id); step(me);
  };
  app.el.addEventListener('click', click);
  app.bar([{ id: 'new', text: 'Nowa partia', on: () => begin(T.newGame(Math.floor(Math.random() * 1e6))) }]);
  const old = app.load('tysiac');
  begin(old ? T.newRound(old) : T.newGame(Math.floor(Math.random() * 1e6)));
  return { title: 'Tysiąc', resize: draw, debug: () => st, stop() { dead = true; app.el.removeEventListener('click', click); } };
}
