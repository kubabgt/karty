import { face } from './board.js';
import { make } from './deck.js';
import { solo, plural } from './solo-ui.js';
import { makao } from './makao-ui.js';
import { tysiac } from './tysiac-ui.js';

const $ = s => document.querySelector(s);
const C = (r, s) => make(s * 13 + r - 1);
const GAMES = {
  klondike: { name: 'Pasjans', text: 'Klasyczny Klondike. Każde rozdanie da się ułożyć.', fan: [C(13, 1), C(12, 0), C(11, 3)], make: a => solo('klondike', a),
    rules: ['Ułóż cztery kolory od asa do króla na stosach u góry.', 'W kolumnach układasz w dół, na zmianę czerwone i czarne. Na puste miejsce wchodzi tylko król.', 'Kliknij talię, aby dobrać. Gdy się skończy, kliknij ją jeszcze raz.', 'Każde rozdanie ma sprawdzone rozwiązanie, ale zły ruch nadal może zamknąć drogę.'] },
  pajak: { name: 'Pająk', text: 'Dwie talie i osiem ciągów do zebrania.', fan: [C(9, 0), C(8, 0), C(7, 0)], make: a => solo('pajak', a),
    rules: ['Zbierz osiem ciągów od króla do asa w jednym kolorze. Pełny ciąg sam znika ze stołu.', 'Kartę kładziesz na karcie o jeden wyższej, w dowolnym kolorze. Razem przeniesiesz tylko ciąg w tym samym kolorze.', 'Talia dokłada po karcie na każdą kolumnę. Żadna nie może być wtedy pusta.'] },
  freecell: { name: 'FreeCell', text: 'Wszystkie karty widać od razu. Liczy się plan.', fan: [C(1, 2), C(2, 2), C(3, 2)], make: a => solo('freecell', a),
    rules: ['Ułóż cztery kolory od asa do króla na stosach po prawej.', 'W kolumnach układasz w dół, na zmianę czerwone i czarne.', 'Cztery pola po lewej przechowują po jednej karcie. Im więcej wolnych pól i kolumn, tym dłuższy ciąg przeniesiesz naraz.', 'Numery rozdań są takie same jak w klasycznej wersji z Windows.'] },
  makao: { name: 'Makao', text: 'Od dwóch do czterech graczy. Pozbądź się kart.', fan: [C(2, 1), C(4, 3), C(13, 0)], make: makao,
    rules: ['Dokładasz kartę tej samej figury albo koloru. Kilka kart tej samej figury zagrasz naraz.', 'Dwójka i trójka: następny dobiera 2 lub 3 karty. Król kier: 5 kart dla następnego. Król pik: 5 kart dla poprzedniego. Karę można przebić inną kartą karną, która pasuje.', 'Czwórka: następny traci kolejkę. Walet: żądasz figury od 5 do 10. As: zmieniasz kolor. Dama pasuje na wszystko i wszystko pasuje na nią.', 'Gdy zostanie ci jedna karta, kliknij „Makao!”. Inaczej dobierasz 5.'] },
  tysiac: { name: 'Tysiąc', text: 'Licytacja, meldunki i lewy przeciw dwóm graczom.', fan: [C(1, 1), C(10, 1), C(13, 1)], make: tysiac,
    rules: ['Starszeństwo i punkty: as 11, dziesiątka 10, król 4, dama 3, walet 2, dziewiątka 0.', 'Kto wygra licytację, bierze musik, oddaje po karcie przeciwnikom i musi zdobyć tyle, ile zadeklarował. Inaczej traci tę stawkę.', 'Trzeba dołożyć do koloru i przebić, jeśli się da. Bez koloru trzeba zagrać atutem.', 'Meldunek to dama i król w jednym kolorze: kier 100, karo 80, trefl 60, pik 40. Zgłaszasz go, wychodząc jedną z tych kart. Ten kolor zostaje atutem.', 'Od 800 punktów zdobywasz je tylko za wygraną licytację. Kończy pierwszy, kto ma 1000.'] },
};
// Przedrostek 'talia.' został po starej nazwie, dzięki temu nikt nie traci statystyk.
const load = k => { try { return JSON.parse(localStorage.getItem('talia.' + k)); } catch { return null; } };
const save = (k, v) => { try { v === null ? localStorage.removeItem('talia.' + k) : localStorage.setItem('talia.' + k, JSON.stringify(v)); } catch { /* tryb prywatny */ } };
let game = null, id = null;

function modal(html, cls = '') {
  const d = $('#dialog'); d.className = cls; d.innerHTML = html; d.showModal(); return d;
}
const app = {
  get el() { return $('#board'); }, load, save, quick: false,
  room: () => innerHeight - $('#board').getBoundingClientRect().top - scrollY - 74,
  say: t => { $('#say').textContent = t; },
  set: (k, t) => { const e = $('#v-' + k); if (e && e.textContent !== t) e.textContent = t; },
  enable: (k, on) => { const e = $('#b-' + k); if (e) e.disabled = !on; },
  bar(buttons, pick) {
    $('#bar').innerHTML = '';
    for (const b of buttons) { const e = document.createElement('button'); e.id = 'b-' + b.id; e.textContent = b.text; e.onclick = b.on; $('#bar').append(e); }
    $('#pick').innerHTML = '';
    if (pick) {
      $('#pick').innerHTML = `<span>${pick.label}</span>` + pick.choices.map(([v, t]) => `<button data-v="${v}">${t}</button>`).join('');
      $('#pick').onclick = e => { const v = e.target.dataset.v; if (v && e.target.ariaPressed !== 'true') { app.pick(+v); pick.on(+v); } };
      app.pick(pick.value);
    }
  },
  pick(v) { document.querySelectorAll('#pick button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(v))); },
  actions(list) {
    $('#actions').innerHTML = '';
    for (const a of list) { const b = document.createElement('button'); b.textContent = a.text; b.className = a.main ? 'main' : ''; b.disabled = !!a.off; b.onclick = a.on; $('#actions').append(b); }
  },
  ask: (q, options) => new Promise(done => {
    const d = modal(`<h2>${q}</h2><div class="opts">${options.map(([v, t]) => `<button value="${v}">${t}</button>`).join('')}</div>`, 'ask');
    let out = null;
    d.onclick = e => { const b = e.target.closest('button'); if (b) { out = +b.value; d.close(); } };
    d.onclose = () => { d.onclick = d.onclose = null; done(out); };
  }),
  end(title, text, again, label = 'Zagraj jeszcze raz') {
    const mine = game;
    setTimeout(() => {
      if (mine !== game) return;
      const d = modal(`<h2>${title}</h2><p>${text}</p><div class="opts"><button class="main" value="1">${label}</button><button value="0">Inna gra</button></div>`, 'end');
      d.onclick = e => { const b = e.target.closest('button'); if (!b) return; d.close(); if (b.value === '1') again(); else location.hash = ''; };
      d.onclose = () => { d.onclose = null; };
    }, app.quick ? 0 : 900);
    app.actions([{ text: label, main: true, on: again }]);
  },
  stat(g, win, ms) {
    const s = load('stat') || {}, a = s[g] ||= { n: 0, w: 0 };
    a.n++; if (win) a.w++; if (win && ms && (!a.t || ms < a.t)) a.t = ms;
    save('stat', s);
  },
};

function menu() {
  const s = load('stat') || {};
  $('#games').innerHTML = Object.entries(GAMES).map(([k, g]) => {
    const a = s[k], t = a?.t && `${Math.floor(a.t / 6e4)}:${String(Math.floor(a.t / 1e3) % 60).padStart(2, '0')}`;
    return `<a href="#${k}" class="g-${k}"><span class="fan">${g.fan.map(c => `<i>${face(c)}</i>`).join('')}</span><span class="txt"><b>${g.name}</b><span>${g.text}</span><small>${a ? `Wygrane: ${a.w} z ${a.n}${t ? `, rekord ${t}` : ''}` : ''}${load(k) ? `${a ? '. ' : ''}Zaczęta gra czeka` : ''}</small></span></a>`;
  }).join('');
}
function route() {
  const k = location.hash.slice(1);
  if (game) { game.stop(); game = null; }
  if ($('#dialog').open) $('#dialog').close();
  id = GAMES[k] ? k : null;
  document.body.classList.toggle('playing', !!id);
  document.title = id ? `${GAMES[id].name} | Karty` : 'Karty: pasjanse, makao i tysiąc';
  if (!id) return menu();
  scrollTo(0, 0);
  $('#name').textContent = GAMES[id].name;
  $('#say').textContent = ''; $('#actions').innerHTML = ''; $('#info').querySelectorAll('span').forEach(e => e.textContent = '');
  // Świeży element, żeby żadna obsługa zdarzeń z poprzedniej gry nie została.
  const b = document.createElement('div'); b.id = 'board'; $('#board').replaceWith(b);
  game = GAMES[id].make(app);
}
$('#rules').onclick = () => { const d = modal(`<h2>${GAMES[id].name}</h2><ul>${GAMES[id].rules.map(r => `<li>${r}</li>`).join('')}</ul><div class="opts"><button class="main">Zamknij</button></div>`, 'rules'); d.onclick = e => { if (e.target.closest('button') || e.target === d) d.close(); }; };
const four = $('#four'); four.checked = !!load('cztery');
const paint = () => { document.body.classList.toggle('four', four.checked); save('cztery', four.checked); }; four.onchange = paint; paint();
addEventListener('hashchange', route);
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => game?.resize(), 80); });
addEventListener('keydown', e => {
  if (!game || $('#dialog').open) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && game.undo) { e.preventDefault(); game.undo(); }
  else if (e.key.toLowerCase() === 'h' && !e.ctrlKey && !e.metaKey && game.hint) game.hint();
});
window.karty = { app, get game() { return game; } };
route();
