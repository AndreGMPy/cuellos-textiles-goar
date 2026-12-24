import type { Grafica } from './grafica.ts';
import type { Forma } from './forma.ts';

/** Ruido determinista por puntada: el hilo real nunca tiene un tono perfectamente parejo. */
const ruido = (a: number, b: number) => {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

/**
 * Color de un punto del tejido. (x, y) en puntadas; escribe en `s`.
 * Cada puntada de jersey son dos hebras en V que se asoman sobre la pasada siguiente.
 */
export function puntada(g: Grafica, x: number, y: number, soloBase: boolean, s: Float32Array): void {
  const col = Math.floor(x), fx = x - col, d = Math.abs(fx - 0.5) * 2;
  const yy = y - d * 0.62 + 0.31, pas = Math.floor(yy), fy = yy - pas;
  const c = Math.min(g.columnas - 1, Math.max(0, col)), p = Math.min(g.pasadas - 1, Math.max(0, pas));
  const [r, gg, b] = g.paleta[soloBase ? 0 : g.puntos[p * g.columnas + c]];
  // Fibra: variación fina dentro de cada hebra. A distancia se funde; con zoom se lee como hilo.
  const fibra = 0.93 + 0.14 * ruido(col * 17 + Math.floor(d * 9), pas * 13 + Math.floor((fy + d * 0.7) * 7));
  const n = (0.95 + 0.1 * ruido(col, pas)) * fibra;
  let hebra = Math.sin(Math.PI * Math.min(1, Math.max(0, d * 0.92 + 0.04)));     // redondez de cada hebra
  let largo = 0.72 + 0.28 * Math.sin(Math.PI * fy);                               // hundimiento entre pasadas
  let relieve = 1;
  if (g.textura === 'canale') {
    // Tres columnas al derecho y dos al revés: las del revés se hunden y muestran el hilo atravesado.
    const m = ((col % 5) + 5) % 5;
    if (m < 3) relieve = 0.8 + 0.34 * Math.sin((Math.PI * (m + fx)) / 3);
    else { const w = (m - 3 + fx) / 2, h = y - Math.floor(y); hebra = 0.35 + 0.65 * Math.sin(Math.PI * h); largo = 0.92; relieve = 0.78 - 0.2 * Math.sin(Math.PI * w); }
  } else if (g.textura === 'rombos') {
    // Cordón realzado en diagonal y cojín suave dentro de cada rombo.
    const T = 14, a = (((col + pas) % T) + T) % T, b = (((col - pas) % T) + T) % T;
    if (!a || !b) relieve = 1.24;
    else if (a === 1 || b === T - 1) relieve = 0.7;
    else if (a === T - 1 || b === 1) relieve = 0.86;
    else relieve = 0.9 + 0.14 * Math.sin((Math.PI * a) / T) * Math.sin((Math.PI * b) / T);
  }
  const torsion = 0.955 + 0.045 * Math.sin((fy * 3 + (fx < 0.5 ? fx : -fx) * 5) * Math.PI * 2);
  const k = (0.5 + 0.56 * hebra) * largo * torsion * n * relieve;
  // Los tonos oscuros necesitan un brillo aditivo para que se lea la puntada.
  const brillo = 15 * hebra * largo * relieve;
  s[0] = r * k + brillo; s[1] = gg * k + brillo; s[2] = b * k + brillo;
}

export function pintar(g: Grafica, f: Forma, px: Uint8ClampedArray): void {
  const s = new Float32Array(3);
  for (let i = 0, o = 0; i < f.zona.length; i++, o += 4) {
    const z = f.zona[i];
    if (!z) { px[o + 3] = 0; continue; }
    puntada(g, f.u[i] * g.columnas, f.v[i] * g.pasadas, z === 2, s);
    const l = f.luz[i] * 1.12;
    px[o] = s[0] * l; px[o + 1] = s[1] * l; px[o + 2] = s[2] * l; px[o + 3] = 255;
  }
}
