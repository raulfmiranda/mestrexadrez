export type AberturaId = 'gambito-da-dama' | 'caro-kann';
export type Cor = 'w' | 'b';

export interface Variante {
  id: string;
  abertura: AberturaId;
  nome: string;
  lado: 'brancas' | 'pretas';
  pgn: string;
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
  tipo: 'original' | 'puzzle-de-partida';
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
  temasLichess: string[];
  ratingLichess: number;
}

export type Exercicio = Decisao | Tatica;

/** Como o exercício terminou numa tentativa completa. */
export type Resultado = 'primeira' | 'ajuda' | 'revelado';
