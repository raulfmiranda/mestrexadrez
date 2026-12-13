// Valida todo o conteúdo de src/data com chess.js.
// - o PGN de cada exercício termina exatamente no FEN exibido;
// - o lado a mover cadastrado bate com o FEN;
// - respostas aceitas, comentários e continuações (UCI) são legais a partir da posição;
// - as soluções das táticas alternam corretamente e são legais;
// - metas de conteúdo (2 decisões por variante, 6 táticas por abertura).
// Uso: npm run validate   (adicione --verbose para ver as linhas em SAN)
import fs from 'node:fs';
import { Chess } from 'chess.js';

const ler = (nome) => JSON.parse(fs.readFileSync(new URL(`../src/data/${nome}`, import.meta.url), 'utf8'));
const variantes = ler('variantes.json');
const decisoes = ler('decisoes.json');
const taticas = ler('taticas.json');
// exercícios tirados das partidas do próprio usuário: mesmas regras das decisões e táticas
const minhas = ler('minhas-partidas.json');
decisoes.push(...minhas.decisoes);
taticas.push(...minhas.taticas);
const verbose = process.argv.includes('--verbose');

const erros = [];
const avisos = [];
const falha = (id, msg) => erros.push(`[${id}] ${msg}`);

const VARIANTES_EXTRAS = {
  'ck-outras': 'caro-kann',
  'semi-outras': 'eslava-pretas',
  'lk-outras': 'london-kid',
  // grupos usados pelos exercícios tirados das partidas do usuário (src/data/minhas-partidas.json)
  'ck-desvios': 'caro-kann',
  'gdr-pretas': 'gambito-da-dama',
  'gd-outras': 'gambito-da-dama',
  'esl-desvios': 'eslava-pretas',
};
const ABERTURAS = ['gambito-da-dama', 'caro-kann', 'eslava-pretas', 'london-kid'];
const comparacoes = ler('comparacoes.json');
const aberturaDaVariante = Object.fromEntries(variantes.map((v) => [v.id, v.abertura]));
Object.assign(aberturaDaVariante, VARIANTES_EXTRAS);

function jogoDoPgn(pgn, id) {
  const jogo = new Chess();
  try {
    jogo.loadPgn(pgn);
  } catch (e) {
    falha(id, `PGN inválido: ${e.message}`);
    return null;
  }
  return jogo;
}

function semRelogios(fen) {
  // compara posição, lado, roque e en passant (ignora contadores de meio-lance)
  return fen.split(' ').slice(0, 4).join(' ');
}

function aplicarUci(jogo, uci) {
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) return null;
  try {
    return jogo.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  } catch {
    return null;
  }
}

function validarLinha(fen, linha, id, rotulo) {
  const jogo = new Chess(fen);
  const sans = [];
  for (const uci of linha) {
    const m = aplicarUci(jogo, uci);
    if (!m) {
      falha(id, `${rotulo}: lance ilegal ${uci} após ${sans.join(' ') || '(início)'}`);
      return null;
    }
    sans.push(m.san);
  }
  return sans;
}

// ---------- variantes ----------
const idsVar = new Set();
for (const v of variantes) {
  if (idsVar.has(v.id)) falha(v.id, 'ID de variante duplicado');
  idsVar.add(v.id);
  if (!ABERTURAS.includes(v.abertura)) falha(v.id, `abertura desconhecida: ${v.abertura}`);
  const base = jogoDoPgn(v.pgn, v.id);
  if (base && base.history().length !== (v.porques ?? []).length) {
    falha(v.id, `porques tem ${(v.porques ?? []).length} explicações, mas a sequência tem ${base.history().length} meio-lances`);
  }
  for (const [rotulo, pgn] of [['exemplo', v.exemplo.pgn], ['erroTipico', v.erroTipico.pgn]]) {
    const j = jogoDoPgn(pgn, `${v.id}/${rotulo}`);
    if (j && base) {
      const prefixo = base.history();
      const hist = j.history();
      if (rotulo === 'exemplo' && prefixo.some((s, i) => hist[i] !== s)) {
        falha(v.id, `o exemplo não começa pela sequência da variante (${v.pgn})`);
      }
    }
  }
}

// ---------- decisões ----------
const ids = new Set();
for (const ex of decisoes) {
  const id = ex.id;
  if (ids.has(id)) falha(id, 'ID duplicado');
  ids.add(id);
  for (const campo of ['abertura', 'variante', 'dificuldade', 'pergunta', 'pgn', 'fen', 'ladoAMover', 'respostas', 'dicas', 'fonte']) {
    if (ex[campo] === undefined || ex[campo] === '') falha(id, `campo obrigatório ausente: ${campo}`);
  }
  if (aberturaDaVariante[ex.variante] !== ex.abertura) falha(id, `variante ${ex.variante} não pertence a ${ex.abertura}`);
  const jogo = jogoDoPgn(ex.pgn, id);
  if (!jogo) continue;
  if (semRelogios(jogo.fen()) !== semRelogios(ex.fen)) falha(id, `o PGN termina em ${jogo.fen()}, mas o FEN cadastrado é ${ex.fen}`);
  if (new Chess(ex.fen).turn() !== ex.ladoAMover) falha(id, `lado a mover ${ex.ladoAMover} não bate com o FEN`);
  const v = variantes.find((x) => x.id === ex.variante);
  if (v) {
    const pref = new Chess();
    pref.loadPgn(v.pgn);
    const h = jogo.history();
    const p = pref.history();
    // a decisão pode estar depois da sequência da variante ou num ponto dela (ex.: no 3º lance de uma linha de 6)
    const n = Math.min(h.length, p.length);
    if (h.slice(0, n).some((s, i) => p[i] !== s)) falha(id, `o histórico não segue a sequência da variante ${v.id}`);
  }
  if (!ex.respostas?.length) falha(id, 'sem respostas aceitas');
  const aceitas = new Set();
  for (const r of ex.respostas ?? []) {
    aceitas.add(r.uci);
    if (r.linha[0] !== r.uci) falha(id, `a linha da resposta ${r.uci} deve começar pela própria resposta`);
    const sans = validarLinha(ex.fen, r.linha, id, `resposta ${r.uci}`);
    if (verbose && sans) console.log(`${id} ✓ ${sans.join(' ')}`);
    if (!r.explicacao) falha(id, `resposta ${r.uci} sem explicação`);
  }
  for (const [uci, c] of Object.entries(ex.comentarios ?? {})) {
    if (aceitas.has(uci)) falha(id, `${uci} é resposta aceita e comentário ao mesmo tempo`);
    if (!['erro-tatico', 'fora-do-objetivo'].includes(c.tipo)) falha(id, `tipo de comentário inválido: ${c.tipo}`);
    if (c.linha[0] !== uci) falha(id, `a linha do comentário ${uci} deve começar pelo próprio lance`);
    const sans = validarLinha(ex.fen, c.linha, id, `comentário ${uci}`);
    if (verbose && sans) console.log(`${id} ✗ ${sans.join(' ')}`);
  }
  if ((ex.dicas ?? []).length < 2) avisos.push(`[${id}] menos de duas dicas`);
}

// ---------- táticas ----------
for (const t of taticas) {
  const id = t.id;
  if (ids.has(id)) falha(id, 'ID duplicado');
  ids.add(id);
  if (aberturaDaVariante[t.variante] !== t.abertura) falha(id, `variante ${t.variante} não pertence a ${t.abertura}`);
  const jogo = jogoDoPgn(t.pgn, id);
  if (!jogo) continue;
  if (semRelogios(jogo.fen()) !== semRelogios(t.fen)) falha(id, 'o histórico da partida não termina no FEN exibido');
  if (new Chess(t.fen).turn() !== t.ladoAMover) falha(id, 'lado a mover não bate com o FEN');
  const hist = jogo.history();
  const primeiro = hist[0];
  const brancas = hist.filter((_, i) => i % 2 === 0);
  const pretas = hist.filter((_, i) => i % 2 === 1);
  const ok =
    (t.abertura === 'gambito-da-dama' && /^(d4|Nf3)$/.test(primeiro) && hist.includes('c4')) ||
    (t.abertura === 'caro-kann' && primeiro === 'e4' && hist[1] === 'c6') ||
    // Eslava/Semi-Eslava por qualquer ordem de lances: d4 e c4 contra ...d5 e ...c6 nos primeiros lances
    (t.abertura === 'eslava-pretas' && brancas.slice(0, 4).includes('d4') && brancas.slice(0, 4).includes('c4') &&
      pretas.slice(0, 4).includes('d5') && pretas.slice(0, 4).includes('c6')) ||
    // London contra o fianqueto do rei: d4 e Bf4 contra ...Nf6 e ...g6 nos primeiros lances
    (t.abertura === 'london-kid' && primeiro === 'd4' && brancas.slice(0, 4).includes('Bf4') &&
      pretas.slice(0, 3).includes('Nf6') && pretas.slice(0, 3).includes('g6'));
  if (!ok) falha(id, 'o histórico da partida não confirma a abertura declarada');
  if (t.solucao.length % 2 === 0) falha(id, 'a solução deve terminar com um lance do aluno (número ímpar de lances)');
  const sans = validarLinha(t.fen, t.solucao, id, 'solução');
  if (verbose && sans) console.log(`${id} ${sans.join(' ')}`);
  if (!t.fonte?.puzzleUrl && !t.fonte?.partidaUrl) falha(id, 'tática sem link da fonte');
}

// ---------- metas ----------
const resumo = [];
for (const v of variantes) {
  const n = decisoes.filter((d) => d.variante === v.id).length;
  resumo.push(`${v.nome}: ${n} decisões`);
  if (n < 2) falha(v.id, `apenas ${n} decisões (meta: 2)`);
}
for (const ab of ABERTURAS) {
  const n = taticas.filter((t) => t.abertura === ab).length;
  resumo.push(`Táticas ${ab}: ${n}`);
  if (n < 6) falha(ab, `apenas ${n} táticas (meta: 6)`);
}

// ---------- comparações ----------
for (const c of comparacoes) {
  if (!ABERTURAS.includes(c.abertura)) falha(c.id, `abertura desconhecida: ${c.abertura}`);
  if (c.lados.length !== 2) falha(c.id, 'uma comparação precisa de exatamente dois lados');
  for (const l of c.lados) {
    jogoDoPgn(l.pgn, `${c.id}/${l.nome}`);
    for (const vid of l.variantes) if (!idsVar.has(vid)) falha(c.id, `variante inexistente: ${vid}`);
  }
  for (const q of c.quiz) if (![0, 1].includes(q.resposta)) falha(c.id, `resposta inválida no quiz: ${q.situacao}`);
}

// ---------- minhas partidas ----------
const idsMinhas = new Set([...minhas.decisoes, ...minhas.taticas].map((e) => e.id));
for (const e of [...minhas.decisoes, ...minhas.taticas]) {
  if (e.fonte?.tipo !== 'minha-partida') falha(e.id, 'exercício de minhas-partidas sem fonte do tipo minha-partida');
  if (!e.fonte?.partidaUrl) falha(e.id, 'exercício de minhas-partidas sem link da partida');
}
for (const a of minhas.achados) {
  if (!ABERTURAS.includes(a.abertura)) falha(a.titulo, `abertura desconhecida: ${a.abertura}`);
  for (const x of a.exercicios) if (!idsMinhas.has(x)) falha(a.titulo, `exercício inexistente: ${x}`);
}
resumo.push(`Minhas partidas: ${minhas.decisoes.length} decisões e ${minhas.taticas.length} táticas`);

console.log(resumo.join('\n'));
if (avisos.length) console.log('\nAvisos:\n' + avisos.join('\n'));
if (erros.length) {
  console.error('\nErros:\n' + erros.join('\n'));
  process.exit(1);
}
console.log(`\nOK — ${decisoes.length} decisões e ${taticas.length} táticas válidas.`);
