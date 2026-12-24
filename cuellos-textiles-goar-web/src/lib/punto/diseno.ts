/**
 * Modelo de un diseño de punto tejido.
 * Es independiente del navegador: lo usan el estudio, el cotizador, los PDF y las pruebas.
 */
export type Pieza = 'cuello' | 'cinta' | 'pretina';
export type Patron = 'liso' | 'franjas' | 'damero' | 'zigzag' | 'puntos';
export type Textura = 'lisa' | 'canale' | 'rombos';
export type Distribucion = 'orilla' | 'centro' | 'repartidas';
export type Lado = 'derecha' | 'izquierda' | 'ambas' | 'centro';

export interface Diseno {
  pieza: Pieza;
  base: string;
  /** Colores secundarios. El primero se usa en franjas y patrones; el resto alterna. */
  secundarios: string[];
  patron: Patron;
  franjas: number;
  /** Grosor de cada franja, en pasadas de tejido. */
  grosor: number;
  /** Dónde corren las franjas a lo ancho de la pieza. */
  distribucion: Distribucion;
  /** Relieve del tejido. No cambia los colores. */
  textura: Textura;
  letras: string;
  colorLetras: string;
  /** Punta del cuello donde van las letras, vista de frente. En cintas y pretinas el texto se repite. */
  lado: Lado;
}

export const LIMITES = {
  franjas: { min: 1, max: 5 },
  grosor: { min: 1, max: 6 },
  letras: 6,
  secundarios: 3,
} as const;

/** Puntadas a lo largo × pasadas a lo ancho. Es una escala visual, no la galga real. */
export const RETICULA: Record<Pieza, [number, number]> = { cuello: [230, 34], cinta: [420, 22], pretina: [330, 34] };

/** Grosor máximo con el que todas las franjas pedidas caben separadas en la pieza. */
export function grosorMaximo(pieza: Pieza, franjas: number): number {
  const util = pieza === 'cuello' ? 21 : RETICULA[pieza][1] - 1;
  return Math.max(1, Math.min(LIMITES.grosor.max, Math.floor((util - franjas) / franjas)));
}

export const COLORES: { id: string; nombre: string; hex: string }[] = [
  { id: 'marino', nombre: 'Azul marino', hex: '#16243f' },
  { id: 'blanco', nombre: 'Blanco', hex: '#f3f1ec' },
  { id: 'negro', nombre: 'Negro', hex: '#1d1d20' },
  { id: 'gris', nombre: 'Gris jaspe', hex: '#a3a5a8' },
  { id: 'arena', nombre: 'Arena', hex: '#d8c4a4' },
  { id: 'cafe', nombre: 'Café', hex: '#6d4c36' },
  { id: 'vino', nombre: 'Vino', hex: '#6c1d2d' },
  { id: 'rojo', nombre: 'Rojo', hex: '#b81f2d' },
  { id: 'mostaza', nombre: 'Mostaza', hex: '#c9973a' },
  { id: 'verde', nombre: 'Verde botella', hex: '#1d4a38' },
  { id: 'rey', nombre: 'Azul rey', hex: '#2450a6' },
  { id: 'cielo', nombre: 'Azul cielo', hex: '#9dbfe0' },
];

export const PATRONES: { id: Patron; nombre: string }[] = [
  { id: 'liso', nombre: 'Liso' },
  { id: 'franjas', nombre: 'Franjas' },
  { id: 'damero', nombre: 'Damero' },
  { id: 'zigzag', nombre: 'Zigzag' },
  { id: 'puntos', nombre: 'Puntos' },
];

export const TEXTURAS: { id: Textura; nombre: string }[] = [
  { id: 'lisa', nombre: 'Punto liso' },
  { id: 'canale', nombre: 'Canalé' },
  { id: 'rombos', nombre: 'Rombos' },
];
export const DISTRIBUCIONES: { id: Distribucion; nombre: string; texto: string }[] = [
  { id: 'orilla', nombre: 'En la orilla', texto: 'en la orilla' },
  { id: 'centro', nombre: 'Al centro', texto: 'al centro' },
  { id: 'repartidas', nombre: 'Repartidas', texto: 'repartidas a lo ancho' },
];
export const LADOS: { id: Lado; nombre: string; texto: string }[] = [
  { id: 'derecha', nombre: 'Derecha', texto: 'en la punta derecha' },
  { id: 'izquierda', nombre: 'Izquierda', texto: 'en la punta izquierda' },
  { id: 'ambas', nombre: 'Ambas', texto: 'en las dos puntas' },
  { id: 'centro', nombre: 'Centro', texto: 'al centro del cuello' },
];

export const DISENO_INICIAL: Diseno = {
  pieza: 'cuello',
  base: '#16243f',
  secundarios: ['#f3f1ec'],
  patron: 'franjas',
  franjas: 2,
  grosor: 2,
  distribucion: 'orilla',
  textura: 'lisa',
  letras: '',
  colorLetras: '#f3f1ec',
  lado: 'derecha',
};

export function nombreColor(hex: string): string {
  const c = COLORES.find((x) => x.hex.toLowerCase() === hex.toLowerCase());
  return c ? c.nombre : `Color ${hex.toUpperCase()}`;
}

const esHex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const acotar = (v: unknown, min: number, max: number, def: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
};

/** Mayúsculas, sin acentos, sólo los signos que existen en la tipografía de puntadas. */
export function limpiarLetras(texto: string): string {
  return texto
    .toUpperCase()
    .replace(/Ñ/g, '\u0001')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\u0001/g, 'Ñ')
    .replace(/[^A-ZÑ0-9 .\-&]/g, '')
    .slice(0, LIMITES.letras);
}

/** Valida cualquier objeto (localStorage, enlaces) y devuelve siempre un diseño usable. */
export function normalizar(d: unknown): Diseno {
  const o = (d && typeof d === 'object' ? d : {}) as Partial<Diseno>;
  const i = DISENO_INICIAL;
  const sec = Array.isArray(o.secundarios) ? o.secundarios.filter(esHex).slice(0, LIMITES.secundarios) : [];
  const pieza: Pieza = o.pieza === 'cinta' || o.pieza === 'pretina' ? o.pieza : 'cuello';
  const franjas = acotar(o.franjas, LIMITES.franjas.min, LIMITES.franjas.max, i.franjas);
  return {
    pieza,
    base: esHex(o.base) ? o.base : i.base,
    secundarios: sec.length ? sec : [...i.secundarios],
    patron: PATRONES.some((p) => p.id === o.patron) ? (o.patron as Patron) : i.patron,
    franjas,
    grosor: acotar(o.grosor, LIMITES.grosor.min, grosorMaximo(pieza, franjas), i.grosor),
    // Los diseños guardados antes de que existiera esta opción conservan su aspecto.
    distribucion: DISTRIBUCIONES.some((x) => x.id === o.distribucion) ? (o.distribucion as Distribucion) : pieza === 'cuello' ? 'orilla' : 'repartidas',
    textura: TEXTURAS.some((x) => x.id === o.textura) ? (o.textura as Textura) : i.textura,
    letras: limpiarLetras(typeof o.letras === 'string' ? o.letras : ''),
    colorLetras: esHex(o.colorLetras) ? o.colorLetras : i.colorLetras,
    lado: LADOS.some((x) => x.id === o.lado) ? (o.lado as Lado) : i.lado,
  };
}

/** Descripción legible, pensada para que el taller la entienda sin ver la imagen. */
export function describir(d: Diseno): string[] {
  const r = [`Color principal: ${nombreColor(d.base)}`];
  if (d.textura !== 'lisa') r.push(`Textura: ${TEXTURAS.find((t) => t.id === d.textura)!.nombre.toLowerCase()}`);
  const sec = new Intl.ListFormat('es-MX').format(d.secundarios.map(nombreColor));
  if (d.patron === 'liso') r.push('Patrón: liso');
  else if (d.patron === 'franjas') {
    const g = `${d.grosor} ${d.grosor === 1 ? 'pasada' : 'pasadas'} de grosor`;
    r.push(`Franjas: ${d.franjas} en ${sec}, ${DISTRIBUCIONES.find((x) => x.id === d.distribucion)!.texto} (${g})`);
  } else r.push(`Patrón: ${PATRONES.find((p) => p.id === d.patron)!.nombre.toLowerCase()} en ${sec}`);
  if (d.letras.trim()) r.push(`Letras: "${d.letras.trim()}" en ${nombreColor(d.colorLetras)}${d.pieza === 'cuello' ? `, ${LADOS.find((x) => x.id === d.lado)!.texto}` : ', repetidas a lo largo'}`);
  return r;
}
