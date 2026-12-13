import variantesJson from '../data/variantes.json';
import decisoesJson from '../data/decisoes.json';
import taticasJson from '../data/taticas.json';
import comparacoesJson from '../data/comparacoes.json';
import minhasJson from '../data/minhas-partidas.json';
import type { AberturaId, Comparacao, Decisao, Exercicio, MinhasPartidas, Tatica, Variante } from './tipos';

export const variantes = variantesJson as unknown as Variante[];
const minhas = minhasJson as unknown as MinhasPartidas & { decisoes: Omit<Decisao, 'tipo'>[]; taticas: Omit<Tatica, 'tipo'>[] };
export const decisoes = [...(decisoesJson as unknown as Omit<Decisao, 'tipo'>[]), ...minhas.decisoes].map(
  (d) => ({ ...d, tipo: 'decisao' }) as Decisao,
);
export const taticas = [...(taticasJson as unknown as Omit<Tatica, 'tipo'>[]), ...minhas.taticas].map((t) => ({ ...t, tipo: 'tatica' }) as Tatica);
/** Diagnóstico das partidas do usuário (Lichess e Chess.com) e os exercícios ligados a ele. */
export const minhasPartidas: MinhasPartidas = minhas;
export const daMinhaPartida = (e: Exercicio) => e.fonte.tipo === 'minha-partida';
export const exercicios: Exercicio[] = [...decisoes, ...taticas];
export const comparacoes = comparacoesJson as unknown as Comparacao[];

export const ABERTURAS: Record<AberturaId, { nome: string; lado: string; curto: string }> = {
  'gambito-da-dama': { nome: 'Gambito da Dama', lado: 'Foco com as brancas', curto: 'GD' },
  'caro-kann': { nome: 'Defesa Caro-Kann', lado: 'Foco com as pretas', curto: 'CK' },
  'eslava-pretas': { nome: 'Eslava e Semi-Eslava', lado: 'Foco com as pretas', curto: 'ES' },
  'london-kid': { nome: 'Sistema London × Índia do Rei', lado: 'Foco com as brancas', curto: 'LK' },
};

export const ABERTURA_IDS = Object.keys(ABERTURAS) as AberturaId[];

const NOMES_EXTRAS: Record<string, string> = {
  'ck-outras': 'Caro-Kann — outras linhas',
  'semi-outras': 'Semi-Eslava — outras linhas',
  'lk-outras': 'London × fianqueto — outras linhas',
  'ck-desvios': 'Caro-Kann — quando as brancas fogem da teoria no 2º lance',
  'gdr-pretas': 'Gambito da Dama Recusado — com as pretas (2...e6)',
  'gd-outras': 'Gambito da Dama — outras defesas (2...Nf6 e afins)',
  'esl-desvios': 'Eslava — desvios das brancas',
};

/** Variantes na ordem de exibição, incluindo os grupos "outras linhas" que só têm táticas. */
export function idsDeVariantes(): string[] {
  const ids = variantes.map((v) => v.id);
  for (const e of exercicios) if (!ids.includes(e.variante)) ids.push(e.variante);
  return ids;
}

export function nomeVariante(id: string): string {
  return variantes.find((v) => v.id === id)?.nome ?? NOMES_EXTRAS[id] ?? id;
}

export function exercicioPorId(id: string): Exercicio | undefined {
  return exercicios.find((e) => e.id === id);
}
