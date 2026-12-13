// Calcula o FEN e o lado a mover de cada decisão a partir do PGN.
// Uso: npm run fill-fen (o validador depois confere se tudo bate).
import fs from 'node:fs';
import { Chess } from 'chess.js';

const arquivo = new URL('../src/data/decisoes.json', import.meta.url);
const dados = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
for (const ex of dados) {
  const jogo = new Chess();
  jogo.loadPgn(ex.pgn);
  ex.fen = jogo.fen();
  ex.ladoAMover = jogo.turn();
}
fs.writeFileSync(arquivo, JSON.stringify(dados, null, 2) + '\n');
console.log(`FEN preenchido em ${dados.length} decisões.`);
