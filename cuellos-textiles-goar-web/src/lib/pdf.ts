/** Documentos PDF. El catálogo se arma al compilar; el resumen, en el navegador del cliente. */
import { jsPDF } from 'jspdf';
import { dinero, familias, negocio, numero, precios, productos, rutaProducto, textoPrecio } from './datos.ts';
import { resumir, textoPrecioRenglon, type Contacto, type Linea } from './cotizacion.ts';
import { qr } from './qr.ts';
import { describir } from './punto/diseno.ts';

export interface Fuentes { display: string; texto: string; negrita: string }
type Img = Uint8Array | string;
const MAR = '#0f1f38', TIN = '#132033', GRI = '#535d6b', LIN = '#d8d4cb', ORO = '#75561e', CLA = '#fbfaf7';
const W = 215.9, H = 279.4, M = 18;

function crear(f: Fuentes, titulo: string) {
  const d = new jsPDF({ unit: 'mm', format: 'letter', compress: true });
  for (const [n, b] of [['D', f.display], ['T', f.texto], ['N', f.negrita]] as const) { d.addFileToVFS(`${n}.ttf`, b); d.addFont(`${n}.ttf`, n, 'normal'); }
  d.setProperties({ title: titulo, author: negocio.nombre, subject: 'Punto tejido por mayoreo', creator: negocio.nombre });
  d.setLanguage('es-MX');
  const t = (s: string | string[], x: number, y: number, o: { f?: 'D' | 'T' | 'N'; s?: number; c?: string; w?: number; a?: 'left' | 'right' | 'center'; i?: number } = {}) => {
    d.setFont(o.f ?? 'T', 'normal').setFontSize(o.s ?? 10).setTextColor(o.c ?? TIN);
    const l: string[] = o.w ? d.splitTextToSize(Array.isArray(s) ? s.join('\n') : s, o.w) : [s].flat();
    const alto = ((o.s ?? 10) * 0.3528) * (o.i ?? 1.38);
    l.forEach((x2, i) => d.text(x2, x, y + i * alto, { align: o.a ?? 'left' }));
    return y + l.length * alto;
  };
  const linea = (y: number, x0 = M, x1 = W - M) => { d.setDrawColor(LIN).setLineWidth(0.25).line(x0, y, x1, y); };
  return { d, t, linea };
}
const contacto = `WhatsApp ${negocio.telefono.visible}   |   ${negocio.correo}   |   ${negocio.direccion.calle}, ${negocio.direccion.ciudad}, Gto.`;

/** Medidas del recuadro de foto por línea. */
export const FRANJA = 56;
export function recuadro(familia: string) {
  const sep = 7, cols = 3;
  return { cols, sep, cw: (W - M * 2 - sep * (cols - 1)) / cols, fh: { cuellos: 37, 'prendas-de-punto': 64 }[familia] ?? 50 };
}
export interface Recursos { logo: Img; banda: Img; portada: Img; estudio: Img; franjas: Record<string, Img>; fotos: Record<string, Img> }
export function catalogoPDF(f: Fuentes, r: Recursos) {
  const { d, t, linea } = crear(f, `Catálogo ${negocio.nombre}`);
  const sitio = negocio.sitio.replace(/\/$/, ''), corto = sitio.replace('https://', '');
  const pie = () => { linea(H - 15); t(contacto, M, H - 10, { s: 8.5, c: GRI }); t(String(d.getNumberOfPages()), W - M, H - 10, { s: 8.5, c: GRI, a: 'right' }); };
  const codigo = (url: string, x: number, y: number, lado: number) => {
    const m = qr(url), u = lado / (m.length + 8);
    d.setFillColor('#ffffff').rect(x, y, lado, lado, 'F').setFillColor(MAR);
    // Cada fila se dibuja por tramos: menos trazos y sin rendijas entre módulos.
    m.forEach((fila, j) => { for (let i = 0; i < fila.length; i++) if (fila[i]) { let n = 1; while (fila[i + n]) n++; d.rect(x + (i + 4) * u, y + (j + 4) * u, n * u + 0.02, u + 0.02, 'F'); i += n; } });
    d.link(x, y, lado, lado, { url });
  };
  // Portada a sangre
  d.addImage(r.portada as string, 'JPEG', 0, 0, W, H - 29);
  d.addImage(r.logo as string, 'PNG', M, 14, 27, 26.1);
  const yp = t('Cuellos, cintas y pretinas de punto tejido', M, 60, { f: 'D', s: 37, c: MAR, w: 165, i: 1.1 });
  t(`Catálogo por mayoreo, desde ${negocio.pedidoMinimo} piezas. Fabricado en ${negocio.direccion.ciudad}, ${negocio.direccion.estado}.`, M, yp + 2, { s: 13, w: 120, i: 1.4 });
  d.addImage(r.banda as string, 'JPEG', 0, H - 29, W, 29);
  // Líneas de producto
  const abajo = H - 19;
  let y0 = H;
  for (const fam of familias) {
    const lista = productos.filter((p) => p.familia === fam.id && p.estado === 'publicado');
    if (!lista.length) continue;
    const { cols, sep, cw, fh } = recuadro(fam.id), ch = fh + 24.5;
    if (y0 + 16 + ch > abajo) {
      d.addPage();
      d.addImage((r.franjas[fam.id] ?? r.franjas.cuellos) as string, 'JPEG', 0, 0, W, FRANJA);
      t(fam.nombre, M, 25, { f: 'D', s: 27, c: MAR }); t(fam.intro, M, 32.5, { s: 9.5, w: 80 });
      pie(); y0 = FRANJA + 10;
    } else {
      t(fam.nombre, M, y0 + 7, { f: 'D', s: 21, c: MAR }); t(fam.intro, W - M - 92, y0 + 2, { s: 9.5, c: GRI, w: 92 }); y0 += 15;
    }
    const celda = (i: number) => {
      if (i && i % cols === 0) { y0 += ch; if (y0 + ch > abajo + 2) { d.addPage(); pie(); y0 = 24; } }
      return [M + (i % cols) * (cw + sep), y0] as const;
    };
    lista.forEach((p, i) => {
      const [x, y] = celda(i);
      d.addImage(r.fotos[p.imagenes[0]] as string, 'JPEG', x, y, cw, fh);
      if (fam.id === 'prendas-de-punto') d.setDrawColor(LIN).setLineWidth(0.25).rect(x, y, cw, fh);
      const y1 = t(p.nombre, x, y + fh + 5.4, { f: 'D', s: 11, c: MAR, w: cw, i: 1.2 });
      const y2 = t(p.resumen, x, y1 + 0.2, { s: 8.8, c: GRI, w: cw, i: 1.3 });
      t(textoPrecio(p), x, y2 + 0.5, { f: 'N', s: 9 });
      d.link(x, y, cw, ch - 4, { url: `${sitio}${rutaProducto(p)}` });
    });
    // El hueco que deja la última fila se usa para invitar a pedir algo distinto.
    if (lista.length % cols) {
      const [x, y] = celda(lista.length), an = cw * (cols - (lista.length % cols)) + sep * (cols - (lista.length % cols) - 1);
      d.setFillColor(MAR).rect(x, y, an, fh, 'F');
      const y1 = t('¿Buscas otro modelo?', x + 6, y + 10.5, { f: 'D', s: 13, c: CLA, w: an - 12, i: 1.2 });
      t('Mándanos una foto o tu boceto por WhatsApp y revisamos si se puede tejer.', x + 6, y1 + 1, { s: 9.3, c: CLA, w: an - 12 });
      d.link(x, y, an, fh, { url: `https://wa.me/${negocio.telefono.whatsapp}` });
    }
    y0 += ch + 4;
  }
  // Design Studio
  d.addPage(); d.setFillColor(MAR).rect(0, 0, W, H, 'F');
  d.addImage(r.estudio as string, 'JPEG', 0, 0, W, 150);
  t('Diseña tu pieza y mírala tejida', M, 176, { f: 'D', s: 30, c: CLA, w: 118, i: 1.12 });
  t('En GOAR Design Studio cambias colores, franjas, texturas y letras. Descarga la imagen y agrégala a tu cotización desde el celular o la computadora.', M, 206, { s: 11.5, c: CLA, w: 112, i: 1.45 });
  t('Es una referencia ilustrativa. El taller confirma si tu diseño se puede fabricar y a qué precio.', M, 235, { s: 9, c: '#c3cad6', w: 112 });
  codigo(`${sitio}/estudio-de-diseno/`, W - M - 50, 169, 50);
  t('Escanea para diseñar', W - M - 25, 226, { f: 'N', s: 10, c: CLA, a: 'center' });
  // Precios y condiciones
  d.addPage(); pie();
  t('Precios base', M, 27, { f: 'D', s: 27, c: MAR });
  t('Pesos mexicanos, sin envío.', W - M, 27, { s: 9.5, c: GRI, a: 'right' });
  let y = 42; const paso = Math.min(10, 100 / precios.length);
  for (const p of precios) { linea(y - paso * 0.62); t(p.concepto, M, y, { f: 'N', s: 11 }); t(p.unidadConfirmada ? `Por ${p.unidad}` : 'Unidad por confirmar', 118, y, { s: 9.5, c: GRI }); t(dinero(p.monto), W - M, y, { f: 'D', s: 13, c: MAR, a: 'right' }); y += paso; }
  linea(y - paso * 0.62); y += 9;
  t('Condiciones', M, y, { f: 'D', s: 17, c: MAR }); y += 8;
  for (const c of [`El pedido mínimo es de ${negocio.pedidoMinimo} piezas.`, 'Los precios son base. El precio final se confirma según diseño, material, medidas y cantidad.', 'El envío se acuerda en la cotización. Si se pacta el pago al recibir, se paga directamente a la paquetería.', 'Al enviar tu pedido te damos la guía de rastreo.', 'Las imágenes de productos son ilustrativas. El color y el tejido final se confirman con el taller.']) { d.setFillColor(ORO).rect(M, y - 1.9, 1.6, 1.6, 'F'); y = t(c, M + 5, y, { w: W - M * 2 - 5 }) + 2; }
  y += 5;
  d.setFillColor('#ebe7e2').rect(0, y, W, H - 15 - y, 'F');
  const q = Math.min(40, H - 15 - y - 14), c0 = y + (H - 15 - y) / 2;
  t('Para cotizar', M, c0 - 13, { f: 'D', s: 19, c: MAR });
  t([`Arma tu solicitud en ${corto}`, `o escribe por WhatsApp al ${negocio.telefono.visible}.`, `Atiende: ${negocio.propietario}`], M, c0 - 4, { s: 11, i: 1.5 });
  d.link(M, c0 - 9, 120, 24, { url: `${sitio}/cotizacion/` });
  codigo(`${sitio}/`, W - M - q, c0 - q / 2, q);
  return d;
}

export function resumenPDF(f: Fuentes, logo: Img, lineas: Linea[], c: Contacto, dibujos: Record<string, string>, fecha = new Date()) {
  const { d, t, linea } = crear(f, 'Solicitud de cotización GOAR');
  const r = resumir(lineas);
  d.addImage(logo as string, 'PNG', M, 13, 22, 21.2);
  t('Solicitud de cotización', W - M, 21, { f: 'D', s: 20, c: MAR, a: 'right' });
  t(fecha.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }), W - M, 28, { c: GRI, a: 'right' });
  let y = 46;
  const quien = [c.nombre, c.negocio].map((x) => x.trim()).filter(Boolean).join(', '), donde = [c.ciudad, c.estado].map((x) => x.trim()).filter(Boolean).join(', ');
  if (quien) { t('Cliente', M, y, { f: 'N' }); y = t(quien, M + 26, y, { w: 150 }) + 1; }
  if (donde) { t('Envío a', M, y, { f: 'N' }); y = t(donde, M + 26, y, { w: 150 }) + 1; }
  if (c.comentario.trim()) { t('Comentario', M, y, { f: 'N' }); y = t(c.comentario.trim(), M + 26, y, { w: 150 }) + 1; }
  y += 5;
  r.renglones.forEach((x, i) => {
    const l = x.linea, dib = dibujos[l.id], w = W - M * 2 - (dib ? 58 : 0);
    const info = [`Versión: ${x.variante}`, ...(l.diseno ? describir(l.diseno) : []), l.colores && `Colores: ${l.colores}`, l.medidas && `Medidas: ${l.medidas}`, l.notas && `Notas: ${l.notas}`].filter((s): s is string => !!s);
    d.setFont('T', 'normal').setFontSize(10);
    const filas = info.reduce((a, s) => a + d.splitTextToSize(s, w).length, 0), alto = Math.max(26 + filas * 4.87, dib ? 48 : 0);
    if (y + alto > H - 22) { d.addPage(); y = 24; }
    linea(y); let yy = y + 8;
    t(`${i + 1}. ${x.nombre}`, M, yy, { f: 'D', s: 13, c: MAR }); yy += 6.5;
    t(`Cantidad: ${numero(l.cantidad)}`, M, yy, { f: 'N', s: 11 }); yy += 5.5;
    for (const s of info) yy = t(s, M, yy, { w });
    t(textoPrecioRenglon(x), M, yy + 0.6, { f: 'N', c: ORO });
    if (dib) d.addImage(dib, 'JPEG', W - M - 53, y + 4, 53, 39.75);
    y += alto;
  });
  if (y > H - 74) { d.addPage(); y = 24; }
  linea(y); y += 9;
  t('Cantidad total', M, y, { f: 'N', s: 11 }); t(numero(r.piezas), W - M, y, { f: 'N', s: 11, a: 'right' }); y += 8;
  if (r.estimado) { t(r.pendientes ? 'Estimado parcial, sin envío' : 'Estimado, sin envío', M, y, { f: 'N', s: 11 }); t(`${dinero(r.estimado)} MXN`, W - M, y, { f: 'D', s: 16, c: MAR, a: 'right' }); y += 7; }
  if (r.pendientes) y = t(`${r.pendientes} ${r.pendientes === 1 ? 'producto queda' : 'productos quedan'} por cotizar y no ${r.pendientes === 1 ? 'está' : 'están'} en el estimado.`, M, y, { c: GRI }) + 1;
  if (r.faltan) y = t(`Faltan ${numero(r.faltan)} piezas para el pedido mínimo de ${negocio.pedidoMinimo}.`, M, y, { c: '#a12227', f: 'N' }) + 1;
  y += 4;
  t('Este documento es una solicitud, no una cotización definitiva. El precio, el tiempo de entrega y el envío los confirma el taller según diseño, material, medidas y cantidad. Las imágenes son referencias ilustrativas.', M, y, { s: 9, c: GRI, w: W - M * 2 });
  for (let p = 1; p <= d.getNumberOfPages(); p++) { d.setPage(p); linea(H - 15); t(contacto, M, H - 10, { s: 8.5, c: GRI }); t(`${p} de ${d.getNumberOfPages()}`, W - M, H - 10, { s: 8.5, c: GRI, a: 'right' }); }
  return d;
}
