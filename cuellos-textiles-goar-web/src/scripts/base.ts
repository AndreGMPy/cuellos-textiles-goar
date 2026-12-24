import { agregarRapido, leer } from './carrito';
import { avisar } from './aviso';
import { medir } from './medir';

const menu = document.querySelector<HTMLDialogElement>('#menu')!;
const abre = document.querySelector<HTMLButtonElement>('.abre-menu')!;
abre.addEventListener('click', () => { menu.showModal(); abre.setAttribute('aria-expanded', 'true'); document.documentElement.style.overflow = 'hidden'; });
// Safari no enfoca los botones al tocarlos, así que el foco se regresa a mano.
menu.addEventListener('close', () => { abre.setAttribute('aria-expanded', 'false'); document.documentElement.style.overflow = ''; abre.focus({ preventScroll: true }); });
menu.querySelector('.cierra-menu')!.addEventListener('click', () => menu.close());
menu.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) menu.close(); });
matchMedia('(min-width: 861px)').addEventListener('change', () => menu.open && menu.close());

const contar = () => {
  const n = leer().length;
  document.querySelectorAll<HTMLElement>('[data-cuenta]').forEach((e) => { e.hidden = !n; e.textContent = String(n); e.setAttribute('aria-label', `${n} ${n === 1 ? 'producto' : 'productos'}`); });
};
contar();
document.addEventListener('goar:carrito', contar);

document.addEventListener('click', (e) => {
  const r = (e.target as Element).closest<HTMLElement>('[data-rapido]');
  if (r) {
    const { rapido, variante, nombre, cantidad } = r.dataset;
    if (!agregarRapido(rapido!, variante!, Number(cantidad))) return avisar('Tu cotización ya tiene 20 productos. Envíala o quita alguno.', { texto: 'Revisarla', url: '/cotizacion/' });
    medir('cotizacion_agregar', { producto: rapido!, origen: 'tarjeta' });
    return avisar(`Agregaste ${cantidad} de ${nombre}. Puedes cambiar colores y cantidad en tu cotización.`, { texto: 'Verla', url: '/cotizacion/' }, 9000);
  }
  const a = (e.target as Element).closest<HTMLElement>('[data-evento]');
  if (a) medir(a.dataset.evento!, { origen: a.dataset.origen ?? location.pathname });
});

// Con ratón, la tarjeta enseña una segunda foto del producto. Se descarga hasta que hace falta.
if (matchMedia('(hover: hover)').matches) document.querySelectorAll<HTMLElement>('[data-otra]').forEach((c) => c.addEventListener('pointerenter', () => {
  const i = new Image(); i.alt = ''; i.className = 'otra'; i.src = c.dataset.otra!; i.decode().then(() => c.append(i)).catch(() => {});
}, { once: true }));
