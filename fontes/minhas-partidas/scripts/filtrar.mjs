import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../../../package.json', import.meta.url));
const { Chess } = require('chess.js');
const texto = process.argv.slice(3).map(f=>fs.readFileSync(f,'utf8')).join('\n\n');
const blocos = texto.split(/\n+(?=\[Event )/);
const EU = 'raulfigueira';
const out = [];
const cont = {};
for (const b of blocos) {
  const tag = (k) => (b.match(new RegExp(`\\[${k} "([^"]*)"\\]`)) || [])[1];
  const brancas = tag('White'), pretas = tag('Black');
  if (!brancas) continue;
  const cor = brancas.toLowerCase() === EU ? 'w' : pretas.toLowerCase() === EU ? 'b' : null;
  if (!cor) continue;
  const variante = tag('Variant');
  if (variante && variante !== 'Standard') continue;
  const j = new Chess();
  try { j.loadPgn(b.replace(/\{[^}]*\}/g, '')); } catch (e) { cont.erroPgn = (cont.erroPgn || 0) + 1; continue; }
  const h = j.history();
  const W = h.filter((_, i) => i % 2 === 0).slice(0, 4), B = h.filter((_, i) => i % 2 === 1).slice(0, 4);
  let rep = null;
  if (cor === 'b' && h[0] === 'e4' && h[1] === 'c6') rep = 'caro-kann';
  else if (W.includes('d4') && W.includes('c4') && B.includes('d5') && B.includes('c6') && !B.slice(0,3).includes('e6')) rep = cor === 'b' ? 'eslava-pretas' : 'gd-vs-eslava';
  else if (W.includes('d4') && W.includes('c4') && B.includes('d5') && B.includes('c6')) rep = cor === 'b' ? 'semi-eslava-pretas' : 'gd-vs-semi';
  else if (cor === 'w' && h[0] === 'd4' && W.slice(0, 3).includes('c4') && B.slice(0, 2).includes('d5')) rep = 'gambito-da-dama';
  else if (cor === 'b' && h[0] === 'd4' && h[1] === 'd5' && h[2] === 'c4') rep = 'gd-de-pretas';
  const chave = `${cor} ${h.slice(0, 2).join(' ')}`;
  cont[chave] = (cont[chave] || 0) + 1;
  if (!rep) continue;
  out.push({ rep, cor, url: tag('Link') || tag('Site'), plataforma: tag('Link') ? 'Chess.com' : 'Lichess', data: tag('Date'), ritmo: tag('TimeControl'), resultado: tag('Result'), termino: tag('Termination'), eloEu: cor === 'w' ? tag('WhiteElo') : tag('BlackElo'), lances: h });
}
fs.writeFileSync(process.argv[2], JSON.stringify(out));
const porRep = {};
for (const g of out) { const r = porRep[g.rep] ||= { n: 0, v: 0, e: 0, d: 0 }; r.n++; const ganhei = (g.resultado === '1-0') === (g.cor === 'w') && g.resultado !== '1/2-1/2'; if (g.resultado === '1/2-1/2') r.e++; else if (ganhei) r.v++; else r.d++; }
console.log('Aberturas mais frequentes (cor + 1º lance):', Object.entries(cont).sort((a, b) => b[1] - a[1]).slice(0, 12));
console.log('Repertório:', porRep);
