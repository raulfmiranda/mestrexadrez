# Mestre Xadrez — treinador de decisões

Aplicação web (React + Vite + TypeScript) para estudar o **Gambito da Dama** (foco com as brancas) e a **Defesa Caro-Kann** (foco com as pretas) tomando decisões em posições reais. Tudo roda no navegador: sem servidor, sem login, sem chamadas externas durante o treino. O progresso fica no `localStorage`.

## 🔗 Acesse

**https://raulfmiranda.github.io/mestrexadrez/**

## Instalar no celular

O Mestre Xadrez é um app web instalável (PWA): depois de instalado, abre em tela cheia pelo ícone na tela inicial e funciona sem internet.

- **Android (Chrome):** abra o link acima e toque em **Instalar app** no aviso que aparece no topo, ou no menu **⋮ → Instalar app** (em algumas versões, **Adicionar à tela inicial**).
- **iPhone (Safari):** toque em **Compartilhar → Adicionar à Tela de Início**.

O progresso fica salvo no próprio aparelho e o app pede ao navegador armazenamento persistente para que ele não seja apagado automaticamente. Ele só se perde se você limpar os dados do site ou desinstalar o app; para se proteger disso (ou levar o progresso para outro aparelho), use **Progresso → Cópia de segurança → Baixar cópia** e, depois, **Restaurar cópia…**.

## Como rodar

```bash
npm install
npm run dev       # servidor de desenvolvimento
npm run build     # valida os dados, checa tipos e gera dist/
npm run preview   # serve dist/ em http://localhost:4173/mestrexadrez/
```

Outros scripts:

| Script | O que faz |
| --- | --- |
| `npm run validate` | Valida todos os exercícios com chess.js (adicione `-- --verbose` para ver as linhas em SAN). Também roda dentro de `npm run build`. |
| `npm run fill-fen` | Recalcula `fen` e `ladoAMover` das decisões a partir do PGN. |
| `npm run icons` | Regera os ícones PNG do app instalável (`public/icons/`) a partir do desenho do favicon. |
| `npm run import-puzzles` | Regera `src/data/taticas.json` a partir de `fontes/raw/` + `fontes/taticas-selecao.json`. |

## Publicar no GitHub Pages

1. Crie um repositório no GitHub e envie este projeto para a branch `main`.
2. No repositório: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. A cada push em `main`, o workflow `.github/workflows/deploy.yml` roda `npm ci`, `npm run build` (com a validação dos dados) e publica `dist/`.
4. O site fica em `https://<usuario>.github.io/<repositorio>/` — este está em https://raulfmiranda.github.io/mestrexadrez/.

O `base` do Vite vem da variável `BASE_PATH`, que o workflow define como `/<nome-do-repositório>/`. Localmente o padrão é `/mestrexadrez/`. As rotas usam hash (`#/treino`, `#/taticas`…), então recarregar qualquer página funciona em hospedagem estática.

## Áreas

- **Trilhas** — cada variante com sequência, ideias dos dois lados, rupturas, erro típico (reproduzível), por que o momento importa e uma partida-exemplo no tabuleiro.
- **Treino** — decisões comentadas, com filtros por abertura/variante e **modo misto** (ordem aleatória e variante oculta até a resposta).
- **Táticas** — puzzles de partidas reais; a resposta adversária é jogada automaticamente.
- **Revisão** — exercícios cujo último resultado foi com ajuda ou com solução revelada.
- **Progresso** — acertos de primeira, acertos com ajuda, soluções reveladas e exercícios revisados (contados separadamente), por variante; redefinição com confirmação.

Lances: clique/toque na peça e no destino, arraste, ou digite (SAN inglês `Nf3`, português `Cf3` ou UCI `g1f3`). Lances ilegais apenas geram aviso e **não contam como tentativa**. A promoção abre um seletor de peça.

Tipos de retorno após um lance legal: *resposta esperada*, *alternativa igualmente válida*, *erro tático*, *jogável mas não cumpre o objetivo* e *lance sem comentário específico* (o app diz que não avaliou o lance e oferece a linha comentada). Cada tipo tem ícone e rótulo de texto, não só cor.

## App instalável (PWA)

| Arquivo | Papel |
| --- | --- |
| `public/manifest.webmanifest` | nome, cores, ícones e modo tela cheia (`standalone`) |
| `public/sw.js` | service worker: guarda os arquivos do site para uso offline (páginas: rede primeiro; demais arquivos: cache primeiro) |
| `public/icons/` | ícones PNG normais e *maskable* (gerados por `npm run icons`) |
| `src/lib/pwa.ts` | registra o service worker no build publicado, pede armazenamento persistente e controla o botão **Instalar app** |

Ao mudar `public/sw.js`, troque o nome do cache (`mestrexadrez-vN`) para descartar a versão antiga nos aparelhos.

## Estrutura dos dados

```
src/data/variantes.json   trilhas (9 variantes)
src/data/decisoes.json    18 decisões (2 por variante)
src/data/taticas.json     16 táticas (gerado por scripts/import-puzzles.mjs)
fontes/raw/               respostas brutas da API pública de puzzles do Lichess
fontes/taticas-selecao.json  seleção e comentários escritos para cada puzzle
```

Cada exercício tem: `id` estável, `abertura`, `variante`, `dificuldade`, `pergunta`, `fen`, `pgn` (histórico desde a posição inicial), `ladoAMover`, respostas aceitas / solução em **UCI**, linhas de continuação em UCI, explicações, `dicas` progressivas e `fonte`. A notação SAN é gerada na interface.

O validador (`scripts/validate-data.mjs`) garante que:

- o PGN de cada exercício termina exatamente no FEN exibido e o lado a mover confere;
- o histórico das decisões passa pela sequência da variante;
- toda resposta aceita, lance comentado e continuação é legal a partir da posição;
- cada solução tática alterna corretamente e termina com lance do aluno;
- o histórico de cada tática confirma a abertura declarada (1.d4/1.Nf3 com c4, ou 1.e4 c6);
- há pelo menos 2 decisões por variante e 6 táticas por abertura.

## Fontes e conteúdo

- **Decisões**: posições didáticas **originais**, montadas a partir de linhas teóricas clássicas e comentadas com palavras próprias. Nenhuma foi copiada de Lichess Studies.
- **Táticas**: puzzles do Lichess obtidos pelo endpoint público `api/puzzle/next` com o filtro de abertura (`angle`), por exemplo `Caro-Kann_Defense` e `Queens_Gambit_Declined_Exchange_Variation`. Cada tática traz o link do puzzle (`https://lichess.org/training/<id>`) e da partida de origem. O banco de puzzles e partidas do Lichess é distribuído sob **CC0** (database.lichess.org). A abertura foi conferida pelo histórico de lances; a variante de cada tática foi atribuída pelo histórico, e puzzles cujo histórico não batia com a classificação (ex.: uma partida rotulada "Recusado" que começou 2...dxc4) foram descartados. Duas táticas da Caro-Kann ficaram em "outras linhas" (2.Nc3/3.Nf3 e 3.Nd2 e6), por não pertencerem às cinco variantes do currículo.
- **Ordem das variantes**: escolha didática. Nenhuma estatística de frequência foi consultada nem é afirmada.

## Licenças de terceiros

| Pacote | Uso | Licença |
| --- | --- | --- |
| chess.js 1.4 | regras, legalidade, SAN/FEN/PGN | BSD-2-Clause |
| react-chessboard 4.7 | componente de tabuleiro e peças | MIT |
| React 18, Vite 6 | interface e build | MIT |
| @fontsource/fraunces, @fontsource/space-grotesk | fontes servidas localmente | SIL OFL 1.1 |

A direção visual (editorial, alto contraste, tabuleiro roxo como protagonista) foi inspirada no aplicativo Take Take Take; nenhum logotipo, ícone, fonte ou recurso dele foi usado.
