import { RETICULA, type Diseno, type Textura } from './diseno.ts';
import { ALTO, matriz } from './letras.ts';

/** Gráfica de tejido: un índice de color por puntada, como en un programa de máquina. */
export interface Grafica {
  columnas: number;
  pasadas: number;
  puntos: Uint8Array;
  paleta: [number, number, number][];
  textura?: Textura;
}

const rgb = (h: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];

/** Primera pasada de cada franja. Siempre quedan separadas: grosorMaximo garantiza que caben. */
function posiciones(d: Diseno, P: number): number[] {
  const { franjas: n, grosor: g } = d, cuello = d.pieza === 'cuello', total = n * g;
  // En un cuello puesto sólo se ve la mitad exterior; las franjas viven ahí.
  const ini = cuello ? P - 23 : 0, util = cuello ? 21 : P;
  if (d.distribucion === 'repartidas') {
    const hueco = Math.max(n + 1, util - total) / (n + 1);
    return Array.from({ length: n }, (_, f) => ini + Math.round(hueco * (f + 1) + f * g));
  }
  const hueco = Math.max(1, Math.min(g, Math.floor((util - total) / n)));
  if (d.distribucion === 'centro') {
    const x = ini + Math.round((util - total - hueco * (n - 1)) / 2);
    return Array.from({ length: n }, (_, f) => x + f * (g + hueco));
  }
  // Orilla: en el cuello, desde el borde exterior; en cintas y pretinas, alternando los dos bordes.
  if (cuello) return Array.from({ length: n }, (_, f) => P - 2 - g - f * (g + hueco));
  return Array.from({ length: n }, (_, f) => { const k = (f >> 1) * (g + hueco) + 1; return f % 2 ? k : P - k - g; });
}

export function graficar(d: Diseno): Grafica {
  const [C, P] = RETICULA[d.pieza];
  const puntos = new Uint8Array(C * P);
  const paleta = [rgb(d.base), ...d.secundarios.map(rgb), rgb(d.colorLetras)];
  const nSec = d.secundarios.length;
  const iLetra = paleta.length - 1;

  if (d.patron === 'franjas') {
    for (const [f, ini] of posiciones(d, P).entries())
      for (let g = 0; g < d.grosor; g++) {
        const p = ini + g;
        if (p >= 0 && p < P) puntos.fill(1 + (f % nSec), p * C, p * C + C);
      }
  } else if (d.patron !== 'liso') {
    const e = d.grosor + 1;
    for (let p = 0; p < P; p++)
      for (let c = 0; c < C; c++) {
        let k = -1;
        if (d.patron === 'damero') {
          const a = Math.floor(c / e), b = Math.floor(p / e);
          if ((a + b) % 2) k = b;
        } else if (d.patron === 'zigzag') {
          const T = e * 4, m = c % T;
          const y = p + (m < T / 2 ? m : T - m);
          if (y % (e * 3) < e) k = Math.floor(y / (e * 3));
        } else {
          const T = e * 3, fila = Math.floor(p / T);
          const x = (c + (fila % 2 ? T / 2 : 0)) % T - T / 2 + 0.5, y = (p % T) - T / 2 + 0.5;
          if (x * x + y * y < (e * 0.85) ** 2) k = fila;
        }
        if (k >= 0) puntos[p * C + c] = 1 + (k % nSec);
      }
  }

  const texto = d.letras.trim();
  if (texto) {
    const m = matriz(texto);
    const ancho = m[0].length;
    const esc = d.pieza === 'pretina' ? 2 : 1;
    const pasada = d.pieza === 'cuello' ? 8 : Math.round((P - ALTO * esc) / 2);
    const inicios = d.pieza === 'cuello'
      // El largo corre de derecha a izquierda de quien lo mira de frente.
      ? { derecha: [15], izquierda: [C - 15 - ancho], ambas: [15, C - 15 - ancho], centro: [Math.round((C - ancho) / 2)] }[d.lado]
      : Array.from({ length: Math.ceil(C / (ancho * esc + 26)) }, (_, i) => 14 + i * (ancho * esc + 26));
    // Sobre damero, zigzag o puntos el texto lleva un panel liso de orilla a orilla; sobre franjas basta un margen.
    const panel = d.patron !== 'liso' && d.patron !== 'franjas';
    for (const x0 of inicios) {
      if (panel) for (let y = 0; y < P; y++) puntos.fill(0, y * C + Math.max(0, x0 - 4), y * C + Math.min(C, x0 + ancho * esc + 4));
      for (let f = -2; f < ALTO * esc + 2; f++)
        for (let c = -2; c < ancho * esc + 2; c++) {
          const x = x0 + c, y = pasada + f;
          if (x < 0 || x >= C || y < 0 || y >= P) continue;
          const on = f >= 0 && c >= 0 && f < ALTO * esc && c < ancho * esc && m[Math.floor(f / esc)][Math.floor(c / esc)];
          if (on) puntos[y * C + x] = iLetra;
          else if (d.patron !== 'liso') puntos[y * C + x] = 0;
        }
    }
  }
  return { columnas: C, pasadas: P, puntos, paleta, textura: d.textura };
}
