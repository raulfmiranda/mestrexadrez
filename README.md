# Mestre Xadrez — treinador de decisões

Aplicação web (React + Vite + TypeScript) para estudar aberturas tomando decisões em posições reais e memorizando as linhas lance a lance:

| Abertura | Foco | Variantes |
| --- | --- | --- |
| Gambito da Dama | brancas | Aceito, Recusado, Recusado — Trocas, Eslava |
| Defesa Caro-Kann | pretas | Avanço, Clássica, Trocas, Panov, Fantasia |
| Eslava e Semi-Eslava | pretas | Eslava principal (5.a4 Bf5), Eslava contra 4.e3, Eslava das Trocas, Semi-Eslava Meran, Semi-Eslava 5.Bg5 (Moscou) — com página de comparação e quiz |
| Sistema London × Índia do Rei | brancas | o esquema (h3!), contra ...e5, contra ...c5/...Qb6, contra ...Nh5 |

 Tudo roda no navegador: sem servidor, sem login, sem chamadas externas durante o treino. O progresso fica no `localStorage`.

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

- **Trilhas** — cada variante com sequência, explicação lance a lance, ideias dos dois lados, rupturas, erro típico (reproduzível), por que o momento importa e uma partida-exemplo no tabuleiro.
- **Memorizar** — você joga os lances do seu lado da variante e o adversário responde sozinho; cada lance mostra o seu porquê. Um erro destaca a peça certa, o segundo mostra o lance. No fim, 1 a 3 estrelas (3 = sem erros), guardadas no progresso; sequências de acertos ganham 🔥.
- **Comparação Eslava × Semi-Eslava** — as duas linhas lado a lado no tabuleiro, tabela de critérios, quando jogar cada uma e um quiz de situações.
- **Treino** — decisões comentadas, com filtros por abertura/variante e **modo misto** (ordem aleatória e variante oculta até a resposta).
- **Táticas** — puzzles de partidas reais; a resposta adversária é jogada automaticamente.
- **Minhas partidas** — o treino com o tabuleiro vem primeiro na página; abaixo dele ficam o diagnóstico das partidas do dono do app no Lichess e no Chess.com (só Gambito da Dama, Caro-Kann e Eslava), com os padrões encontrados e exercícios tirados das próprias partidas: decisões de abertura nas posições que mais se repetem e táticas nos momentos em que alguém errou. Também aparecem no Treino (filtro "Só posições das minhas partidas") e nas Táticas (chip "Das minhas partidas").
- **Revisão** — exercícios cujo último resultado foi com ajuda ou com solução revelada. É o único lugar onde um exercício já resolvido pode ser refeito (botão **Refazer**).
- **Progresso** — acertos de primeira, acertos com ajuda, soluções reveladas, exercícios revisados e linhas dominadas (3 estrelas), por variante; cópia de segurança e o botão **Apagar todo o progresso** (também no rodapé de todas as páginas), que pede confirmação e remove do aparelho tudo o que o app guardou.

### Exercícios já resolvidos não se repetem

No Treino, nas Táticas e em Minhas partidas, a sessão mostra só os exercícios que ainda não têm registro no progresso: se os dois primeiros de um treino já foram resolvidos, ao abrir a página de novo ela começa no terceiro. O contador mostra quantos já foram resolvidos (ex.: `2/35 resolvidos`). O exercício em tela continua visível depois de resolvido, e **Próximo**/**Anterior** pulam os já resolvidos; quando não sobra nenhum, a página avisa que o treino foi concluído. Exercícios resolvidos com erro, dica ou solução revelada voltam na **Revisão**; para refazer tudo, use **Apagar todo o progresso**. Na trilha de cada variante, os exercícios já resolvidos aparecem marcados com ✓. A regra fica em `Sessao` (`src/pages/Paginas.tsx`).

### Uso no celular

O layout foi pensado para telas pequenas (testado em 360 × 640):

- o topo ocupa uma linha só (o menu rola na horizontal); nas páginas de exercícios o título fica só para leitores de tela, os filtros do Treino começam recolhidos e os da Táticas viram uma faixa que rola na horizontal;
- o tamanho do tabuleiro é limitado à altura que sobra na tela (`useLimiteTabuleiro` em `src/lib/layout.ts`), então pergunta e tabuleiro aparecem inteiros sem rolar a página — também no Memorizar e, no computador, em telas baixas;
- o campo de digitar o lance fica atrás do botão **⌨ Digitar o lance**;
- depois de um lance, de uma dica ou da solução revelada, a página rola só o necessário para mostrar o retorno e os botões (**Tentar de novo**, **Próximo**);
- os textos explicativos das Táticas e da Revisão ficam abaixo do exercício.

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
src/data/variantes.json   trilhas (18 variantes, com `porques`: uma explicação por meio-lance)
src/data/decisoes.json    39 decisões (2 ou 3 por variante)
src/data/taticas.json     32 táticas (gerado por scripts/import-puzzles.mjs)
src/data/minhas-partidas.json  diagnóstico + 11 decisões e 24 táticas tiradas das partidas do usuário
fontes/minhas-partidas/   textos-fonte e scripts que geram minhas-partidas.json (ver o README de lá)
src/data/comparacoes.json comparação Eslava × Semi-Eslava (critérios, quando escolher, quiz)
fontes/raw/               respostas brutas da API pública de puzzles do Lichess
fontes/taticas-selecao.json  seleção e comentários escritos para cada puzzle
```

Cada exercício tem: `id` estável, `abertura`, `variante`, `dificuldade`, `pergunta`, `fen`, `pgn` (histórico desde a posição inicial), `ladoAMover`, respostas aceitas / solução em **UCI**, linhas de continuação em UCI, explicações, `dicas` progressivas e `fonte`. A notação SAN é gerada na interface.

O validador (`scripts/validate-data.mjs`) garante que:

- o PGN de cada exercício termina exatamente no FEN exibido e o lado a mover confere;
- o histórico das decisões segue a sequência da variante (a decisão pode estar num ponto da sequência ou depois dela);
- cada variante tem exatamente uma explicação (`porques`) por meio-lance;
- toda resposta aceita, lance comentado e continuação é legal a partir da posição;
- cada solução tática alterna corretamente e termina com lance do aluno;
- o histórico de cada tática confirma a abertura declarada (1.d4/1.Nf3 com c4; 1.e4 c6; d4 e c4 contra ...d5 e ...c6 para a Eslava; d4 e Bf4 contra ...Nf6 e ...g6 para o London);
- há pelo menos 2 decisões por variante e 6 táticas por abertura.

## Exercícios das minhas partidas

`src/data/minhas-partidas.json` guarda o diagnóstico (`achados`) e os exercícios tirados das partidas do usuário **raulfigueira**:

1. **Coleta** — Chess.com pela API pública (`api.chess.com/pub/player/<usuário>/games/archives`, um PGN por mês); Lichess pelo arquivo exportado no próprio site (Perfil → Exportar partidas), porque a exportação anônima pela API foi bloqueada.
2. **Filtro** — ficam só as partidas do repertório: Caro-Kann de pretas (1.e4 c6), Gambito da Dama (d4 e c4 contra ...d5, de brancas ou de pretas) e Eslava/Semi-Eslava (d4 e c4 contra ...d5 e ...c6).
3. **Desvios** — cada partida é comparada com a árvore de lances das trilhas e das decisões, para achar onde o usuário ou o adversário saiu da teoria e com que resultado.
4. **Motor** — Stockfish 17.1 (WASM, pacote npm `stockfish`, GPL, usado só fora do app) avalia cada posição dos primeiros 35 lances. Uma posição vira tática quando um lance perde pelo menos 2 peões de avaliação, a posição ainda estava em disputa e a punição é **única** (MultiPV 2: o melhor lance supera o segundo por pelo menos 1,5 peão). A solução só ganha mais lances quando os seguintes também são únicos e forçantes.
5. **Textos** — perguntas, dicas e explicações escritas à mão para cada posição; as decisões de abertura foram conferidas lance a lance com o motor (MultiPV 4).

Resultado da primeira análise (dezembro de 2026): 217 partidas do repertório (103 do Chess.com e 114 do Lichess), 7 achados, 11 decisões e 24 táticas. Para refazer com partidas novas, siga `fontes/minhas-partidas/README.md`.

O validador trata esses exercícios como os demais e exige `fonte.tipo = "minha-partida"` com o link da partida.

## Fontes e conteúdo

- **Decisões**: posições didáticas **originais**, montadas a partir de linhas teóricas clássicas e comentadas com palavras próprias. Nenhuma foi copiada de Lichess Studies.
- **Táticas**: puzzles do Lichess obtidos pelo endpoint público `api/puzzle/next` com o filtro de abertura (`angle`), por exemplo `Caro-Kann_Defense` e `Queens_Gambit_Declined_Exchange_Variation`. Cada tática traz o link do puzzle (`https://lichess.org/training/<id>`) e da partida de origem. O banco de puzzles e partidas do Lichess é distribuído sob **CC0** (database.lichess.org). A abertura foi conferida pelo histórico de lances; a variante de cada tática foi atribuída pelo histórico, e puzzles cujo histórico não batia com a classificação (ex.: uma partida rotulada "Recusado" que começou 2...dxc4) foram descartados. Duas táticas da Caro-Kann ficaram em "outras linhas" (2.Nc3/3.Nf3 e 3.Nd2 e6), por não pertencerem às cinco variantes do currículo.
  Para as novas aberturas foram baixados 180 puzzles com os filtros `Slav_Defense`, `Semi-Slav_Defense`, `London_System`, `Indian_Defense`, `East_Indian_Defense` e `Kings_Indian_Defense`; ficaram 9 da Eslava/Semi-Eslava e 7 do London contra o fianqueto, escolhidos porque cada um mostra uma ideia típica da abertura (a coluna h aberta depois de ...hxg6, a armadilha Qb3/Qxb7 da Eslava das Trocas, a ruptura ...e5 contra o bispo de f4, ...Nh5 e o par de bispos). Táticas que não se encaixam numa variante ficaram em "outras linhas".
- **Nomes e ordens de lances**: seguem a classificação de aberturas do Lichess (lichess.org/opening), por exemplo "London System" = 1.d4 Nf6 2.Nf3 g6 3.Bf4 e "Semi-Slav Defense" = 4...e6. As explicações, a comparação e o quiz são textos próprios.
- **Ordem das variantes**: escolha didática. Nenhuma estatística de frequência é afirmada: o explorador de aberturas do Lichess (explorer.lichess.ovh) passou a exigir conta para consultas automáticas.

## Licenças de terceiros

| Pacote | Uso | Licença |
| --- | --- | --- |
| chess.js 1.4 | regras, legalidade, SAN/FEN/PGN | BSD-2-Clause |
| react-chessboard 4.7 | componente de tabuleiro e peças | MIT |
| React 18, Vite 6 | interface e build | MIT |
| @fontsource/fraunces, @fontsource/space-grotesk | fontes servidas localmente | SIL OFL 1.1 |

A direção visual (editorial, alto contraste, tabuleiro roxo como protagonista) foi inspirada no aplicativo Take Take Take; nenhum logotipo, ícone, fonte ou recurso dele foi usado.
