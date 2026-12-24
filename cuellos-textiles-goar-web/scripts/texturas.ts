/** Texturas de punto generadas con el mismo motor del estudio: node scripts/texturas.ts */
import sharp from 'sharp';
import { puntada } from '../src/lib/punto/pintar.ts';
import { matriz } from '../src/lib/punto/letras.ts';
import type { Grafica } from '../src/lib/punto/grafica.ts';
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
const MAR = '#16243f', BLA = '#f3f1ec', ORO = '#c9973a';
async function tejer(columnas: number, pasadas: number, paleta: string[], f: (c: number, p: number) => number, pw: number, ph: number, luz: (x: number, y: number) => number) {
  const puntos = new Uint8Array(columnas * pasadas);
  for (let p = 0; p < pasadas; p++) for (let c = 0; c < columnas; c++) puntos[p * columnas + c] = f(c, p);
  const g: Grafica = { columnas, pasadas, puntos, paleta: paleta.map(rgb), textura: 'lisa' }, W = columnas * pw, H = pasadas * ph, b = Buffer.alloc(W * H * 3), s = new Float32Array(3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    puntada(g, (x + 0.5) / pw, (y + 0.5) / ph, false, s);
    for (let k = 0; k < 3; k++) b[(y * W + x) * 3 + k] = Math.max(0, Math.min(255, s[k] * luz(x / W, y / H)));
  }
  return sharp(b, { raw: { width: W, height: H, channels: 3 } });
}
// Banda de marca: se repite sin costura.
const m = matriz('GOAR'), M = 36;
await (await tejer(M * 2, 21, [MAR, BLA, ORO], (c, p) => {
  if (p === 2 || p === 3 || p === 17 || p === 18) return 1;
  if (p === 5 || p === 15) return c % 2 ? 0 : 2;
  const x = (c % M) - 7;
  return p >= 7 && p < 14 && x >= 0 && x < m[0].length && m[p - 7][x] ? 1 : 0;
}, 24, 20, () => 1.12)).webp({ quality: 72 }).toFile('src/assets/texturas/banda-goar.webp');
// Imagen para compartir en redes (1200×630): la portada del sitio con su banda.
const banda = await sharp('src/assets/texturas/banda-goar.webp').resize({ height: 107 }).toBuffer(), ba = (await sharp(banda).metadata()).width!;
const tira = await sharp(await sharp({ create: { width: ba * 3, height: 107, channels: 3, background: MAR } }).composite([0, 1, 2].map((i) => ({ input: banda, left: i * ba, top: 0 }))).png().toBuffer()).extract({ left: 0, top: 0, width: 1200, height: 107 }).toBuffer();
const portada = await sharp('assets-goar-v2/hero/hero-textil-industrial-01.webp').resize(1200, 523).toBuffer();
const t = (y: number, s: number, x: string, w = 700, c = '#0f1f38') => `<text x="60" y="${y}" font-family="Georgia,serif" font-size="${s}" font-weight="${w}" fill="${c}">${x}</text>`;
const svg = `<svg width="1200" height="630">${t(170, 58, 'Cuellos, cintas')}${t(238, 58, 'y pretinas de')}${t(306, 58, 'punto tejido')}${t(364, 28, 'Por mayoreo, desde 100 piezas', 400, '#3c4759')}${t(404, 28, 'Moroleón, Guanajuato', 400, '#3c4759')}</svg>`;
await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#ebe7e2' } }).composite([{ input: portada, left: 0, top: 0 }, { input: tira, left: 0, top: 523 }, { input: Buffer.from(svg), left: 0, top: 0 }]).jpeg({ quality: 84, mozjpeg: true }).toFile('public/compartir.jpg');
// Icono del sitio: la G de GOAR en puntadas.
const G = matriz('G');
await (await tejer(11, 11, [MAR, BLA], (c, p) => (p >= 2 && p < 9 && c >= 3 && c < 8 && G[p - 2][c - 3] ? 1 : 0), 24, 24, () => 1.15)).resize(96, 96).png().toFile('public/icono.png');
console.log('listo', ba);
