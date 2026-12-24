/** Acceso único a los datos del negocio. No depende de Astro: también lo usan las pruebas. */
import negocioJson from '../data/negocio.json' with { type: 'json' };
import preciosJson from '../data/precios.json' with { type: 'json' };
import catalogoJson from '../data/es/catalogo.json' with { type: 'json' };
import productosJson from '../data/es/productos.json' with { type: 'json' };
import propuestasJson from '../data/es/propuestas.json' with { type: 'json' };
import imagenesJson from '../data/es/imagenes.json' with { type: 'json' };

export interface Precio { id: string; concepto: string; monto: number; unidad: string | null; unidadConfirmada: boolean; producto: string }
export interface Variante { id: string; nombre: string; precio: string | null }
export interface Producto {
  slug: string;
  /** publicado: se vende · propuesta: visible con aviso y sin precio · borrador: no aparece en el sitio */
  estado: 'publicado' | 'propuesta' | 'borrador';
  familia: string; categorias: string[]; nombre: string; resumen: string; descripcion: string;
  aplicaciones: string[]; imagenes: string[]; variantes: Variante[]; usos: string[]; personalizacion: string[];
  estudio: Record<string, unknown> | null; buscar: string; nota: string | null;
  seo: { titulo: string; descripcion: string };
}
/** `archivo` vive en src/assets/productos; si empieza con assets-goar-v2/ se lee de la biblioteca de Codex sin duplicarlo. */
export interface Imagen { archivo: string; alt: string; tipo: 'ilustrativa' | 'real'; posicion?: string }
export const rutaImagen = (i: Imagen) => (i.archivo.startsWith('assets-goar-v2/') ? i.archivo : `src/assets/productos/${i.archivo}`);

export const negocio = negocioJson;
export interface Propuesta extends Omit<Producto, 'estado' | 'imagenes' | 'variantes' | 'estudio' | 'nota'> { aprobada: boolean; precio: number | null; unidad: string; archivo: string; pregunta: string }
export const propuestas = propuestasJson.lista as Propuesta[];
/** Al aprobar una propuesta se vuelve un producto normal: ficha, catálogo, buscador, PDF, mapa del sitio y precio. */
const aprobadas = propuestas.filter((p) => p.aprobada);
export const precios = [
  ...preciosJson.lista,
  ...aprobadas.filter((p) => p.precio).map((p) => ({ id: p.slug, concepto: p.nombre, monto: p.precio!, unidad: p.unidad, unidadConfirmada: true, producto: p.slug })),
] as Precio[];
const mxn = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const dinero = (n: number) => mxn.format(n);

/** Cambia {{id-de-precio}} por el monto vigente en cualquier texto de los datos. */
function conPrecios<T>(v: T): T {
  return JSON.parse(JSON.stringify(v).replace(/\{\{([\w-]+)\}\}/g, (_, id) => {
    const p = precios.find((x) => x.id === id);
    if (!p) throw new Error(`El texto usa el precio "${id}", que no existe en precios.json.`);
    return dinero(p.monto);
  }));
}
export const { familias, categorias, aplicaciones, sectores, proceso, preguntas } = conPrecios(catalogoJson);
export const imagenes: Record<string, Imagen> = {
  ...(imagenesJson as Record<string, Imagen>),
  ...Object.fromEntries(aprobadas.map((p) => [p.slug, { archivo: p.archivo, alt: `${p.nombre}, imagen ilustrativa`, tipo: 'ilustrativa' as const }])),
};
export const todos = [
  ...(conPrecios(productosJson) as unknown as Producto[]),
  ...aprobadas.map(({ aprobada, precio, unidad, archivo, pregunta, ...p }): Producto => ({
    ...p, estado: 'publicado', imagenes: [p.slug], estudio: null, nota: null,
    variantes: [...(precio ? [{ id: 'base', nombre: 'Como en la imagen', precio: p.slug }] : []), { id: 'especial', nombre: precio ? 'Con cambios de diseño' : 'A la medida de tu pedido', precio: null }],
  })),
];
export const productos = todos.filter((p) => p.estado !== 'borrador');

export const precioDe = (id: string | null) => (id ? precios.find((p) => p.id === id) ?? null : null);
export const productoDe = (slug: string) => productos.find((p) => p.slug === slug) ?? null;
export const familiaDe = (id: string) => familias.find((f) => f.id === id)!;
export const rutaProducto = (p: Pick<Producto, 'familia' | 'slug'>) => `/catalogo/${p.familia}/${p.slug}/`;

export const numero = (n: number) => new Intl.NumberFormat('es-MX').format(n);

/** Texto de precio para listados: "Desde $14 por pieza", "$11, unidad por confirmar" o "A cotizar". */
export function textoPrecio(p: Producto): string {
  if (p.estado === 'propuesta') return 'Propuesta sujeta a evaluación';
  const lista = p.variantes.map((v) => precioDe(v.precio)).filter((x): x is Precio => !!x);
  if (!lista.length) return 'A cotizar';
  const min = lista.reduce((a, b) => (b.monto < a.monto ? b : a));
  const desde = new Set(lista.map((l) => l.monto)).size > 1 ? 'Desde ' : '';
  return min.unidadConfirmada ? `${desde}${dinero(min.monto)} por ${min.unidad}` : `${desde}${dinero(min.monto)}, unidad por confirmar`;
}

/** Precio de entrada de una línea completa. Prefiere los que tienen unidad confirmada. */
const precioGrupo = (en: (p: Producto) => boolean): string => {
  const l = productos.filter((p) => p.estado === 'publicado' && en(p)).flatMap((p) => p.variantes.map((v) => precioDe(v.precio))).filter((x): x is Precio => !!x);
  const c = l.filter((x) => x.unidadConfirmada), b = c.length ? c : l;
  if (!b.length) return 'A cotizar';
  const m = b.reduce((x, y) => (y.monto < x.monto ? y : x));
  const varios = new Set(b.map((x) => x.monto)).size > 1;
  return m.unidadConfirmada ? `${varios ? 'Desde ' : ''}${dinero(m.monto)} por ${m.unidad}` : `Precio base ${varios ? 'desde ' : ''}${dinero(m.monto)}`;
};
export const precioFamilia = (id: string) => precioGrupo((p) => p.familia === id);
export const precioCategoria = (id: string) => precioGrupo((p) => p.categorias.includes(id));
