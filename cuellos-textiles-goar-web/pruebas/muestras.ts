/** Genera una hoja de muestras del motor de punto: node pruebas/muestras.ts <salida.png> */
import sharp from 'sharp';
import { graficar } from '../src/lib/punto/grafica.ts';
import { formar } from '../src/lib/punto/forma.ts';
import { pintar } from '../src/lib/punto/pintar.ts';
import { normalizar } from '../src/lib/punto/diseno.ts';
const W = 1400, H = 1050, casos: [object, 'puesto' | 'extendido'][] = [
  [{ pieza: 'cuello' }, 'puesto'], [{ pieza: 'cuello', letras: 'GOAR', patron: 'liso', base: '#f3f1ec', colorLetras: '#16243f' }, 'puesto'],
  [{ pieza: 'cinta', franjas: 2, grosor: 3 }, 'puesto'], [{ pieza: 'pretina', franjas: 1, grosor: 6, secundarios: ['#c9973a'] }, 'puesto'],
  [{ pieza: 'cuello', letras: 'GOAR' }, 'extendido'], [{ pieza: 'cinta', patron: 'zigzag', secundarios: ['#b81f2d', '#f3f1ec'], letras: 'GOAR' }, 'extendido'],
];
const t0 = performance.now();
const comp = await Promise.all(casos.map(async ([d, v], i) => {
  const g = graficar(normalizar(d)), f = formar(normalizar(d).pieza, v, W, H), px = new Uint8ClampedArray(W * H * 4);
  const t = performance.now(); pintar(g, f, px); console.log(i, 'pintar ms', Math.round(performance.now() - t));
  return { input: await sharp(Buffer.from(px.buffer), { raw: { width: W, height: H, channels: 4 } }).resize(W / 2).png().toBuffer(), left: (i % 2) * W / 2, top: Math.floor(i / 2) * H / 2 };
}));
await sharp({ create: { width: W, height: H * 1.5, channels: 3, background: '#e9e7e2' } }).composite(comp).png().toFile(process.argv[2]);
console.log('total ms', Math.round(performance.now() - t0));
