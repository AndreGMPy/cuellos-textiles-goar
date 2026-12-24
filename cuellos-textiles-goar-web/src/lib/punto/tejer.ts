import type { Diseno } from './diseno.ts';
import { graficar } from './grafica.ts';
import { formar, SIN_ZOOM, type Camara, type Vista } from './forma.ts';
import { pintar } from './pintar.ts';

/** Dibuja un diseño en RGBA. Con `suave` = 2 se teje al doble y se promedia: orillas y puntadas sin dientes. */
export function tejer(d: Diseno, vista: Vista, ancho: number, alto: number, suave: 1 | 2 = 1, cam: Camara = SIN_ZOOM): Uint8ClampedArray<ArrayBuffer> {
  const W = ancho * suave, H = alto * suave, g = new Uint8ClampedArray(W * H * 4);
  pintar(graficar(d), formar(d.pieza, vista, W, H, cam), g);
  if (suave === 1) return g;
  const r = new Uint8ClampedArray(ancho * alto * 4), fila = W * 4;
  for (let y = 0, o = 0; y < alto; y++) for (let x = 0; x < ancho; x++, o += 4) {
    const i = y * 2 * fila + x * 8;
    let a = 0, b = 0, c = 0, n = 0;
    for (const k of [i, i + 4, i + fila, i + fila + 4]) if (g[k + 3]) { a += g[k]; b += g[k + 1]; c += g[k + 2]; n++; }
    if (n) { r[o] = a / n; r[o + 1] = b / n; r[o + 2] = c / n; r[o + 3] = (n * 255) / 4; }
  }
  return r;
}
