import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Exercicio, Resultado } from '../lib/tipos';
import { Tabuleiro, type LanceProposto } from './Tabuleiro';
import { formatarLinha, linhaEmSan, moverUci, moveParaUci, nomeCor, posicoesDaLinha, posicoesDoPgn } from '../lib/xadrez';
import { ABERTURAS, nomeVariante } from '../lib/dados';
import { registrarResultado } from '../lib/progresso';
import { mostrarNoCelular, useLimiteTabuleiro } from '../lib/layout';

type Fase = 'jogando' | 'errou' | 'acertou' | 'revelado';

type TipoFeedback = 'correto' | 'alternativa' | 'erro-tatico' | 'fora-do-objetivo' | 'sem-comentario' | 'parcial' | 'fora-da-solucao';

interface Feedback {
  tipo: TipoFeedback;
  titulo: string;
  texto: string;
  permite?: string;
  linha?: { fen: string; uci: string[]; rotulo: string };
}

interface Replay {
  titulo: string;
  posicoes: { fen: string; san?: string; ultimo?: [string, string] }[];
  idx: number;
}

const ICONES: Record<TipoFeedback, string> = {
  correto: '✓',
  alternativa: '✓',
  parcial: '→',
  'erro-tatico': '✗',
  'fora-do-objetivo': '≈',
  'sem-comentario': '?',
  'fora-da-solucao': '✗',
};

const ROTULOS: Record<TipoFeedback, string> = {
  correto: 'Resposta esperada',
  alternativa: 'Alternativa igualmente válida',
  parcial: 'Correto — continue',
  'erro-tatico': 'Erro tático',
  'fora-do-objetivo': 'Jogável, mas não cumpre o objetivo',
  'sem-comentario': 'Lance sem comentário específico',
  'fora-da-solucao': 'Fora da solução cadastrada',
};

interface Props {
  exercicio: Exercicio;
  modoMisto?: boolean;
  emRevisao?: boolean;
  contador?: string;
  onProximo?: () => void;
  onAnterior?: () => void;
  rotuloProximo?: string;
}

export function Treinador(props: Props) {
  // remonta o estado ao trocar de exercício
  return <TreinadorInterno key={props.exercicio.id} {...props} />;
}

function TreinadorInterno({ exercicio: ex, modoMisto, emRevisao, contador, onProximo, onAnterior, rotuloProximo = 'Próximo →' }: Props) {
  const [fen, setFen] = useState(ex.fen);
  const [passo, setPasso] = useState(0);
  const [fase, setFase] = useState<Fase>('jogando');
  const [ultimo, setUltimo] = useState<[string, string] | undefined>(ultimoDoPgn(ex.pgn));
  const [usouAjuda, setUsouAjuda] = useState(false);
  const [dicas, setDicas] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [replay, setReplay] = useState<Replay | null>(null);
  const [aguardandoResposta, setAguardandoResposta] = useState(false);
  const registrado = useRef(false);
  const timer = useRef<number>();
  const caixaTabuleiro = useRef<HTMLDivElement>(null);
  const painel = useRef<HTMLDivElement>(null);
  useLimiteTabuleiro(caixaTabuleiro);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // no celular o painel fica abaixo do tabuleiro: rola só o necessário para o retorno aparecer
  useEffect(() => {
    if (fase === 'jogando' && !dicas) return;
    mostrarNoCelular(painel.current);
  }, [fase, dicas]);

  const fenPasso = useMemo(() => {
    if (ex.tipo !== 'tatica') return ex.fen;
    const j = new Chess(ex.fen);
    ex.solucao.slice(0, passo).forEach((u) => moverUci(j, u));
    return j.fen();
  }, [ex, passo]);

  const concluido = fase === 'acertou' || fase === 'revelado';
  const varianteVisivel = !modoMisto || concluido;
  const orientacao = ex.ladoAMover === 'w' ? 'white' : 'black';

  function registrar(r: Resultado) {
    if (registrado.current) return;
    registrado.current = true;
    registrarResultado(ex.id, r, !!emRevisao);
  }

  function aoLance(l: LanceProposto) {
    if (fase !== 'jogando' || aguardandoResposta) return;
    const jogo = new Chess(fen);
    const m = moverUci(jogo, l.from + l.to + (l.promotion ?? ''));
    if (!m) return; // ilegal: o tabuleiro já avisou, não conta tentativa
    const uci = moveParaUci(m);
    setReplay(null);
    setFen(jogo.fen());
    setUltimo([m.from, m.to]);

    if (ex.tipo === 'decisao') {
      const resposta = ex.respostas.find((r) => r.uci === uci);
      const principal = ex.respostas.find((r) => r.tipo === 'principal') ?? ex.respostas[0];
      if (resposta) {
        setFase('acertou');
        registrar(usouAjuda ? 'ajuda' : 'primeira');
        setFeedback({
          tipo: resposta.tipo === 'principal' ? 'correto' : 'alternativa',
          titulo: `${m.san} — ${resposta.tipo === 'principal' ? 'cumpre o objetivo' : 'também cumpre o objetivo'}`,
          texto: resposta.explicacao,
          permite: resposta.permite,
          linha: { fen: ex.fen, uci: resposta.linha, rotulo: 'Continuação comentada' },
        });
        return;
      }
      setUsouAjuda(true);
      setFase('errou');
      const c = ex.comentarios[uci];
      if (c) {
        setFeedback({
          tipo: c.tipo,
          titulo: `${m.san}`,
          texto: c.explicacao,
          permite: c.permite,
          linha: { fen: ex.fen, uci: c.linha, rotulo: `O que ${m.san} permite` },
        });
      } else {
        setFeedback({
          tipo: 'sem-comentario',
          titulo: `${m.san}`,
          texto: `Este lance é legal, mas não temos um comentário específico para ele — não vamos fingir que o avaliamos. Ele não é uma das respostas cadastradas para o objetivo do exercício. Se quiser, veja a linha comentada da resposta principal (isso revela a solução).`,
          linha: { fen: ex.fen, uci: principal.linha, rotulo: 'Linha comentada (revela a resposta)' },
        });
      }
      return;
    }

    // tática
    const esperado = ex.solucao[passo];
    const ultimoDoAluno = passo === ex.solucao.length - 1;
    const aceito = uci === esperado || (ultimoDoAluno && jogo.isCheckmate());
    if (!aceito) {
      setUsouAjuda(true);
      setFase('errou');
      setFeedback({
        tipo: 'fora-da-solucao',
        titulo: `${m.san}`,
        texto: jogo.isCheck()
          ? 'Este lance dá xeque, mas não é o da solução cadastrada. Não temos uma avaliação específica dele; volte à posição e procure algo mais forçante.'
          : 'Este lance não é o da solução cadastrada e não temos uma avaliação específica dele. Volte à posição e procure um lance mais forçante (xeques, capturas e ameaças).',
      });
      return;
    }
    if (ultimoDoAluno) {
      setFase('acertou');
      registrar(usouAjuda ? 'ajuda' : 'primeira');
      setFeedback({
        tipo: 'correto',
        titulo: `${m.san}${jogo.isCheckmate() ? ' — xeque-mate!' : ' — tática concluída'}`,
        texto: ex.explicacao,
        linha: { fen: ex.fen, uci: ex.solucao, rotulo: 'Solução completa' },
      });
      return;
    }
    // jogar a resposta adversária cadastrada automaticamente
    const resposta = ex.solucao[passo + 1];
    setAguardandoResposta(true);
    setFeedback({ tipo: 'parcial', titulo: `${m.san} — correto`, texto: 'O adversário vai responder…' });
    timer.current = window.setTimeout(() => {
      const j2 = new Chess(jogo.fen());
      const r = moverUci(j2, resposta)!;
      setFen(j2.fen());
      setUltimo([r.from, r.to]);
      setPasso(passo + 2);
      setAguardandoResposta(false);
      setFeedback({
        tipo: 'parcial',
        titulo: `${m.san} — correto`,
        texto: `O adversário respondeu ${r.san}. Encontre a continuação.`,
      });
    }, 650);
  }

  function tentarDeNovo() {
    setFen(fenPasso);
    setUltimo(passo === 0 ? ultimoDoPgn(ex.pgn) : ultimoDaSolucao(ex, passo));
    setFase('jogando');
    setFeedback(null);
    setReplay(null);
  }

  function pedirDica() {
    setUsouAjuda(true);
    setDicas((d) => Math.min(d + 1, ex.dicas.length));
  }

  function revelar() {
    registrar('revelado');
    setFase('revelado');
    window.clearTimeout(timer.current);
    setAguardandoResposta(false);
    if (ex.tipo === 'decisao') {
      const p = ex.respostas.find((r) => r.tipo === 'principal') ?? ex.respostas[0];
      const j = new Chess(ex.fen);
      const m = moverUci(j, p.uci)!;
      setFen(j.fen());
      setUltimo([m.from, m.to]);
      setFeedback({
        tipo: 'correto',
        titulo: `Solução: ${m.san}`,
        texto: p.explicacao,
        permite: p.permite,
        linha: { fen: ex.fen, uci: p.linha, rotulo: 'Continuação comentada' },
      });
    } else {
      const j = new Chess(ex.fen);
      let m = null;
      for (const u of ex.solucao) m = moverUci(j, u);
      setFen(j.fen());
      if (m) setUltimo([m.from, m.to]);
      setFeedback({
        tipo: 'correto',
        titulo: `Solução: ${formatarLinha(ex.fen, linhaEmSan(ex.fen, ex.solucao))}`,
        texto: ex.explicacao,
        linha: { fen: ex.fen, uci: ex.solucao, rotulo: 'Solução completa' },
      });
    }
  }

  function abrirReplayLinha(titulo: string, f: string, uci: string[], idx = 1) {
    const pos = posicoesDaLinha(f, uci);
    const sans = linhaEmSan(f, uci);
    setReplay({ titulo, posicoes: pos.map((p, i) => ({ ...p, san: i ? sans[i - 1] : undefined })), idx: Math.min(idx, pos.length - 1) });
  }

  function abrirReplayHistorico() {
    const pos = posicoesDoPgn(ex.pgn);
    setReplay({ titulo: 'Como a posição surgiu', posicoes: pos, idx: 0 });
  }

  const fenTabuleiro = replay ? replay.posicoes[replay.idx].fen : fen;
  const ultimoTabuleiro = replay ? replay.posicoes[replay.idx].ultimo : ultimo;
  const interativo = !replay && fase === 'jogando' && !aguardandoResposta;

  const etiquetaTipo = ex.tipo === 'decisao' ? 'Decisão' : 'Tática';

  return (
    <section className="treino" aria-labelledby={`titulo-${ex.id}`}>
      <div className="treino-tabuleiro" ref={caixaTabuleiro}>
        <Tabuleiro
          id={`tab-${ex.id}`}
          fen={fenTabuleiro}
          orientacao={orientacao}
          interativo={interativo}
          ultimoLance={ultimoTabuleiro}
          onLance={aoLance}
          rotulo={`Tabuleiro: ${nomeCor(new Chess(fenTabuleiro).turn())} a mover`}
        />
        {!replay && (
          <button type="button" className="link pequeno reproduzir-historico" onClick={abrirReplayHistorico}>
            ↺ Reproduzir os lances até aqui
          </button>
        )}
        {replay && (
          <div className="replay" aria-label={replay.titulo}>
            <div className="replay-topo">
              <strong>{replay.titulo}</strong>
              <button type="button" className="link" onClick={() => setReplay(null)}>
                Voltar à posição do treino
              </button>
            </div>
            <div className="replay-controles">
              <button type="button" onClick={() => setReplay({ ...replay, idx: 0 })} disabled={replay.idx === 0} aria-label="Início">
                ⏮
              </button>
              <button type="button" onClick={() => setReplay({ ...replay, idx: replay.idx - 1 })} disabled={replay.idx === 0} aria-label="Lance anterior">
                ◀
              </button>
              <button
                type="button"
                onClick={() => setReplay({ ...replay, idx: replay.idx + 1 })}
                disabled={replay.idx === replay.posicoes.length - 1}
                aria-label="Próximo lance"
              >
                ▶
              </button>
              <button
                type="button"
                onClick={() => setReplay({ ...replay, idx: replay.posicoes.length - 1 })}
                disabled={replay.idx === replay.posicoes.length - 1}
                aria-label="Fim"
              >
                ⏭
              </button>
            </div>
            <ol className="replay-lances">
              {replay.posicoes.slice(1).map((p, i) => (
                <li key={i}>
                  <button type="button" aria-current={replay.idx === i + 1} onClick={() => setReplay({ ...replay, idx: i + 1 })}>
                    {p.san}
                  </button>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>

      <div className="treino-cabecalho">
        <div className="treino-meta">
          <span className={`etiqueta etiqueta-${ex.tipo}`}>{etiquetaTipo}</span>
          <span className="etiqueta">{ABERTURAS[ex.abertura].curto}</span>
          <span className="etiqueta etiqueta-variante">{varianteVisivel ? nomeVariante(ex.variante) : 'Variante oculta'}</span>
          <span className="etiqueta" aria-label={`Dificuldade ${ex.dificuldade} de 3`}>
            {'●'.repeat(ex.dificuldade)}
            {'○'.repeat(3 - ex.dificuldade)}
          </span>
          {contador && <span className="contador">{contador}</span>}
        </div>

        <p className="vez">
          <span className={`bolinha ${ex.ladoAMover}`} aria-hidden="true" /> {nomeCor(ex.ladoAMover)} jogam
        </p>
        <h2 id={`titulo-${ex.id}`} className="pergunta">
          {ex.pergunta}
        </h2>
      </div>

      <div className="treino-painel" ref={painel}>

        {dicas > 0 && (
          <div className="dicas">
            <h3>Dicas</h3>
            <ol>
              {ex.dicas.slice(0, dicas).map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ol>
          </div>
        )}

        {feedback && <CaixaFeedback feedback={feedback} onVerLinha={(f, u, r) => abrirReplayLinha(r, f, u)} />}

        <div className="acoes" role="group" aria-label="Controles do treino">
          {fase === 'errou' && (
            <button type="button" className="primario" onClick={tentarDeNovo}>
              Tentar de novo
            </button>
          )}
          {!concluido && (
            <>
              <button type="button" onClick={pedirDica} disabled={dicas >= ex.dicas.length}>
                {dicas === 0 ? 'Pedir dica' : dicas >= ex.dicas.length ? 'Sem mais dicas' : 'Próxima dica'}
              </button>
              <button type="button" onClick={revelar}>
                Revelar solução
              </button>
            </>
          )}
          {concluido && emRevisao && (
            <button type="button" onClick={() => { setFen(ex.fen); setUltimo(ultimoDoPgn(ex.pgn)); setFase('jogando'); setPasso(0); setFeedback(null); setReplay(null); setDicas(0); setUsouAjuda(true); }}>
              Refazer (não altera o registro)
            </button>
          )}
          {onAnterior && (
            <button type="button" onClick={onAnterior}>
              ← Anterior
            </button>
          )}
          {onProximo && (
            <button type="button" className={concluido ? 'primario' : ''} onClick={onProximo}>
              {rotuloProximo}
            </button>
          )}
        </div>

        {concluido && <Explicacao ex={ex} onVerLinha={(f, u, r) => abrirReplayLinha(r, f, u)} />}
      </div>
    </section>
  );
}

function CaixaFeedback({ feedback, onVerLinha }: { feedback: Feedback; onVerLinha: (fen: string, uci: string[], rotulo: string) => void }) {
  const f = feedback;
  return (
    <div className={`feedback feedback-${f.tipo}`} role="status" aria-live="polite">
      <p className="feedback-rotulo">
        <span className="feedback-icone" aria-hidden="true">
          {ICONES[f.tipo]}
        </span>
        {ROTULOS[f.tipo]}
      </p>
      <p className="feedback-titulo">{f.titulo}</p>
      <p>{f.texto}</p>
      {f.permite && (
        <p>
          <strong>O que isso permite ao adversário:</strong> {f.permite}
        </p>
      )}
      {f.linha && (
        <div className="linha">
          <span className="linha-rotulo">{f.linha.rotulo}:</span>{' '}
          <span className="linha-san">{formatarLinha(f.linha.fen, linhaEmSan(f.linha.fen, f.linha.uci))}</span>{' '}
          <button type="button" className="link" onClick={() => onVerLinha(f.linha!.fen, f.linha!.uci, f.linha!.rotulo)}>
            Reproduzir no tabuleiro
          </button>
        </div>
      )}
    </div>
  );
}

function Explicacao({ ex, onVerLinha }: { ex: Exercicio; onVerLinha: (fen: string, uci: string[], rotulo: string) => void }) {
  return (
    <div className="explicacao">
      {ex.tipo === 'decisao' ? (
        <>
          <h3>Objetivo do exercício</h3>
          <p>{ex.objetivo}</p>
          <h3>Respostas aceitas</h3>
          <ul className="respostas">
            {ex.respostas.map((r) => (
              <li key={r.uci}>
                <strong>{linhaEmSan(ex.fen, [r.uci])[0]}</strong> <em>({r.tipo === 'principal' ? 'principal' : 'alternativa igualmente válida'})</em> — {r.explicacao}{' '}
                <button type="button" className="link" onClick={() => onVerLinha(ex.fen, r.linha, `Linha de ${linhaEmSan(ex.fen, [r.uci])[0]}`)}>
                  ver linha
                </button>
              </li>
            ))}
          </ul>
          {Object.keys(ex.comentarios).length > 0 && (
            <>
              <h3>Outros lances comentados</h3>
              <ul className="respostas">
                {Object.entries(ex.comentarios).map(([uci, c]) => (
                  <li key={uci}>
                    <strong>{linhaEmSan(ex.fen, [uci])[0]}</strong> <em>({ROTULOS[c.tipo].toLowerCase()})</em> — {c.explicacao}
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      ) : (
        <>
          <h3>Motivo tático: {ex.motivo}</h3>
          <p>{ex.explicacao}</p>
          <h3>Ligação com a abertura</h3>
          <p>{ex.ligacaoAbertura}</p>
          {ex.temasLichess && (
            <p className="pequeno">
              Temas no Lichess: {ex.temasLichess.join(', ')} · rating do puzzle {ex.ratingLichess}
            </p>
          )}
        </>
      )}
      <Fonte ex={ex} />
    </div>
  );
}

export function Fonte({ ex }: { ex: Exercicio }) {
  const f = ex.fonte;
  return (
    <p className="fonte">
      <strong>{f.tipo === 'original' ? 'Posição didática original' : f.tipo === 'minha-partida' ? 'Da sua partida' : 'Extraído de partida real'}.</strong> {f.descricao}{' '}
      {f.puzzleUrl && (
        <>
          <a href={f.puzzleUrl} target="_blank" rel="noreferrer">
            Puzzle no Lichess
          </a>
          {' · '}
        </>
      )}
      {f.partidaUrl && (
        <>
          <a href={f.partidaUrl} target="_blank" rel="noreferrer">
            Partida
          </a>
          {' · '}
        </>
      )}
      {f.licenca && <span>Licença: {f.licenca}</span>}
    </p>
  );
}

function ultimoDoPgn(pgn: string): [string, string] | undefined {
  const pos = posicoesDoPgn(pgn);
  return pos[pos.length - 1].ultimo;
}

function ultimoDaSolucao(ex: Exercicio, passo: number): [string, string] | undefined {
  if (ex.tipo !== 'tatica' || passo === 0) return undefined;
  const pos = posicoesDaLinha(ex.fen, ex.solucao.slice(0, passo));
  return pos[pos.length - 1].ultimo;
}
