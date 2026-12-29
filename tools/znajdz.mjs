// Szuka rozdań Klondike, dla których program znalazł pełne rozwiązanie. Zapisuje js/seeds.js.
import { writeFileSync } from 'node:fs';
import { solve } from '../js/solitaire.js';
const out = {}, want = 200;
for (const opt of [1, 3]) {
  out[opt] = [];
  let s = 0;
  while (out[opt].length < want && s < 6000) if (solve(opt, ++s, opt === 1 ? 12 : 25)) out[opt].push(s);
  console.log(`dobieranie po ${opt}: ${out[opt].length} z ${s} rozdań`);
}
writeFileSync(new URL('../js/seeds.js', import.meta.url), `// Wygenerowane przez tools/znajdz.mjs: rozdania z potwierdzonym rozwiązaniem.\nexport const SEEDS = ${JSON.stringify(out)};\n`);
