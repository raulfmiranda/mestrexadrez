import fs from 'node:fs';
const arquivos = process.argv.slice(2);
const todas = arquivos.flatMap((f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : []));
const out = [];
for (const g of todas) {
  const meu = (i) => (i % 2 === 0) === (g.cor === 'w'); // lance i é meu?
  for (let i = 0; i + 1 < g.evs.length; i++) {
    const a = g.evs[i], b = g.evs[i + 1];
    if (!a || !b) continue;
    const antes = a.cp, depois = -b.cp; // do ponto de vista de quem jogou o lance i
    const perda = antes - depois;
    if (perda < 200 || antes < -200 || antes > 300) continue;
    // posição i+1: quem joga agora tem a chance de punir
    const punidor = i + 1; // índice do lance que deveria punir
    const jogado = g.lances[punidor];
    const melhorUci = b.pv[0];
    // o lance jogado na partida foi o do motor? (comparação aproximada pelo destino)
    const c = g.evs[punidor + 1];
    const aproveitou = c ? (b.cp - -c.cp) < 80 : null;
    const tipo = meu(i) ? (aproveitou ? 'meu-erro-punido' : 'meu-erro-nao-punido') : (aproveitou ? 'erro-dele-aproveitei' : 'erro-dele-perdi');
    out.push({ tipo, perda, ganho: b.cp, lance: Math.floor(punidor / 2) + 1, ply: punidor, rep: g.rep, cor: g.cor, url: g.url, data: g.data, plataforma: g.plataforma ?? 'Chess.com', resultado: g.resultado, fen: g.fens[punidor], pv: b.pv, jogado, lances: g.lances.slice(0, punidor) });
  }
}
const ordem = { 'meu-erro-punido': 0, 'erro-dele-perdi': 1, 'meu-erro-nao-punido': 2, 'erro-dele-aproveitei': 3 };
out.sort((x, y) => ordem[x.tipo] - ordem[y.tipo] || x.lance - y.lance);
fs.writeFileSync('candidatos.json', JSON.stringify(out, null, 1));
const cont = {}; for (const o of out) cont[o.tipo] = (cont[o.tipo] || 0) + 1;
console.log(todas.length, 'partidas analisadas;', out.length, 'candidatos', cont);
const porRep = {}; for (const o of out.filter(o=>o.lance<=25)) { const k = o.rep + ' ' + o.tipo; porRep[k] = (porRep[k] || 0) + 1; } console.log(porRep);
