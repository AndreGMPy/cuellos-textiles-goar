import { coincide } from '@/lib/buscar';
import { enlaceWhatsApp } from '@/lib/cotizacion';
import { medir } from './medir';
const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const form = $<HTMLFormElement>('#filtros'), rejilla = $('[data-rejilla]'), items = [...rejilla.children] as HTMLElement[];
const VIS = Number(rejilla.dataset.visibles), mas = $<HTMLButtonElement>('[data-mas]'), abre = $('.abre-filtros'), op = $('#opciones');
let limite = VIS;
const campo = (n: string) => form.elements.namedItem(n) as RadioNodeList | HTMLInputElement;
// RadioNodeList.value = '' no marca la opción vacía ("Todos"), por eso se marca a mano. Un valor desconocido en el enlace cae en "Todos".
const poner = (n: string, v: string) => {
  const e = campo(n);
  if (!(e instanceof RadioNodeList)) { e.value = v; return; }
  const r = [...e] as HTMLInputElement[];
  (r.find((x) => x.value === v) ?? r[0]).checked = true;
};

const enNombre = (i: HTMLElement, q: string) => coincide(i.querySelector('h3')!.textContent!, q);

function aplicar(guardar = true) {
  const q = campo('q').value.trim(), cat = campo('categoria').value, uso = campo('uso').value;
  // Si se busca algo, primero van los productos que lo llevan en el nombre.
  const orden = q ? [...items.filter((i) => enNombre(i, q)), ...items.filter((i) => !enNombre(i, q))] : items;
  if (orden.some((i, n) => rejilla.children[n] !== i)) rejilla.append(...orden);
  const ok = orden.filter((i) => (!cat || i.dataset.cat!.split(' ').includes(cat)) && (!uso || i.dataset.uso!.split(' ').includes(uso)) && coincide(i.dataset.indice!, q));
  const set = new Set(ok.slice(0, limite));
  items.forEach((i) => (i.hidden = !set.has(i)));
  const resto = ok.length - set.size, hay = !!(q || cat || uso);
  $('[data-conteo]').textContent = !ok.length ? 'Sin resultados' : resto > 0 ? `Mostrando ${set.size} de ${ok.length} productos` : `${ok.length} ${ok.length === 1 ? 'producto' : 'productos'}`;
  mas.hidden = resto <= 0; mas.textContent = `Ver ${resto} ${resto === 1 ? 'producto' : 'productos'} más`;
  $('[data-vacio]').hidden = !!ok.length; $('[data-limpiar]').hidden = !hay; $('[data-activos]').hidden = !(cat || uso);
  if (!ok.length) $<HTMLAnchorElement>('[data-pedir]').href = enlaceWhatsApp(`Hola, don Rigoberto. Busco "${q || 'un producto'}" y no lo encontré en el catálogo. ¿Lo pueden fabricar?`);
  if (guardar) {
    const u = new URLSearchParams(); if (q) u.set('q', q); if (cat) u.set('categoria', cat); if (uso) u.set('uso', uso);
    history.replaceState(null, '', `${location.pathname}${u.size ? `?${u}` : ''}`);
  }
}
const cerrar = () => { op.classList.remove('abiertas'); abre.setAttribute('aria-expanded', 'false'); };
const limpiar = () => { poner('q', ''); poner('categoria', ''); poner('uso', ''); limite = VIS; aplicar(); campo('q') instanceof HTMLInputElement && (campo('q') as HTMLInputElement).focus(); };
let t = 0;
campo('q') instanceof HTMLInputElement && (campo('q') as HTMLInputElement).addEventListener('input', () => { clearTimeout(t); t = window.setTimeout(() => { limite = VIS; aplicar(); }, 120); });
form.addEventListener('change', (e) => { if ((e.target as HTMLInputElement).type === 'radio') { limite = VIS; aplicar(); medir('catalogo_filtro', { categoria: campo('categoria').value, uso: campo('uso').value }); } });
form.addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(t); limite = VIS; aplicar(); cerrar(); (document.activeElement as HTMLElement)?.blur(); });
abre.addEventListener('click', () => { const a = op.classList.toggle('abiertas'); abre.setAttribute('aria-expanded', String(a)); });
$('.ver-resultados').addEventListener('click', () => { cerrar(); abre.focus({ preventScroll: true }); $('.estado').scrollIntoView({ block: 'center' }); });
$('[data-limpiar]').addEventListener('click', limpiar); $('[data-limpiar2]').addEventListener('click', limpiar);
mas.addEventListener('click', () => { const visibles = () => ([...rejilla.children] as HTMLElement[]).filter((i) => !i.hidden), primero = visibles().length; limite = Infinity; aplicar(); visibles()[primero]?.querySelector('a')?.focus(); });
const u = new URLSearchParams(location.search);
poner('q', u.get('q') ?? ''); poner('categoria', u.get('categoria') ?? ''); poner('uso', u.get('uso') ?? '');
aplicar(false);
