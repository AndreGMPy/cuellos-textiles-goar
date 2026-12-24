import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
/** El estudio reparte los controles en pestañas. */
const pestana = (p: Page, n: string) => p.getByRole('tab', { name: n }).click();
const movil = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
/** Intercepta WhatsApp: se comprueba el enlace sin enviar nada a nadie. */
const capturaWa = async (p: Page) => { await p.addInitScript(() => { window.open = ((u: string) => { (window as any).__wa = u; return null; }) as any; }); return () => p.evaluate(() => (window as any).__wa as string); };

test('catálogo: buscador, filtros, enlace directo, ver más y sin resultados', async ({ page: p }) => {
  await p.goto('/catalogo/'); const v = p.locator('[data-rejilla] > li:visible');
  await expect(v).toHaveCount(9); await p.locator('[data-mas]').click(); await expect(v).toHaveCount(19); await expect(p.locator('[data-mas]')).toBeHidden();
  await p.getByLabel('Buscar en el catálogo').fill('PUÑOS'); await expect(v).toHaveCount(3); await expect(v.first()).toContainText('Puños y hombro');
  await p.getByLabel('Buscar en el catálogo').fill(''); await p.getByLabel('Cintas textiles').check(); await expect(v).toHaveCount(3); await expect(p).toHaveURL(/categoria=cintas/);
  await p.locator('[name="uso"][value="chamarra"]').check(); await expect(v).toHaveCount(1);
  await p.getByRole('button', { name: 'Quitar filtros' }).click(); await expect(v).toHaveCount(9); await expect(p).toHaveURL(/catalogo\/$/); await expect(p.getByLabel('Cualquiera')).toBeChecked();
  await p.goto('/catalogo/?uso=pants&q=doble'); await expect(v).toHaveCount(2);
  await p.getByLabel('Buscar en el catálogo').fill('calcetín'); await expect(p.getByText('No encontramos ese producto')).toBeVisible();
  expect(decodeURIComponent((await p.locator('[data-pedir]').getAttribute('href'))!)).toContain('calcetín');
  await p.getByRole('button', { name: 'Ver todo el catálogo' }).click(); await expect(v).toHaveCount(9);
});
test('catálogo en celular: panel de filtros', async ({ browser }) => {
  const p = await (await browser.newContext({ ...movil, baseURL: 'http://localhost:4430' })).newPage(); await p.goto('/catalogo/');
  await expect(p.locator('#opciones')).toBeHidden(); await p.getByRole('button', { name: 'Filtrar' }).tap(); await p.getByLabel('Pretinas').check(); await p.getByRole('button', { name: 'Ver resultados' }).tap();
  await expect(p.locator('#opciones')).toBeHidden(); await expect(p.locator('[data-rejilla] > li:visible')).toHaveCount(2);
});
test('menú móvil: abre, atrapa el foco, cierra con Escape y navega', async ({ browser }) => {
  const p = await (await browser.newContext({ ...movil, baseURL: 'http://localhost:4430' })).newPage(); await p.goto('/');
  const b = p.getByRole('button', { name: 'Menú' }); await b.tap(); const m = p.locator('#menu'); await expect(m).toBeVisible(); await expect(b).toHaveAttribute('aria-expanded', 'true');
  for (let i = 0; i < 16; i++) { await p.keyboard.press('Tab'); expect(await p.evaluate(() => document.activeElement === document.body || !!document.activeElement!.closest('#menu'))).toBe(true); }
  await p.keyboard.press('Escape'); await expect(m).toBeHidden(); await expect(b).toBeFocused();
  await b.tap(); await m.getByRole('link', { name: 'Precios' }).tap(); await expect(m).toBeHidden(); await expect(p.locator('#precios')).toBeInViewport();
});
test('ficha: galería, vista ampliada con teclado, validación y agregar', async ({ page: p }) => {
  await p.goto('/catalogo/cuellos/cuello-escolar/');
  await p.getByRole('button', { name: /Ver imagen 3/ }).click(); await expect(p.locator('[data-vista]').nth(2)).toBeInViewport({ ratio: 0.5 }); await expect(p.locator('[data-mini="2"]')).toHaveAttribute('aria-current', 'true');
  await p.locator('[data-ampliar]').click(); const v = p.locator('.visor'); await expect(v).toBeVisible(); await expect(p.locator('[data-visor-pie]')).toContainText('3 de 7');
  await p.keyboard.press('ArrowRight'); await expect(p.locator('[data-visor-pie]')).toContainText('4 de 7');
  await p.locator('.visor-area').click(); await expect(p.locator('.visor-area')).toHaveClass(/cerca/); await p.keyboard.press('Escape'); await expect(v).toBeHidden();
  const c = p.getByLabel('Cantidad', { exact: true });
  for (const mal of ['', '0', '-3', '12.5', 'cien']) { await c.fill(mal); await p.getByRole('button', { name: 'Agregar a mi cotización' }).click(); await expect(p.locator('#cantidad-fallo')).toContainText('números enteros'); await expect(c).toBeFocused(); }
  expect(await p.evaluate(() => localStorage.getItem('goar:cotizacion:v1'))).toBeNull();
  await p.getByRole('button', { name: '500', exact: true }).click(); await p.getByLabel(/Con letras/).check(); await p.getByText('Agregar colores, medidas o notas').click(); await p.getByLabel('Colores').fill('verde y blanco');
  await p.getByRole('button', { name: 'Agregar a mi cotización' }).click(); await expect(p.locator('.aviso-flotante')).toContainText('Agregaste Cuello escolar'); await expect(p.locator('.cabecera [data-cuenta]')).toHaveText('1');
  await p.getByRole('link', { name: 'Ver mi cotización' }).click(); await expect(p.locator('[data-lineas] li')).toContainText('$7,500');
});
test('estudio: cada control cambia el lienzo y el diseño sobrevive a recargar', async ({ page: p }) => {
  await p.goto('/estudio-de-diseno/'); const l = p.locator('#lienzo');
  const huella = async () => { await p.waitForTimeout(260); await expect(l).toHaveAttribute('data-listo', 'fino', { timeout: 15_000 }); return l.evaluate((c: HTMLCanvasElement) => { const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data; let h = c.width; for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]) | 0; return h; }); };
  let a = await huella(); const cambia = async (n: string, f: () => Promise<unknown>) => { await f(); const b = await huella(); expect(b, n).not.toBe(a); a = b; };
  await pestana(p, 'Color'); await cambia('color principal', () => p.getByLabel('Vino', { exact: true }).check()); await expect(p.locator('#resumen')).toContainText('Color principal: Vino');
  await cambia('color de franjas', async () => { await p.getByRole('radio', { name: 'Franjas' }).last().click(); await p.getByLabel('Mostaza', { exact: true }).check(); }); await expect(p.locator('#resumen')).toContainText('Mostaza');
  await cambia('combinación', () => p.getByRole('button', { name: 'Verde botella y blanco' }).click()); await expect(p.locator('#resumen')).toContainText('Verde botella');
  await pestana(p, 'Tejido'); await cambia('distribución', () => p.getByLabel('Repartidas').check()); await cambia('canalé', () => p.getByLabel('Canalé').check()); await cambia('rombos', () => p.getByLabel('Rombos').check()); await cambia('punto liso', () => p.getByLabel('Punto liso').check());
  await cambia('número', () => p.getByRole('button', { name: 'Una franja más' }).click()); await cambia('grosor', () => p.getByRole('button', { name: 'Más grueso' }).click());
  await pestana(p, 'Color'); await cambia('otro color', () => p.getByRole('button', { name: 'Agregar otro color' }).click());
  await pestana(p, 'Letras'); await cambia('letras', () => p.locator('#letras').fill('niño!')); await expect(p.locator('#letras')).toHaveValue('NIÑO'); await cambia('lado', () => p.getByLabel('Izquierda').check()); await expect(p.locator('[data-precio]')).toContainText('$15');
  await pestana(p, 'Tejido'); await cambia('patrón', () => p.getByLabel('Zigzag').check()); await expect(p.locator('[data-precio]')).toContainText('a cotizar');
  await cambia('vista', () => p.getByRole('button', { name: 'Extendida' }).click()); await pestana(p, 'Modelo'); await cambia('pieza', () => p.getByLabel('Pretina', { exact: true }).check());
  const r = await p.locator('#resumen').textContent(); await p.reload(); await expect(p.locator('#resumen')).toHaveText(r!);
  await p.getByRole('button', { name: 'Empezar de nuevo' }).click(); await expect(p.locator('#resumen')).toContainText('Azul marino'); await p.getByRole('button', { name: 'Deshacer', exact: true }).click(); await expect(p.locator('#resumen')).toHaveText(r!);
  await p.getByRole('button', { name: 'Guardar diseño' }).click(); await expect(p.locator('[data-guardados] li')).toHaveCount(1); await p.getByRole('button', { name: 'Guardar diseño' }).click(); await expect(p.locator('.aviso-flotante')).toContainText('ya está guardado');
  const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Descargar imagen' }).click()]); expect(d.suggestedFilename()).toMatch(/^goar-pretina-.*\.png$/);
  const b = await readFile(await d.path()); expect(b.subarray(1, 4).toString()).toBe('PNG'); expect(b.length).toBeGreaterThan(200_000); await d.saveAs('pruebas/resultados/diseno.png');
});
test('estudio con teclado', async ({ page: p }) => {
  await p.goto('/estudio-de-diseno/'); await p.locator('[name="pieza"]').first().focus(); await p.keyboard.press('ArrowRight'); await expect(p.locator('[name="pieza"][value="cinta"]')).toBeChecked();
  await p.getByRole('tab', { name: 'Modelo' }).focus(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await expect(p.locator('#p-color')).toBeVisible();
  await p.getByRole('radio', { name: 'Principal' }).focus(); await p.keyboard.press('ArrowRight'); await expect(p.getByRole('radio', { name: 'Franjas' }).last()).toBeFocused(); await expect(p.getByLabel('Blanco', { exact: true })).toBeChecked();
  await p.locator('[data-tela]').focus(); await p.keyboard.press('+'); await expect(p.locator('[data-zoom-valor]')).toHaveText('160%'); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('Escape'); await expect(p.locator('[data-zoom-valor]')).toHaveText('100%');
});
test('enlace de ficha abre el estudio con su diseño', async ({ page: p }) => { await p.goto('/catalogo/cintas/cinta-para-pants/'); await p.getByRole('link', { name: 'Diseñarlo con mis colores' }).click(); await expect(p.locator('[name="pieza"][value="cinta"]')).toBeChecked(); await expect(p.locator('[data-out="grosor"]')).toHaveText('3'); });
test('estudio: acercamiento, diseños de partida, deshacer y edición de guardados', async ({ page: p }) => {
  await p.goto('/estudio-de-diseno/'); const v = p.locator('[data-zoom-valor]'), res = p.locator('#resumen'), l = p.locator('#lienzo');
  await expect(l).toHaveAttribute('data-listo', 'fino'); const inicial = await res.textContent();
  await p.getByRole('button', { name: 'Acercar' }).click(); await expect(v).toHaveText('160%'); for (let i = 0; i < 5 && (await p.getByRole('button', { name: 'Acercar' }).isEnabled()); i++) await p.getByRole('button', { name: 'Acercar' }).click();
  await expect(v).toHaveText('600%'); await expect(p.getByRole('button', { name: 'Acercar' })).toBeDisabled();
  const c = (await p.locator('[data-tela]').boundingBox())!; await p.mouse.move(c.x + c.width / 2, c.y + c.height / 2); await p.mouse.down(); await p.mouse.move(c.x + c.width / 2 - 90, c.y + c.height / 2 - 40, { steps: 5 }); await p.mouse.up(); await expect(v).toHaveText('600%');
  await p.mouse.click(c.x + c.width / 2, c.y + c.height / 2); await expect(v).toHaveText('100%');
  await p.getByRole('button', { name: 'Rombos en arena' }).click(); await expect(res).toContainText('Arena'); await expect(p.getByRole('button', { name: 'Rombos en arena' })).toHaveAttribute('aria-pressed', 'true');
  await p.getByRole('button', { name: 'Deshacer el último cambio' }).click(); await expect(res).toHaveText(inicial!);
  await p.getByRole('button', { name: 'Con iniciales' }).click(); await pestana(p, 'Letras'); await p.getByRole('radio', { name: 'Centro', exact: true }).check(); await expect(p.getByRole('button', { name: 'Extendida' })).toHaveAttribute('aria-pressed', 'true');
  await p.getByRole('button', { name: 'Guardar diseño' }).click(); const g = p.locator('[data-guardados] li'); await expect(g).toHaveCount(1);
  await p.getByRole('button', { name: 'Empezar de nuevo' }).click(); await g.getByRole('button', { name: /Editar diseño/ }).click(); await expect(p.locator('[data-editando]')).toContainText('editando'); await expect(p.locator('#letras')).toHaveValue('AB');
  await p.locator('#letras').fill('ZZ'); await p.getByRole('button', { name: 'Guardar cambios' }).click(); await expect(g).toHaveCount(1); await expect(g).toContainText('"ZZ"'); await expect(p.locator('[data-editando]')).toBeHidden();
  await p.reload(); await expect(g).toContainText('"ZZ"'); await g.getByRole('button', { name: /Eliminar/ }).click(); await expect(p.locator('[data-guardados]')).toBeHidden();
});
test('cotización: editar el diseño en el estudio, sumar, duplicar y descargar todas las imágenes', async ({ page: p }) => {
  const wa = await capturaWa(p); await p.goto('/estudio-de-diseno/'); await pestana(p, 'Letras'); await p.locator('#letras').fill('ABC'); await p.getByRole('button', { name: 'Agregar a mi cotización' }).click(); await p.goto('/cotizacion/');
  const li = p.locator('[data-lineas] li'); await li.getByRole('button', { name: /Sumar 50/ }).click(); await expect(li.getByLabel('Cantidad')).toHaveValue('150'); await expect(p.locator('[data-estimado]')).toHaveText('$2,250 MXN');
  await li.getByRole('link', { name: 'Editar diseño' }).click(); await expect(p.locator('[data-editando]')).toContainText('cotización'); await expect(p.locator('#cantidad')).toHaveValue('150'); await expect(p.locator('#letras')).toHaveValue('ABC');
  await pestana(p, 'Letras'); await p.locator('#letras').fill(''); await p.getByRole('button', { name: 'Guardar en mi cotización' }).click(); await expect(p).toHaveURL(/cotizacion\/$/); await expect(li).toHaveCount(1); await expect(li).toContainText('Cuello rayado'); await expect(p.locator('[data-estimado]')).toHaveText('$2,100 MXN');
  await li.getByRole('button', { name: /Duplicar/ }).click(); await expect(li).toHaveCount(2);
  await p.getByLabel('Tu nombre', { exact: true }).fill('Eva'); await p.getByLabel('Ciudad').fill('Uriangato'); await p.getByLabel('Estado').selectOption('Guanajuato'); await p.getByRole('button', { name: 'Enviar por WhatsApp' }).click();
  const m = new URL(await wa()).searchParams.get('text')!; expect(m).toContain('goar-diseno-1-cuello.png'); expect(m).toContain('goar-diseno-2-cuello.png'); expect(m).toContain('las 2 imágenes');
  const n: string[] = []; p.on('download', (d) => n.push(d.suggestedFilename())); await p.getByRole('button', { name: 'Descargar las 2 imágenes' }).click(); await expect.poll(() => n.length, { timeout: 20_000 }).toBe(2); expect(n).toEqual(['goar-diseno-1-cuello.png', 'goar-diseno-2-cuello.png']);
});
test('tarjetas: agregar rápido junta repetidos', async ({ page: p }) => {
  await p.goto('/catalogo/'); const b = p.getByRole('button', { name: 'Agregar 100 de Cuello liso a mi cotización' }); await b.click(); await b.click(); await expect(p.locator('.cabecera [data-cuenta]')).toHaveText('1'); await p.goto('/cotizacion/'); await expect(p.locator('[data-lineas] li').getByLabel('Cantidad')).toHaveValue('200');
});
test('inicio: índice de piezas, diseños y acercamiento a la puntada', async ({ page: p, browserName }) => {
  await p.setViewportSize({ width: 1280, height: 850 }); await p.goto('/'); const f = p.locator('[data-indice] > li'); await expect(f).toHaveCount(12); await f.nth(7).hover(); await expect(f.nth(7)).toHaveClass(/activa/); await expect(f.nth(7).locator('img')).toBeVisible(); await expect(f.first()).not.toHaveClass(/activa/);
  if (browserName === 'chromium') expect(await p.evaluate(() => document.querySelector('.pieza')!.getAnimations().length)).toBe(1);
  await p.getByRole('radio', { name: 'Rombos en arena' }).check(); await expect(p.locator('[data-al-estudio]')).toHaveAttribute('href', /rombos/); await p.locator('[data-al-estudio]').click(); await expect(p.locator('#resumen')).toContainText('Arena');
});
test('celular: barra inferior y galería deslizable', async ({ browser }) => {
  const p = await (await browser.newContext({ ...movil, baseURL: 'http://localhost:4430' })).newPage(); await p.goto('/'); const b = p.locator('.barra-movil');
  for (const [n, u] of [['Catálogo', /catalogo\/$/], ['Diseñar', /estudio-de-diseno\/$/], ['Cotizar', /cotizacion\/$/], ['Inicio', /4430\/$/]] as const) { await b.getByRole('link', { name: n }).tap(); await expect(p).toHaveURL(u); await expect(b.getByRole('link', { name: n })).toHaveAttribute('aria-current', 'page'); }
  await p.goto('/catalogo/cuellos/cuello-escolar/'); await p.locator('[data-carril]').evaluate((e) => e.scrollTo({ left: e.clientWidth * 2, behavior: 'instant' })); await expect(p.locator('[data-actual]')).toHaveText('3');
});

for (const [n, op] of [['escritorio', { viewport: { width: 1280, height: 900 } }], ['celular', movil]] as const)
  test(`cotización completa en ${n}`, async ({ browser, browserName }) => {
    const chrome = browserName === 'chromium';
    const p = await (await browser.newContext({ ...op, baseURL: 'http://localhost:4430', ...(chrome ? { permissions: ['clipboard-read', 'clipboard-write'] } : {}) })).newPage(), wa = await capturaWa(p);
    await p.goto('/cotizacion/'); await expect(p.getByText('Todavía no agregas productos')).toBeVisible();
    await p.goto('/catalogo/cintas/cinta-para-pants/'); await p.getByLabel('Cantidad', { exact: true }).fill('40'); await p.getByRole('button', { name: 'Agregar a mi cotización' }).click();
    await p.goto('/estudio-de-diseno/'); await pestana(p, 'Letras'); await p.locator('#letras').fill('GOAR'); await pestana(p, 'Pedido'); await p.getByLabel('Cantidad', { exact: true }).fill('50'); await p.getByLabel('Medidas').fill('40 × 8 cm'); await p.getByLabel('Notas para el taller').fill('Letras del lado izquierdo & "centradas" #1 100%'); await p.getByRole('button', { name: 'Agregar a mi cotización' }).click();
    await p.goto('/cotizacion/'); await expect(p.locator('[data-lineas] li')).toHaveCount(2); await expect(p.locator('[data-minimo]')).toContainText('Agrega 10 más');
    await p.getByRole('button', { name: 'Enviar por WhatsApp' }).click(); const e = p.locator('[data-errores]'); await expect(e).toBeFocused(); await expect(e.locator('li')).toHaveCount(4); expect(await wa()).toBeUndefined();
    await e.getByRole('link', { name: /ciudad/ }).click(); await expect(p.getByLabel('Ciudad')).toBeFocused();
    await p.locator('[data-lineas] li').nth(1).getByLabel('Cantidad').fill('1,500'); await expect(p.locator('[data-piezas]')).toHaveText('1,540'); await expect(p.locator('[data-estimado]')).toHaveText('$22,500 MXN'); await expect(p.locator('[data-rotulo-estimado]')).toHaveText('Estimado parcial'); await expect(p.locator('[data-minimo]')).toContainText('sumando modelos');
    await p.locator('[data-lineas] li').first().getByText('Editar detalles').click(); await p.locator('[data-lineas] li').first().getByLabel('Colores').fill('rojo');
    await p.getByLabel('Tu nombre', { exact: true }).fill('Ana Pérez'); await p.getByLabel(/Nombre de tu negocio/).fill('Uniformes Ñandú'); await p.getByLabel('Ciudad').fill('León'); await p.getByLabel('Estado').selectOption('Guanajuato'); await expect(e).toBeHidden();
    await p.getByRole('button', { name: 'Enviar por WhatsApp' }).click(); const u = new URL(await wa()), m = u.searchParams.get('text')!;
    expect(u.origin + u.pathname).toBe('https://wa.me/524454622803'); for (const t of ['Ana Pérez, de Uniformes Ñandú', '1. Cinta para pants', 'Colores: rojo', '2. Cuello con letras', '*1,500*', '40 × 8 cm', '& "centradas" #1 100%', 'Letras: "GOAR" en Blanco', '$22,500', 'León, Guanajuato', 'goar-diseno-2-cuello.png']) expect(m).toContain(t);
    if (n === 'escritorio') console.log(`\n${m}\n`);
    await expect(p.getByText('Falta que presiones enviar')).toBeVisible(); await expect(p.getByText('WhatsApp no adjunta tus diseños solo')).toBeVisible();
    if (chrome) { await p.getByRole('button', { name: 'Copiar mensaje' }).click(); await expect(p.locator('.aviso-flotante')).toContainText('Copiaste'); expect((await p.evaluate(() => navigator.clipboard.readText())).replace(/\r/g, '')).toBe(m); }
    const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: /Descargar resumen/ }).click()]); expect(d.suggestedFilename()).toMatch(/^solicitud-goar-.*\.pdf$/); expect((await readFile(await d.path())).subarray(0, 5).toString()).toBe('%PDF-'); await d.saveAs(`pruebas/resultados/resumen-${n}.pdf`);
    // Persistencia: quedan los productos, nunca los datos personales.
    const g = await p.evaluate(() => JSON.stringify({ ...localStorage })); for (const t of ['Ana', 'Ñandú', 'León']) expect(g).not.toContain(t);
    await p.reload(); await expect(p.locator('[data-lineas] li')).toHaveCount(2); await expect(p.locator('[data-lineas] li').nth(1).getByLabel('Cantidad')).toHaveValue('1500');
    await p.getByRole('button', { name: 'Quitar Cinta para pants' }).click(); await expect(p.locator('[data-lineas] li')).toHaveCount(1); await p.getByRole('button', { name: 'Deshacer' }).click(); await expect(p.locator('[data-lineas] li')).toHaveCount(2); await expect(p.locator('[data-lineas] li').first()).toContainText('Cinta para pants');
    await p.getByRole('button', { name: 'Vaciar cotización' }).click(); await expect(p.getByText('Todavía no agregas productos')).toBeVisible();
  });
test('localStorage dañado o bloqueado no rompe el sitio', async ({ page: p }) => {
  const f: string[] = []; p.on('pageerror', (e) => f.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('goar:cotizacion:v1', '{roto'); localStorage.setItem('goar:estudio:v1', '[1'); localStorage.setItem('goar:disenos:v1', '"x"'); });
  await p.goto('/cotizacion/'); await expect(p.getByText('Todavía no agregas productos')).toBeVisible(); await p.goto('/estudio-de-diseno/#%7Bmal'); await expect(p.locator('#resumen')).toContainText('Azul marino');
  await p.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error('cuota'); }; }); await p.goto('/catalogo/cuellos/cuello-liso/'); await p.getByRole('button', { name: 'Agregar a mi cotización' }).click(); await expect(p.locator('.cabecera [data-cuenta]')).toHaveText('1'); expect(f).toEqual([]);
});
test('contacto, catálogo PDF, firma y teclado', async ({ page: p, browserName }) => {
  await p.goto('/'); const pie = p.locator('.pie');
  await expect(pie.locator('a[href="mailto:rigoberto35@hotmail.com"]')).toBeVisible(); await expect(pie.locator('a[href="tel:+524454622803"]')).toBeVisible(); await expect(pie.locator('a[href="https://www.facebook.com/profile.php?id=61559144804001"]')).toBeVisible();
  for (const h of await p.locator('a[href*="wa.me"]').evaluateAll((a) => a.map((x) => (x as HTMLAnchorElement).href))) expect(h).toContain('wa.me/524454622803');
  const [d] = await Promise.all([p.waitForEvent('download'), pie.getByRole('link', { name: 'Descargar catálogo en PDF' }).click()]); expect(d.suggestedFilename()).toBe('catalogo-goar.pdf'); expect((await readFile(await d.path())).subarray(0, 5).toString()).toBe('%PDF-');
  for (const w of [320, 768, 1440]) { await p.setViewportSize({ width: w, height: 800 }); const dx = await p.evaluate(() => { const c = (s: string) => { const r = document.querySelector(s)!.getBoundingClientRect(); return r.left + r.width / 2; }; const m = document.documentElement.clientWidth / 2; return [Math.abs(c('.firma a') - m), Math.abs(c('.firma p') - m)]; }); expect(Math.max(...dx), `firma centrada a ${w}`).toBeLessThan(2); }
  await expect(p.locator('.firma a')).toHaveAttribute('href', 'https://ingenixhub.com');
  await p.goto('/'); /* Safari no recorre enlaces con Tab salvo que se active en sus ajustes: ahí se enfoca directo. */ browserName === 'webkit' ? await p.getByText('Saltar al contenido').focus() : await p.keyboard.press('Tab'); await expect(p.getByText('Saltar al contenido')).toBeFocused(); await p.keyboard.press('Enter'); await expect(p.locator('main')).toBeFocused();
});
test('sin JavaScript se ven catálogo, precios y contacto', async ({ browser }) => {
  const p = await (await browser.newContext({ javaScriptEnabled: false, baseURL: 'http://localhost:4430' })).newPage(); await p.goto('/catalogo/'); await expect(p.locator('[data-rejilla] > li:visible')).toHaveCount(19); await p.goto('/'); await expect(p.getByRole('table')).toContainText('$14'); await p.goto('/cotizacion/'); await expect(p.locator('noscript p', { hasText: 'activar JavaScript' })).toBeVisible();
});
