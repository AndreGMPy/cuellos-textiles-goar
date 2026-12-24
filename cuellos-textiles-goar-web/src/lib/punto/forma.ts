import type { Pieza } from './diseno.ts';

/**
 * Proyección de la pieza: por cada píxel guarda en qué punto del tejido cae y cuánta luz recibe.
 * Se calcula una sola vez por pieza, vista y tamaño; cambiar colores sólo vuelve a pintar.
 */
export interface Forma {
  ancho: number;
  alto: number;
  u: Float32Array;
  v: Float32Array;
  luz: Float32Array;
  /** 0 vacío · 1 tejido con diseño · 2 revés o canto (color base) */
  zona: Uint8Array;
}
export type Vista = 'puesto' | 'extendido';
/** Acercamiento: z veces, y desplazamiento en fracciones del recuadro. */
export interface Camara { z: number; x: number; y: number }
export const SIN_ZOOM: Camara = { z: 1, x: 0, y: 0 };
type V3 = [number, number, number];
interface Malla { f: (s: number, t: number) => V3; nu: number; nv: number; zona: 1 | 2; reves?: boolean; uv?: (s: number, t: number) => [number, number]; sombra?: (s: number, t: number) => number }

const TAU = Math.PI * 2;
const suave = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const norma = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

function cuello(): { mallas: Malla[]; giro: number } {
  // s: -1..1 a lo largo (0 = nuca); t: 0 doblez, 1 orilla exterior.
  const aro = (th: number, r = 1): V3 => {
    const frente = (1 - Math.cos(th)) / 2;
    return [Math.sin(th) * r, 0.42 * (1 - frente) ** 1.15, -Math.cos(th) * 0.8 * r];
  };
  const hoja: Malla = {
    zona: 1, reves: true, nu: 260, nv: 40,
    f: (s, t) => {
      const k = Math.abs(s), punta = k ** 7;
      const th = s * (Math.PI - 0.012 - t * (0.2 + 0.3 * punta));
      const p = aro(th);
      const doblez = Math.sin(Math.min(1, t / 0.14) * Math.PI / 2);
      const lado = suave(0.3, 0.9, k);
      const fuera = 0.07 * doblez + t * (0.2 + 0.16 * lado) ;
      const caida = t * (0.56 + 0.1 * lado + 0.2 * punta);
      const n = norma([Math.sin(th), 0, -Math.cos(th) * 1.15]);
      return [p[0] + n[0] * fuera, p[1] + 0.035 * doblez * (1 - t) - caida, p[2] + n[2] * fuera];
    },
    // El largo corre de derecha a izquierda para que las letras se lean por el derecho.
    uv: (s, t) => [(1 - s) / 2, t],
    // La orilla se redondea hacia adentro: da el grueso de la tela.
    sombra: (_s, t) => 1 + 0.05 * suave(0.86, 0.94, t) - 0.34 * suave(0.955, 1, t),
  };
  const pie: Malla = {
    zona: 2, nu: 200, nv: 20,
    f: (s, t) => {
      const th = s * (Math.PI + 0.01);
      const p = aro(th, 1.0 - 0.02 * t);
      return [p[0], p[1] + 0.03 * (1 - t) - t * 0.5, p[2]];
    },
    uv: (s, t) => [(s + 1) / 2, 0.02 + t * 0.7],
    sombra: (s, t) => 1 - 0.42 * t - 0.12 * suave(0.55, 1, Math.abs(s)),
  };
  return { mallas: [hoja, pie], giro: 0.46 };
}

function rollo(ancho: number, vueltas: number, grosor: number, r0: number): { mallas: Malla[]; giro: number } {
  const paso = grosor * 1.45, r1 = r0 + paso * vueltas;
  const largoEsp = TAU * vueltas * (r0 + r1) / 2, cola = 2.55, total = largoEsp + cola;
  const fin = 0.98; // ángulo donde la cinta se despega del rollo
  const eje = (l: number): { p: [number, number]; n: [number, number] } => {
    if (l <= largoEsp) {
      const q = l / largoEsp;
      const r = Math.sqrt(r0 * r0 + q * (r1 * r1 - r0 * r0));
      const a = fin - ((r1 - r) / paso) * TAU;
      return { p: [Math.cos(a) * r, Math.sin(a) * r], n: [Math.cos(a), Math.sin(a)] };
    }
    const n: [number, number] = [Math.cos(fin), Math.sin(fin)];
    const d = l - largoEsp, c = d * d * 0.045;
    return { p: [n[0] * (r1 + c) - n[1] * d, n[1] * (r1 + c) + n[0] * d], n };
  };
  const cara = (lado: 1 | -1): Malla => ({
    zona: 1, nu: 900, nv: 10,
    f: (s, t) => {
      const { p, n } = eje(((s + 1) / 2) * total), g = (grosor / 2) * lado * Math.min(1, Math.sin(Math.PI * Math.min(0.5, t * 6)) * 1.0 + 0.55);
      return [p[0] + n[0] * g, ancho * (0.5 - t), p[1] + n[1] * g];
    },
    uv: (s, t) => [(1 - s) / 2, t],
    sombra: (_s, t) => (lado === 1 ? 1 : 0.97 - 0.4 * t),
  });
  const canto: Malla = {
    zona: 2, nu: 900, nv: 5,
    f: (s, t) => {
      const { p, n } = eje(((s + 1) / 2) * total), g = grosor * (t - 0.5);
      return [p[0] + n[0] * g, ancho * 0.5 + Math.sin(t * Math.PI) * grosor * 0.35, p[1] + n[1] * g];
    },
    uv: (s, t) => [(s + 1) / 2, 0.02 + t * 0.05],
    sombra: (_s, t) => 0.72 + 0.28 * Math.sin(t * Math.PI),
  };
  return { mallas: [cara(1), cara(-1), canto], giro: 0.5 };
}

function extendido(pieza: Pieza): { mallas: Malla[]; giro: number } {
  const [largo, alto, tramo] = pieza === 'cuello' ? [1.72, 0.52, 1] : pieza === 'cinta' ? [1.3, 0.62, 0.21] : [1.3, 0.98, 0.27];
  return {
    giro: 0,
    mallas: [{
      zona: 1, nu: 200, nv: 16,
      f: (s, t) => {
        const x = s * (largo + (pieza === 'cuello' ? 0.1 * t : 0));
        return [x, alto * (0.5 - t) + 0.012 * Math.sin(s * 5 + t), 0.05 * Math.sin(s * 4.2 + t * 1.2)];
      },
      // En cintas y pretinas se muestra un tramo para que la puntada se aprecie.
      uv: (s, t) => [((s + 1) / 2) * tramo, t],
    }],
  };
}

const cache = new Map<string, Forma>();

export function formar(pieza: Pieza, vista: Vista, ancho: number, alto: number, cam3: Camara = SIN_ZOOM): Forma {
  const clave = `${pieza}|${vista}|${ancho}|${alto}|${cam3.z}|${cam3.x}|${cam3.y}`;
  const previa = cache.get(clave);
  if (previa) return previa;

  const { mallas, giro } = vista === 'extendido' ? extendido(pieza)
    : pieza === 'cuello' ? cuello()
    : pieza === 'cinta' ? rollo(0.62, 3, 0.05, 0.62)
    : rollo(1.02, 2, 0.085, 0.72);

  const cg = Math.cos(giro), sg = Math.sin(giro), cam = 6.2;
  const proyectar = ([x, y, z]: V3): V3 => {
    const y2 = y * cg - z * sg, z2 = y * sg + z * cg, k = cam / (cam - z2);
    return [x * k, y2 * k, z2];
  };

  // Encadre automático.
  const pts = mallas.map((m) => {
    const P: V3[] = [], W: V3[] = [];
    for (let j = 0; j <= m.nv; j++) for (let i = 0; i <= m.nu; i++) {
      const w = m.f((i / m.nu) * 2 - 1, j / m.nv);
      W.push(w); P.push(proyectar(w));
    }
    return { P, W };
  });
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
  for (const { P } of pts) for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  const esc = Math.min((ancho * 0.9) / (x1 - x0), (alto * 0.86) / (y1 - y0)) * cam3.z;
  const ox = ancho * (0.5 + cam3.x), oy = alto * (0.5 + cam3.y);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;

  const N = ancho * alto;
  const forma: Forma = { ancho, alto, u: new Float32Array(N), v: new Float32Array(N), luz: new Float32Array(N), zona: new Uint8Array(N) };
  const zb = new Float32Array(N).fill(-1e9);
  const L = norma([-0.45, 0.8, 0.75]);

  mallas.forEach((m, mi) => {
    const { P, W } = pts[mi], fila = m.nu + 1;
    const uv: [number, number][] = [], luz: number[] = [], atras: boolean[] = [];
    for (let j = 0; j <= m.nv; j++) for (let i = 0; i <= m.nu; i++) {
      const s = (i / m.nu) * 2 - 1, t = j / m.nv;
      uv.push(m.uv ? m.uv(s, t) : [(s + 1) / 2, t]);
      const a = W[j * fila + Math.min(m.nu, i + 1)], b = W[j * fila + Math.max(0, i - 1)];
      const c = W[Math.min(m.nv, j + 1) * fila + i], d = W[Math.max(0, j - 1) * fila + i];
      const e: V3 = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], f: V3 = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
      let n = norma([e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]);
      // La normal siempre mira a la cámara: el tejido se ve por ambos lados.
      const invertida = n[1] * sg + n[2] * cg < 0;
      if (invertida) n = [-n[0], -n[1], -n[2]];
      atras.push(!!m.reves && invertida);
      const dif = Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
      luz.push((0.5 + 0.62 * dif) * (m.sombra ? m.sombra(s, t) : 1));
    }
    const X = Float64Array.from(P, (p) => (p[0] - cx) * esc + ox), Y = Float64Array.from(P, (p) => oy - (p[1] - cy) * esc);
    const tri = (a: number, b: number, c: number) => {
      const ax = X[a], ay = Y[a], bx = X[b], by = Y[b], px = X[c], py = Y[c];
      const area = (bx - ax) * (py - ay) - (px - ax) * (by - ay);
      if (Math.abs(area) < 1e-6) return;
      const minX = Math.max(0, Math.floor(Math.min(ax, bx, px))), maxX = Math.min(ancho - 1, Math.ceil(Math.max(ax, bx, px)));
      const minY = Math.max(0, Math.floor(Math.min(ay, by, py))), maxY = Math.min(alto - 1, Math.ceil(Math.max(ay, by, py)));
      for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
        const qx = x + 0.5, qy = y + 0.5;
        const w1 = ((qx - ax) * (py - ay) - (px - ax) * (qy - ay)) / area;
        const w2 = ((bx - ax) * (qy - ay) - (qx - ax) * (by - ay)) / area;
        const w0 = 1 - w1 - w2;
        if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;
        const z = w0 * P[a][2] + w1 * P[b][2] + w2 * P[c][2], i = y * ancho + x;
        if (z <= zb[i]) continue;
        zb[i] = z;
        forma.u[i] = w0 * uv[a][0] + w1 * uv[b][0] + w2 * uv[c][0];
        forma.v[i] = w0 * uv[a][1] + w1 * uv[b][1] + w2 * uv[c][1];
        forma.luz[i] = w0 * luz[a] + w1 * luz[b] + w2 * luz[c];
        forma.zona[i] = atras[a] ? 2 : m.zona;
      }
    };
    for (let j = 0; j < m.nv; j++) for (let i = 0; i < m.nu; i++) {
      const a = j * fila + i, b = a + 1, c = a + fila, d = c + 1;
      tri(a, b, c); tri(b, d, c);
    }
  });

  // Sombra de contacto: oscurece donde una capa queda detrás de otra.
  const R = Math.max(2, Math.round((ancho * cam3.z) / 130));
  const vecinos = [-R, R, -R * ancho, R * ancho, -R * ancho - R, -R * ancho + R, R * ancho + R, R * ancho - R];
  const luz2 = forma.luz.slice();
  for (let y = R; y < alto - R; y++) for (let x = R; x < ancho - R; x++) {
    const i = y * ancho + x;
    if (!forma.zona[i]) continue;
    let o = 0;
    for (let k = 0; k < 8; k++) {
      const j = i + vecinos[k];
      if (forma.zona[j] && zb[j] - zb[i] > 0.05) o += Math.min(1, (zb[j] - zb[i]) * 4);
    }
    luz2[i] *= 1 - 0.07 * o;
  }
  forma.luz = luz2;

  // Tope de memoria: unos 4 millones de píxeles entre todas las formas guardadas.
  let px = N;
  for (const f of cache.values()) px += f.ancho * f.alto;
  for (const [k, f] of cache) { if (px <= 4e6) break; cache.delete(k); px -= f.ancho * f.alto; }
  cache.set(clave, forma);
  return forma;
}
