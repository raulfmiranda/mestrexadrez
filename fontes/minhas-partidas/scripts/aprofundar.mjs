// Confere unicidade das soluções com MultiPV 2. Uso: node aprofundar.mjs candidatos.json saida.json
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../../../package.json', import.meta.url));
const { Chess } = require('chess.js');
const MOTOR = process.env.STOCKFISH_JS;
const sf = spawn(process.execPath, [MOTOR]);
let buf = '', espera = null;
sf.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); espera?.(l); } });
const cmd = (s) => sf.stdin.write(s + '\n');
const ate = (p) => new Promise((r) => { espera = (l) => { if (p(l)) { espera = null; r(l); } }; });
cmd('uci'); await ate((l) => l === 'uciok'); cmd('setoption name MultiPV value 2'); cmd('isready'); await ate((l) => l === 'readyok');
async function mpv(fen, ms) {
  const r = {};
  const f = new Promise((res) => { espera = (l) => { const m = l.match(/ multipv (\d+) .*score (cp|mate) (-?\d+).* pv (.+)$/); if (m) r[m[1]] = { cp: m[2] === 'cp' ? +m[3] : (+m[3] > 0 ? 10000 - +m[3] : -10000 - +m[3]), mate: m[2] === 'mate' ? +m[3] : null, pv: m[4].split(' ') }; if (l.startsWith('bestmove')) { espera = null; res(); } }; });
  cmd(`position fen ${fen}`); cmd(`go movetime ${ms}`); await f; return [r[1], r[2]];
}
const unico = (a, b) => a && a.cp >= 200 && (!b || (a.mate && a.mate > 0 && !(b.mate > 0)) || a.cp - b.cp >= 150 || (a.cp >= 1000 && b.cp < 400));
const C = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const out = [];
for (const c of C) {
  const [a, b] = await mpv(c.fen, 2500);
  if (!unico(a, b)) continue;
  const sol = [a.pv[0]];
  let j = new Chess(c.fen);
  const mv = (u) => j.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  mv(a.pv[0]);
  // tenta estender: resposta do motor + próximo lance único
  let pv = a.pv;
  for (let k = 0; k < 2; k++) {
    if (j.isGameOver() || pv.length < 3) break;
    const resp = pv[1 + 0]; // resposta do adversário na pv atual
    const j2 = new Chess(j.fen()); try { j2.move({ from: resp.slice(0, 2), to: resp.slice(2, 4), promotion: resp[4] }); } catch { break; }
    const [x, y] = await mpv(j2.fen(), 2000);
    if (!unico(x, y)) break;
    // só estende se o lance seguinte for "forçante" (captura, xeque ou mate)
    const t = new Chess(j2.fen()); const m2 = t.move({ from: x.pv[0].slice(0, 2), to: x.pv[0].slice(2, 4), promotion: x.pv[0][4] });
    if (!m2.captured && !m2.san.includes('+') && !m2.san.includes('#')) break;
    mv(resp); mv(x.pv[0]); sol.push(resp, x.pv[0]); pv = x.pv;
  }
  const t = new Chess(c.fen); const san = sol.map((u) => t.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san);
  out.push({ ...c, solucao: sol, san, aval: a.mate ? `M${a.mate}` : (a.cp / 100).toFixed(1), segundo: b ? (b.mate ? `M${b.mate}` : (b.cp / 100).toFixed(1)) : '-' });
  process.stderr.write(`${out.length} ok / ${C.indexOf(c) + 1}\n`);
  fs.writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
}
cmd('quit');
