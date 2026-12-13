// Analisa com Stockfish (WASM, via processo filho UCI) as partidas do repertório.
// Uso: node analisar.mjs <repertorio.json> <saida.json>
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../../../package.json', import.meta.url));
const { Chess } = require('chess.js');
const MOTOR = process.env.STOCKFISH_JS;
const [, , entrada, saida] = process.argv;
const G = JSON.parse(fs.readFileSync(entrada, 'utf8'));
const sf = spawn(process.execPath, [MOTOR]);
let buf = '', espera = null;
sf.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); espera?.(l); } });
const cmd = (s) => sf.stdin.write(s + '\n');
const ate = (pred) => new Promise((r) => { espera = (l) => { if (pred(l)) { espera = null; r(l); } }; });
async function avaliar(fen, ms = 200, multipv = 1) {
  cmd(`setoption name MultiPV value ${multipv}`);
  cmd(`position fen ${fen}`);
  const linhas = {};
  const fim = new Promise((r) => { espera = (l) => {
    const m = l.match(/ multipv (\d+) .*score (cp|mate) (-?\d+).* pv (.+)$/);
    if (m && / depth \d+/.test(l)) linhas[m[1]] = { cp: m[2] === 'cp' ? +m[3] : (+m[3] > 0 ? 10000 - +m[3] : -10000 - +m[3]), pv: m[4].split(' ') };
    if (l.startsWith('bestmove')) { espera = null; r(); }
  }; });
  cmd(`go movetime ${ms}`);
  await fim;
  return Object.keys(linhas).sort().map((k) => linhas[k]);
}
cmd('uci'); await ate((l) => l === 'uciok'); cmd('isready'); await ate((l) => l === 'readyok');
const out = [];
let n = 0;
for (const g of G) {
  n++;
  const j = new Chess(); const evs = []; const fens = [];
  const lim = Math.min(g.lances.length, 70);
  for (let i = 0; i <= lim; i++) {
    const fen = j.fen(); fens.push(fen);
    if (j.isGameOver()) { evs.push(null); break; }
    const [l] = await avaliar(fen);
    evs.push(l); // do ponto de vista de quem joga
    if (i < lim) j.move(g.lances[i]);
  }
  out.push({ ...g, fens, evs: evs.map((e) => e && { cp: e.cp, pv: e.pv.slice(0, 6) }) });
  process.stderr.write(`${n}/${G.length}\n`);
  fs.writeFileSync(saida, JSON.stringify(out));
}
cmd('quit');
