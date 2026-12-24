import { LINEAS_MAX, sanearLinea, type Linea } from '@/lib/cotizacion';
const CLAVE = 'goar:cotizacion:v1';
let memoria: Linea[] | null = null;

export function leer(): Linea[] {
  if (memoria) return memoria;
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
    memoria = Array.isArray(v) ? v.map(sanearLinea).filter((x): x is Linea => !!x).slice(0, LINEAS_MAX) : [];
  } catch { memoria = []; }
  return memoria;
}
export function escribir(l: Linea[]) {
  memoria = l;
  // Sin localStorage (modo privado, cuota llena) la cotización sigue viva en esta página.
  try { l.length ? localStorage.setItem(CLAVE, JSON.stringify(l)) : localStorage.removeItem(CLAVE); } catch {}
  document.dispatchEvent(new CustomEvent('goar:carrito'));
}
export function agregar(l: Omit<Linea, 'id'>): boolean {
  if (leer().length >= LINEAS_MAX) return false;
  const nueva = sanearLinea({ ...l, id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}` });
  if (!nueva) return false;
  escribir([...leer(), nueva]);
  return true;
}
/** Desde las tarjetas: suma a la línea igual que ya exista, para no llenar la cotización de renglones repetidos. */
export function agregarRapido(slug: string, variante: string, cantidad: number): boolean {
  const igual = leer().find((l) => l.slug === slug && l.variante === variante && !l.diseno && !l.colores && !l.medidas && !l.notas);
  if (igual) { escribir(leer().map((l) => (l.id === igual.id ? { ...l, cantidad: l.cantidad + cantidad } : l))); return true; }
  return agregar({ slug, variante, cantidad, colores: '', medidas: '', notas: '', diseno: null });
}
addEventListener('storage', (e) => { if (e.key === CLAVE) { memoria = null; document.dispatchEvent(new CustomEvent('goar:carrito')); } });
// Al volver con el botón Atrás la página puede venir de la memoria del navegador.
addEventListener('pageshow', (e) => { if (e.persisted) { memoria = null; document.dispatchEvent(new CustomEvent('goar:carrito')); } });
