import type { ImageMetadata } from 'astro';
import { imagenes, rutaImagen } from './datos.ts';
import propuestas from 'virtual:fotos-aprobadas';
// Las fotos de propuestas sin aprobar quedan fuera de la compilación. Las aprobadas entran solas (ver astro.config.mjs).
const archivos = { ...propuestas, ...import.meta.glob<{ default: ImageMetadata }>([
  '/src/assets/productos/*.{webp,png,jpg,jpeg,avif}',
  '/assets-goar-v2/productos/{cuellos,cintas,pretinas,punos,prendas}/*.webp',
  '/assets-goar-v2/{hero,texturas}/*.webp',
  '!/assets-goar-v2/productos/cuellos/cuello-geometrico-jacquard.webp',
  '!/assets-goar-v2/productos/cintas/cinta-geometrica.webp',
  '!/assets-goar-v2/productos/pretinas/{pretina-rayada,conjunto-de-cuello-punos-y-pretina}.webp',
  '!/assets-goar-v2/productos/prendas/playera-azul-marino.webp',
], { eager: true }) };
export function imagen(clave: string) {
  const i = imagenes[clave];
  const m = i && archivos[`/${rutaImagen(i)}`];
  if (!m) throw new Error(`La imagen "${clave}" no está en src/data/es/imagenes.json, falta su archivo o es una propuesta sin aprobar.`);
  return { ...i, src: m.default };
}
