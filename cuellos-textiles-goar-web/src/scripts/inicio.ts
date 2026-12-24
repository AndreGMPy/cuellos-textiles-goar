import { crearVisor, enlaceEstudio } from './lienzo';
import { medir } from './medir';
import type { Diseno } from '@/lib/punto/diseno';
// Índice de productos: al pasar o enfocar un renglón, su foto se teje encima de la anterior.
const filas = [...document.querySelectorAll<HTMLElement>('[data-indice] > li')];
const activar = (li: HTMLElement) => {
  if (li.classList.contains('activa')) return;
  filas.forEach((f) => { f.classList.toggle('previa', f.classList.contains('activa')); f.classList.remove('activa'); });
  li.classList.add('activa');
};
filas.forEach((li) => { li.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && activar(li)); li.addEventListener('focusin', () => activar(li)); });
// Vista previa del estudio
const c = document.querySelector<HTMLCanvasElement>('[data-inicio]')!, al = document.querySelector<HTMLAnchorElement>('[data-al-estudio]')!;
const elegido = () => JSON.parse(document.querySelector<HTMLInputElement>('[name="ini"]:checked')!.value) as Partial<Diseno>;
let ver: ReturnType<typeof crearVisor> | null = null, usado = false;
const pintar = () => { const d = elegido(); (ver ??= crearVisor(c))(d as Diseno); al.href = enlaceEstudio(d); };
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); pintar(); new ResizeObserver(pintar).observe(c); } }, { rootMargin: '500px' }).observe(c);
document.querySelectorAll('[name="ini"]').forEach((i) => i.addEventListener('change', () => { pintar(); if (!usado) { usado = true; medir('configurador_uso', { origen: 'inicio' }); } }));
