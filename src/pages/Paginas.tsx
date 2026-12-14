import { useMemo, useRef, useState, type ReactNode } from 'react';
import { posicoesDoPgn } from '../lib/xadrez';
import type { AberturaId, Comparacao, Exercicio } from '../lib/tipos';
import { ABERTURA_IDS, ABERTURAS, comparacoes, daMinhaPartida, decisoes, exercicios, idsDeVariantes, minhasPartidas, nomeVariante, taticas, variantes } from '../lib/dados';
import { href, navegar, type Rota } from '../lib/rotas';
import { apagarTodoProgresso, exportarProgresso, importarProgresso, precisaRevisar, useProgresso } from '../lib/progresso';
import { Treinador } from '../components/Treinador';
import { ReprodutorPgn } from '../components/ReprodutorPgn';
import { Estrelas, Memorizar } from '../components/Memorizar';

/* ---------------- Início ---------------- */
export function Inicio() {
  const prog = useProgresso();
  const feitos = Object.keys(prog.exercicios).length;
  return (
    <div className="pagina">
      <header className="hero">
        <p className="sobretitulo">Treino de aberturas · Gambito da Dama, Caro-Kann, Eslava e London</p>
        <h1>
          Não decore lances.
          <br />
          <em>Decida</em> como um mestre.
        </h1>
        <p className="lead">
          Posições reais, uma pergunta concreta e um tabuleiro na sua frente. Jogue o lance, entenda o que ele permite ao adversário e
          compare com o plano certo.
        </p>
        <div className="hero-acoes">
          <a className="botao primario" href={href('treino')}>
            Começar o treino
          </a>
          <a className="botao" href={href('treino', { modo: 'misto' })}>
            Modo misto
          </a>
          <a className="botao" href={href('trilhas')}>
            Ver as trilhas
          </a>
        </div>
      </header>
      <p className="lead">
        Para memorizar uma linha, abra uma trilha e toque em <strong>Memorizar</strong>: você joga os lances do seu lado, o adversário
        responde sozinho e cada lance vem com o seu porquê. Sem erros, a linha ganha três estrelas.
      </p>
      <div className="cartoes">
        {ABERTURA_IDS.map((a) => (
          <a key={a} className="cartao" href={href('trilhas', { abertura: a })}>
            <span className="cartao-sobre">{ABERTURAS[a].lado}</span>
            <strong>{ABERTURAS[a].nome}</strong>
            <span>
              {variantes.filter((v) => v.abertura === a).length} variantes · {decisoes.filter((d) => d.abertura === a).length} decisões ·{' '}
              {taticas.filter((t) => t.abertura === a).length} táticas
            </span>
          </a>
        ))}
        {comparacoes.map((c) => (
          <a key={c.id} className="cartao cartao-destaque" href={href(`comparar/${c.id}`)}>
            <span className="cartao-sobre">Comparação + quiz</span>
            <strong>{c.titulo}</strong>
            <span>O que muda, quando escolher cada uma e um quiz rápido.</span>
          </a>
        ))}
        <a className="cartao" href={href('progresso')}>
          <span className="cartao-sobre">Seu progresso</span>
          <strong>
            {feitos} / {exercicios.length}
          </strong>
          <span>exercícios já tentados (salvo neste aparelho)</span>
        </a>
      </div>
    </div>
  );
}

/* ---------------- Trilhas ---------------- */
export function Trilhas({ rota }: { rota: Rota }) {
  const prog = useProgresso();
  const id = rota.caminho[1];
  if (id) return <Trilha id={id} />;
  const filtro = rota.params.get('abertura') as AberturaId | null;
  return (
    <div className="pagina">
      <h1 className="titulo-pagina">Trilhas</h1>
      <p className="lead">
        A ordem abaixo é uma <strong>escolha didática</strong> (do mais direto ao mais específico), não um ranking de popularidade: não
        verificamos frequências em uma base de partidas.
      </p>
      {ABERTURA_IDS.filter((a) => !filtro || a === filtro).map((a) => (
        <section key={a} className="grupo">
          <h2>
            {ABERTURAS[a].nome} <span className="sub">— {ABERTURAS[a].lado.toLowerCase()}</span>
          </h2>
          {comparacoes
            .filter((c) => c.abertura === a)
            .map((c) => (
              <a key={c.id} className="botao comparar-link" href={href(`comparar/${c.id}`)}>
                ⚖ {c.titulo}: qual escolher?
              </a>
            ))}
          <ol className="lista-variantes">
            {variantes
              .filter((v) => v.abertura === a)
              .map((v, i) => (
                <li key={v.id}>
                  <a href={href(`trilhas/${v.id}`)}>
                    <span className="num">{String(i + 1).padStart(2, '0')}</span>
                    <span>
                      <strong>{v.nome}</strong>
                      <code>{v.pgn}</code>
                    </span>
                    <Estrelas n={prog.linhas?.[v.id] ?? 0} />
                  </a>
                </li>
              ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

function Trilha({ id }: { id: string }) {
  const prog = useProgresso();
  const v = variantes.find((x) => x.id === id);
  if (!v) return <NaoEncontrado />;
  const orient = v.lado === 'brancas' ? 'white' : 'black';
  const exs = exercicios.filter((e) => e.variante === v.id);
  return (
    <div className="pagina">
      <a className="voltar" href={href('trilhas')}>
        ← Trilhas
      </a>
      <p className="sobretitulo">{ABERTURAS[v.abertura].nome}</p>
      <h1 className="titulo-pagina">{v.nome}</h1>
      <div className="trilha">
        <div className="trilha-tabuleiro">
          <ReprodutorPgn id={`ex-${v.id}`} pgn={v.exemplo.pgn} orientacao={orient} titulo={`Exemplo da variante ${v.nome}`} />
          <p className="nota">{v.exemplo.nota}</p>
        </div>
        <div className="trilha-texto">
          <p className="lead">{v.resumo}</p>
          <p>
            <strong>Sequência:</strong> <code>{v.pgn}</code>
          </p>
          <div className="hero-acoes">
            <a className="botao primario" href={href(`memorizar/${v.id}`)}>
              Memorizar esta linha
            </a>
            <a className="botao" href={href('treino', { variante: v.id })}>
              Treinar decisões
            </a>
          </div>
          <details className="lance-a-lance">
            <summary>Lance a lance: o porquê de cada jogada</summary>
            <ol>
              {porquesComSan(v.pgn, v.porques).map((p, i) => (
                <li key={i}>
                  <strong>{p.rotulo}</strong> {p.texto}
                </li>
              ))}
            </ol>
          </details>
          {comparacoes
            .filter((c) => c.lados.some((l) => l.variantes.includes(v.id)))
            .map((c) => (
              <p key={c.id}>
                <a href={href(`comparar/${c.id}`)}>⚖ Compare: {c.titulo} — quando jogar cada uma</a>
              </p>
            ))}
          <div className="duas-colunas">
            <div>
              <h2>Ideias das brancas</h2>
              <ul>{v.ideiasBrancas.map((t, i) => <li key={i}>{t}</li>)}</ul>
            </div>
            <div>
              <h2>Ideias das pretas</h2>
              <ul>{v.ideiasPretas.map((t, i) => <li key={i}>{t}</li>)}</ul>
            </div>
          </div>
          <h2>Rupturas de peões</h2>
          <ul>{v.rupturas.map((t, i) => <li key={i}>{t}</li>)}</ul>
          <h2>Por que o momento importa</h2>
          <p>{v.momento}</p>
          <h2>Erro típico</h2>
          <p>{v.erroTipico.texto}</p>
          <details>
            <summary>Reproduzir o erro no tabuleiro</summary>
            <ReprodutorPgn id={`erro-${v.id}`} pgn={v.erroTipico.pgn} orientacao={orient} titulo="Erro típico" />
          </details>
          <h2>Exercícios desta variante</h2>
          <ul>
            {exs.map((e) => (
              <li key={e.id}>
                {prog.exercicios[e.id] ? (
                  <span className="resolvido">
                    ✓ {e.tipo === 'decisao' ? 'Decisão' : 'Tática'}: {e.pergunta} <em>(resolvido)</em>
                  </span>
                ) : (
                  <a href={href('treino', { variante: v.id, inicio: e.id })}>
                    {e.tipo === 'decisao' ? 'Decisão' : 'Tática'}: {e.pergunta}
                  </a>
                )}
              </li>
            ))}
          </ul>
          <a className="botao primario" href={href('treino', { variante: v.id })}>
            Treinar esta variante
          </a>
        </div>
      </div>
    </div>
  );
}

function porquesComSan(pgn: string, porques: string[]) {
  return posicoesDoPgn(pgn)
    .slice(1)
    .map((p, i) => ({ rotulo: `${Math.floor(i / 2) + 1}.${i % 2 ? '..' : ''} ${p.san}`, texto: porques[i] ?? '' }));
}

/* ---------------- Memorizar ---------------- */
export function MemorizarPagina({ rota }: { rota: Rota }) {
  const v = variantes.find((x) => x.id === rota.caminho[1]);
  if (!v) return <NaoEncontrado />;
  return (
    <div className="pagina pagina-memorizar">
      <a className="voltar" href={href(`trilhas/${v.id}`)}>
        ← {v.nome}
      </a>
      <p className="sobretitulo">
        {ABERTURAS[v.abertura].nome} · você joga de {v.lado}
      </p>
      <h1 className="titulo-pagina">Memorizar: {v.nome}</h1>
      <Memorizar key={v.id} v={v} />
    </div>
  );
}

/* ---------------- Comparação ---------------- */
export function Comparar({ rota }: { rota: Rota }) {
  const c = comparacoes.find((x) => x.id === rota.caminho[1]);
  if (!c) return <NaoEncontrado />;
  const [a, b] = c.lados;
  return (
    <div className="pagina">
      <a className="voltar" href={href('trilhas', { abertura: c.abertura })}>
        ← {ABERTURAS[c.abertura].nome}
      </a>
      <h1 className="titulo-pagina">{c.titulo}</h1>
      <p className="lead">{c.intro}</p>
      <div className="comparacao-lados">
        {c.lados.map((l) => (
          <section key={l.nome} className="comparacao-lado">
            <h2>{l.nome}</h2>
            <p className="pequeno">
              Lance-chave: <strong>{l.lanceChave}</strong>
            </p>
            <ReprodutorPgn id={`cmp-${c.id}-${l.nome}`} pgn={l.pgn} orientacao="black" titulo={l.nome} />
            <p>{l.resumo}</p>
            <ul className="lista-simples">
              {l.variantes.map((vid) => (
                <li key={vid}>
                  <a href={href(`trilhas/${vid}`)}>{nomeVariante(vid)}</a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className="tabela-rolagem">
        <table className="tabela tabela-comparacao">
          <caption>Lado a lado</caption>
          <thead>
            <tr>
              <th scope="col">Critério</th>
              <th scope="col">{a.nome}</th>
              <th scope="col">{b.nome}</th>
            </tr>
          </thead>
          <tbody>
            {c.criterios.map((k) => (
              <tr key={k.criterio}>
                <th scope="row">{k.criterio}</th>
                <td>{k.a}</td>
                <td>{k.b}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="duas-colunas">
        <div>
          <h2>Jogue a {a.nome} quando…</h2>
          <ul>{c.quando.a.map((t, i) => <li key={i}>{t}</li>)}</ul>
        </div>
        <div>
          <h2>Jogue a {b.nome} quando…</h2>
          <ul>{c.quando.b.map((t, i) => <li key={i}>{t}</li>)}</ul>
        </div>
      </div>
      <QuizComparacao c={c} />
    </div>
  );
}

function QuizComparacao({ c }: { c: Comparacao }) {
  const [perguntas, setPerguntas] = useState(() => embaralhar(c.quiz));
  const [i, setI] = useState(0);
  const [escolha, setEscolha] = useState<number | null>(null);
  const [pontos, setPontos] = useState(0);
  const fim = i >= perguntas.length;
  const q = perguntas[i];

  function responder(r: number) {
    if (escolha !== null) return;
    setEscolha(r);
    if (r === q.resposta) setPontos((p) => p + 1);
  }

  return (
    <section className="quiz" aria-labelledby="quiz-titulo">
      <h2 id="quiz-titulo">Quiz: qual você escolheria?</h2>
      {fim ? (
        <div role="status">
          <p className="feedback-titulo">
            {pontos} de {perguntas.length} {pontos === perguntas.length ? '— perfeito! 🏆' : pontos >= perguntas.length - 2 ? '— muito bem!' : '— leia a tabela e tente de novo.'}
          </p>
          <button
            type="button"
            className="primario"
            onClick={() => {
              setPerguntas(embaralhar(c.quiz));
              setI(0);
              setEscolha(null);
              setPontos(0);
            }}
          >
            Jogar de novo
          </button>
        </div>
      ) : (
        <>
          <p className="pequeno">
            Situação {i + 1} de {perguntas.length} · {pontos} {pontos === 1 ? 'acerto' : 'acertos'}
          </p>
          <p className="pergunta">{q.situacao}</p>
          <div className="acoes" role="group" aria-label="Escolha uma abertura">
            {c.lados.map((l, k) => (
              <button
                key={l.nome}
                type="button"
                className={escolha === null ? '' : k === q.resposta ? 'quiz-certa' : k === escolha ? 'quiz-errada' : ''}
                aria-pressed={escolha === k}
                onClick={() => responder(k)}
              >
                {l.nome}
              </button>
            ))}
          </div>
          {escolha !== null && (
            <div className={`feedback feedback-${escolha === q.resposta ? 'correto' : 'erro-tatico'}`} role="status" aria-live="polite">
              <p className="feedback-rotulo">
                <span className="feedback-icone" aria-hidden="true">
                  {escolha === q.resposta ? '✓' : '✗'}
                </span>{' '}
                {escolha === q.resposta ? 'Isso!' : 'Não exatamente'}
              </p>
              <p>{q.explicacao}</p>
              <button
                type="button"
                className="primario"
                onClick={() => {
                  setI(i + 1);
                  setEscolha(null);
                }}
              >
                {i + 1 < perguntas.length ? 'Próxima situação' : 'Ver resultado'}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

/* ---------------- Sessão de treino genérica ---------------- */
/**
 * Fora da Revisão, a sessão só mostra exercícios que ainda não foram resolvidos (sem registro no progresso).
 * O exercício em tela continua visível depois de resolvido; "Próximo" e "Anterior" pulam os já resolvidos.
 * Na Revisão, a lista (congelada ao abrir) é percorrida inteira, em ciclo.
 */
function Sessao({ lista, modoMisto, emRevisao, inicio, vazio }: { lista: Exercicio[]; modoMisto?: boolean; emRevisao?: boolean; inicio?: string; vazio: string }) {
  const prog = useProgresso();
  const resolvido = (id: string) => !emRevisao && !!prog.exercicios[id];
  const [atual, setAtual] = useState<string | null>(
    () => (lista.find((e) => e.id === inicio && !resolvido(e.id)) ?? lista.find((e) => !resolvido(e.id)))?.id ?? null,
  );
  if (!lista.length) return <p className="vazio">{vazio}</p>;
  const nResolvidos = lista.filter((e) => prog.exercicios[e.id]).length;
  const idx = lista.findIndex((e) => e.id === atual);
  if (idx < 0) {
    return (
      <div className="vazio concluido" role="status">
        <p className="feedback-titulo">
          {lista.length === 1 ? 'Este exercício já foi resolvido.' : `Todos os ${lista.length} exercícios deste treino já foram resolvidos.`}
        </p>
        <p>
          Os que você errou, resolveu com dica ou teve a solução revelada voltam na <a href={href('revisao')}>Revisão</a>. Para
          refazer tudo do zero, <a href={href('progresso')}>apague o progresso</a>.
        </p>
      </div>
    );
  }
  const depois = [...lista.slice(idx + 1), ...lista.slice(0, idx)].find((e) => !resolvido(e.id));
  const antes = [...lista.slice(0, idx)].reverse().find((e) => !resolvido(e.id));
  return (
    <Treinador
      exercicio={lista[idx]}
      modoMisto={modoMisto}
      emRevisao={emRevisao}
      contador={emRevisao ? `${idx + 1} de ${lista.length}` : `${nResolvidos}/${lista.length} resolvidos`}
      onAnterior={antes ? () => setAtual(antes.id) : undefined}
      onProximo={depois ? () => setAtual(depois.id) : resolvido(lista[idx].id) ? () => setAtual(null) : undefined}
      rotuloProximo={depois ? 'Próximo →' : 'Concluir treino'}
    />
  );
}

/** Filtros que começam recolhidos no celular (para o tabuleiro caber na tela) e abertos no computador. */
function FiltrosRecolhiveis({ resumo, children }: { resumo: string; children: ReactNode }) {
  const [aberto, setAberto] = useState(() => !window.matchMedia('(max-width: 600px)').matches);
  return (
    <details className="filtros-caixa" open={aberto} onToggle={(e) => setAberto(e.currentTarget.open)}>
      <summary>
        Filtros <span className="filtros-resumo">{resumo}</span>
      </summary>
      {children}
    </details>
  );
}

function embaralhar<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------------- Treino (decisões) ---------------- */
export function Treino({ rota }: { rota: Rota }) {
  const abertura = rota.params.get('abertura') ?? '';
  const variante = rota.params.get('variante') ?? '';
  const misto = rota.params.get('modo') === 'misto';
  const meus = rota.params.get('origem') === 'minhas';
  const inicio = rota.params.get('inicio') ?? undefined;
  const chave = `${abertura}|${variante}|${misto}|${meus}`;
  const lista = useMemo(() => {
    let l: Exercicio[] = variante ? exercicios.filter((e) => e.variante === variante) : decisoes;
    if (abertura) l = l.filter((e) => e.abertura === abertura);
    if (meus) l = l.filter(daMinhaPartida);
    return misto ? embaralhar(l) : l;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);

  const definir = (p: Record<string, string | undefined>) =>
    navegar('treino', { abertura, variante, modo: misto ? 'misto' : undefined, origem: meus ? 'minhas' : undefined, ...p });

  const resumo = [
    abertura ? ABERTURAS[abertura as AberturaId].curto : 'Todas as aberturas',
    variante ? nomeVariante(variante) : '',
    misto ? 'misto' : '',
    meus ? 'minhas partidas' : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="pagina pagina-treino">
      <h1 className="titulo-pagina">Treino de decisões</h1>
      <FiltrosRecolhiveis resumo={resumo}>
      <div className="filtros" role="group" aria-label="Filtros do treino">
        <label>
          Abertura
          <select value={abertura} onChange={(e) => definir({ abertura: e.target.value || undefined, variante: undefined })}>
            <option value="">Todas</option>
            {ABERTURA_IDS.map((a) => (
              <option key={a} value={a}>
                {ABERTURAS[a].nome}
              </option>
            ))}
          </select>
        </label>
        <label>
          Variante
          <select value={variante} onChange={(e) => definir({ variante: e.target.value || undefined })} disabled={misto}>
            <option value="">Todas</option>
            {variantes
              .filter((v) => !abertura || v.abertura === abertura)
              .map((v) => (
                <option key={v.id} value={v.id}>
                  {v.nome}
                </option>
              ))}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={misto} onChange={(e) => definir({ modo: e.target.checked ? 'misto' : undefined, variante: undefined })} />
          Modo misto (ordem aleatória, variante oculta até a resposta)
        </label>
        <label className="check">
          <input type="checkbox" checked={meus} onChange={(e) => definir({ origem: e.target.checked ? 'minhas' : undefined })} />
          Só posições das minhas partidas
        </label>
      </div>
      </FiltrosRecolhiveis>
      <Sessao key={chave} lista={lista} modoMisto={misto} inicio={inicio} vazio="Nenhum exercício para este filtro." />
    </div>
  );
}

/* ---------------- Táticas ---------------- */
export function Taticas({ rota }: { rota: Rota }) {
  const abertura = rota.params.get('abertura') ?? '';
  const meus = rota.params.get('origem') === 'minhas';
  const lista = useMemo(
    () => taticas.filter((t) => (!abertura || t.abertura === abertura) && (!meus || daMinhaPartida(t))),
    [abertura, meus],
  );
  return (
    <div className="pagina pagina-treino">
      <h1 className="titulo-pagina">Táticas das aberturas</h1>
      <div className="filtros filtros-chips" role="group" aria-label="Filtro de abertura">
        {[['', 'Todas'], ...ABERTURA_IDS.map((a) => [a, ABERTURAS[a].nome])].map(([v, n]) => (
          <a
            key={v}
            className={`chip ${abertura === v ? 'ativo' : ''}`}
            aria-current={abertura === v}
            href={href('taticas', { abertura: v || undefined, origem: meus ? 'minhas' : undefined })}
          >
            {n}
          </a>
        ))}
        <a
          className={`chip chip-meu ${meus ? 'ativo' : ''}`}
          aria-pressed={meus}
          href={href('taticas', { abertura: abertura || undefined, origem: meus ? undefined : 'minhas' })}
        >
          ♟ Das minhas partidas
        </a>
      </div>
      <Sessao key={`${abertura}|${meus}`} lista={lista} vazio="Nenhuma tática para este filtro." />
      <p className="nota nota-pagina">
        As táticas vêm de partidas reais: do banco de puzzles do Lichess (licença CC0) e das suas próprias partidas no Lichess e no
        Chess.com (momentos em que você ou o adversário erraram, conferidos com o Stockfish). Em táticas com vários lances, a resposta do
        adversário é jogada automaticamente.
      </p>
    </div>
  );
}

/* ---------------- Minhas partidas ---------------- */
export function MinhasPartidas({ rota }: { rota: Rota }) {
  const achadoIdx = rota.params.get('achado');
  const meus = useMemo(() => exercicios.filter(daMinhaPartida), []);
  const achado = achadoIdx !== null ? minhasPartidas.achados[Number(achadoIdx)] : undefined;
  const lista = useMemo(
    () => (achado ? achado.exercicios.map((id) => meus.find((e) => e.id === id)).filter((e): e is Exercicio => !!e) : meus),
    [achado, meus],
  );
  const nDec = meus.filter((e) => e.tipo === 'decisao').length;
  return (
    <div className="pagina pagina-treino">
      <h1 className="titulo-pagina">Minhas partidas</h1>
      <h2 id="treino-minhas" className="subtitulo-treino">
        {achado ? `Treino: ${achado.titulo}` : 'Treino com todas as posições das suas partidas'}
      </h2>
      {achado && (
        <p className="voltar-achado">
          <a href={href('minhas')}>← Ver todas as posições</a>
        </p>
      )}
      <Sessao key={achadoIdx ?? 'todos'} lista={lista} vazio="Nenhum exercício." />
      <h2 className="secao-minhas">Sobre as suas partidas</h2>
      <p className="lead">{minhasPartidas.descricao}</p>
      <div className="numeros">
        {minhasPartidas.analisadas.map((a) => (
          <div key={a.plataforma}>
            <strong>{a.doRepertorio}</strong>
            <span>
              partidas do repertório no {a.plataforma} (de {a.total})
            </span>
          </div>
        ))}
        <div>
          <strong>{nDec}</strong>
          <span>decisões de abertura</span>
        </div>
        <div>
          <strong>{meus.length - nDec}</strong>
          <span>táticas das suas partidas</span>
        </div>
      </div>
      <h2>O que as partidas mostram</h2>
      <div className="achados">
        {minhasPartidas.achados.map((a, i) => (
          <article key={a.titulo} className={`cartao achado ${String(i) === achadoIdx ? 'cartao-destaque' : ''}`}>
            <span className="etiqueta">{ABERTURAS[a.abertura].curto}</span>
            <h3>{a.titulo}</h3>
            <p className="placar">{a.placar}</p>
            <p>{a.texto}</p>
            <a className="botao" href={href('minhas', { achado: String(i) })}>
              Treinar {a.exercicios.length} exercício{a.exercicios.length > 1 ? 's' : ''}
            </a>
          </article>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Revisão ---------------- */
export function Revisao() {
  const prog = useProgresso();
  // a lista é congelada ao abrir a página para não sumir exercícios no meio da sessão
  const [lista] = useState(() => exercicios.filter((e) => precisaRevisar(prog.exercicios[e.id])));
  return (
    <div className="pagina pagina-treino">
      <h1 className="titulo-pagina">Revisão</h1>
      <Sessao lista={lista} emRevisao vazio="Nada para revisar agora. Exercícios resolvidos com ajuda ou revelados aparecem aqui." />
      <p className="nota nota-pagina">
        Exercícios cujo último resultado foi com ajuda (erro ou dica) ou com a solução revelada. Aqui eles podem ser refeitos; cada
        conclusão conta como “revisado” no progresso.
      </p>
    </div>
  );
}

/* ---------------- Progresso ---------------- */
export function Progresso() {
  const prog = useProgresso();
  const [confirmando, setConfirmando] = useState(false);
  const [apagado, setApagado] = useState(false);
  const regs = Object.values(prog.exercicios);
  const nLinhas = Object.keys(prog.linhas ?? {}).length;
  const soma = (k: 'primeira' | 'ajuda' | 'revelado' | 'revisado') => regs.reduce((s, r) => s + r[k], 0);
  const linhas = idsDeVariantes();
  const dominadas = Object.values(prog.linhas ?? {}).filter((n) => n === 3).length;
  return (
    <div className="pagina">
      <h1 className="titulo-pagina">Progresso</h1>
      <div className="numeros">
        <div>
          <strong>{soma('primeira')}</strong>
          <span>acertos de primeira</span>
        </div>
        <div>
          <strong>{soma('ajuda')}</strong>
          <span>acertos com ajuda</span>
        </div>
        <div>
          <strong>{soma('revelado')}</strong>
          <span>soluções reveladas</span>
        </div>
        <div>
          <strong>{soma('revisado')}</strong>
          <span>exercícios revisados</span>
        </div>
        <div>
          <strong>
            {dominadas} / {variantes.length}
          </strong>
          <span>linhas dominadas (3 estrelas)</span>
        </div>
      </div>
      <table className="tabela">
        <caption>Por variante (exercícios distintos e último resultado)</caption>
        <thead>
          <tr>
            <th scope="col">Variante</th>
            <th scope="col">Tentados</th>
            <th scope="col">Último: de primeira</th>
            <th scope="col">Último: com ajuda</th>
            <th scope="col">Último: revelado</th>
            <th scope="col">Memorizar</th>
          </tr>
        </thead>
        <tbody>
          {linhas.map((vid) => {
            const exs = exercicios.filter((e) => e.variante === vid);
            const r = exs.map((e) => prog.exercicios[e.id]).filter(Boolean);
            return (
              <tr key={vid}>
                <th scope="row">{nomeVariante(vid)}</th>
                <td>
                  {r.length} / {exs.length}
                </td>
                <td>{r.filter((x) => x.ultimo === 'primeira').length}</td>
                <td>{r.filter((x) => x.ultimo === 'ajuda').length}</td>
                <td>{r.filter((x) => x.ultimo === 'revelado').length}</td>
                <td>{variantes.some((v) => v.id === vid) ? <Estrelas n={prog.linhas?.[vid] ?? 0} /> : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <CopiaDeSeguranca />
      <section className="perigo" id="apagar">
        <h2>Apagar todo o progresso</h2>
        <p>
          O progresso fica salvo só neste aparelho (no navegador ou no app instalado). Este botão apaga tudo o que o Mestre
          Xadrez guardou aqui: exercícios, revisões e estrelas do Memorizar. Se quiser guardar uma cópia antes, use
          <strong> Baixar cópia</strong> acima.
        </p>
        {apagado && !confirmando && (
          <p className="aviso-ok" role="status">
            Pronto: todo o progresso salvo neste aparelho foi apagado.
          </p>
        )}
        {!confirmando ? (
          <button
            type="button"
            className="perigo-botao"
            onClick={() => {
              setApagado(false);
              setConfirmando(true);
            }}
          >
            🗑 Apagar todo o progresso…
          </button>
        ) : (
          <div role="alertdialog" aria-labelledby="conf-titulo" className="confirmacao">
            <p id="conf-titulo">
              <strong>Tem certeza?</strong> Serão apagados {regs.length} exercício(s) registrado(s) e {nLinhas} linha(s) com
              estrelas. Isso não pode ser desfeito.
            </p>
            <button
              type="button"
              className="perigo-botao"
              onClick={() => {
                apagarTodoProgresso();
                setConfirmando(false);
                setApagado(true);
              }}
            >
              Sim, apagar tudo
            </button>
            <button type="button" autoFocus onClick={() => setConfirmando(false)}>
              Cancelar
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

function CopiaDeSeguranca() {
  const [aviso, setAviso] = useState('');
  const entrada = useRef<HTMLInputElement>(null);

  function baixar() {
    const blob = new Blob([exportarProgresso()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `mestrexadrez-progresso-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setAviso('Cópia baixada. Guarde o arquivo para restaurar o progresso em outro aparelho ou navegador.');
  }

  async function restaurar(arquivo?: File) {
    if (!arquivo) return;
    try {
      importarProgresso(await arquivo.text());
      setAviso('Progresso restaurado.');
    } catch {
      setAviso('Não foi possível ler esse arquivo. Escolha uma cópia baixada por este app.');
    }
  }

  return (
    <section className="perigo">
      <h2>Cópia de segurança</h2>
      <p>
        Limpar os dados do navegador ou desinstalar o app apaga o progresso. Baixe uma cópia para guardar ou levar para outro
        aparelho. Restaurar substitui o progresso atual.
      </p>
      <div className="confirmacao">
        <button type="button" onClick={baixar}>
          Baixar cópia
        </button>
        <button type="button" onClick={() => entrada.current?.click()}>
          Restaurar cópia…
        </button>
        <input
          ref={entrada}
          type="file"
          accept="application/json,.json"
          hidden
          aria-hidden="true"
          tabIndex={-1}
          onChange={(e) => {
            restaurar(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </div>
      <p role="status">{aviso}</p>
    </section>
  );
}

/* ---------------- Sobre / créditos ---------------- */
export function Sobre() {
  return (
    <div className="pagina texto-longo">
      <h1 className="titulo-pagina">Fontes e créditos</h1>
      <h2>Conteúdo</h2>
      <p>
        As <strong>decisões</strong> são posições didáticas originais, montadas a partir de linhas teóricas clássicas e comentadas com
        palavras próprias. Não foram copiadas de estudos do Lichess. As <strong>táticas</strong> são puzzles do banco público do Lichess
        (CC0), cada uma com link para o puzzle e para a partida de origem; as explicações também são próprias.
      </p>
      <p>
        Os nomes e as ordens de lances das aberturas seguem a classificação do Lichess (por exemplo, “London System” para 1.d4 Nf6 2.Nf3
        g6 3.Bf4 e “Semi-Slav Defense” para 4...e6). As explicações de cada lance, a comparação Eslava × Semi-Eslava e o quiz foram
        escritos para este aplicativo.
      </p>
      <p>
        A ordem das variantes é didática. Nenhuma estatística de frequência foi usada ou é afirmada pelo aplicativo (o explorador de
        aberturas do Lichess exige conta para consultas automáticas).
      </p>
      <p>
        A seção <strong>Minhas partidas</strong> usa as partidas do dono do app no Lichess e no Chess.com (Gambito da Dama, Caro-Kann e
        Eslava). As posições foram avaliadas offline com o <strong>Stockfish 17.1</strong> (GPL), que não faz parte do aplicativo. Cada
        exercício tem o link da partida de origem, e os placares mostrados são dessas partidas.
      </p>
      <h2>Software</h2>
      <ul>
        <li>chess.js — regras e validação de lances (BSD-2-Clause)</li>
        <li>react-chessboard — componente de tabuleiro e peças (MIT)</li>
        <li>React (MIT), Vite (MIT)</li>
        <li>Fontes Fraunces e Space Grotesk via @fontsource, servidas localmente (SIL Open Font License 1.1)</li>
      </ul>
      <h2>Identidade visual</h2>
      <p>
        A direção visual (editorial, alto contraste, tabuleiro como protagonista) foi inspirada no aplicativo Take Take Take, sem uso de
        logotipos, ícones, fontes ou outros recursos dele.
      </p>
    </div>
  );
}

export function NaoEncontrado() {
  return (
    <div className="pagina">
      <h1 className="titulo-pagina">Página não encontrada</h1>
      <a href={href('')}>Voltar ao início</a>
    </div>
  );
}
