import { dinero, negocio, numero, productoDe } from '@/lib/datos';
import { ENLACE_MAX, enlaceWhatsApp, leerCantidad, mensaje, nombreImagen, CANTIDAD_MAX, LINEAS_MAX, renglon, resumir, textoPrecioRenglon, validar, type Contacto, type Linea } from '@/lib/cotizacion';
import { describir } from '@/lib/punto/diseno';
import { agregar, escribir, leer } from './carrito';
import { dibujar } from './lienzo';
import { bajar, imagenDiseno } from './imagen-diseno';
import { avisar } from './aviso';
import { medir } from './medir';
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const cuerpo = $('[data-cuerpo]'), minis = JSON.parse(cuerpo.dataset.minis!) as Record<string, string>, ul = $('[data-lineas]'), form = $<HTMLFormElement>('#enviar'), plantilla = $<HTMLTemplateElement>('#t-linea');
const contacto = (): Contacto => Object.fromEntries(['nombre', 'negocio', 'ciudad', 'estado', 'comentario'].map((k) => [k, (form.elements.namedItem(k) as HTMLInputElement).value])) as unknown as Contacto;
const cambiarLinea = (id: string, c: Partial<Linea>) => escribir(leer().map((l) => (l.id === id ? { ...l, ...c } : l)));

function crear(l: Linea): HTMLElement {
  const li = plantilla.content.firstElementChild!.cloneNode(true) as HTMLElement, p = productoDe(l.slug)!;
  li.dataset.id = l.id;
  const caja = $('.mini', li);
  if (l.diseno) { const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); dibujar(c, l.diseno, 'puesto', 360, 270); caja.append(c); }
  else { const i = new Image(); i.src = minis[l.slug]; i.alt = ''; i.width = 240; i.height = 180; caja.append(i); }
  $('h3', li).textContent = l.diseno ? `${p.nombre}, diseño propio` : p.nombre;
  const cant = $<HTMLInputElement>('.cant input', li), fallo = $('.cant .fallo', li);
  cant.id = `c-${l.id}`; fallo.id = `cf-${l.id}`; cant.setAttribute('aria-describedby', fallo.id); $<HTMLLabelElement>('.cant label', li).htmlFor = cant.id; cant.value = String(l.cantidad);
  cant.addEventListener('input', () => {
    const n = leerCantidad(cant.value);
    fallo.textContent = n ? '' : 'Usa números enteros.'; n ? cant.removeAttribute('aria-invalid') : cant.setAttribute('aria-invalid', 'true');
    if (n) cambiarLinea(l.id, { cantidad: n });
  });
  // De 50 en 50, cayendo siempre en números cerrados.
  li.querySelectorAll<HTMLButtonElement>('[data-suma]').forEach((b) => {
    const s = Number(b.dataset.suma); b.setAttribute('aria-label', `${s > 0 ? 'Sumar' : 'Restar'} 50 a ${p.nombre}`);
    b.addEventListener('click', () => {
      const a = leer().find((x) => x.id === l.id)!.cantidad, n = Math.min(CANTIDAD_MAX, Math.max(1, s > 0 ? Math.floor(a / 50) * 50 + 50 : Math.ceil(a / 50) * 50 - 50));
      cant.value = String(n); fallo.textContent = ''; cant.removeAttribute('aria-invalid'); cambiarLinea(l.id, { cantidad: n });
    });
  });
  // Si dejan el campo vacío o con un valor inválido, regresa a la última cantidad buena.
  cant.addEventListener('blur', () => { if (!leerCantidad(cant.value)) { cant.value = String(leer().find((x) => x.id === l.id)?.cantidad ?? l.cantidad); fallo.textContent = ''; cant.removeAttribute('aria-invalid'); } });
  li.querySelectorAll<HTMLInputElement>('[data-k]').forEach((e) => {
    const k = e.dataset.k as 'variante' | 'colores' | 'medidas' | 'notas';
    e.id = `${k}-${l.id}`; (e.previousElementSibling as HTMLLabelElement).htmlFor = e.id;
    if (k === 'variante') (e as unknown as HTMLSelectElement).append(...p.variantes.map((v) => new Option(v.nombre, v.id)));
    e.value = l[k]; e.addEventListener('input', () => cambiarLinea(l.id, { [k]: e.value }));
  });
  if (l.diseno) {
    $('[data-solo-sin]', li).remove();
    const b = $('[data-imagen]', li); b.hidden = false;
    const ed = $<HTMLAnchorElement>('[data-editar]', li); ed.hidden = false; ed.href = `/estudio-de-diseno/?linea=${encodeURIComponent(l.id)}`;
    b.addEventListener('click', async () => { bajar(await imagenDiseno(l.diseno!), nombreImagen(leer().findIndex((x) => x.id === l.id), l.diseno!)); medir('descarga_diseno', { pieza: l.diseno!.pieza }); });
  }
  $('[data-duplicar]', li).setAttribute('aria-label', `Duplicar ${p.nombre}`);
  $('[data-duplicar]', li).addEventListener('click', () => {
    const { id, ...copia } = leer().find((x) => x.id === l.id)!;
    avisar(agregar(copia) ? `Duplicaste ${p.nombre}. Cambia lo que necesites en la copia.` : `Tu cotización ya tiene ${LINEAS_MAX} productos.`);
  });
  const q = $('[data-quitar]', li); q.setAttribute('aria-label', `Quitar ${p.nombre}`);
  q.addEventListener('click', () => { const antes = leer(); escribir(antes.filter((x) => x.id !== l.id)); avisar(`Quitaste ${p.nombre}.`, { texto: 'Deshacer', hacer: () => escribir(antes) }); (ul.querySelector<HTMLElement>('[data-quitar]') ?? $('.vacia a')).focus(); });
  return li;
}
function pintar() {
  const l = leer(), r = resumir(l);
  $('[data-vacia]').hidden = !!l.length; cuerpo.hidden = !l.length;
  const hay = new Map([...ul.children].map((e) => [(e as HTMLElement).dataset.id!, e as HTMLElement]));
  hay.forEach((e, id) => { if (!l.some((x) => x.id === id)) e.remove(); });
  l.forEach((x, i) => {
    let li = hay.get(x.id);
    if (!li?.isConnected) { li = crear(x); ul.insertBefore(li, ul.children[i] ?? null); }
    const g = renglon(x);
    $('[data-desc]', li).textContent = [g.variante, ...(x.diseno ? describir(x.diseno) : []), x.colores, x.medidas].filter(Boolean).map((t) => t[0].toUpperCase() + t.slice(1)).join('. ');
    $('[data-precio]', li).textContent = textoPrecioRenglon(g);
  });
  $('[data-piezas]').textContent = numero(r.piezas);
  $('[data-fila-estimado]').hidden = !r.estimado; $('[data-rotulo-estimado]').textContent = r.pendientes ? 'Estimado parcial' : 'Estimado'; $('[data-estimado]').textContent = `${dinero(r.estimado)} MXN`;
  $('[data-pendientes]').textContent = !r.pendientes ? '' : `${r.pendientes === 1 ? 'Un producto queda' : `${r.pendientes} productos quedan`} por cotizar y no ${r.pendientes === 1 ? 'está' : 'están'} en el estimado.`;
  const m = $('[data-minimo]'); m.dataset.tipo = r.faltan ? 'falta' : '';
  m.textContent = r.faltan ? `Agrega ${numero(r.faltan)} más para llegar al pedido mínimo de ${negocio.pedidoMinimo}.` : r.minimoPorModelo ? `Llegas a ${negocio.pedidoMinimo} sumando modelos. El taller te confirma si puede hacer menos de ${negocio.pedidoMinimo} de cada uno.` : '';
}
document.addEventListener('goar:carrito', pintar);

const caja = $('[data-errores]');
function marcar(e: ReturnType<typeof validar>) {
  for (const k of ['nombre', 'ciudad', 'estado'] as const) { const i = $(`#${k}`); $(`#e-${k}`).textContent = e[k] ?? ''; e[k] ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid'); }
  const l = Object.entries(e); caja.hidden = !l.length;
  $('ul', caja).replaceChildren(...l.map(([k, t]) => { const li = document.createElement('li'), a = document.createElement('a'); a.textContent = t!; a.href = k === 'pedido' ? `#c-${leer()[0]?.id}` : `#${k}`; a.addEventListener('click', (ev) => { ev.preventDefault(); $(a.getAttribute('href')!)?.focus(); }); li.append(a); return li; }));
}
let intento = false;
form.addEventListener('input', () => { if (intento) marcar(validar(leer(), contacto())); });
form.addEventListener('submit', (ev) => {
  ev.preventDefault(); intento = true;
  const l = leer(), c = contacto(), e = validar(l, c); marcar(e);
  if (Object.keys(e).length) { caja.focus(); medir('cotizacion_error', { campos: Object.keys(e).join(',') }); return; }
  const url = enlaceWhatsApp(mensaje(l, c));
  if (url.length > ENLACE_MAX) { copiar(); avisar('Tu solicitud es larga y WhatsApp podría cortarla. Copiamos el mensaje: pégalo en el chat.', undefined, 12000); }
  $<HTMLAnchorElement>('[data-reabrir]').href = url; $('[data-con-diseno]').hidden = !l.some((x) => x.diseno);
  const dis = l.filter((x) => x.diseno).length, bi = $('[data-imagenes]');
  bi.hidden = !dis; $('span', bi).textContent = dis === 1 ? 'Descargar la imagen' : `Descargar las ${dis} imágenes`;
  const ok = $('[data-enviada]'); ok.hidden = false;
  medir('cotizacion_enviada', { productos: l.length, cantidad: resumir(l).piezas, con_diseno: l.some((x) => x.diseno) });
  window.open(url, '_blank', 'noopener'); ok.focus();
});
$('[data-imagenes]').addEventListener('click', async () => {
  for (const [i, x] of leer().entries()) if (x.diseno) { bajar(await imagenDiseno(x.diseno), nombreImagen(i, x.diseno)); await new Promise((r) => setTimeout(r, 350)); }
  medir('descarga_diseno', { origen: 'todas' }); avisar('Descargaste tus diseños. Adjúntalos en el chat de WhatsApp.');
});
async function copiar() { try { await navigator.clipboard.writeText(mensaje(leer(), contacto())); return true; } catch { return false; } }
$('[data-copiar]').addEventListener('click', async () => { avisar((await copiar()) ? 'Copiaste el mensaje. Pégalo donde quieras enviarlo.' : 'Tu navegador no permitió copiar. Usa el botón de WhatsApp o descarga el PDF.'); medir('cotizacion_copiada'); });
$('[data-vaciar]').addEventListener('click', () => { const antes = leer(); escribir([]); avisar('Vaciaste tu cotización.', { texto: 'Deshacer', hacer: () => escribir(antes) }, 10000); $('.vacia a').focus(); });

const b64 = async (u: string) => { const r = await fetch(u); if (!r.ok) throw new Error(u); const b = new Uint8Array(await r.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const btn = $<HTMLButtonElement>('[data-pdf]');
btn.addEventListener('click', async () => {
  const t = btn.lastChild!, antes = t.textContent; btn.disabled = true; t.textContent = 'Preparando PDF…';
  try {
    const [{ resumenPDF }, display, texto, negrita, logo] = await Promise.all([import('@/lib/pdf'), b64('/fuentes/besley-600.ttf'), b64('/fuentes/archivo-400.ttf'), b64('/fuentes/archivo-600.ttf'), b64(cuerpo.dataset.logo!)]);
    const l = leer(), dib: Record<string, string> = {}, c = document.createElement('canvas'), f = document.createElement('canvas'); f.width = 800; f.height = 600;
    for (const x of l) if (x.diseno) { dibujar(c, x.diseno, 'puesto', 800, 600); const g = f.getContext('2d')!; g.fillStyle = '#ebe7e2'; g.fillRect(0, 0, 800, 600); g.drawImage(c, 0, 0); dib[x.id] = f.toDataURL('image/jpeg', 0.86); }
    bajar(resumenPDF({ display, texto, negrita }, `data:image/png;base64,${logo}`, l, contacto(), dib).output('blob'), `solicitud-goar-${new Date().toISOString().slice(0, 10)}.pdf`);
    medir('descarga_resumen', { productos: l.length }); avisar('Descargaste el resumen de tu solicitud.');
  } catch { avisar('No se pudo crear el PDF. Revisa tu conexión e inténtalo otra vez, o copia el mensaje.'); }
  finally { btn.disabled = false; t.textContent = antes; }
});
pintar();
