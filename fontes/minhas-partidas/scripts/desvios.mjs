import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../../../package.json', import.meta.url));
const { Chess } = require('chess.js');
const V = require(new URL('../../../src/data/variantes.json', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'));
const D = require(new URL('../../../src/data/decisoes.json', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'));
const G = JSON.parse(fs.readFileSync('repertorio-todas.json', 'utf8'));
const chave = (fen) => fen.split(' ').slice(0, 4).join(' ');
// árvore: posição -> lances (SAN) do repertório
const livro = new Map();
const add = (fen, san) => { const k = chave(fen); if (!livro.has(k)) livro.set(k, new Set()); livro.get(k).add(san); };
for (const v of V) { const j = new Chess(); j.loadPgn(v.pgn); const h = j.history(); const k = new Chess(); for (const m of h) { add(k.fen(), m); k.move(m); } }
for (const d of D) { const j = new Chess(d.fen); for (const r of d.respostas.filter(r => r.tipo === 'principal' || r.tipo === 'alternativa')) { try { const m = j.move({ from: r.uci.slice(0, 2), to: r.uci.slice(2, 4), promotion: r.uci[4] }); add(d.fen, m.san); j.undo(); } catch {} } }
const saiu = { eu: {}, adv: {} };
const linhas = [];
for (const g of G) {
  const j = new Chess(); let quem = null, idx = -1;
  for (let i = 0; i < g.lances.length; i++) {
    const k = chave(j.fen()); const meu = (i % 2 === 0) === (g.cor === 'w');
    if (!livro.has(k)) { quem = meu ? 'eu-fora' : 'adv'; idx = i; break; }
    if (!livro.get(k).has(g.lances[i])) { quem = meu ? 'eu' : 'adv'; idx = i; break; }
    j.move(g.lances[i]);
  }
  const res = g.resultado === '1/2-1/2' ? '=' : ((g.resultado === '1-0') === (g.cor === 'w') ? 'V' : 'D');
  const ctx = g.lances.slice(0, idx + 1).join(' ');
  linhas.push({ rep: g.rep, quem, lance: Math.floor(idx / 2) + 1, ctx, res, url: g.url });
}
const agrupa = {};
for (const l of linhas) { const k = `${l.rep} | ${l.quem} | ${l.ctx}`; (agrupa[k] ||= []).push(l.res); }
for (const [k, v] of Object.entries(agrupa).sort((a, b) => b[1].length - a[1].length)) console.log(v.length, v.join(''), k);
fs.writeFileSync('desvios-todas.json', JSON.stringify(linhas, null, 1));
