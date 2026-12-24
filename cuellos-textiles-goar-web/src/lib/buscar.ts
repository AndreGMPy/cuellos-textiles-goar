/** Búsqueda tolerante a acentos, mayúsculas y plurales sencillos. */
export const llano = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const raiz = (w: string) => (w.length > 4 ? w.replace(/(es|s)$/, '') : w);
const VACIAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'para', 'con', 'y', 'o', 'por', 'en', 'un', 'una']);
export function coincide(indice: string, consulta: string): boolean {
  const i = llano(indice);
  return llano(consulta).split(/[^a-z0-9ñ/]+/).filter((w) => w && !VACIAS.has(w)).every((w) => i.includes(raiz(w)));
}
