export type AberturaId = 'gambito-da-dama' | 'caro-kann' | 'eslava-pretas' | 'london-kid';
export type Cor = 'w' | 'b';

export interface Variante {
  id: string;
  abertura: AberturaId;
  nome: string;
  lado: 'brancas' | 'pretas';
  pgn: string;
  /** Uma explicação curta para cada meio-lance de `pgn`, usada no modo Memorizar. */
  porques: string[];
  resumo: string;
  ideiasBrancas: string[];
  ideiasPretas: string[];
  rupturas: string[];
  erroTipico: { texto: string; pgn: string };
  momento: string;
  exemplo: { pgn: string; nota: string };
}

export interface RespostaAceita {
  uci: string;
  tipo: 'principal' | 'alternativa';
  explicacao: string;
  permite: string;
  linha: string[];
}

export interface Comentario {
  tipo: 'erro-tatico' | 'fora-do-objetivo';
  explicacao: string;
  permite: string;
  linha: string[];
}

export interface Fonte {
  tipo: 'original' | 'puzzle-de-partida' | 'minha-partida';
  descricao: string;
  puzzleUrl?: string;
  partidaUrl?: string;
  licenca?: string;
}

interface Base {
  id: string;
  abertura: AberturaId;
  variante: string;
  dificuldade: number;
  pergunta: string;
  pgn: string;
  fen: string;
  ladoAMover: Cor;
  dicas: string[];
  fonte: Fonte;
}

export interface Decisao extends Base {
  tipo: 'decisao';
  objetivo: string;
  respostas: RespostaAceita[];
  comentarios: Record<string, Comentario>;
}

export interface Tatica extends Base {
  tipo: 'tatica';
  solucao: string[];
  motivo: string;
  explicacao: string;
  ligacaoAbertura: string;
  /** Só nos puzzles do Lichess; ausentes nas táticas tiradas das partidas do usuário. */
  temasLichess?: string[];
  ratingLichess?: number;
}

export type Exercicio = Decisao | Tatica;

/** Um padrão encontrado nas partidas do usuário, com os exercícios que o treinam. */
export interface Achado {
  abertura: AberturaId;
  titulo: string;
  /** Ex.: "29 partidas · 15 vitórias, 1 empate, 13 derrotas" */
  placar: string;
  texto: string;
  exercicios: string[];
}

export interface MinhasPartidas {
  descricao: string;
  analisadas: { plataforma: string; total: number; doRepertorio: number }[];
  achados: Achado[];
}

/** Como o exercício terminou numa tentativa completa. */
export type Resultado = 'primeira' | 'ajuda' | 'revelado';

/** Comparação entre duas linhas aparentadas (ex.: Eslava × Semi-Eslava). */
export interface Comparacao {
  id: string;
  abertura: AberturaId;
  titulo: string;
  intro: string;
  lados: { nome: string; variantes: string[]; pgn: string; lanceChave: string; resumo: string }[];
  criterios: { criterio: string; a: string; b: string }[];
  quando: { a: string[]; b: string[] };
  quiz: { situacao: string; resposta: 0 | 1; explicacao: string }[];
}
