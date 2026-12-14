import { useEffect, type RefObject } from 'react';

/** Até esta largura o treino fica em uma coluna (pergunta, tabuleiro, painel) — ver styles.css. */
const UMA_COLUNA = 900;

/**
 * Limita o tamanho do tabuleiro à altura da tela, para que ele caiba inteiro sem rolar a página:
 * usa o espaço que sobra entre o topo do tabuleiro (medido com a página no início) e o fim da tela.
 * `reserva` deixa espaço extra abaixo do tabuleiro no celular (ex.: para o aviso do Memorizar).
 * O valor vai para a variável CSS --limite-tabuleiro do elemento.
 */
export function useLimiteTabuleiro(ref: RefObject<HTMLElement>, reserva = 0) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const calcular = () => {
      const topo = el.getBoundingClientRect().top + window.scrollY;
      const celular = window.innerWidth <= UMA_COLUNA;
      const limite = Math.max(celular ? 240 : 320, window.innerHeight - topo - 10 - (celular ? reserva : 0));
      el.style.setProperty('--limite-tabuleiro', `${Math.floor(limite)}px`);
    };
    calcular();
    window.addEventListener('resize', calcular);
    return () => window.removeEventListener('resize', calcular);
  }, [ref, reserva]);
}

/**
 * Em uma coluna, rola o mínimo necessário para que o painel de retorno (dicas, feedback e botões)
 * apareça inteiro; se ele for maior que a tela, alinha o início dele perto do topo.
 */
export function mostrarNoCelular(painel: HTMLElement | null) {
  if (!painel || window.innerWidth > UMA_COLUNA) return;
  requestAnimationFrame(() => {
    const acoes = painel.querySelector('.acoes') ?? painel;
    const topo = painel.getBoundingClientRect().top;
    const base = acoes.getBoundingClientRect().bottom;
    const alto = window.innerHeight;
    if (base <= alto - 8) return;
    const desloc = Math.min(base - alto + 12, topo - 12);
    if (desloc > 0) window.scrollBy({ top: desloc, behavior: 'smooth' });
  });
}
