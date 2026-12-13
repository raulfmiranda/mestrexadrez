import { useSyncExternalStore } from 'react';
import type { Resultado } from './tipos';

const CHAVE = 'mestrexadrez:progresso:v1';

export interface RegistroExercicio {
  tentativas: number; // sessões concluídas
  primeira: number; // acertos de primeira (sem erro e sem dica)
  ajuda: number; // acertos depois de erro ou dica
  revelado: number; // solução revelada
  revisado: number; // conclusões feitas na área de Revisão
  ultimo?: Resultado;
  primeiroResultado?: Resultado;
  visto?: number; // timestamp
}

export interface Progresso {
  versao: 1;
  exercicios: Record<string, RegistroExercicio>;
  /** Melhor nota (1 a 3 estrelas) no modo Memorizar, por variante. */
  linhas?: Record<string, number>;
}

const vazio = (): Progresso => ({ versao: 1, exercicios: {} });

function carregar(): Progresso {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (!bruto) return vazio();
    const p = JSON.parse(bruto) as Progresso;
    return p && p.versao === 1 && p.exercicios ? p : vazio();
  } catch {
    return vazio();
  }
}

let estado: Progresso = carregar();
const ouvintes = new Set<() => void>();

function salvar(novo: Progresso) {
  estado = novo;
  try {
    localStorage.setItem(CHAVE, JSON.stringify(novo));
  } catch {
    /* armazenamento indisponível: mantém em memória */
  }
  ouvintes.forEach((f) => f());
}

window.addEventListener('storage', (e) => {
  if (e.key === CHAVE) {
    estado = carregar();
    ouvintes.forEach((f) => f());
  }
});

export function registrarResultado(id: string, resultado: Resultado, emRevisao: boolean) {
  const atual: RegistroExercicio = estado.exercicios[id] ?? { tentativas: 0, primeira: 0, ajuda: 0, revelado: 0, revisado: 0 };
  const novo: RegistroExercicio = {
    ...atual,
    tentativas: atual.tentativas + 1,
    [resultado]: atual[resultado] + 1,
    revisado: atual.revisado + (emRevisao ? 1 : 0),
    ultimo: resultado,
    primeiroResultado: atual.primeiroResultado ?? resultado,
    visto: Date.now(),
  };
  salvar({ ...estado, exercicios: { ...estado.exercicios, [id]: novo } });
}

export function registrarLinha(varianteId: string, estrelas: number) {
  const atual = estado.linhas?.[varianteId] ?? 0;
  if (estrelas <= atual) return;
  salvar({ ...estado, linhas: { ...estado.linhas, [varianteId]: estrelas } });
}

/**
 * Apaga todo o progresso guardado neste aparelho: remove do localStorage todas as
 * chaves do app (prefixo "mestrexadrez:"), inclusive versões antigas, e zera o estado em memória.
 */
export function apagarTodoProgresso() {
  try {
    const chaves: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('mestrexadrez:')) chaves.push(k);
    }
    chaves.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* armazenamento indisponível: só zera em memória */
  }
  estado = vazio();
  ouvintes.forEach((f) => f());
}

/** Texto JSON com todo o progresso, para guardar como cópia de segurança. */
export function exportarProgresso(): string {
  return JSON.stringify(estado, null, 2);
}

/** Substitui o progresso pelo de uma cópia de segurança. Lança erro se o arquivo não for válido. */
export function importarProgresso(texto: string) {
  const p = JSON.parse(texto) as Progresso;
  if (!p || p.versao !== 1 || typeof p.exercicios !== 'object' || p.exercicios === null) {
    throw new Error('Arquivo não é uma cópia de progresso do Mestre Xadrez.');
  }
  salvar({ versao: 1, exercicios: p.exercicios, linhas: p.linhas ?? {} });
}

export function useProgresso(): Progresso {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    () => estado,
  );
}

/** Exercícios que precisam de revisão: o último resultado não foi um acerto de primeira. */
export function precisaRevisar(r?: RegistroExercicio): boolean {
  return !!r && r.ultimo !== 'primeira';
}
