import { leerCantidad } from '@/lib/cotizacion';
import { agregar } from './carrito';
import { avisar } from './aviso';
import { medir } from './medir';
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
// Galería
const vistas = [...document.querySelectorAll<HTMLElement>('[data-vista]')], minis = [...document.querySelectorAll<HTMLElement>('[data-mini]')];
let actual = 0;
const carril = $('[data-carril]'), suave = matchMedia('(prefers-reduced-motion: no-preference)').matches;
const marcar = (i: number) => { actual = i; minis.forEach((m, k) => (k === actual ? m.setAttribute('aria-current', 'true') : m.removeAttribute('aria-current'))); const n = document.querySelector('[data-actual]'); if (n) n.textContent = String(i + 1); };
const ir = (i: number, animar = true) => { marcar((i + vistas.length) % vistas.length); carril.scrollTo({ left: actual * carril.clientWidth, behavior: animar && suave ? 'smooth' : 'instant' }); };
// Deslizar con el dedo mueve también la miniatura marcada. Se espera a que termine para no pelear con los saltos por botón.
let quieto = 0;
carril.addEventListener('scroll', () => { clearTimeout(quieto); quieto = window.setTimeout(() => marcar(Math.min(vistas.length - 1, Math.round(carril.scrollLeft / carril.clientWidth))), 90); }, { passive: true });
carril.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); ir(actual + d); } });
let ancho = carril.clientWidth;
new ResizeObserver(() => { if (carril.clientWidth === ancho) return; ancho = carril.clientWidth; ir(actual, false); }).observe(carril);
// Lupa con ratón
if (matchMedia('(hover: hover) and (min-width: 861px)').matches) vistas.forEach((v) => {
  let l: HTMLImageElement | null = null, dentro = false;
  v.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    if (!l) { l = new Image(); l.alt = ''; l.className = 'lente'; l.onload = () => dentro && v.classList.add('con-lente'); l.src = v.dataset.grande!; v.append(l); }
    dentro = true;
    const r = v.getBoundingClientRect(); l.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
    if (l.complete) v.classList.add('con-lente');
  });
  v.addEventListener('pointerleave', () => { dentro = false; v.classList.remove('con-lente'); });
});
minis.forEach((m, i) => m.addEventListener('click', () => ir(i)));
// Vista ampliada
const visor = $<HTMLDialogElement>('.visor'), fotos = JSON.parse(visor.dataset.fotos!) as { grande: string; alt: string }[], area = $('.visor-area', visor), img = $<HTMLImageElement>('img', area);
const mostrar = (i: number) => { ir(i, false); area.classList.remove('cerca'); img.src = fotos[actual].grande; img.alt = fotos[actual].alt; $('[data-visor-pie]').textContent = fotos.length > 1 ? `${fotos[actual].alt} (${actual + 1} de ${fotos.length})` : fotos[actual].alt; };
const acercar = (x = 0.5, y = 0.5) => { const c = area.classList.toggle('cerca'); if (c) area.scrollTo({ left: area.scrollWidth * x - area.clientWidth / 2, top: area.scrollHeight * y - area.clientHeight / 2, behavior: 'instant' }); };
const ampliar = () => { mostrar(actual); visor.showModal(); medir('imagen_ampliada', { producto: form.dataset.slug! }); };
$('[data-ampliar]').addEventListener('click', ampliar); vistas.forEach((v) => v.addEventListener('click', ampliar));
area.addEventListener('click', (e) => { const r = area.getBoundingClientRect(); acercar((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); });
$('[data-visor-cerrar]').addEventListener('click', () => visor.close());
visor.querySelector('[data-visor-ant]')?.addEventListener('click', () => mostrar(actual - 1));
visor.querySelector('[data-visor-sig]')?.addEventListener('click', () => mostrar(actual + 1));
visor.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' && !area.classList.contains('cerca')) mostrar(actual - 1); if (e.key === 'ArrowRight' && !area.classList.contains('cerca')) mostrar(actual + 1); if (e.key === 'Enter' && e.target === area) acercar(); });
// Agregar a la cotización
const form = $<HTMLFormElement>('#agregar'), cant = $<HTMLInputElement>('#cantidad'), fallo = $('#cantidad-fallo');
const val = (n: string) => (form.elements.namedItem(n) as HTMLInputElement | RadioNodeList).value;
const limpiarFallo = () => { fallo.textContent = ''; cant.removeAttribute('aria-invalid'); };
cant.addEventListener('input', limpiarFallo);
form.querySelectorAll<HTMLElement>('[data-cantidad]').forEach((b) => b.addEventListener('click', () => { cant.value = b.dataset.cantidad!; limpiarFallo(); }));
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const n = leerCantidad(cant.value);
  if (!n) { fallo.textContent = 'Escribe la cantidad con números enteros, por ejemplo 300.'; cant.setAttribute('aria-invalid', 'true'); cant.focus(); return; }
  const ok = agregar({ slug: form.dataset.slug!, variante: val('variante'), cantidad: n, colores: val('colores'), medidas: val('medidas'), notas: val('notas'), diseno: null });
  if (!ok) return avisar('Tu cotización ya tiene 20 productos. Envíala o quita alguno.', { texto: 'Revisarla', url: '/cotizacion/' });
  medir('cotizacion_agregar', { producto: form.dataset.slug!, origen: 'ficha' });
  avisar(`Agregaste ${form.dataset.nombre}.`, { texto: 'Ver mi cotización', url: '/cotizacion/' }, 9000);
});
