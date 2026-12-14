import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { Chessboard } from 'react-chessboard';
import { Chess, type Square } from 'chess.js';
import { ehPromocao, interpretarLanceDigitado } from '../lib/xadrez';

export interface LanceProposto {
  from: string;
  to: string;
  promotion?: string;
}

interface Props {
  id: string;
  fen: string;
  orientacao: 'white' | 'black';
  interativo: boolean;
  ultimoLance?: [string, string];
  destaqueErro?: string;
  /** Casas destacadas como dica (ex.: a peça que deve ser movida). */
  destaqueDica?: string[];
  onLance?: (l: LanceProposto) => void;
  rotulo: string;
}

const PROMOCOES: { p: string; nome: string; simbolo: string }[] = [
  { p: 'q', nome: 'Dama', simbolo: '♛' },
  { p: 'r', nome: 'Torre', simbolo: '♜' },
  { p: 'b', nome: 'Bispo', simbolo: '♝' },
  { p: 'n', nome: 'Cavalo', simbolo: '♞' },
];

export function Tabuleiro({ id, fen, orientacao, interativo, ultimoLance, destaqueErro, destaqueDica, onLance, rotulo }: Props) {
  const [selecionada, setSelecionada] = useState<Square | null>(null);
  const [promocao, setPromocao] = useState<{ from: string; to: string } | null>(null);
  const [texto, setTexto] = useState('');
  const [aviso, setAviso] = useState('');
  const [digitar, setDigitar] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const [largura, setLargura] = useState(480);

  useEffect(() => {
    setSelecionada(null);
    setPromocao(null);
    setAviso('');
  }, [fen]);

  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setLargura(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const jogo = useMemo(() => new Chess(fen), [fen]);

  const destinos = useMemo(() => {
    if (!selecionada) return [] as Square[];
    return jogo.moves({ square: selecionada, verbose: true }).map((m) => m.to as Square);
  }, [jogo, selecionada]);

  function tentar(from: string, to: string): boolean {
    if (!interativo || !onLance) return false;
    const legal = jogo.moves({ square: from as Square, verbose: true }).some((m) => m.to === to);
    if (!legal) {
      // lance ilegal: não conta como tentativa, só avisa
      setAviso('Lance ilegal — tente outro. (Não conta como tentativa.)');
      return false;
    }
    setAviso('');
    if (ehPromocao(fen, from as Square, to as Square)) {
      setPromocao({ from, to });
      return false;
    }
    onLance({ from, to });
    return true;
  }

  function aoClicar(casa: Square) {
    if (!interativo) return;
    if (selecionada && casa !== selecionada) {
      const peca = jogo.get(casa);
      if (peca && peca.color === jogo.turn()) {
        setSelecionada(casa);
        return;
      }
      tentar(selecionada, casa);
      setSelecionada(null);
      return;
    }
    if (selecionada === casa) {
      setSelecionada(null);
      return;
    }
    const peca = jogo.get(casa);
    if (peca && peca.color === jogo.turn()) setSelecionada(casa);
  }

  function aoDigitar(e: FormEvent) {
    e.preventDefault();
    if (!interativo || !onLance) return;
    const m = interpretarLanceDigitado(fen, texto);
    if (!m) {
      setAviso(`“${texto}” não é um lance legal nesta posição. (Não conta como tentativa.)`);
      return;
    }
    setTexto('');
    setAviso('');
    onLance({ from: m.from, to: m.to, promotion: m.promotion });
  }

  const estilos: Record<string, CSSProperties> = {};
  if (ultimoLance) {
    for (const c of ultimoLance) estilos[c] = { background: 'rgba(255, 95, 210, 0.55)' };
  }
  if (destaqueErro) estilos[destaqueErro] = { boxShadow: 'inset 0 0 0 4px #ff6b5a' };
  for (const c of destaqueDica ?? []) estilos[c] = { ...estilos[c], boxShadow: 'inset 0 0 0 5px #ffd666' };
  if (selecionada) estilos[selecionada] = { ...estilos[selecionada], background: 'rgba(255, 214, 102, 0.75)' };
  for (const d of destinos) {
    const ocupada = !!jogo.get(d);
    estilos[d] = {
      ...estilos[d],
      background: ocupada
        ? 'radial-gradient(circle, transparent 58%, rgba(20,12,60,0.45) 60%)'
        : 'radial-gradient(circle, rgba(20,12,60,0.45) 22%, transparent 24%)',
      cursor: 'pointer',
    };
  }

  return (
    <div className="tabuleiro">
      <div ref={caixa} className="tabuleiro-caixa" role="img" aria-label={rotulo}>
        <Chessboard
          id={id}
          position={fen}
          boardWidth={largura}
          boardOrientation={orientacao}
          arePiecesDraggable={interativo}
          isDraggablePiece={({ piece }) => interativo && piece[0] === jogo.turn()}
          onPieceDrop={(de, para) => tentar(de, para)}
          onSquareClick={aoClicar}
          onPromotionCheck={() => false}
          customSquareStyles={estilos}
          customDarkSquareStyle={{ backgroundColor: '#4b36c9' }}
          customLightSquareStyle={{ backgroundColor: '#cfc8f5' }}
          customBoardStyle={{ borderRadius: '10px', boxShadow: '0 18px 50px rgba(10, 4, 40, 0.45)' }}
          customNotationStyle={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 600 }}
          animationDuration={180}
        />
        {promocao && (
          <div className="promocao" role="dialog" aria-label="Escolha a peça da promoção">
            <p>Promover para:</p>
            <div className="promocao-opcoes">
              {PROMOCOES.map((o) => (
                <button
                  key={o.p}
                  type="button"
                  autoFocus={o.p === 'q'}
                  onClick={() => {
                    const p = promocao;
                    setPromocao(null);
                    onLance?.({ ...p, promotion: o.p });
                  }}
                >
                  <span aria-hidden="true">{o.simbolo}</span> {o.nome}
                </button>
              ))}
              <button type="button" className="secundario" onClick={() => setPromocao(null)}>
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>
      {interativo && (
        <button type="button" className="link pequeno abrir-digitar" aria-expanded={digitar} onClick={() => setDigitar((d) => !d)}>
          ⌨ {digitar ? 'Fechar campo de lance' : 'Digitar o lance'}
        </button>
      )}
      {interativo && (
        <form className={`lance-digitado ${digitar ? 'aberto' : ''}`} onSubmit={aoDigitar}>
          <label htmlFor={`${id}-lance`}>Ou digite o lance</label>
          <input
            id={`${id}-lance`}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="ex.: Nf3, Cf3 ou g1f3"
            autoComplete="off"
            spellCheck={false}
          />
          <button type="submit">Jogar</button>
        </form>
      )}
      <p className={`aviso-ilegal ${aviso ? '' : 'sem-aviso'}`} role="status" aria-live="polite">
        {aviso}
      </p>
    </div>
  );
}
