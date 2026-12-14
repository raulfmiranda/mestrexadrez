import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Variante } from '../lib/tipos';
import { Tabuleiro, type LanceProposto } from './Tabuleiro';
import { moverUci, moveParaUci } from '../lib/xadrez';
import { registrarLinha, useProgresso } from '../lib/progresso';
import { useLimiteTabuleiro } from '../lib/layout';

interface Lance {
  uci: string;
  san: string;
  from: string;
  to: string;
  fen: string; // posição depois do lance
}

/** Estrelas pela quantidade de erros na linha inteira. */
export const estrelasPorErros = (erros: number) => (erros === 0 ? 3 : erros <= 2 ? 2 : 1);

export function Estrelas({ n, total = 3 }: { n: number; total?: number }) {
  return (
    <span className="estrelas" aria-label={`${n} de ${total} estrelas`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} aria-hidden="true" className={i < n ? 'cheia' : 'vazia'}>
          ★
        </span>
      ))}
    </span>
  );
}

const ATRASO_ADVERSARIO = 650;

/**
 * Modo Memorizar: o aluno joga os lances do seu lado na sequência da variante;
 * os lances do adversário são jogados automaticamente. Cada lance mostra o seu "porquê".
 */
export function Memorizar({ v }: { v: Variante }) {
  const lances = useMemo<Lance[]>(() => {
    const j = new Chess();
    j.loadPgn(v.pgn);
    const hist = j.history({ verbose: true });
    const r = new Chess();
    return hist.map((m) => {
      r.move(m.san);
      return { uci: moveParaUci(m), san: m.san, from: m.from, to: m.to, fen: r.fen() };
    });
  }, [v.pgn]);
  const corAluno = v.lado === 'brancas' ? 'w' : 'b';
  const inicial = new Chess().fen();
  const prog = useProgresso();
  const recorde = prog.linhas?.[v.id] ?? 0;

  const [idx, setIdx] = useState(0); // meio-lances já jogados
  const [erros, setErros] = useState(0);
  const [errosNoLance, setErrosNoLance] = useState(0);
  const [sequencia, setSequencia] = useState(0); // acertos seguidos
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);
  const [rodada, setRodada] = useState(0);
  const registrado = useRef(false);
  const caixaTabuleiro = useRef<HTMLDivElement>(null);
  useLimiteTabuleiro(caixaTabuleiro, 70);

  const fim = idx >= lances.length;
  const fen = idx === 0 ? inicial : lances[idx - 1].fen;
  const vez = new Chess(fen).turn();
  const vezDoAluno = !fim && vez === corAluno;
  const esperado = lances[idx];

  // o adversário joga sozinho
  useEffect(() => {
    if (fim || vezDoAluno) return;
    const t = window.setTimeout(() => setIdx((i) => i + 1), idx === 0 ? 400 : ATRASO_ADVERSARIO);
    return () => window.clearTimeout(t);
  }, [idx, fim, vezDoAluno, rodada]);

  useEffect(() => {
    if (fim && !registrado.current) {
      registrado.current = true;
      registrarLinha(v.id, estrelasPorErros(erros));
    }
  }, [fim, erros, v.id]);

  function aoLance(l: LanceProposto) {
    if (!vezDoAluno || !esperado) return;
    const j = new Chess(fen);
    const m = moverUci(j, l.from + l.to + (l.promotion ?? ''));
    if (!m) return;
    if (moveParaUci(m) === esperado.uci) {
      setIdx(idx + 1);
      setErrosNoLance(0);
      setSequencia((s) => s + 1);
      setAviso({ tipo: 'ok', texto: `${esperado.san} ✓` });
      return;
    }
    setErros((e) => e + 1);
    setErrosNoLance((e) => e + 1);
    setSequencia(0);
    setAviso({
      tipo: 'erro',
      texto:
        errosNoLance === 0
          ? `${m.san} é legal, mas não é o lance da linha. Dica: mexa a peça destacada.`
          : `A linha continua com ${esperado.san}. Jogue esse lance para seguir.`,
    });
  }

  function recomecar() {
    registrado.current = false;
    setIdx(0);
    setErros(0);
    setErrosNoLance(0);
    setSequencia(0);
    setAviso(null);
    setRodada((r) => r + 1);
  }

  const dica = vezDoAluno && esperado && errosNoLance > 0 ? (errosNoLance === 1 ? [esperado.from] : [esperado.from, esperado.to]) : undefined;
  const ultimo = idx > 0 ? ([lances[idx - 1].from, lances[idx - 1].to] as [string, string]) : undefined;
  const estrelas = estrelasPorErros(erros);
  const numero = (i: number) => `${Math.floor(i / 2) + 1}.${i % 2 === 1 ? '..' : ''}`;

  return (
    <section className="memorizar treino" aria-label={`Memorizar ${v.nome}`}>
      <div className="treino-tabuleiro" ref={caixaTabuleiro}>
        <Tabuleiro
          id={`mem-${v.id}-${rodada}`}
          fen={fen}
          orientacao={corAluno === 'w' ? 'white' : 'black'}
          interativo={vezDoAluno}
          ultimoLance={ultimo}
          destaqueDica={dica}
          onLance={aoLance}
          rotulo={`Tabuleiro do modo Memorizar, lance ${idx} de ${lances.length}`}
        />
      </div>
      <div className="treino-cabecalho">
        <div className="treino-meta">
          <span className="etiqueta">Memorizar</span>
          <span className="etiqueta">
            Lance {Math.min(idx + 1, lances.length)} de {lances.length}
          </span>
          {recorde > 0 && (
            <span className="etiqueta">
              Recorde <Estrelas n={recorde} />
            </span>
          )}
        </div>
        <div className="progresso-linha" role="progressbar" aria-valuemin={0} aria-valuemax={lances.length} aria-valuenow={idx} aria-label="Progresso na linha">
          <span style={{ width: `${(idx / lances.length) * 100}%` }} />
        </div>
        <p className="vez">
          {fim ? (
            'Linha completa!'
          ) : vezDoAluno ? (
            <>
              <span className={`bolinha ${corAluno}`} aria-hidden="true" /> Sua vez: qual é o próximo lance da linha?
            </>
          ) : (
            'O adversário está jogando…'
          )}
        </p>
      </div>
      <div className="treino-painel">
        {aviso && !fim && (
          <p className={`mem-aviso mem-${aviso.tipo}`} role="status" aria-live="polite">
            {aviso.texto}
            {aviso.tipo === 'ok' && sequencia >= 3 && <span className="sequencia"> 🔥 {sequencia} seguidos</span>}
          </p>
        )}
        {fim && (
          <div className="mem-fim" role="status">
            <Estrelas n={estrelas} />
            <p className="feedback-titulo">
              {erros === 0 ? 'Perfeito! Linha dominada.' : erros <= 2 ? 'Muito bem — quase sem erros.' : 'Linha completa. Repita para fixar.'}
            </p>
            <p>
              {erros === 0 ? 'Nenhum erro.' : `${erros} ${erros === 1 ? 'erro' : 'erros'}.`} 3 estrelas = nenhum erro; 2 = até dois erros.
            </p>
            <div className="acoes">
              <button type="button" className="primario" onClick={recomecar}>
                Jogar de novo
              </button>
            </div>
          </div>
        )}
        {idx > 0 && (
          <div className="explicacao">
            <h3>Por que cada lance</h3>
            <ol className="porques" reversed>
              {lances
                .slice(0, idx)
                .map((l, i) => ({ l, i }))
                .reverse()
                .map(({ l, i }) => (
                  <li key={i} className={i === idx - 1 ? 'atual' : ''}>
                    <strong>
                      {numero(i)} {l.san}
                    </strong>{' '}
                    {v.porques[i]}
                  </li>
                ))}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}
