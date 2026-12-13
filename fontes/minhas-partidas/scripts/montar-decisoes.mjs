import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../../../package.json', import.meta.url));
const { Chess } = require('chess.js');
const G = JSON.parse(fs.readFileSync('repertorio-todas.json', 'utf8'));
const res = (g) => (g.resultado === '1/2-1/2' ? 'empate' : (g.resultado === '1-0') === (g.cor === 'w') ? 'vitória' : 'derrota');
function pgnNum(sans) { return sans.map((s, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${s}` : s)).join(' '); }
function uciLinha(fen, sans) { const j = new Chess(fen); return sans.map((s) => { const m = j.move(s); return m.from + m.to + (m.promotion ?? ''); }); }
function dec(o) {
  const sans = o.lances.split(' ');
  const j = new Chess(); sans.forEach((s) => j.move(s));
  const fen = j.fen();
  const jogos = G.filter((g) => sans.every((s, i) => g.lances[i] === s));
  if (!jogos.length) throw new Error('nenhuma partida chega em ' + o.id);
  const ex = jogos.find((g) => res(g) === 'derrota') ?? jogos[0];
  const placar = (k) => jogos.filter((g) => res(g) === k).length;
  const respostas = o.respostas.map(([tipo, linha, explicacao, permite]) => { const l = uciLinha(fen, linha.split(' ')); return { uci: l[0], tipo, explicacao, permite, linha: l }; });
  const comentarios = Object.fromEntries((o.comentarios ?? []).map(([tipo, linha, explicacao, permite]) => { const l = uciLinha(fen, linha.split(' ')); return [l[0], { tipo, explicacao, permite, linha: l }]; }));
  return {
    id: o.id, abertura: o.abertura, variante: o.variante, dificuldade: o.dificuldade, pgn: pgnNum(sans), pergunta: o.pergunta, objetivo: o.objetivo,
    respostas, comentarios, dicas: o.dicas, fen, ladoAMover: j.turn(),
    fonte: {
      tipo: 'minha-partida',
      descricao: `Posição que apareceu em ${jogos.length} partida(s) suas (${placar('vitória')} vitória(s), ${placar('empate')} empate(s), ${placar('derrota')} derrota(s)). Lances conferidos com o Stockfish 17.1.`,
      partidaUrl: ex.url,
    },
  };
}
const D = JSON.parse(fs.readFileSync('decisoes-minhas.json', 'utf8')).map(dec);
fs.writeFileSync('decisoes-minhas-prontas.json', JSON.stringify(D, null, 2));
console.log(D.map((d) => d.id + ': ' + d.fonte.descricao.slice(0, 80)).join('\n'));
