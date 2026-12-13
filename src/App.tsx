import { href, useRota } from './lib/rotas';
import { Inicio, NaoEncontrado, Progresso, Revisao, Sobre, Taticas, Treino, Trilhas } from './pages/Paginas';

const NAV = [
  ['trilhas', 'Trilhas'],
  ['treino', 'Treino'],
  ['taticas', 'Táticas'],
  ['revisao', 'Revisão'],
  ['progresso', 'Progresso'],
] as const;

export default function App() {
  const rota = useRota();
  const secao = rota.caminho[0] ?? '';
  let pagina;
  switch (secao) {
    case '':
      pagina = <Inicio />;
      break;
    case 'trilhas':
      pagina = <Trilhas rota={rota} />;
      break;
    case 'treino':
      pagina = <Treino key={rota.params.toString()} rota={rota} />;
      break;
    case 'taticas':
      pagina = <Taticas rota={rota} />;
      break;
    case 'revisao':
      pagina = <Revisao />;
      break;
    case 'progresso':
      pagina = <Progresso />;
      break;
    case 'sobre':
      pagina = <Sobre />;
      break;
    default:
      pagina = <NaoEncontrado />;
  }
  return (
    <>
      <a
        className="pular"
        href="#/"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('conteudo')?.focus();
        }}
      >
        Pular para o conteúdo
      </a>
      <header className="topo">
        <a className="marca" href={href('')}>
          Mestre<span>Xadrez</span>
        </a>
        <nav aria-label="Seções">
          <ul>
            {NAV.map(([c, n]) => (
              <li key={c}>
                <a href={href(c)} aria-current={secao === c ? 'page' : undefined}>
                  {n}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="conteudo" tabIndex={-1}>
        {pagina}
      </main>
      <footer className="rodape">
        <a href={href('sobre')}>Fontes e créditos</a> · Progresso salvo apenas neste navegador.
      </footer>
    </>
  );
}
