import { RANKS, cardName } from './deck.js';

const PATH = [
  'M50 4C56 22 95 40 95 64C95 78 84 85 74 85C65 85 58 80 54 73C55 84 59 91 66 97H34C41 91 45 84 46 73C42 80 35 85 26 85C16 85 5 78 5 64C5 40 44 22 50 4Z',
  'M50 95C20 64 5 47 5 29C5 13 16 5 28 5C39 5 47 12 50 21C53 12 61 5 72 5C84 5 95 13 95 29C95 47 80 64 50 95Z',
  'M50 4A21 21 0 0 1 66 39A22 22 0 1 1 54 66C55 82 59 90 66 97H34C41 90 45 82 46 66A22 22 0 1 1 34 39A21 21 0 0 1 50 4Z',
  'M50 2C60 22 73 38 90 50C73 62 60 78 50 98C40 78 27 62 10 50C27 38 40 22 50 2Z'];
const pip = (s, x, y, d, flip) => `<path d="${PATH[s]}" transform="translate(${x} ${y})${flip ? ' rotate(180)' : ''} scale(${d / 100}) translate(-50 -50)"/>`;
const L = 33, R = 67, M = 50;
const SPOTS = {
  2: [[M, 30], [M, 110]], 3: [[M, 30], [M, 70], [M, 110]], 4: [[L, 30], [R, 30], [L, 110], [R, 110]],
  5: [[L, 30], [R, 30], [M, 70], [L, 110], [R, 110]], 6: [[L, 30], [R, 30], [L, 70], [R, 70], [L, 110], [R, 110]],
  7: [[L, 30], [R, 30], [M, 50], [L, 70], [R, 70], [L, 110], [R, 110]],
  8: [[L, 30], [R, 30], [M, 50], [L, 70], [R, 70], [M, 90], [L, 110], [R, 110]],
  9: [[L, 28], [R, 28], [L, 56], [R, 56], [M, 70], [L, 84], [R, 84], [L, 112], [R, 112]],
  10: [[L, 28], [R, 28], [M, 42], [L, 56], [R, 56], [L, 84], [R, 84], [M, 98], [L, 112], [R, 112]],
};
const INK = '#20283a', RED = '#c4232b', GOLD = '#e9a820', SKIN = '#f3cfae';

// Postacie jak z ludowej wycinanki: połowa rysowana raz i obrócona o 180 stopni.
function figure(r, s) {
  const main = s & 1 ? RED : '#234b8c', alt = s & 1 ? '#234b8c' : RED, hair = r === 11 ? '#8a4b1f' : r === 12 ? '#d9962b' : '#5b4636';
  const head = {
    13: `<path d="M34 34L31 15L41 24L50 11L59 24L69 15L66 34Z" fill="${GOLD}"/><circle cx="50" cy="27" r="2.6" fill="${RED}"/><circle cx="40" cy="29" r="1.8" fill="${main}"/><circle cx="60" cy="29" r="1.8" fill="${main}"/>
      <path d="M37 41H63V50C63 60 57 64 50 66C43 64 37 60 37 50Z" fill="${hair}"/><path d="M40 34H60V47C60 53 55 55 50 55C45 55 40 53 40 47Z" fill="${SKIN}"/><path d="M42 48C46 45 49 46 50 48C51 46 54 45 58 48C55 52 52 51 50 50C48 51 45 52 42 48Z" fill="${hair}"/>`,
    12: `<path d="M36 34C34 48 34 58 31 66H69C66 58 66 48 64 34Z" fill="${hair}"/><path d="M40 31H60V45C60 53 55 57 50 57C45 57 40 53 40 45Z" fill="${SKIN}"/><path d="M40 36C46 36 50 33 52 29C55 34 58 35 60 36V28H40Z" fill="${hair}"/>
      ${[[35, 30, RED], [42, 24, GOLD], [50, 21, main], [58, 24, GOLD], [65, 30, RED]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="5" fill="${c}"/><circle cx="${x}" cy="${y}" r="1.7" fill="#fff8e6"/>`).join('')}<path d="M47 49H53L50 52Z" fill="${RED}"/>`,
    11: `<path d="M37 32V50C37 54 40 55 41 55V32ZM63 32V50C63 54 60 55 59 55V32Z" fill="${hair}"/><path d="M40 31H60V46C60 53 55 57 50 57C45 57 40 53 40 46Z" fill="${SKIN}"/>
      <path d="M33 32C34 21 41 17 50 17C59 17 66 21 67 32Z" fill="${main}"/><path d="M31 31H69V36H31Z" fill="${INK}"/><path d="M62 30C70 24 75 16 73 10C66 13 60 20 60 29Z" fill="${GOLD}"/><path d="M46 50H54" stroke="${RED}" stroke-width="1.8"/>`,
  }[r];
  const eyes = `<circle cx="45.5" cy="42" r="1.5" fill="${INK}"/><circle cx="54.5" cy="42" r="1.5" fill="${INK}"/>`;
  const body = `<path d="M20 70C21 61 33 58 42 57L50 63L58 57C67 58 79 61 80 70Z" fill="${main}"/><path d="M42 57L50 70L58 57L54 55H46Z" fill="#fff8e6"/>
    <path d="M27 70L33 60M73 70L67 60" stroke="${GOLD}" stroke-width="3"/><path d="M36 70L38 59M64 70L62 59" stroke="${alt}" stroke-width="3"/>`;
  const half = body + head + eyes;
  return `<rect x="19" y="12" width="62" height="116" rx="3" fill="#fff4d6" stroke="${GOLD}" stroke-width="1"/><g>${half}</g><g transform="rotate(180 50 70)">${half}</g><path d="M19 70H81" stroke="${GOLD}" stroke-width="2"/>`;
}

export function face(c) {
  const t = RANKS[c.r], corner = `<text x="10.5" y="19" text-anchor="middle" font-size="${t === '10' ? 17 : 20}"${t === '10' ? ' textLength="17" lengthAdjust="spacingAndGlyphs"' : ''}>${t}</text>${pip(c.s, 10.5, 29, 13)}`;
  const big = `<g class="big"><text x="31" y="47" text-anchor="middle" font-size="52" ${t === '10' ? 'textLength="50" lengthAdjust="spacingAndGlyphs"' : ''}>${t}</text>${pip(c.s, 78, 28, 34)}${pip(c.s, 50, 95, 66)}</g>`;
  const mid = c.r > 10 ? figure(c.r, c.s) + pip(c.s, 26, 20, 9) + pip(c.s, 74, 120, 9, true)
    : c.r === 1 ? pip(c.s, 50, 70, 52) + `<circle cx="50" cy="70" r="37" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="1 5" stroke-linecap="round"/>`
      : SPOTS[c.r].map(([x, y]) => pip(c.s, x, y, c.r > 8 ? 17.5 : 21, y > 70)).join('');
  return `<svg viewBox="0 0 100 140" class="face s${c.s}" aria-hidden="true"><g class="full">${mid}${corner}<g transform="rotate(180 50 70)">${corner}</g></g>${big}</svg>`;
}
const petals = (n, r, d, fill) => Array.from({ length: n }, (_, i) => `<path d="M0 0C${d} ${-r * .4} ${d} ${-r * .8} 0 ${-r}C${-d} ${-r * .8} ${-d} ${-r * .4} 0 0Z" transform="rotate(${i * 360 / n})" fill="${fill}"/>`).join('');
const BACK = `<svg viewBox="0 0 100 140" class="back" aria-hidden="true"><rect x="6" y="6" width="88" height="128" rx="5" fill="#b3202a"/><rect x="10" y="10" width="80" height="120" rx="3" fill="none" stroke="#fff4d6" stroke-width="1.5"/>
<g transform="translate(50 70)">${petals(8, 34, 13, '#fff4d6')}${petals(8, 25, 8, '#234b8c')}${petals(8, 15, 5, GOLD)}<circle r="5" fill="#b3202a"/></g>
${[[24, 26], [76, 26], [24, 114], [76, 114]].map(([x, y]) => `<g transform="translate(${x} ${y})">${petals(6, 11, 4, '#fff4d6')}<circle r="2.5" fill="${GOLD}"/></g>`).join('')}</svg>`;

// Stół trzyma po jednym elemencie na kartę i przesuwa go, więc każdy ruch sam się animuje.
export class Board {
  constructor(el) { this.el = el; this.cards = new Map(); this.slots = new Map(); el.innerHTML = ''; }
  get W() { return this.el.clientWidth; }
  size(w) {
    this.w = Math.floor(w); this.h = Math.round(this.w * 1.4);
    this.el.style.setProperty('--w', this.w + 'px');
    this.el.classList.toggle('small', this.w < 62);
  }
  slot(name, x, y, mark = '', onClick) {
    let e = this.slots.get(name);
    if (!e) {
      e = document.createElement(onClick ? 'button' : 'div'); e.className = 'slot'; e.dataset.pile = name;
      if (onClick) { e.onclick = onClick; e.setAttribute('aria-label', 'Dobierz karty'); }
      e.innerHTML = mark; this.el.append(e); this.slots.set(name, e);
    }
    e.style.transform = `translate(${x}px,${y}px)`; e.pos = { x, y };
  }
  // list: {c, x, y, up, pile, i, live, cls, rot}
  draw(list) {
    const seen = new Set();
    list.forEach((o, z) => {
      const key = o.c.id; seen.add(key);
      let e = this.cards.get(key);
      if (!e) {
        e = document.createElement('button'); e.className = 'card';
        e.innerHTML = '<span class="flip"></span>';
        this.el.append(e); this.cards.set(key, e);
        if (o.fromX !== undefined) { e.style.transform = `translate(${o.fromX}px,${o.fromY}px)`; e.offsetWidth; }
      }
      const f = e.firstChild;
      if (o.up && !e.faced) { f.insertAdjacentHTML('beforeend', face(o.c)); e.faced = true; }
      if (!o.up && !f.querySelector('.back')) f.insertAdjacentHTML('beforeend', BACK);
      if (!o.up && e.faced) { f.querySelector('.face').remove(); e.faced = false; }
      e.className = 'card' + (o.up ? ' up' : '') + (o.live ? ' live' : '') + (o.cls ? ' ' + o.cls : '');
      e.o = o; e.style.zIndex = z + 1;
      e.style.transform = `translate(${o.x}px,${o.y}px)${o.rot ? ` rotate(${o.rot}deg)` : ''}`;
      e.tabIndex = o.live ? 0 : -1;
      e.setAttribute('aria-label', o.up ? cardName(o.c) : 'zakryta karta');
      if (!o.up) e.setAttribute('aria-hidden', 'true'); else e.removeAttribute('aria-hidden');
    });
    for (const [k, e] of this.cards) if (!seen.has(k)) { e.remove(); this.cards.delete(k); }
  }
}
export const wait = ms => new Promise(r => setTimeout(r, ms));
