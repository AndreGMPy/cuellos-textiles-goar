/** Rendimiento de laboratorio: celular con CPU 4 veces más lenta y red de 1.6 Mbps / 150 ms. Uso: node pruebas/rendimiento.mjs [url] */
import { chromium } from '@playwright/test';
const U = process.argv[2] ?? 'http://localhost:4430', b = await chromium.launch({ channel: 'chrome' });
for (const r of ['/', '/catalogo/', '/catalogo/cuellos/cuello-escolar/', '/estudio-de-diseno/', '/cotizacion/']) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await c.newPage(), s = await c.newCDPSession(p);
  await s.send('Network.enable'); await s.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 75e4 / 8 }); await s.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  let bytes = 0, n = 0; s.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; n++; });
  await p.addInitScript(() => { window.__m = { lcp: 0, el: '', cls: 0, largas: 0 }; const o = (type, f) => new PerformanceObserver((l) => l.getEntries().forEach(f)).observe({ type, buffered: true });
    o('largest-contentful-paint', (e) => { __m.lcp = e.startTime; __m.el = e.element?.tagName + '.' + (e.element?.className || '').slice(0, 30); }); o('layout-shift', (e) => { if (!e.hadRecentInput) __m.cls += e.value; }); o('longtask', (e) => { __m.largas += Math.max(0, e.duration - 50); }); });
  await p.goto(U + r, { waitUntil: 'load' }); await p.waitForTimeout(2500);
  const m = await p.evaluate(() => ({ ...__m, fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime }));
  console.log(r.padEnd(36), `FCP ${(m.fcp / 1000).toFixed(2)} s  LCP ${(m.lcp / 1000).toFixed(2)} s (${m.el})  CLS ${m.cls.toFixed(3)}  bloqueo ${Math.round(m.largas)} ms  ${Math.round(bytes / 1024)} KB en ${n} archivos`); await c.close();
}
await b.close();
