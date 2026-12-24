/** Reglas del cotizador. Sin acceso al DOM para poder probarlas por separado. */
import { dinero, negocio, numero, precioDe, productoDe, type Precio } from './datos.ts';
import { describir, normalizar, type Diseno } from './punto/diseno.ts';

export interface Linea {
  id: string; slug: string; variante: string; cantidad: number;
  colores: string; medidas: string; notas: string; diseno: Diseno | null;
}
export interface Contacto { nombre: string; negocio: string; ciudad: string; estado: string; comentario: string }
export interface Renglon { linea: Linea; nombre: string; variante: string; precio: Precio | null; importe: number | null }

export const CANTIDAD_MAX = 1_000_000;
export const LINEAS_MAX = 20;
const LARGO = { colores: 120, medidas: 120, notas: 300 };
const texto = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

/** Acepta sólo enteros positivos escritos por una persona: "1,500" o "1 500" son válidos; "12.5" no. */
export function leerCantidad(v: unknown): number | null {
  const s = String(v ?? '').trim().replace(/[ ,](?=\d{3}(\D|$))/g, '');
  if (!/^\d+$/.test(s)) return null;
  const n = Number(s);
  return n >= 1 && n <= CANTIDAD_MAX ? n : null;
}

/** Descarta lo que ya no existe en el catálogo o venga dañado de localStorage. */
export function sanearLinea(v: unknown): Linea | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Partial<Linea>;
  const p = typeof o.slug === 'string' ? productoDe(o.slug) : null;
  const cantidad = leerCantidad(o.cantidad);
  if (!p || !cantidad || typeof o.id !== 'string' || !o.id) return null;
  const variante = p.variantes.find((x) => x.id === o.variante) ?? p.variantes[0];
  return {
    id: o.id, slug: p.slug, variante: variante.id, cantidad,
    colores: texto(o.colores, LARGO.colores), medidas: texto(o.medidas, LARGO.medidas), notas: texto(o.notas, LARGO.notas),
    diseno: o.diseno ? normalizar(o.diseno) : null,
  };
}

export function renglon(l: Linea): Renglon {
  const p = productoDe(l.slug)!;
  const v = p.variantes.find((x) => x.id === l.variante) ?? p.variantes[0];
  const precio = p.estado === 'propuesta' ? null : precioDe(v.precio);
  // Sólo se multiplica cuando sabemos qué unidad representa el precio.
  const importe = precio?.unidadConfirmada ? precio.monto * l.cantidad : null;
  return { linea: l, nombre: p.nombre, variante: v.nombre, precio, importe };
}

export function resumir(lineas: Linea[]) {
  const renglones = lineas.map(renglon);
  const piezas = lineas.reduce((a, l) => a + l.cantidad, 0);
  const estimado = renglones.reduce((a, r) => a + (r.importe ?? 0), 0);
  return {
    renglones, piezas, estimado,
    pendientes: renglones.filter((r) => r.importe === null).length,
    faltan: Math.max(0, negocio.pedidoMinimo - piezas),
    /** El total alcanza, pero algún modelo por separado no: el taller decide si aplica. */
    minimoPorModelo: piezas >= negocio.pedidoMinimo && lineas.some((l) => l.cantidad < negocio.pedidoMinimo),
  };
}

export function textoPrecioRenglon(r: Renglon): string {
  if (!r.precio) return 'Precio: a cotizar';
  if (r.importe === null) return `Precio base: ${dinero(r.precio.monto)} (falta confirmar por qué unidad)`;
  return `Precio base: ${dinero(r.precio.monto)} por ${r.precio.unidad}, estimado ${dinero(r.importe)}`;
}

export type Errores = Partial<Record<keyof Contacto | 'pedido', string>>;
export function validar(lineas: Linea[], c: Contacto): Errores {
  const e: Errores = {}, r = resumir(lineas);
  if (!lineas.length) e.pedido = 'Agrega al menos un producto para enviar tu solicitud.';
  else if (r.faltan) e.pedido = `Tu solicitud suma ${numero(r.piezas)} ${r.piezas === 1 ? 'pieza' : 'piezas'} y el pedido mínimo es de ${negocio.pedidoMinimo}. Agrega ${numero(r.faltan)} más.`;
  if (texto(c.nombre, 80).length < 2 && texto(c.negocio, 80).length < 2) e.nombre = 'Escribe tu nombre o el de tu negocio para saber a quién cotizarle.';
  if (texto(c.ciudad, 80).length < 2) e.ciudad = 'Escribe tu ciudad. La usamos para cotizar el envío.';
  if (!texto(c.estado, 60)) e.estado = 'Elige tu estado.';
  return e;
}

/** El archivo lleva el número del producto en la solicitud: así el taller sabe a cuál corresponde. */
export const nombreImagen = (i: number, d: Diseno) => `goar-diseno-${i + 1}-${d.pieza}.png`;

/** Mensaje pensado para leerse de corrido en el celular del taller. */
export function mensaje(lineas: Linea[], c: Contacto): string {
  const r = resumir(lineas), nombre = texto(c.nombre, 80), neg = texto(c.negocio, 80);
  const quien = nombre && neg ? `Soy ${nombre}, de ${neg}` : nombre ? `Soy ${nombre}` : `Escribo de ${neg}`;
  const s = ['*SOLICITUD DE COTIZACIÓN*', '', `Hola, don Rigoberto. ${quien}. Quiero cotizar este pedido:`];
  r.renglones.forEach((x, i) => {
    const l = x.linea;
    s.push('', `*${i + 1}. ${x.nombre}*`, `Cantidad: *${numero(l.cantidad)}*`, `Versión: ${x.variante}`);
    if (l.diseno) s.push(...describir(l.diseno), `Imagen: ${nombreImagen(i, l.diseno)}`);
    if (l.colores) s.push(`Colores: ${l.colores}`);
    if (l.medidas) s.push(`Medidas: ${l.medidas}`);
    if (l.notas) s.push(`Notas: ${l.notas}`);
    s.push(textoPrecioRenglon(x));
  });
  s.push('', `*Cantidad total:* ${numero(r.piezas)}`);
  if (r.estimado) s.push(`*Estimado${r.pendientes ? ' parcial' : ''}:* ${dinero(r.estimado)} MXN, sin envío y por confirmar`);
  if (r.pendientes) s.push(`Falta cotizar: ${r.pendientes} ${r.pendientes === 1 ? 'producto' : 'productos'}`);
  s.push(`*Envío a:* ${texto(c.ciudad, 80)}, ${texto(c.estado, 60)}`);
  if (texto(c.comentario, 400)) s.push(`*Comentario:* ${texto(c.comentario, 400)}`);
  const dis = lineas.filter((l) => l.diseno).length;
  if (dis) s.push('', dis === 1 ? 'Te mando la imagen del diseño en este chat.' : `Te mando las ${dis} imágenes de los diseños en este chat.`);
  return s.join('\n');
}

export const enlaceWhatsApp = (t: string) => `https://wa.me/${negocio.telefono.whatsapp}?text=${encodeURIComponent(t)}`;
/** Arriba de este largo algunos teléfonos recortan el enlace; se ofrece copiar el texto. */
export const ENLACE_MAX = 6000;

export const ESTADOS = ['Aguascalientes', 'Baja California', 'Baja California Sur', 'Campeche', 'Chiapas', 'Chihuahua', 'Ciudad de México', 'Coahuila', 'Colima', 'Durango', 'Estado de México', 'Guanajuato', 'Guerrero', 'Hidalgo', 'Jalisco', 'Michoacán', 'Morelos', 'Nayarit', 'Nuevo León', 'Oaxaca', 'Puebla', 'Querétaro', 'Quintana Roo', 'San Luis Potosí', 'Sinaloa', 'Sonora', 'Tabasco', 'Tamaulipas', 'Tlaxcala', 'Veracruz', 'Yucatán', 'Zacatecas', 'Fuera de México'];
