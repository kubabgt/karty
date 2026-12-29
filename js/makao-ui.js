import * as M from './makao.js';
import { SUITS, RANKS, cardName } from './deck.js';
import { Board, wait } from './board.js';
import { plural } from './solo-ui.js';

const WHO = ['Ty', 'Hela', 'Zenek', 'Krysia'];
const FEM = [null, true, false, true];
const verb = (p, m, f) => FEM[p] ? f : m;

export function makao(app) {
  const board = new Board(app.el);
  let st, sel = [], busy = false, dead = false, run = 0, players = app.load('makao.gracze') ?? 3;
  app.el.insertAdjacentHTML('beforeend', '<div class="seats"></div>');
  const seats = app.el.lastChild;

  function fresh() {
    run++; st = M.start(players, Math.floor(Math.random() * 1e9)); sel = []; busy = false;
    app.say('Dołóż kartę tej samej figury albo tego samego koloru.'); draw();
  }
  function draw() {
    const W = board.W, H = Math.max(430, Math.min(app.room(), 680));
    app.el.style.height = H + 'px';
    board.size(Math.min(104, W / 5.2));
    const { w, h } = board, list = [], n = st.hands.length, over = st.winner !== null;
    seats.innerHTML = '';
    for (let p = 1; p < n; p++) {
      const cx = W * p / n, a = st.hands[p], gap = Math.min(w * .22, (W / n - w * .7) / Math.max(1, a.length));
      a.forEach((c, i) => list.push({ c, x: cx - w / 2 + (i - (a.length - 1) / 2) * gap, y: 0, up: over, pile: 'h' + p }));
      seats.insertAdjacentHTML('beforeend', `<div class="seat${st.turn === p && !over ? ' on' : ''}" style="left:${cx}px;top:${h + 6}px"><b>${WHO[p]}</b> ${a.length} ${plural(a.length, 'karta', 'karty', 'kart')}</div>`);
    }
    const my = Math.max(h + 48, H * .38), mid = W / 2;
    st.stock.slice(-3).forEach((c, i) => list.push({ c, x: mid - w * 1.25 - i, y: my - i, up: false, pile: 'stock', live: i === Math.min(2, st.stock.length - 1) && myTurn() }));
    st.pile.slice(-5).forEach((c, i, a) => list.push({ c, x: mid + w * .15, y: my, up: true, pile: 'pile', rot: i === a.length - 1 ? 0 : c.id * 37 % 23 - 11 }));
    const hand = st.hands[0].sort((a, b) => a.s - b.s || a.r - b.r), step = Math.min(w * .8, (W - w - 8) / Math.max(1, hand.length - 1));
    const x0 = (W - (hand.length - 1) * step - w) / 2;
    hand.forEach((c, i) => {
      const k = sel.indexOf(c.id), can = myTurn() && (sel.length ? M.canPlayAll(st, [...sel.map(id => hand.find(x => x.id === id)), ...(k < 0 ? [c] : [])]) : M.canPlay(st, c));
      list.push({ c, x: x0 + i * step, y: H - h - 8 - (k >= 0 ? h * .16 : 0), up: true, pile: 'hand', live: can || k >= 0, cls: !can && k < 0 && myTurn() ? 'dim' : '' });
    });
    board.draw(list);
    const sign = st.suit !== null ? `Kolor: ${SUITS[st.suit]}` : st.demand ? `Żądanie: ${RANKS[st.demand.r]}` : st.pen ? `Kara: ${st.pen} ${plural(st.pen, 'karta', 'karty', 'kart')}` : st.skip ? `Postój: ${st.skip}` : '';
    if (sign && !over) seats.insertAdjacentHTML('beforeend', `<div class="sign" style="left:${mid + w * .65}px;top:${my + h + 8}px">${sign}</div>`);
    app.actions(myTurn() ? [
      { text: sel.length > 1 ? `Zagraj ${sel.length} karty` : 'Zagraj', on: playSel, main: true, off: !sel.length },
      { text: st.pen ? `Weź ${st.pen} ${plural(st.pen, 'kartę', 'karty', 'kart')}` : st.skip ? 'Stoję' : st.drawn !== null ? 'Pasuję' : 'Dobierz', on: take }] : []);
    app.set('info', over ? '' : st.turn === 0 ? 'Twój ruch' : `Gra ${WHO[st.turn]}`);
  }
  const myTurn = () => st.turn === 0 && !busy && st.winner === null;

  async function playSel() {
    if (!myTurn() || !sel.length) return;
    const ids = sel.slice(), first = st.hands[0].find(c => c.id === ids[0]);
    let choice;
    if (st.hands[0].length > ids.length && first.r === 1) choice = await app.ask('Na jaki kolor zmieniasz?', SUITS.map((s, i) => [i, `<svg viewBox="0 0 100 100" class="s${i}"><use href="#${s}"/></svg>${s}`]));
    if (st.hands[0].length > ids.length && first.r === 11) choice = await app.ask('Czego żądasz?', [5, 6, 7, 8, 9, 10].map(r => [r, String(r)]).concat([[0, 'Niczego']]));
    if (choice === null || dead || !myTurn()) return;
    sel = []; M.play(st, ids, choice);
    if (st.winner !== null) return finish();
    busy = true;
    const me = run;
    if (st.hands[0].length === 1) {
      app.say('Została ci jedna karta!'); draw();
      await Promise.race([wait(3000), new Promise(ok => app.actions([{ text: 'Makao!', main: true, on: () => { M.sayMakao(st, 0); app.say('Makao!'); ok(); } }]))]);
      if (dead || me !== run) return;
      if (M.catchSilent(st, 0)) app.say('Nie było „makao”, więc dobierasz 5 kart.');
      draw(); await wait(900);
    } else draw();
    bots(me);
  }
  function take() {
    if (!myTurn()) return;
    sel = [];
    const e = M.drawOrPass(st);
    if (e.kind === 'dobral') app.say(e.can ? `Dobrana karta pasuje: ${cardName(st.hands[0].find(c => c.id === st.drawn))}.` : e.n ? 'Dobrana karta nie pasuje.' : 'Nie ma już kart do dobrania.');
    if (e.kind === 'kara') app.say(`Dobierasz ${e.n} ${plural(e.n, 'kartę', 'karty', 'kart')}.`);
    if (e.can) { sel = [st.drawn]; return draw(); }
    busy = true; draw(); bots(run);
  }
  async function bots(me) {
    busy = true;
    while (st.turn !== 0 && st.winner === null) {
      draw(); await wait(app.quick ? 5 : 950);
      if (dead || me !== run) return;
      const p = st.turn, e = M.bot(st), n = WHO[p];
      const what = { kara: `${n} dobiera ${e.n} ${plural(e.n, 'kartę', 'karty', 'kart')}.`, postoj: `${n} stoi.`, pas: `${n} pasuje.`, dobral: `${n} dobiera kartę.` }[e.kind];
      if (what) app.say(what);
      else {
        const f = e.cards[0];
        let t = `${n} ${verb(p, 'zagrał', 'zagrała')}: ${e.cards.map(cardName).join(', ')}.`;
        if (f.r === 1 && st.suit !== null) t += ` Teraz ${SUITS[st.suit]}.`;
        if (f.r === 11 && e.choice) t += ` Żąda: ${e.choice}.`;
        if (st.hands[p].length === 1) t += ' Makao!';
        app.say(t);
      }
    }
    if (st.winner !== null) return finish();
    draw(); await wait(app.quick ? 1 : 350);
    if (dead || me !== run) return;
    busy = false; draw();
  }
  function finish() {
    busy = true; draw();
    const p = st.winner; app.stat('makao', p === 0);
    app.end(p === 0 ? 'Makao i po makale!' : `${verb(p, 'Wygrał', 'Wygrała')} ${WHO[p]}`, p === 0 ? 'Pozbywasz się wszystkich kart.' : `Zostało ci ${st.hands[0].length} ${plural(st.hands[0].length, 'karta', 'karty', 'kart')}.`, fresh);
  }
  const click = ev => {
    const e = ev.target.closest('.card');
    if (!e || !myTurn()) return;
    if (e.o.pile === 'stock') return take();
    if (e.o.pile !== 'hand') return;
    const id = e.o.c.id, k = sel.indexOf(id), get = i => st.hands[0].find(c => c.id === i);
    if (k >= 0) { sel.splice(k, 1); if (sel.length && !M.canPlayAll(st, sel.map(get))) sel = []; }
    else if (sel.length && M.canPlayAll(st, [...sel, id].map(get))) sel.push(id);
    else if (M.canPlay(st, get(id))) sel = [id];
    else { e.classList.add('no'); setTimeout(() => e.classList.remove('no'), 350); return; }
    draw();
  };
  app.el.addEventListener('click', click);
  app.bar([{ id: 'new', text: 'Nowa partia', on: fresh }], { value: players, label: 'Gracze', choices: [[2, '2'], [3, '3'], [4, '4']], on: v => { players = v; app.save('makao.gracze', v); fresh(); } });
  fresh();
  return { title: 'Makao', resize: draw, debug: () => st, stop() { dead = true; app.el.removeEventListener('click', click); } };
}
