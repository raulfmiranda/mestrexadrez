import variantesJson from '../data/variantes.json';
import decisoesJson from '../data/decisoes.json';
import taticasJson from '../data/taticas.json';
import type { AberturaId, Decisao, Exercicio, Tatica, Variante } from './tipos';

export const variantes = variantesJson as unknown as Variante[];
export const decisoes = (decisoesJson as unknown as Omit<Decisao, 'tipo'>[]).map((d) => ({ ...d, tipo: 'decisao' }) as Decisao);
export const taticas = (taticasJson as unknown as Omit<Tatica, 'tipo'>[]).map((t) => ({ ...t, tipo: 'tatica' }) as Tatica);
export const exercicios: Exercicio[] = [...decisoes, ...taticas];

export const ABERTURAS: Record<AberturaId, { nome: string; lado: string; curto: string }> = {
  'gambito-da-dama': { nome: 'Gambito da Dama', lado: 'Foco com as brancas', curto: 'GD' },
  'caro-kann': { nome: 'Defesa Caro-Kann', lado: 'Foco com as pretas', curto: 'CK' },
};

const NOMES_EXTRAS: Record<string, string> = { 'ck-outras': 'Caro-Kann — outras linhas' };

export function nomeVariante(id: string): string {
  return variantes.find((v) => v.id === id)?.nome ?? NOMES_EXTRAS[id] ?? id;
}

export function exercicioPorId(id: string): Exercicio | undefined {
  return exercicios.find((e) => e.id === id);
}
