import type { APIRoute } from 'astro';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { FRANJA, catalogoPDF, recuadro } from '@/lib/pdf';
import { normalizar } from '@/lib/punto/diseno';
import { tejer } from '@/lib/punto/tejer';
import estudio from '@/data/es/estudio.json';
import { imagenes, productos, rutaImagen } from '@/lib/datos';
/** Se genera en cada compilación con los precios vigentes: no hay que editar el PDF a mano. */
export const GET: APIRoute = async () => {
  const p = (r: string) => resolve(process.cwd(), r), b64 = (r: string) => readFile(p(r), 'base64');
  const [display, texto, negrita] = await Promise.all(['besley-600', 'archivo-400', 'archivo-600'].map((n) => b64(`public/fuentes/${n}.ttf`)));
  const foto = async (k: string, familia: string) => {
    const ruta = p(rutaImagen(imagenes[k])), { cw, fh } = recuadro(familia), alto = 560, ancho = Math.round((alto * cw) / fh);
    // Si la pieza es apaisada y cabe, se recorta el fondo sobrante de arriba y abajo para verla más grande.
    const { width: w = 0, height: h = 0 } = await sharp(ruta).metadata(), alta = Math.round((w * fh) / cw);
    if (alta < h) {
      const { info: c } = await sharp(ruta).trim({ threshold: 40 }).toBuffer({ resolveWithObject: true }), arriba = -(c.trimOffsetTop ?? 0);
      if (c.height * 1.08 <= alta) {
        const top = Math.min(h - alta, Math.max(0, Math.round(arriba + c.height / 2 - alta / 2)));
        return new Uint8Array(await sharp(ruta).extract({ left: 0, top, width: w, height: alta }).resize(ancho, alto).jpeg({ quality: 82 }).toBuffer());
      }
    }
    // Los productos se ven completos y su propio fondo se extiende hasta el borde del recuadro.
    const { data, info } = await sharp(ruta).resize(ancho, alto, { fit: 'inside' }).toBuffer({ resolveWithObject: true }), x = ancho - info.width, y = alto - info.height;
    return new Uint8Array(await sharp(data).extend({ left: x >> 1, right: x - (x >> 1), top: y >> 1, bottom: y - (y >> 1), extendWith: 'copy' }).jpeg({ quality: 82 }).toBuffer());
  };
  const claves = new Map(productos.filter((x) => x.estado === 'publicado').map((x) => [x.imagenes[0], x.familia]));
  const fotos = Object.fromEntries(await Promise.all([...claves].map(async ([k, f]) => [k, await foto(k, f)] as const)));
  const de = (k: string) => p(rutaImagen(imagenes[k])), listo = async (i: ReturnType<typeof sharp>, quality = 82) => new Uint8Array(await i.jpeg({ quality, mozjpeg: true }).toBuffer());
  const portada = await listo(sharp(de('portada-movil')).resize(1240, Math.round((1240 * (279.4 - 29)) / 215.9), { fit: 'cover', position: 'top' }), 84);
  // Cabeceras: la foto ocupa el lado derecho y se funde con su propio fondo, donde va el título.
  const [fw, fhp] = [1500, Math.round((1500 * FRANJA) / 215.9)];
  const franja = async (k: string, top: number, velo = 160) => {
    const i = sharp(de(k)), { width = 0, height = 0 } = await i.metadata(), al = Math.round((width * fhp) / (width > height * 1.8 ? fw : fw * 0.48));
    const b = await i.extract({ left: 0, top: Math.round((height - al) * top), width, height: al }).resize({ height: fhp }).toBuffer(), w = (await sharp(b).metadata()).width!;
    const vel = Buffer.from(`<svg width="${fw}" height="${fhp}"><defs><linearGradient id="g"><stop offset="0" stop-color="#ebe7e2"/><stop offset="1" stop-color="#ebe7e2" stop-opacity="0"/></linearGradient></defs><rect x="${fw - w}" width="${velo}" height="${fhp}" fill="url(#g)"/></svg>`);
    return listo(sharp({ create: { width: fw, height: fhp, channels: 3, background: '#ebe7e2' } }).composite([{ input: b, left: fw - w, top: 0 }, ...(w < fw ? [{ input: vel }] : [])]));
  };
  const franjas = { cuellos: await franja('cuellos-en-abanico', 0.35), cintas: await franja('hilos-y-cinta', 0.62), 'pretinas-y-punos': await franja('hilos-y-cinta', 0.62), 'prendas-de-punto': await franja('prendas-componentes', 0.12, 26) };
  // Tres diseños hechos con el motor del estudio
  const dib = async (id: string, w: number, h: number) => sharp(Buffer.from(tejer(normalizar(estudio.disenos.find((x) => x.id === id)!.d), 'puesto', w, h, 2).buffer), { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
  const [d1, d2, d3] = await Promise.all([dib('deportivo-tres-colores', 1000, 750), dib('con-iniciales', 520, 390), dib('rombos-arena', 520, 390)]);
  const dibujos = await listo(sharp({ create: { width: 1500, height: Math.round((1500 * 150) / 215.9), channels: 3, background: '#ebe7e2' } }).composite([{ input: d1, left: 10, top: 150 }, { input: d2, left: 950, top: 90 }, { input: d3, left: 950, top: 560 }]));
  const t = await sharp(p('src/assets/texturas/banda-goar.webp')).resize({ height: 260 }).toBuffer(), a = (await sharp(t).metadata()).width!;
  const tira = await sharp({ create: { width: a * 2, height: 260, channels: 3, background: '#16243f' } }).composite([0, 1].map((i) => ({ input: t, left: i * a, top: 0 }))).png().toBuffer();
  const banda = new Uint8Array(await sharp(tira).extract({ left: 0, top: 0, width: Math.round((260 * 215.9) / 29), height: 260 }).jpeg({ quality: 78 }).toBuffer());
  const logo = new Uint8Array(await sharp(p('src/assets/marca/goar.png')).resize(420).png().toBuffer());
  const doc = catalogoPDF({ display, texto, negrita }, { logo, banda, portada, estudio: dibujos, franjas, fotos });
  return new Response(doc.output('arraybuffer'), { headers: { 'Content-Type': 'application/pdf' } });
};
