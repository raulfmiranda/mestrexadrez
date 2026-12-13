// Gera os ícones PNG do app (manifesto PWA e ícone da tela inicial) a partir do
// mesmo desenho do favicon.svg, sem dependências: desenha pixel a pixel e grava PNG com zlib.
// Uso: node scripts/gerar-icones.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const ROXO = [0x4b, 0x36, 0xc9];
const LILAS = [0xcf, 0xc8, 0xf5];
const ROSA = [0xff, 0x5f, 0xd2];

/**
 * Desenho em coordenadas 0..32 (as do favicon.svg).
 * `cheio`: fundo quadrado sem cantos arredondados e motivo reduzido à zona segura (ícone "maskable").
 */
function cor(x, y, cheio) {
  // fundo arredondado (rx=7) no ícone normal
  if (!cheio) {
    const r = 7;
    const cx = Math.min(Math.max(x, r), 32 - r);
    const cy = Math.min(Math.max(y, r), 32 - r);
    if ((x - cx) ** 2 + (y - cy) ** 2 > r * r) return null;
  }
  // no maskable o motivo ocupa 70% do centro (zona segura = círculo de 80%)
  const e = cheio ? 0.7 : 1;
  const u = (x - 16) / e + 16;
  const v = (y - 16) / e + 16;
  if ((u - 22) ** 2 + (v - 10) ** 2 <= 16) return ROSA;
  if ((u >= 4 && u < 16 && v >= 4 && v < 16) || (u >= 16 && u < 28 && v >= 16 && v < 28)) return LILAS;
  return ROXO;
}

function crc32(buf) {
  let c = ~0;
  for (const b of buf) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function bloco(tipo, dados) {
  const t = Buffer.from(tipo, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(dados.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, dados])));
  return Buffer.concat([len, t, dados, crc]);
}

function png(tamanho, cheio) {
  const SS = 4; // supersampling para bordas suaves
  const linhas = [];
  for (let py = 0; py < tamanho; py++) {
    const linha = Buffer.alloc(1 + tamanho * 4); // filtro 0 + RGBA
    for (let px = 0; px < tamanho; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++)
        for (let sx = 0; sx < SS; sx++) {
          const c = cor(((px + (sx + 0.5) / SS) / tamanho) * 32, ((py + (sy + 0.5) / SS) / tamanho) * 32, cheio);
          if (c) {
            r += c[0];
            g += c[1];
            b += c[2];
            a++;
          }
        }
      const o = 1 + px * 4;
      if (a) {
        linha[o] = Math.round(r / a);
        linha[o + 1] = Math.round(g / a);
        linha[o + 2] = Math.round(b / a);
      }
      linha[o + 3] = Math.round((a / (SS * SS)) * 255);
    }
    linhas.push(linha);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(tamanho, 0);
  ihdr.writeUInt32BE(tamanho, 4);
  ihdr[8] = 8; // bits por canal
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloco('IHDR', ihdr),
    bloco('IDAT', deflateSync(Buffer.concat(linhas), { level: 9 })),
    bloco('IEND', Buffer.alloc(0)),
  ]);
}

const destino = new URL('../public/icons/', import.meta.url);
mkdirSync(destino, { recursive: true });
const saidas = [
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['maskable-192.png', 192, true],
  ['maskable-512.png', 512, true],
  ['apple-touch-icon.png', 180, true],
];
for (const [nome, t, cheio] of saidas) {
  writeFileSync(new URL(nome, destino), png(t, cheio));
  console.log(`public/icons/${nome} (${t}x${t})`);
}
