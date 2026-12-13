// Converte puzzles baixados da API pública do Lichess (fontes/raw/*.json)
// em src/data/taticas.json, usando os comentários escritos em fontes/taticas-selecao.json.
// Uso: npm run import-puzzles
import fs from 'node:fs';
import path from 'node:path';
import { Chess } from 'chess.js';

const raiz = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const rawDir = path.join(raiz, 'fontes', 'raw');
const selecao = JSON.parse(fs.readFileSync(path.join(raiz, 'fontes', 'taticas-selecao.json'), 'utf8'));

const brutos = fs.readdirSync(rawDir).filter((f) => f.endsWith('.json')).map((f) => ({
  arquivo: f,
  ...JSON.parse(fs.readFileSync(path.join(rawDir, f), 'utf8')),
}));

function pgnNumerado(sans) {
  return sans.map((s, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${s}` : s)).join(' ');
}

const saida = [];
for (const [puzzleId, meta] of Object.entries(selecao)) {
  const bruto = brutos.find((b) => b.puzzle.id === puzzleId);
  if (!bruto) throw new Error(`Puzzle ${puzzleId} não encontrado em fontes/raw`);
  const sans = bruto.game.pgn.trim().split(/\s+/);
  const jogo = new Chess();
  for (const s of sans) jogo.move(s);
  const fen = jogo.fen();
  const angulo = bruto.arquivo.replace(/_\d+\.json$/, '');
  saida.push({
    id: `tatica-${puzzleId}`,
    abertura: meta.abertura,
    variante: meta.variante,
    dificuldade: meta.dificuldade,
    pergunta: meta.pergunta,
    pgn: pgnNumerado(sans),
    fen,
    ladoAMover: jogo.turn(),
    solucao: bruto.puzzle.solution,
    motivo: meta.motivo,
    explicacao: meta.explicacao,
    ligacaoAbertura: meta.ligacaoAbertura,
    dicas: meta.dicas,
    temasLichess: bruto.puzzle.themes,
    ratingLichess: bruto.puzzle.rating,
    fonte: {
      tipo: 'puzzle-de-partida',
      descricao: `Puzzle ${puzzleId} do Lichess, extraído de uma partida ${bruto.game.perf.name.toLowerCase()} classificada pelo Lichess em "${angulo.replace(/_/g, ' ')}". Abertura conferida pelo histórico de lances da partida.`,
      puzzleUrl: `https://lichess.org/training/${puzzleId}`,
      partidaUrl: `https://lichess.org/${bruto.game.id}#${bruto.puzzle.initialPly + 1}`,
      licenca: 'CC0 1.0 (banco de puzzles e partidas do Lichess, database.lichess.org)',
    },
  });
}

fs.writeFileSync(path.join(raiz, 'src', 'data', 'taticas.json'), JSON.stringify(saida, null, 2) + '\n');
console.log(`${saida.length} táticas gravadas em src/data/taticas.json`);
