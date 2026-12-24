import test from 'node:test';
import assert from 'node:assert/strict';
import { enlaceWhatsApp, leerCantidad, mensaje, resumir, sanearLinea, validar, type Linea } from '../../src/lib/cotizacion.ts';
import { imagenes, rutaImagen, precioDe, precios, productos, todos, categorias, aplicaciones, familias, sectores, textoPrecio, productoDe } from '../../src/lib/datos.ts';
import { limpiarLetras, normalizar, DISENO_INICIAL } from '../../src/lib/punto/diseno.ts';
import { graficar } from '../../src/lib/punto/grafica.ts';
import { coincide } from '../../src/lib/buscar.ts';
import { existsSync, readFileSync } from 'node:fs';

const l = (o: Partial<Linea> = {}): Linea => ({ id: 'a', slug: 'cuello-escolar', variante: 'liso-rayado', cantidad: 300, colores: '', medidas: '', notas: '', diseno: null, ...o });
const c = { nombre: 'Ana Pérez', negocio: '', ciudad: 'León', estado: 'Guanajuato', comentario: '' };

test('precios oficiales', () => {
  const esperado = { 'cuello-liso-rayado': 14, 'cuello-letras': 15, 'cinta-pants': 11, 'cinta-chamarra': 10, 'pretina-doble': 20, 'cinta-lisa-rayada': 8, 'cuello-doble': 10, 'punos-hombro': 25, 'pretina-330': 13, 'prenda-punto': 145 };
  for (const [k, v] of Object.entries(esperado)) assert.equal(precioDe(k)?.monto, v, k);
  assert.equal(precios.length, Object.keys(esperado).length);
});
test('importe sólo con unidad confirmada', () => {
  assert.equal(resumir([l()]).estimado, 4200);
  const r = resumir([l({ slug: 'cinta-para-pants', variante: 'base' })]);
  assert.equal(r.estimado, 0); assert.equal(r.pendientes, 1);
});
test('diseño especial no tiene precio', () => assert.equal(resumir([l({ variante: 'especial' })]).renglones[0].precio, null));
test('pedido mínimo: 99 falla, 100 pasa y la suma de modelos avisa', () => {
  assert.match(validar([l({ cantidad: 99 })], c).pedido!, /Agrega 1 más/);
  assert.equal(validar([l({ cantidad: 100 })], c).pedido, undefined);
  const mixto = [l({ cantidad: 60 }), l({ id: 'b', cantidad: 40 })];
  assert.equal(validar(mixto, c).pedido, undefined); assert.equal(resumir(mixto).minimoPorModelo, true);
});
test('contacto obligatorio', () => {
  const e = validar([l()], { nombre: ' ', negocio: '', ciudad: '', estado: '', comentario: '' });
  assert.ok(e.nombre && e.ciudad && e.estado);
  assert.equal(validar([l()], { ...c, nombre: '', negocio: 'Uniformes Paz' }).nombre, undefined);
});
test('cantidades', () => {
  for (const [v, n] of [['1,500', 1500], ['1 500', 1500], ['100', 100], ['0', null], ['-5', null], ['12.5', null], ['', null], ['abc', null], ['1e5', null], ['99999999', null]] as const) assert.equal(leerCantidad(v), n, String(v));
});
test('datos dañados de localStorage se descartan', () => {
  for (const v of [null, 'x', {}, l({ slug: 'no-existe' }), l({ cantidad: -1 })]) assert.equal(sanearLinea(v), null);
  assert.equal(sanearLinea(l({ variante: 'inventada' }))?.variante, 'liso-rayado');
});
test('mensaje y enlace de WhatsApp', () => {
  const m = mensaje([l({ medidas: '40 × 8 cm', diseno: DISENO_INICIAL }), l({ id: 'b', slug: 'cinta-para-pants', variante: 'base', cantidad: 200 })], c);
  for (const t of ['Ana Pérez', '1. Cuello escolar', 'Cantidad: *300*', '40 × 8 cm', 'Franjas: 2 en Blanco', '$4,200', '2. Cinta para pants', 'falta confirmar por qué unidad', 'León, Guanajuato', 'Estimado parcial', 'Imagen: goar-diseno-1-cuello.png', 'Te mando la imagen']) assert.ok(m.includes(t), t);
  const u = new URL(enlaceWhatsApp(m));
  assert.equal(u.pathname, '/524454622803'); assert.equal(u.searchParams.get('text'), m);
});
test('integridad del catálogo', () => {
  const ids = (a: { id: string }[]) => new Set(a.map((x) => x.id));
  const [C, A, F] = [ids(categorias), ids(aplicaciones), ids(familias)];
  assert.equal(new Set(todos.map((p) => p.slug)).size, todos.length);
  for (const p of todos) {
    assert.ok(F.has(p.familia), p.slug); assert.ok(p.categorias.every((x) => C.has(x)), p.slug); assert.ok(p.aplicaciones.every((x) => A.has(x)), p.slug);
    for (const v of p.variantes) if (v.precio) assert.ok(precioDe(v.precio), v.precio);
    for (const i of p.imagenes) { assert.ok(imagenes[i], i); assert.ok(existsSync(new URL(`../../${rutaImagen(imagenes[i])}`, import.meta.url)), i); }
    assert.ok(p.seo.titulo.length <= 60, `${p.slug} título ${p.seo.titulo.length}`); assert.ok(p.seo.descripcion.length <= 160, `${p.slug} desc ${p.seo.descripcion.length}`);
  }
  for (const x of C) assert.ok(productos.some((p) => p.categorias.includes(x)), `categoría vacía ${x}`);
  for (const s of sectores) for (const x of s.productos) assert.ok(productoDe(x), x);
  for (const p of precios) assert.ok(productoDe(p.producto), p.producto);
});
test('texto de precio', () => {
  assert.equal(textoPrecio(productoDe('cuello-escolar')!), 'Desde $14 por pieza');
  assert.equal(textoPrecio(productoDe('cinta-para-pants')!), '$11, unidad por confirmar');
  assert.equal(textoPrecio(productoDe('cuello-con-detalle')!), 'A cotizar');
  assert.equal(textoPrecio({ ...productoDe('cuello-liso')!, estado: 'propuesta' }), 'Propuesta sujeta a evaluación');
});
test('letras y diseño', () => {
  assert.equal(limpiarLetras('niño á😀!'), 'NIÑO A'); assert.equal(limpiarLetras('abcdefghi').length, 6);
  assert.deepEqual(normalizar({ base: 'javascript:1', franjas: 999, patron: 'x', secundarios: 'no' }), { ...DISENO_INICIAL, franjas: 5 });
  for (const pieza of ['cuello', 'cinta', 'pretina'] as const) for (const franjas of [1, 5]) for (const grosor of [1, 6]) {
    const g = graficar(normalizar({ ...DISENO_INICIAL, pieza, franjas, grosor })), col = Array.from({ length: g.pasadas }, (_, p) => g.puntos[p * g.columnas + 200]);
    const n = col.filter((x, i) => x && !col[i - 1]).length;
    assert.equal(n, franjas, `${pieza} ${franjas}×${grosor}: se ven ${n}`);
  }
});
test('búsqueda', () => {
  assert.ok(coincide('Cuello escolar uniforme', 'CUELLOS escolares')); assert.ok(coincide('Puños y hombro', 'punos')); assert.ok(!coincide('Cinta', 'pretina')); assert.ok(coincide('Pretina hilo 3/30', '3/30'));
});
import { destino } from '../../src/lib/destino.ts';
test('el diseño cae en el producto correcto', () => {
  const D = (o: object) => normalizar({ ...DISENO_INICIAL, ...o });
  assert.deepEqual(destino(D({})), { slug: 'cuello-rayado', variante: 'liso-rayado' });
  assert.deepEqual(destino(D({ patron: 'liso' })), { slug: 'cuello-liso', variante: 'liso-rayado' });
  assert.deepEqual(destino(D({ letras: 'AB' })), { slug: 'cuello-con-letras', variante: 'letras' });
  assert.deepEqual(destino(D({ patron: 'zigzag' })), { slug: 'cuello-rayado', variante: 'especial' });
  assert.deepEqual(destino(D({ pieza: 'cinta' }), 'cinta-para-pants'), { slug: 'cinta-para-pants', variante: 'base' });
  assert.deepEqual(destino(D({ pieza: 'pretina', letras: 'X' }), 'otro'), { slug: 'pretina-doble', variante: 'especial' });
  for (const pieza of ['cuello', 'cinta', 'pretina']) for (const patron of ['liso', 'franjas', 'puntos']) for (const letras of ['', 'A']) {
    const x = destino(D({ pieza, patron, letras })); assert.ok(productoDe(x.slug)!.variantes.some((v) => v.id === x.variante), JSON.stringify(x));
  }
});
test('ningún texto conserva marcadores de precio', () => assert.ok(!JSON.stringify([todos, familias]).includes('{{')));
test('ninguna imagen pendiente de aprobación se usa en el sitio', () => {
  const manifiesto: { ruta: string; estado: string }[] = JSON.parse(readFileSync(new URL('../../assets-goar-v2/manifest.json', import.meta.url), 'utf8'));
  const estado = new Map(manifiesto.map((x) => [`assets-goar-v2/${x.ruta}`, x.estado]));
  for (const [k, i] of Object.entries(imagenes)) if (i.archivo.startsWith('assets-goar-v2/')) assert.ok(['catalogo-existente', 'recurso-decorativo'].includes(estado.get(i.archivo)!), `${k}: ${estado.get(i.archivo)}`);
});

import { propuestas } from '../../src/lib/datos.ts';
test('las 10 propuestas siguen sin publicarse y listas para activarse', () => {
  const F = new Set(familias.map((f) => f.id)), C = new Set(categorias.map((c) => c.id)), A = new Set(aplicaciones.map((a) => a.id));
  assert.equal(propuestas.length, 10);
  for (const p of propuestas) {
    assert.equal(p.aprobada, false, p.slug); assert.ok(!productoDe(p.slug), p.slug);
    assert.ok(F.has(p.familia) && p.categorias.every((x) => C.has(x)) && p.aplicaciones.every((x) => A.has(x)), p.slug);
    assert.ok(existsSync(new URL(`../../${p.archivo}`, import.meta.url)), p.archivo); assert.ok(p.pregunta.startsWith('¿') || p.pregunta.includes('¿'));
    assert.ok(p.seo.titulo.length <= 60 && p.seo.descripcion.length <= 160, `${p.slug} ${p.seo.titulo.length} ${p.seo.descripcion.length}`);
  }
});
import { tejer } from '../../src/lib/punto/tejer.ts';
import { TEXTURAS, DISTRIBUCIONES, LADOS, PATRONES } from '../../src/lib/punto/diseno.ts';
test('el motor dibuja cualquier combinación extrema sin salirse ni quedar en blanco', () => {
  for (const pieza of ['cuello', 'cinta', 'pretina'] as const) for (const { id: textura } of TEXTURAS) for (const { id: patron } of PATRONES) for (const { id: distribucion } of DISTRIBUCIONES) {
    const lado = LADOS[(patron.length + textura.length) % LADOS.length].id;
    const d = normalizar({ pieza, textura, patron, distribucion, lado, base: '#ffffff', secundarios: ['#000000', '#ff0000', '#00ff00'], franjas: 5, grosor: 99, letras: 'WWWWWW', colorLetras: '#0000ff' });
    for (const vista of ['puesto', 'extendido'] as const) {
      const px = tejer(d, vista, 80, 60, 1); let llenos = 0;
      for (let i = 3; i < px.length; i += 4) if (px[i] > 200) llenos++;
      assert.ok(llenos > 300, `${pieza} ${textura} ${patron} ${distribucion} ${vista}: ${llenos}`);
    }
  }
});
