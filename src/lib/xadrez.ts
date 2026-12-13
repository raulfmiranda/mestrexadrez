import { Chess, type Move, type Square } from 'chess.js';

export function moverUci(jogo: Chess, uci: string): Move | null {
  try {
    return jogo.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  } catch {
    return null;
  }
}

export function moveParaUci(m: Move): string {
  return m.from + m.to + (m.promotion ?? '');
}

/** Converte uma sequência UCI em SAN a partir de um FEN (para exibição). */
export function linhaEmSan(fen: string, linha: string[]): string[] {
  const jogo = new Chess(fen);
  const out: string[] = [];
  for (const uci of linha) {
    const m = moverUci(jogo, uci);
    if (!m) break;
    out.push(m.san);
  }
  return out;
}

/** Formata SAN com numeração a partir do número do lance e da cor do FEN. */
export function formatarLinha(fen: string, sans: string[]): string {
  const partes = fen.split(' ');
  let numero = Number(partes[5]) || 1;
  let vez = partes[1];
  const out: string[] = [];
  sans.forEach((san, i) => {
    if (vez === 'w') out.push(`${numero}.`);
    else if (i === 0) out.push(`${numero}...`);
    out.push(san);
    if (vez === 'b') numero++;
    vez = vez === 'w' ? 'b' : 'w';
  });
  return out.join(' ');
}

/** Posições após cada lance de uma linha (índice 0 = posição inicial). */
export function posicoesDaLinha(fen: string, linha: string[]): { fen: string; ultimo?: [string, string] }[] {
  const jogo = new Chess(fen);
  const out: { fen: string; ultimo?: [string, string] }[] = [{ fen }];
  for (const uci of linha) {
    const m = moverUci(jogo, uci);
    if (!m) break;
    out.push({ fen: jogo.fen(), ultimo: [m.from, m.to] });
  }
  return out;
}

/** FEN depois de cada lance de um PGN, para reproduzir partidas e exemplos. */
export function posicoesDoPgn(pgn: string): { fen: string; san?: string; ultimo?: [string, string] }[] {
  const jogo = new Chess();
  jogo.loadPgn(pgn);
  const lances = jogo.history({ verbose: true });
  const rep = new Chess();
  const out: { fen: string; san?: string; ultimo?: [string, string] }[] = [{ fen: rep.fen() }];
  for (const m of lances) {
    rep.move(m.san);
    out.push({ fen: rep.fen(), san: m.san, ultimo: [m.from, m.to] });
  }
  return out;
}

/** Interpreta um lance digitado (SAN como "Nf3"/"Cf3" ou UCI como "g1f3"). */
export function interpretarLanceDigitado(fen: string, texto: string): Move | null {
  const t = texto.trim().replace(/0/g, 'O');
  if (!t) return null;
  const jogo = new Chess(fen);
  if (/^[a-h][1-8][a-h][1-8][qrbnQRBN]?$/.test(t)) {
    return moverUci(jogo, t.toLowerCase());
  }
  // aceita a notação portuguesa: R=rei, D=dama, T=torre, B=bispo, C=cavalo
  const pt: Record<string, string> = { R: 'K', D: 'Q', T: 'R', B: 'B', C: 'N' };
  const candidatos = [t, t.replace(/^[RDTBC]/, (c) => pt[c]).replace(/=([DTBC])/, (_, c) => '=' + pt[c])];
  for (const c of candidatos) {
    try {
      const m = new Chess(fen).move(c);
      if (m) return m;
    } catch {
      /* tenta o próximo */
    }
  }
  return null;
}

export function ehPromocao(fen: string, de: Square, para: Square): boolean {
  const jogo = new Chess(fen);
  const peca = jogo.get(de);
  if (!peca || peca.type !== 'p') return false;
  return jogo.moves({ square: de, verbose: true }).some((m) => m.to === para && !!m.promotion);
}

export function nomeCor(c: 'w' | 'b'): string {
  return c === 'w' ? 'Brancas' : 'Pretas';
}
