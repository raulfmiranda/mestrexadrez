// Junta decisões, táticas (com textos escritos em taticas-minhas-textos.json) e achados em src/data/minhas-partidas.json
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../../../package.json', import.meta.url));
const { Chess } = require('chess.js');
const ler = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const decisoes = ler('decisoes-minhas-prontas.json');
const cands = ler('aprofundados.json');
const textos = ler('taticas-minhas-textos.json');
const achados = ler('achados.json');
const pgnNum = (sans) => sans.map((s, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${s}` : s)).join(' ');
const ABERT = { 'caro-kann': 'caro-kann', 'gd-de-pretas': 'gambito-da-dama', 'gambito-da-dama': 'gambito-da-dama', 'gd-vs-eslava': 'eslava-pretas', 'gd-vs-semi': 'eslava-pretas', 'eslava-pretas': 'eslava-pretas', 'semi-eslava-pretas': 'eslava-pretas' };
const taticas = textos.map((t) => {
  const c = cands.find((x) => x.url === t.url && x.ply === t.ply);
  if (!c) throw new Error('candidato não encontrado ' + t.id);
  const j = new Chess(); c.lances.forEach((s) => j.move(s));
  if (j.fen() !== c.fen) throw new Error('fen ' + t.id);
  const res = c.resultado === '1/2-1/2' ? 'empate' : (c.resultado === '1-0') === (c.cor === 'w') ? 'vitória' : 'derrota';
  const quem = c.tipo.startsWith('meu') ? 'o seu adversário' : 'você';
  const achou = c.jogado === c.san[0];
  const sufixo = c.plataforma === 'Lichess' ? `#${c.ply}` : '';
  return {
    id: t.id, abertura: t.abertura ?? ABERT[c.rep], variante: t.variante, dificuldade: t.dificuldade, pergunta: t.pergunta,
    pgn: pgnNum(c.lances), fen: c.fen, ladoAMover: j.turn(), solucao: c.solucao, motivo: t.motivo, explicacao: t.explicacao,
    ligacaoAbertura: t.ligacaoAbertura, dicas: t.dicas,
    fonte: {
      tipo: 'minha-partida',
      descricao: `Sua partida no ${c.plataforma} (${c.data ?? ''}${c.data ? ', ' : ''}${c.cor === 'w' ? 'de brancas' : 'de pretas'}, ${res}). No lance ${c.lance}, ${quem} ${achou ? 'encontrou' : 'não encontrou'} esta solução. Conferida com o Stockfish 17.1: o melhor lance vale ${c.aval.startsWith("M") ? "mate em " + c.aval.slice(1) : c.aval + " peões"}, o segundo ${c.segundo.startsWith("M") ? "mate" : c.segundo + " peões"}.`,
      partidaUrl: c.url + sufixo,
    },
  };
});
const saida = { descricao: achados.descricao, analisadas: achados.analisadas, achados: achados.achados, decisoes, taticas };
fs.writeFileSync(new URL('../../../src/data/minhas-partidas.json', import.meta.url), JSON.stringify(saida, null, 2) + '\n');
console.log(decisoes.length, 'decisões,', taticas.length, 'táticas');
