// Uso: node verificar.mjs posicoes.txt  (uma linha por posição: lances SAN desde o início)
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
cmd('uci'); await ate((l) => l === 'uciok');
const ms = +(process.argv[3] || 3000), mpv = +(process.argv[4] || 4);
cmd(`setoption name MultiPV value ${mpv}`); cmd('isready'); await ate((l) => l === 'readyok');
for (const linha of fs.readFileSync(process.argv[2], 'utf8').split('\n').map((s) => s.trim()).filter(Boolean)) {
  const [lances, extra] = linha.split('|');
  const j = new Chess(); for (const m of lances.trim().split(/\s+/)) j.move(m);
  const fen = j.fen();
  const res = {};
  const fim = new Promise((r) => { espera = (l) => { const m = l.match(/ multipv (\d+) .*score (cp|mate) (-?\d+).* pv (.+)$/); if (m) res[m[1]] = { s: m[2] === 'mate' ? 'M' + m[3] : (+m[3] / 100).toFixed(2), pv: m[4].split(' ') }; if (l.startsWith('bestmove')) { espera = null; r(); } }; });
  cmd(`position fen ${fen}`); cmd(`go movetime ${ms}`); await fim;
  console.log(`\n${lances.trim()}   [${j.turn()} joga]  ${fen}`);
  for (const k of Object.keys(res).sort()) { const t = new Chess(fen); const san = []; for (const u of res[k].pv.slice(0, 8)) { try { san.push(t.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san); } catch { break; } } console.log(`  ${res[k].s.padStart(6)}  ${san.join(' ')}`); }
  // lances extras a avaliar
  for (const x of (extra || '').trim().split(/\s+/).filter(Boolean)) {
    const t = new Chess(fen); const mv = t.move(x); const r2 = {};
    const f2 = new Promise((r) => { espera = (l) => { const m = l.match(/ multipv 1 .*score (cp|mate) (-?\d+).* pv (.+)$/); if (m) Object.assign(r2, { s: m[1] === 'mate' ? 'M' + (-m[2]) : (-m[2] / 100).toFixed(2), pv: m[3] }); if (l.startsWith('bestmove')) { espera = null; r(); } }; });
    cmd(`position fen ${t.fen()}`); cmd(`go movetime ${ms}`); await f2;
    const t2 = new Chess(t.fen()); const san = []; for (const u of r2.pv.split(' ').slice(0, 6)) { try { san.push(t2.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san); } catch { break; } }
    console.log(`  [${x}] ${r2.s} (para quem jogou x)  ${mv.san} ${san.join(' ')}`);
  }
}
cmd('quit');
