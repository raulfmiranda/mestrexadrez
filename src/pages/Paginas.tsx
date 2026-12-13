import { useMemo, useRef, useState } from 'react';
import type { AberturaId, Exercicio } from '../lib/tipos';
import { ABERTURAS, decisoes, exercicios, nomeVariante, taticas, variantes } from '../lib/dados';
import { href, navegar, type Rota } from '../lib/rotas';
import { exportarProgresso, importarProgresso, precisaRevisar, redefinirProgresso, useProgresso } from '../lib/progresso';
import { Treinador } from '../components/Treinador';
import { ReprodutorPgn } from '../components/ReprodutorPgn';

const ABERTURA_IDS: AberturaId[] = ['gambito-da-dama', 'caro-kann'];

/* ---------------- Início ---------------- */
export function Inicio() {
  const prog = useProgresso();
  const feitos = Object.keys(prog.exercicios).length;
  return (
    <div className="pagina">
      <header className="hero">
        <p className="sobretitulo">Treino de decisões · Gambito da Dama &amp; Caro-Kann</p>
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
                <a href={href('treino', { variante: v.id, inicio: e.id })}>
                  {e.tipo === 'decisao' ? 'Decisão' : 'Tática'}: {e.pergunta}
                </a>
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

/* ---------------- Sessão de treino genérica ---------------- */
function Sessao({ lista, modoMisto, emRevisao, inicio, vazio }: { lista: Exercicio[]; modoMisto?: boolean; emRevisao?: boolean; inicio?: string; vazio: string }) {
  const [i, setI] = useState(() => Math.max(0, lista.findIndex((e) => e.id === inicio)));
  if (!lista.length) return <p className="vazio">{vazio}</p>;
  const idx = Math.min(i, lista.length - 1);
  return (
    <Treinador
      exercicio={lista[idx]}
      modoMisto={modoMisto}
      emRevisao={emRevisao}
      contador={`${idx + 1} de ${lista.length}`}
      onAnterior={idx > 0 ? () => setI(idx - 1) : undefined}
      onProximo={() => setI((idx + 1) % lista.length)}
    />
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
  const inicio = rota.params.get('inicio') ?? undefined;
  const chave = `${abertura}|${variante}|${misto}`;
  const lista = useMemo(() => {
    let l: Exercicio[] = variante ? exercicios.filter((e) => e.variante === variante) : decisoes;
    if (abertura) l = l.filter((e) => e.abertura === abertura);
    return misto ? embaralhar(l) : l;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);

  const definir = (p: Record<string, string | undefined>) => navegar('treino', { abertura, variante, modo: misto ? 'misto' : undefined, ...p });

  return (
    <div className="pagina">
      <h1 className="titulo-pagina">Treino de decisões</h1>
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
      </div>
      <Sessao key={chave} lista={lista} modoMisto={misto} inicio={inicio} vazio="Nenhum exercício para este filtro." />
    </div>
  );
}

/* ---------------- Táticas ---------------- */
export function Taticas({ rota }: { rota: Rota }) {
  const abertura = rota.params.get('abertura') ?? '';
  const lista = useMemo(() => taticas.filter((t) => !abertura || t.abertura === abertura), [abertura]);
  return (
    <div className="pagina">
      <h1 className="titulo-pagina">Táticas das aberturas</h1>
      <p className="lead lead-opcional">
        Todas as táticas vêm de partidas reais do banco de puzzles do Lichess (licença CC0). A abertura foi conferida pelo histórico de
        lances de cada partida. Em táticas com vários lances, a resposta do adversário é jogada automaticamente.
      </p>
      <div className="filtros" role="group" aria-label="Filtro de abertura">
        {[['', 'Todas'], ...ABERTURA_IDS.map((a) => [a, ABERTURAS[a].nome])].map(([v, n]) => (
          <a key={v} className={`chip ${abertura === v ? 'ativo' : ''}`} aria-current={abertura === v} href={href('taticas', { abertura: v || undefined })}>
            {n}
          </a>
        ))}
      </div>
      <Sessao key={abertura} lista={lista} vazio="Nenhuma tática para este filtro." />
    </div>
  );
}

/* ---------------- Revisão ---------------- */
export function Revisao() {
  const prog = useProgresso();
  // a lista é congelada ao abrir a página para não sumir exercícios no meio da sessão
  const [lista] = useState(() => exercicios.filter((e) => precisaRevisar(prog.exercicios[e.id])));
  return (
    <div className="pagina">
      <h1 className="titulo-pagina">Revisão</h1>
      <p className="lead lead-opcional">
        Exercícios cujo último resultado foi com ajuda (erro ou dica) ou com a solução revelada. Cada conclusão aqui conta como
        “revisado” no progresso.
      </p>
      <Sessao lista={lista} emRevisao vazio="Nada para revisar agora. Exercícios resolvidos com ajuda ou revelados aparecem aqui." />
    </div>
  );
}

/* ---------------- Progresso ---------------- */
export function Progresso() {
  const prog = useProgresso();
  const [confirmando, setConfirmando] = useState(false);
  const regs = Object.values(prog.exercicios);
  const soma = (k: 'primeira' | 'ajuda' | 'revelado' | 'revisado') => regs.reduce((s, r) => s + r[k], 0);
  const linhas = [...variantes.map((v) => v.id), 'ck-outras'];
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
              </tr>
            );
          })}
        </tbody>
      </table>
      <CopiaDeSeguranca />
      <section className="perigo">
        <h2>Redefinir progresso</h2>
        <p>O progresso fica salvo neste aparelho, no navegador ou no app instalado (localStorage).</p>
        {!confirmando ? (
          <button type="button" onClick={() => setConfirmando(true)}>
            Redefinir progresso…
          </button>
        ) : (
          <div role="alertdialog" aria-labelledby="conf-titulo" className="confirmacao">
            <p id="conf-titulo">
              <strong>Tem certeza?</strong> Todos os acertos, revelações e revisões serão apagados. Isso não pode ser desfeito.
            </p>
            <button
              type="button"
              className="perigo-botao"
              onClick={() => {
                redefinirProgresso();
                setConfirmando(false);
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
        A ordem das variantes é didática. Nenhuma estatística de frequência foi usada ou é afirmada pelo aplicativo.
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
