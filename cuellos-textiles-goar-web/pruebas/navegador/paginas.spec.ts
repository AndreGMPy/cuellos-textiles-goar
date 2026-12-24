import { expect, test } from '@playwright/test';
import { readFile, readdir } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
const RUTAS = ['/', '/catalogo/', '/catalogo/cuellos/', '/catalogo/prendas-de-punto/', '/catalogo/cuellos/cuello-escolar/', '/catalogo/prendas-de-punto/polo-tejida-rayas-verticales/', '/estudio-de-diseno/', '/cotizacion/', '/taller/', '/para/uniformes-escolares/', '/404.html'];
const LINEAS = JSON.stringify([{ id: 'a', slug: 'polo-tejida-rayas-verticales', variante: 'base', cantidad: 300, colores: 'blanco con rayas azul marino', medidas: 'tallas CH, M y G', notas: '', diseno: null }, { id: 'b', slug: 'cinta-para-pants', variante: 'base', cantidad: 200000, colores: '', medidas: '', notas: '', diseno: { pieza: 'cinta', base: '#6c1d2d', secundarios: ['#f3f1ec'], patron: 'franjas', franjas: 2, grosor: 3, letras: 'GOAR', colorLetras: '#f3f1ec' } }]);

for (const ancho of [320, 360, 390, 430, 768, 1024, 1440, 1920])
  test(`${ancho}px: sin desbordes, imágenes completas y consola limpia`, async ({ browser }) => {
    test.setTimeout(60_000);
    const c = await browser.newContext({ viewport: { width: ancho, height: ancho < 800 ? 780 : 900 }, isMobile: ancho < 800, hasTouch: ancho < 800, baseURL: 'http://localhost:4430' });
    await c.addInitScript((x) => localStorage.setItem('goar:cotizacion:v1', x), LINEAS);
    await Promise.all(RUTAS.map(async (ruta) => {
      const p = await c.newPage(), fallas: string[] = [];
      p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') fallas.push(m.text()); });
      p.on('pageerror', (e) => fallas.push(e.message));
      p.on('response', (r) => { if (r.status() >= 400) fallas.push(`${r.status()} ${r.url()}`); });
      await p.goto(ruta, { waitUntil: 'load' });
      const r = await p.evaluate(async () => {
        const w = document.documentElement.clientWidth, espera = (ms: number) => new Promise((s) => setTimeout(s, ms));
        const imgs = [...document.images].filter((i) => i.offsetParent);
        for (const i of imgs) { i.loading = 'eager'; }
        await Promise.race([Promise.all(imgs.map((i) => i.decode().catch(() => {}))), espera(8000)]);
        const recorta = (e: Element | null): boolean => !!e && e !== document.body && (getComputedStyle(e).overflowX !== 'visible' || recorta(e.parentElement));
        const sale = [...document.querySelectorAll<HTMLElement>('main *, header *, footer *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 1 && e.offsetParent && (b.right > w + 1 || b.left < -1) && !recorta(e.parentElement) && !e.closest('.saltar, .solo-lector, dialog'); }).map((e) => `${e.tagName}.${e.className}`).slice(0, 5);
        // Cada foto debe llenar su recuadro.
        const huecas = [...document.querySelectorAll<HTMLElement>('.llena')].filter((e) => e.offsetParent && e.firstElementChild!.getBoundingClientRect().height < e.getBoundingClientRect().height - 2).length;
        // Texto cortado dentro de botones y campos fijos.
        const corta = [...document.querySelectorAll<HTMLElement>('.boton, .segmentos span, .barra-movil a, h1, h2, h3')].filter((e) => e.offsetParent && !e.closest('.solo-lector') && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent!.trim().slice(0, 40));
        return { huecas, sobra: document.documentElement.scrollWidth - w, sale, corta, rotas: imgs.filter((i) => !i.complete || !i.naturalWidth).map((i) => i.currentSrc) };
      });
      expect.soft(r, `${ruta} a ${ancho}px`).toEqual({ huecas: 0, sobra: 0, sale: [], corta: [], rotas: [] });
      expect.soft(fallas, `consola en ${ruta}`).toEqual([]);
      await p.close();
    }));
    await c.close();
  });

for (const [n, w] of [['celular', 390], ['escritorio', 1280]] as const) for (const ruta of RUTAS)
  test(`accesibilidad ${n} ${ruta}`, async ({ browser }) => {
    const c = await browser.newContext({ viewport: { width: w, height: 850 }, reducedMotion: 'reduce', baseURL: 'http://localhost:4430' });
    if (ruta === '/cotizacion/') await c.addInitScript((x) => localStorage.setItem('goar:cotizacion:v1', x), LINEAS);
    const p = await c.newPage(); await p.goto(ruta);
    const r = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((x) => x.target.join(' ')).join(' | ')}`)).toEqual([]);
    await c.close();
  });

test('SEO: títulos y descripciones únicos, canónica, un h1, alt, JSON-LD y sitemap', async ({ request }) => {
  const idx = await (await request.get('/sitemap-index.xml')).text(), sm = await (await request.get(new URL(idx.match(/<loc>(.*?)<\/loc>/)![1]).pathname)).text();
  const urls = [...sm.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  expect(urls.length).toBe(32); expect(urls).not.toContain('/cotizacion/'); expect(urls.some((u) => u.includes('404'))).toBe(false);
  expect(await (await request.get('/robots.txt')).text()).toContain('sitemap-index.xml');
  const T = new Set<string>(), D = new Set<string>();
  for (const u of urls) {
    const h = await (await request.get(u)).text(), t = h.match(/<title>(.*?)<\/title>/)![1], d = h.match(/name="description" content="(.*?)"/)![1];
    expect.soft(T.has(t), `título repetido ${u}`).toBe(false); expect.soft(D.has(d), `descripción repetida ${u}`).toBe(false); T.add(t); D.add(d);
    expect.soft(t.length, `${u} título`).toBeLessThanOrEqual(65); expect.soft(d.length, `${u} descripción`).toBeLessThanOrEqual(165);
    expect.soft(h.match(/<h1[ >]/g)?.length, `${u} h1`).toBe(1); expect.soft(h).toContain(`rel="canonical" href="https://cuellos-textiles-goar.vercel.app${u}"`);
    for (const m of h.matchAll(/<img (?![^>]*\balt[ =>])[^>]*>/g)) expect.soft(m[0], `${u} sin alt`).toBe('');
    for (const m of h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) { const j = JSON.parse(m[1]); expect(j['@type']).toBeTruthy(); expect(JSON.stringify(j)).not.toMatch(/rating|review/i); }
    expect.soft(h, `${u} marcador`).not.toContain('{{'); expect.soft(h, `${u} WhatsApp sin 52`).not.toContain('wa.me/445');
  }
});
test('las propuestas sin aprobar no aparecen en ningún lado', async ({ request }) => {
  const { lista } = JSON.parse(await readFile('src/data/es/propuestas.json', 'utf8')), cat = await (await request.get('/catalogo/')).text();
  expect((await request.get('/interno/propuestas/')).status()).toBe(404);
  const todo = (await readdir('dist', { recursive: true })).join('\n');
  for (const p of lista) { expect.soft(cat).not.toContain(`>${p.nombre}<`); expect.soft(todo, p.archivo).not.toContain(p.archivo.split('/').pop().replace('webp', '')); expect.soft(todo).not.toMatch(new RegExp(`[\\\\/]${p.slug}([\\\\/]|$)`, 'm')); }
  expect(todo).not.toMatch(/interno|contact|previews|originales|manifest\.json|ASSETS_GUIDE/);
});
test('todos los enlaces internos existen', async ({ request }) => {
  const vistos = new Set<string>(), cola = ['/'];
  while (cola.length) {
    const u = cola.pop()!; if (vistos.has(u)) continue; vistos.add(u);
    const r = await request.get(u); expect.soft(r.status(), u).toBe(200);
    if (!r.headers()['content-type']?.includes('html')) continue;
    for (const m of (await r.text()).matchAll(/href="(\/[^"#?]*)/g)) if (!vistos.has(m[1])) cola.push(m[1]);
  }
  expect(vistos.size).toBeGreaterThan(34);
});
