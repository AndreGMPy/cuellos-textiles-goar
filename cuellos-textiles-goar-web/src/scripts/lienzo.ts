import { normalizar, type Diseno } from '@/lib/punto/diseno';
import { SIN_ZOOM, type Camara, type Vista } from '@/lib/punto/forma';
import { tejer } from '@/lib/punto/tejer';

const aux = document.createElement('canvas');
function poner(c: HTMLCanvasElement, px: Uint8ClampedArray<ArrayBuffer>, d: Diseno, vista: Vista, w: number, h: number, cam: Camara) {
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const x = c.getContext('2d')!;
  aux.width = w; aux.height = h; aux.getContext('2d')!.putImageData(new ImageData(px, w, h), 0, 0);
  x.clearRect(0, 0, w, h);
  if (vista === 'puesto') {
    // Sombra de apoyo.
    const s = d.pieza === 'cuello' ? [0.5, 0.8, 0.4, 0.1] : [0.55, 0.62, 0.42, 0.24], lado = Math.min(w, (h * 4) / 3);
    x.save(); x.translate(w * (0.5 + cam.x), h * (0.5 + cam.y)); x.scale(cam.z, cam.z);
    x.translate(lado * (s[0] - 0.5), lado * 0.75 * (s[1] - 0.5)); x.scale(lado * s[2], lado * 0.75 * s[3]);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(40,30,20,.24)'); g.addColorStop(0.6, 'rgba(40,30,20,.1)'); g.addColorStop(1, 'rgba(40,30,20,0)');
    x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore();
  }
  x.drawImage(aux, 0, 0);
}
/** Dibujo inmediato: miniaturas, imagen para descargar y PDF. */
export function dibujar(c: HTMLCanvasElement, d: Diseno, vista: Vista, ancho: number, alto: number, suave: 1 | 2 = 2) {
  poner(c, tejer(d, vista, ancho, alto, suave), d, vista, ancho, alto, SIN_ZOOM);
}

/** Visor que se actualiza solo: primero un trazo rápido y, si no llegan más cambios, uno fino. */
export function crearVisor(c: HTMLCanvasElement, alPintar?: (cam: Camara) => void) {
  type Pedido = { n: number; d: Diseno; vista: Vista; ancho: number; alto: number; suave: 1 | 2; cam: Camara };
  let n = 0, enCurso: Pedido | null = null, sigue: Pedido | null = null, obrero: Worker | null = null, raf = 0;
  const listo = (px: Uint8ClampedArray<ArrayBuffer>) => {
    const p = enCurso!; enCurso = null;
    if (p.n === n || p.suave === 1) { poner(c, px, p.d, p.vista, p.ancho, p.alto, p.cam); alPintar?.(p.cam); c.dataset.listo = p.n === n && p.suave === 2 ? 'fino' : 'rapido'; }
    if (!sigue && p.n === n && p.suave === 1) sigue = { ...p, suave: 2 };
    lanzar();
  };
  const aqui = (p: Pedido) => setTimeout(() => listo(tejer(p.d, p.vista, p.ancho, p.alto, p.suave, p.cam)));
  function lanzar() {
    if (enCurso || !sigue) return;
    enCurso = sigue; sigue = null;
    obrero ? obrero.postMessage(enCurso) : aqui(enCurso);
  }
  try {
    obrero = new Worker(new URL('./tejedor.ts', import.meta.url), { type: 'module' });
    obrero.addEventListener('message', (e) => listo(e.data.px));
    obrero.addEventListener('error', () => { obrero = null; if (enCurso) aqui(enCurso); });
  } catch { obrero = null; }
  return (d: Diseno, vista: Vista = 'puesto', cam: Camara = SIN_ZOOM) => {
    const limpio = normalizar(d); n++; c.dataset.listo = 'no';
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const k = Math.min(devicePixelRatio || 1, 2), ancho = Math.round(c.clientWidth * k), alto = Math.round(c.clientHeight * k);
      if (!ancho || !alto) return;
      sigue = { n, d: limpio, vista, ancho, alto, suave: 1, cam: { ...cam } }; lanzar();
    });
  };
}
export const enlaceEstudio = (d: Partial<Diseno>) => `/estudio-de-diseno/#${encodeURIComponent(JSON.stringify(d))}`;
