# Exercícios das minhas partidas — como refazer

Fontes dos exercícios em `src/data/minhas-partidas.json` (aba **Minhas partidas** do app).

- `decisoes-minhas.json`: decisões de abertura escritas à mão (lances em SAN).
- `taticas-minhas-textos.json`: textos das táticas, ligados a uma partida (`url`) e a um meio-lance (`ply`).
- `achados.json`: diagnóstico mostrado na página e os exercícios de cada achado.
- `scripts/`: o pipeline usado para gerar tudo.

Os PGNs das partidas **não** ficam no repositório. Para refazer:

1. Crie uma pasta de trabalho vazia fora do repositório e rode os scripts a partir dela.
2. Baixe as partidas:
   - Chess.com: `https://api.chess.com/pub/player/<usuário>/games/archives` lista os meses; acrescente `/pgn` a cada um.
   - Lichess: no perfil, use **Exportar partidas** (a exportação anônima pela API pode ser bloqueada).
3. `node <repo>/fontes/minhas-partidas/scripts/filtrar.mjs repertorio-todas.json chesscom.pgn lichess.pgn` grava as partidas do repertório.
4. `node .../desvios.mjs` mostra onde cada partida saiu das trilhas do app.
5. Instale o Stockfish em WASM numa pasta à parte (`npm install stockfish@17`) e aponte a variável `STOCKFISH_JS` para `node_modules/stockfish/src/stockfish-17.1-lite-single-*.js`.
   - `node .../analisar.mjs repertorio-todas.json analise.json` avalia os primeiros 35 lances de cada partida.
   - `node .../candidatos.mjs analise.json` lista os lances que perderam 2 ou mais peões de avaliação.
   - `node .../aprofundar.mjs candidatos.json aprofundados.json` mantém só as soluções únicas (MultiPV 2, diferença de 1,5 peão ou mais).
   - `node .../verificar.mjs posicoes.txt` confere posições de abertura (uma linha de lances SAN por posição; opcionalmente `| lance1 lance2`).
6. Copie os três JSON desta pasta para a pasta de trabalho, escreva ou ajuste os textos e rode `montar-decisoes.mjs` e depois `montar-minhas.mjs`. Por fim, `npm run validate` no repositório.

O Stockfish (GPL) só é usado nessa etapa offline; ele não faz parte do app.
