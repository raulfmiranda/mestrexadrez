import { useMemo, useState } from 'react';
import { Tabuleiro } from './Tabuleiro';
import { posicoesDoPgn } from '../lib/xadrez';

/** Tabuleiro somente leitura para reproduzir uma sequência de lances. */
export function ReprodutorPgn({ id, pgn, orientacao = 'white', titulo }: { id: string; pgn: string; orientacao?: 'white' | 'black'; titulo: string }) {
  const posicoes = useMemo(() => posicoesDoPgn(pgn), [pgn]);
  const [idx, setIdx] = useState(posicoes.length - 1);
  const atual = posicoes[idx];
  return (
    <div className="reprodutor">
      <Tabuleiro id={id} fen={atual.fen} orientacao={orientacao} interativo={false} ultimoLance={atual.ultimo} rotulo={`${titulo}, lance ${idx} de ${posicoes.length - 1}`} />
      <div className="replay-controles">
        <button type="button" onClick={() => setIdx(0)} disabled={idx === 0} aria-label="Início">
          ⏮
        </button>
        <button type="button" onClick={() => setIdx(idx - 1)} disabled={idx === 0} aria-label="Lance anterior">
          ◀
        </button>
        <button type="button" onClick={() => setIdx(idx + 1)} disabled={idx === posicoes.length - 1} aria-label="Próximo lance">
          ▶
        </button>
        <button type="button" onClick={() => setIdx(posicoes.length - 1)} disabled={idx === posicoes.length - 1} aria-label="Fim">
          ⏭
        </button>
      </div>
      <ol className="replay-lances">
        {posicoes.slice(1).map((p, i) => (
          <li key={i}>
            {i % 2 === 0 && <span className="num">{i / 2 + 1}.</span>}
            <button type="button" aria-current={idx === i + 1} onClick={() => setIdx(i + 1)}>
              {p.san}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
