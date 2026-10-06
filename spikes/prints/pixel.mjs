// Spike da fase 01 (parte C): le pixels de um PNG sem dependencia, para tirar
// cor exata e medida exata de um print (o olho do agente erra ~5 por canal).
//
//   node spikes/prints/pixel.mjs <png> <x> <y>            cor de um pixel
//   node spikes/prints/pixel.mjs <png> linha <y> <x0> <x1>   trechos de cor numa linha
//   node spikes/prints/pixel.mjs <png> coluna <x> <y0> <y1>  trechos de cor numa coluna
//   node spikes/prints/pixel.mjs <png> recortar <x> <y> <l> <a> <saida.png> [escala]
//       recorta (e amplia por vizinho mais proximo) para ler detalhe com o Read
//
// Coordenadas em pixels do arquivo (num print 2x, o dobro dos px de CSS).
import { readFileSync, writeFileSync } from "node:fs";
import { deflateSync, inflateSync } from "node:zlib";

function decodificar(caminho) {
  const b = readFileSync(caminho);
  let pos = 8;
  let largura = 0, altura = 0, tipo = 0, paleta = null;
  const dados = [];
  while (pos < b.length) {
    const tam = b.readUInt32BE(pos);
    const nome = b.toString("ascii", pos + 4, pos + 8);
    const corpo = b.subarray(pos + 8, pos + 8 + tam);
    if (nome === "IHDR") {
      largura = corpo.readUInt32BE(0);
      altura = corpo.readUInt32BE(4);
      if (corpo[8] !== 8 || corpo[12] !== 0) throw new Error("so PNG de 8 bits sem entrelacamento");
      tipo = corpo[9];
    } else if (nome === "PLTE") paleta = corpo;
    else if (nome === "IDAT") dados.push(corpo);
    pos += 12 + tam;
  }
  const canais = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[tipo];
  const cru = inflateSync(Buffer.concat(dados));
  const linha = largura * canais;
  const px = Buffer.alloc(altura * linha);
  for (let y = 0; y < altura; y += 1) {
    const filtro = cru[y * (linha + 1)];
    for (let i = 0; i < linha; i += 1) {
      const x = cru[y * (linha + 1) + 1 + i];
      const a = i >= canais ? px[y * linha + i - canais] : 0;
      const c = y > 0 ? px[(y - 1) * linha + i] : 0;
      const d = y > 0 && i >= canais ? px[(y - 1) * linha + i - canais] : 0;
      const p = a + c - d;
      const pa = Math.abs(p - a), pb = Math.abs(p - c), pc = Math.abs(p - d);
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? c : d;
      const pred = [0, a, c, (a + c) >> 1, paeth][filtro];
      px[y * linha + i] = (x + pred) & 0xff;
    }
  }
  const cor = (x, y) => {
    const o = y * linha + x * canais;
    if (tipo === 3) return [...paleta.subarray(px[o] * 3, px[o] * 3 + 3)];
    if (canais <= 2) return [px[o], px[o], px[o]];
    return [px[o], px[o + 1], px[o + 2]];
  };
  return { largura, altura, cor };
}

const hex = (rgb) => `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`;

function trechos(img, fixo, de, ate, horizontal) {
  const saida = [];
  let atual = null;
  for (let i = de; i <= ate; i += 1) {
    const h = hex(horizontal ? img.cor(i, fixo) : img.cor(fixo, i));
    if (atual && atual.cor === h) atual.fim = i;
    else saida.push((atual = { cor: h, inicio: i, fim: i }));
  }
  for (const t of saida) console.log(`${t.cor}  ${t.inicio}..${t.fim}  (${t.fim - t.inicio + 1} px)`);
}

const TABELA_CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = TABELA_CRC[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pedaco(nome, corpo) {
  const tam = Buffer.alloc(4);
  tam.writeUInt32BE(corpo.length);
  const tipoECorpo = Buffer.concat([Buffer.from(nome, "ascii"), corpo]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(tipoECorpo));
  return Buffer.concat([tam, tipoECorpo, crc]);
}

function recortar(img, x0, y0, l, a, saida, escala) {
  const L = l * escala, A = a * escala;
  const cru = Buffer.alloc(A * (L * 3 + 1));
  for (let y = 0; y < A; y += 1) {
    for (let x = 0; x < L; x += 1) {
      const rgb = img.cor(x0 + Math.floor(x / escala), y0 + Math.floor(y / escala));
      rgb.forEach((v, i) => { cru[y * (L * 3 + 1) + 1 + x * 3 + i] = v; });
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(L, 0);
  ihdr.writeUInt32BE(A, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pedaco("IHDR", ihdr),
    pedaco("IDAT", deflateSync(cru)),
    pedaco("IEND", Buffer.alloc(0)),
  ]);
  writeFileSync(saida, png);
  console.log(`${saida}: ${L} x ${A}`);
}

const [arquivo, a, b, c, d, e, f, g] = process.argv.slice(2);
const img = decodificar(arquivo);
console.log(`${arquivo}: ${img.largura} x ${img.altura}`);
if (a === "recortar") recortar(img, Number(b), Number(c), Number(d), Number(e), f, Number(g ?? 1));
else if (a === "linha") trechos(img, Number(b), Number(c), Number(d), true);
else if (a === "coluna") trechos(img, Number(b), Number(c), Number(d), false);
else console.log(hex(img.cor(Number(a), Number(b))));
