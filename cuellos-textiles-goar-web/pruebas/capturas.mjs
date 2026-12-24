/** Capturas para revisión visual: node pruebas/capturas.mjs <carpeta> [filtro] */
import { chromium } from '@playwright/test';
const [dir, filtro = ''] = process.argv.slice(2), U = 'http://localhost:4430';
const b = await chromium.launch({ channel: 'chrome' });
const carrito = [{ id: 'a', slug: 'cuello-escolar', variante: 'liso-rayado', cantidad: 300, colores: 'azul marino con franja blanca', medidas: '40 x 8 cm', notas: '', diseno: null }, { id: 'b', slug: 'cinta-para-pants', variante: 'base', cantidad: 200, colores: '', medidas: '', notas: '', diseno: { pieza: 'cinta', base: '#6c1d2d', secundarios: ['#f3f1ec'], patron: 'franjas', franjas: 2, grosor: 3, letras: '', colorLetras: '#f3f1ec' } }];
const pags = { inicio: '/', catalogo: '/catalogo/', linea: '/catalogo/cuellos/', ficha: '/catalogo/cuellos/cuello-escolar/', estudio: '/estudio-de-diseno/', cotizacion: '/cotizacion/', taller: '/taller/' };
const tareas = [];
for (const [n, r] of Object.entries(pags)) for (const [w, h] of [[1440, 900], [390, 844]]) if (`${n}-${w}`.includes(filtro)) tareas.push([n, r, w, h]);
const una = async ([n, r, w, h]) => {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: w < 800, isMobile: w < 800 });
  const p = await c.newPage(); p.on('console', (m) => m.type() === 'error' && console.log(n, w, m.text())); p.on('pageerror', (e) => console.log(n, w, 'ERROR', e.message));
  if (n === 'cotizacion') await p.addInitScript((x) => localStorage.setItem('goar:cotizacion:v1', x), JSON.stringify(carrito));
  await p.goto(U + r, { waitUntil: 'load' });
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((s) => setTimeout(s, 60)); } scrollTo({ top: 0, behavior: 'instant' }); });
  await p.waitForTimeout(1700);
  const alto = await p.evaluate(() => document.documentElement.scrollHeight);
  await p.screenshot({ path: `${dir}/${n}-${w}-0.png` });
  if (n !== 'estudio' || w > 800) { const buf = await p.screenshot({ fullPage: true, path: `${dir}/${n}-${w}-todo.png` }); void buf; }
  console.log(n, w, 'alto', alto); await c.close();
};
for (let i = 0; i < tareas.length; i += 5) await Promise.all(tareas.slice(i, i + 5).map(una));
await b.close();
