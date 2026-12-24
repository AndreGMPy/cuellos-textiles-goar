import { DISENO_INICIAL, LIMITES, describir, grosorMaximo, limpiarLetras, nombreColor, normalizar, type Diseno } from '@/lib/punto/diseno';
import type { Camara, Vista } from '@/lib/punto/forma';
import { leerCantidad, renglon, textoPrecioRenglon } from '@/lib/cotizacion';
import { numero } from '@/lib/datos';
import { destino, USOS } from '@/lib/destino';
import { crearVisor, dibujar } from './lienzo';
import { imagenDiseno, bajar } from './imagen-diseno';
import { agregar, escribir, leer } from './carrito';
import { avisar } from './aviso';
import { medir } from './medir';

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const $$ = <T extends Element = HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)];
const GUARDADOS = 'goar:disenos:v1', BORRADOR = 'goar:estudio:v1', MAX = 12;
const leerJSON = (k: string): unknown => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
const escribirJSON = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const deEnlace = () => { try { return location.hash.length > 1 ? JSON.parse(decodeURIComponent(location.hash.slice(1))) : null; } catch { return null; } };

// Si se llega desde la cotización, se edita esa línea; si no, se sigue con el último diseño.
const idLinea = new URLSearchParams(location.search).get('linea'), linea = idLinea ? leer().find((l) => l.id === idLinea && l.diseno) : undefined;
let d: Diseno = normalizar(linea?.diseno ?? deEnlace() ?? leerJSON(BORRADOR) ?? DISENO_INICIAL);
let vista: Vista = 'puesto', cam: Camara = { z: 1, x: 0, y: 0 }, pintada: Camara = { ...cam };
let parte = 'base'; // 'base' | '0' | '1' | '2' | 'letras'
let usado = false, editando: string | null = null;
const historial: string[] = []; let ultimo = JSON.stringify(d);
const form = $<HTMLFormElement>('#estudio'), lienzo = $<HTMLCanvasElement>('#lienzo'), tela = $('[data-tela]');
const letras = $<HTMLInputElement>('#letras'), uso = $<HTMLSelectElement>('#uso'), cant = $<HTMLInputElement>('#cantidad'), fallo = $('#cantidad-fallo');
const ver = crearVisor(lienzo, (c) => { pintada = c; acomodar(); });
const redibujar = () => ver(d, vista, cam);

/* Acercamiento: mientras se mueve se transforma el lienzo; al soltar se vuelve a tejer a esa escala. */
const ZMAX = 6;
function acomodar() {
  const k = cam.z / pintada.z, x = (cam.x - pintada.x * k) * 100, y = (cam.y - pintada.y * k) * 100;
  lienzo.style.transform = k === 1 && !x && !y ? '' : `translate(${x}%, ${y}%) scale(${k})`;
}
let espera = 0;
function mover(c: Partial<Camara>) {
  const z = Math.min(ZMAX, Math.max(1, c.z ?? cam.z)), tope = (z - 1) / 2, lim = (v: number) => Math.min(tope, Math.max(-tope, v));
  cam = { z, x: lim(c.x ?? cam.x), y: lim(c.y ?? cam.y) };
  acomodar(); tela.classList.toggle('cerca', z > 1);
  $('[data-zoom-valor]').textContent = `${Math.round(z * 100)}%`;
  $<HTMLButtonElement>('[data-zoom="-1"]').disabled = z <= 1; $<HTMLButtonElement>('[data-zoom="1"]').disabled = z >= ZMAX;
  clearTimeout(espera); espera = window.setTimeout(redibujar, 160);
}
/** Acerca manteniendo fijo el punto (fx, fy), en fracciones desde el centro del recuadro. */
const acercar = (z: number, fx = 0, fy = 0) => { const n = Math.min(ZMAX, Math.max(1, z)), k = n / cam.z; mover({ z: n, x: fx - (fx - cam.x) * k, y: fy - (fy - cam.y) * k }); };
const punto = (e: { clientX: number; clientY: number }) => { const r = tela.getBoundingClientRect(); return [(e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5] as const; };
$$('[data-zoom]').forEach((b) => b.addEventListener('click', () => {
  // Al cuello se entra por la punta derecha, donde están las franjas y las letras.
  const foco = cam.z === 1 && d.pieza === 'cuello' && vista === 'puesto' ? [0.2, 0.12] : [0, 0];
  acercar(cam.z * (b.dataset.zoom === '1' ? 1.6 : 1 / 1.6), foco[0], foco[1]); medir('estudio_zoom');
}));
const dedos = new Map<number, PointerEvent>(); let arrastre = 0;
tela.addEventListener('pointerdown', (e) => { if (e.button) return; dedos.set(e.pointerId, e); arrastre = 0; if (cam.z > 1 || dedos.size > 1) tela.setPointerCapture(e.pointerId); });
tela.addEventListener('pointermove', (e) => {
  const antes = dedos.get(e.pointerId); if (!antes) return;
  const r = tela.getBoundingClientRect(), dx = (e.clientX - antes.clientX) / r.width, dy = (e.clientY - antes.clientY) / r.height;
  if (dedos.size === 2) {
    const otro = [...dedos.values()].find((p) => p.pointerId !== e.pointerId)!, dist = (p: PointerEvent) => Math.hypot(p.clientX - otro.clientX, p.clientY - otro.clientY) || 1;
    const [ax, ay] = punto({ clientX: (e.clientX + otro.clientX) / 2, clientY: (e.clientY + otro.clientY) / 2 });
    acercar(cam.z * (dist(e) / dist(antes)), ax, ay); arrastre = 99;
  } else if (cam.z > 1) { mover({ x: cam.x + dx, y: cam.y + dy }); arrastre += Math.hypot(e.clientX - antes.clientX, e.clientY - antes.clientY); tela.classList.add('moviendo'); }
  dedos.set(e.pointerId, e);
});
for (const t of ['pointerup', 'pointercancel'] as const) tela.addEventListener(t, (e) => { dedos.delete(e.pointerId); tela.classList.remove('moviendo'); });
tela.addEventListener('click', (e) => { if (arrastre > 6) return; const [x, y] = punto(e); cam.z > 1 ? mover({ z: 1, x: 0, y: 0 }) : acercar(2.8, x, y); });
tela.addEventListener('wheel', (e) => { if (!e.ctrlKey && cam.z === 1) return; e.preventDefault(); const [x, y] = punto(e); acercar(cam.z * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), x, y); }, { passive: false });
tela.addEventListener('keydown', (e) => {
  const f = { ArrowLeft: [0.12, 0], ArrowRight: [-0.12, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[e.key];
  if (e.key === '+' || e.key === '=') acercar(cam.z * 1.6); else if (e.key === '-') acercar(cam.z / 1.6); else if (e.key === 'Escape' || e.key === '0') mover({ z: 1, x: 0, y: 0 });
  else if (f && cam.z > 1) mover({ x: cam.x + f[0], y: cam.y + f[1] }); else return;
  e.preventDefault();
});
new ResizeObserver(redibujar).observe(tela);
function ponerVista(v: Vista) { vista = v; $$('button[data-vista]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.vista === v))); mover({ z: 1, x: 0, y: 0 }); redibujar(); }
$$('button[data-vista]').forEach((b) => b.addEventListener('click', () => ponerVista(b.dataset.vista as Vista)));

/* Pestañas */
const tabs = $$<HTMLButtonElement>('[data-tab]');
function abrir(id: string, foco = false) {
  tabs.forEach((t) => { const si = t.dataset.tab === id; t.setAttribute('aria-selected', String(si)); t.tabIndex = si ? 0 : -1; $(`#p-${t.dataset.tab}`).hidden = !si; if (si && foco) t.focus(); });
  const i = tabs.findIndex((t) => t.dataset.tab === id), sig = $('[data-siguiente]');
  sig.hidden = i === tabs.length - 1; if (tabs[i + 1]) { sig.setAttribute('aria-label', `Siguiente: ${tabs[i + 1].textContent}`); }
  $(`#p-${id}`).scrollTop = 0;
}
/** En el celular el panel puede empezar más arriba de lo que se ve: se regresa a su inicio. */
const alInicio = () => { if (!matchMedia('(max-width: 860px)').matches) return; const y = $('.mesa').getBoundingClientRect().top + scrollY - 64; if (scrollY > y) scrollTo({ top: y, behavior: 'instant' }); };
tabs.forEach((t, i) => { t.addEventListener('click', () => { abrir(t.dataset.tab!); alInicio(); }); t.addEventListener('keydown', (e) => { const k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (k === undefined) return; e.preventDefault(); abrir(tabs[(k + tabs.length) % tabs.length].dataset.tab!, true); }); });
$('[data-siguiente]').addEventListener('click', () => { const i = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'); abrir(tabs[i + 1].dataset.tab!, true); alInicio(); });

const partes = () => {
  const p: [string, string, string][] = [['base', 'Principal', d.base]];
  if (d.patron !== 'liso') d.secundarios.forEach((c, i) => p.push([String(i), d.patron === 'franjas' ? (i ? `Franjas ${i + 1}` : 'Franjas') : (i ? `Patrón ${i + 1}` : 'Patrón'), c]));
  if (d.letras.trim()) p.push(['letras', 'Letras', d.colorLetras]);
  return p;
};
const colorDe = () => (parte === 'base' ? d.base : parte === 'letras' ? d.colorLetras : d.secundarios[Number(parte)]);
const colorear = (hex: string) => {
  if (parte === 'base') d.base = hex; else if (parte === 'letras') d.colorLetras = hex; else d.secundarios[Number(parte)] = hex;
};
const mismo = (a: unknown, b: unknown) => JSON.stringify(normalizar(a)) === JSON.stringify(normalizar(b));

function pintarUI() {
  d = normalizar(d);
  const ps = partes();
  if (!ps.some((p) => p[0] === parte)) parte = 'base';
  for (const k of ['pieza', 'patron', 'textura', 'distribucion', 'lado'] as const) form[k].value = d[k];
  if (document.activeElement !== letras) letras.value = d.letras;
  const caja = $('[data-partes]'), foco = caja.contains(document.activeElement);
  caja.replaceChildren(...ps.map(([id, n, c]) => {
    const b = document.createElement('button'), i = document.createElement('i');
    b.type = 'button'; b.dataset.parte = id; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(id === parte)); b.tabIndex = id === parte ? 0 : -1;
    i.style.setProperty('--c', c); b.append(i, n); return b;
  }));
  if (foco) $(`[data-parte="${parte}"]`).focus();
  const hex = colorDe(), radios = $$<HTMLInputElement>('[name="color"]'), propio = !radios.some((r) => r.value.toLowerCase() === hex.toLowerCase());
  radios.forEach((r) => (r.checked = r.value.toLowerCase() === hex.toLowerCase()));
  const otro = $('.otro'); otro.classList.toggle('en-uso', propio); otro.style.setProperty('--c', propio ? hex : 'transparent'); if (propio) $<HTMLInputElement>('[name="otro"]').value = hex;
  $('[data-color-nombre]').textContent = `${ps.find((p) => p[0] === parte)![1]}: ${nombreColor(hex)}`;
  $('[data-agrega-color]').hidden = d.patron === 'liso' || d.secundarios.length >= LIMITES.secundarios;
  $('[data-quita-color]').hidden = !/^\d$/.test(parte) || d.secundarios.length < 2;
  $('[data-solo-patron]').hidden = d.patron === 'liso'; $$('[data-solo-franjas]').forEach((e) => (e.hidden = d.patron !== 'franjas'));
  $('[data-rotulo-grosor]').textContent = d.patron === 'franjas' ? 'Grosor de franjas' : 'Tamaño del patrón';
  const hayLetras = !!d.letras.trim();
  $('[data-solo-letras-cuello]').hidden = !hayLetras || d.pieza !== 'cuello'; $('[data-color-letras]').hidden = !hayLetras;
  $('[data-ayuda-lado]').textContent = d.lado === 'centro' ? 'El centro queda en la nuca. Se ve con la pieza extendida.' : 'Como se ve de frente, no como lo siente quien lo trae puesto.';
  const max = { franjas: LIMITES.franjas.max, grosor: grosorMaximo(d.pieza, d.franjas) };
  for (const k of ['franjas', 'grosor'] as const) {
    $(`[data-out="${k}"]`).textContent = String(d[k]);
    $<HTMLButtonElement>(`[data-paso="${k}"][data-d="-1"]`).disabled = d[k] <= 1;
    $<HTMLButtonElement>(`[data-paso="${k}"][data-d="1"]`).disabled = d[k] >= max[k];
  }
  $$('[data-partida]').forEach((b) => b.setAttribute('aria-pressed', String(mismo(JSON.parse(b.dataset.partida!), d))));
  const usos = USOS[d.pieza];
  $('[data-campo-uso]').hidden = !usos.length;
  if (uso.dataset.pieza !== d.pieza) { uso.dataset.pieza = d.pieza; uso.replaceChildren(...usos.map((u) => new Option(u.nombre, u.slug))); }
  $('#resumen').textContent = describir(d).join('. ') + '.';
  lienzo.setAttribute('aria-label', `Vista ilustrativa de ${d.pieza === 'cuello' ? 'un cuello' : `una ${d.pieza}`} de punto tejido`);
  const { slug, variante } = destino(d, uso.value), n = leerCantidad(cant.value) ?? 1;
  $('[data-precio]').textContent = `Cantidad: ${numero(n)}. ${textoPrecioRenglon(renglon({ id: 'x', slug, variante, cantidad: n, colores: '', medidas: '', notas: '', diseno: null }))}`;
  $<HTMLButtonElement>('[data-deshacer]').disabled = !historial.length;
  redibujar();
}
/** `junto`: cambios seguidos del mismo control (escribir, arrastrar un color) cuentan como uno solo al deshacer. */
let grupo = '', tGrupo = 0;
function cambiar(junto = '') {
  d = normalizar(d); const ahora = JSON.stringify(d);
  if (ahora !== ultimo) { if (!junto || junto !== grupo) { historial.push(ultimo); if (historial.length > 60) historial.shift(); } ultimo = ahora; }
  grupo = junto; clearTimeout(tGrupo); tGrupo = window.setTimeout(() => (grupo = ''), 1200);
  pintarUI(); if (!linea) escribirJSON(BORRADOR, d);
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  if (!usado) { usado = true; medir('configurador_uso', { origen: 'estudio', pieza: d.pieza }); }
}
function deshacer() { const a = historial.pop(); if (!a) return; d = JSON.parse(a); ultimo = a; grupo = ''; letras.value = d.letras; pintarUI(); if (!linea) escribirJSON(BORRADOR, d); }
$('[data-deshacer]').addEventListener('click', deshacer);
addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !(e.target as Element).matches('input:not([type="radio"]), textarea, select')) { e.preventDefault(); deshacer(); } });

form.addEventListener('change', (e) => {
  const t = e.target as HTMLInputElement;
  if (t.name === 'pieza') {
    const p = t.value as Diseno['pieza'];
    // Cada pieza arranca con su tejido habitual: la pretina en canalé, y las franjas donde suelen ir.
    if (p === 'pretina' && d.textura === 'lisa') d.textura = 'canale'; else if (d.pieza === 'pretina' && d.textura === 'canale') d.textura = 'lisa';
    d.distribucion = p === 'cuello' ? 'orilla' : 'repartidas'; d.pieza = p; if (d.lado === 'centro' && p === 'cuello') ponerVista('extendido');
  } else if (t.name === 'patron') { d.patron = t.value as Diseno['patron']; parte = d.patron === 'liso' ? 'base' : '0'; }
  else if (t.name === 'textura' || t.name === 'distribucion') (d as unknown as Record<string, string>)[t.name] = t.value;
  else if (t.name === 'lado') { d.lado = t.value as Diseno['lado']; if ((d.lado === 'centro') !== (vista === 'extendido')) ponerVista(d.lado === 'centro' ? 'extendido' : 'puesto'); }
  else if (t.name === 'color') colorear(t.value);
  else if (t.name !== 'uso' && t.name !== 'cantidad') return;
  cambiar();
});
$('[name="otro"]').addEventListener('input', (e) => { colorear((e.target as HTMLInputElement).value); cambiar('otro'); });
letras.addEventListener('input', () => {
  const antes = d.letras.trim();
  d.letras = limpiarLetras(letras.value);
  if (letras.value !== d.letras) letras.value = d.letras;
  // Las primeras letras deben verse: si su color es igual al fondo, se cambia por uno que contraste.
  if (!antes && d.letras.trim()) contrastarLetras();
  cambiar('letras');
});
const contrastarLetras = () => { if (d.colorLetras.toLowerCase() === d.base.toLowerCase()) d.colorLetras = d.base.toLowerCase() === '#f3f1ec' ? '#16243f' : '#f3f1ec'; };
$('[data-color-letras]').addEventListener('click', () => { parte = 'letras'; pintarUI(); abrir('color', true); alInicio(); });
cant.addEventListener('input', () => { fallo.textContent = ''; cant.removeAttribute('aria-invalid'); pintarUI(); });
$('[data-partes]').addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-parte]'); if (b) { parte = b.dataset.parte!; pintarUI(); } });
$('[data-partes]').addEventListener('keydown', (e) => {
  const k = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
  if (!k) return; e.preventDefault();
  const ids = partes().map((p) => p[0]); parte = ids[(ids.indexOf(parte) + k + ids.length) % ids.length]; pintarUI();
});
$('[data-agrega-color]').addEventListener('click', () => {
  const usados = [d.base, ...d.secundarios], libre = ['#f3f1ec', '#b81f2d', '#c9973a', '#16243f', '#a3a5a8'].find((c) => !usados.includes(c))!;
  d.secundarios.push(libre); if (d.patron === 'franjas') d.franjas = Math.max(d.franjas, d.secundarios.length);
  parte = String(d.secundarios.length - 1); cambiar();
});
$('[data-quita-color]').addEventListener('click', () => { d.secundarios.splice(Number(parte), 1); parte = '0'; cambiar(); $('[data-parte="0"]').focus(); });
$$('[data-paso]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.paso as 'franjas' | 'grosor'; d[k] += Number(b.dataset.d); cambiar(); }));
$$('[data-partida]').forEach((b) => b.addEventListener('click', () => { d = normalizar(JSON.parse(b.dataset.partida!)); parte = 'base'; letras.value = d.letras; if (vista !== 'puesto') ponerVista('puesto'); cambiar(); medir('estudio_partida', { pieza: d.pieza }); }));
$$('[data-combo]').forEach((b) => b.addEventListener('click', () => {
  const c = JSON.parse(b.dataset.combo!) as Pick<Diseno, 'base' | 'secundarios'>;
  d.base = c.base; d.secundarios = [...c.secundarios]; d.colorLetras = c.secundarios[0]; parte = 'base';
  if (d.patron === 'franjas') d.franjas = Math.max(d.franjas, c.secundarios.length);
  cambiar();
}));
$('[data-reiniciar]').addEventListener('click', () => {
  d = normalizar({ ...DISENO_INICIAL, pieza: d.pieza, textura: d.pieza === 'pretina' ? 'canale' : 'lisa', distribucion: undefined }); parte = 'base'; letras.value = ''; cambiar();
  avisar('Volviste al diseño inicial.', { texto: 'Deshacer', hacer: deshacer });
});

/* Descargar y compartir */
const nombre = () => `goar-${d.pieza}-${new Date().toISOString().slice(0, 10)}.png`;
$('[data-descargar]').addEventListener('click', async () => { bajar(await imagenDiseno(d), nombre()); medir('descarga_diseno', { pieza: d.pieza }); avisar('Descargaste la imagen. Adjúntala en WhatsApp cuando envíes tu cotización.'); });
const comp = $<HTMLButtonElement>('[data-compartir]');
if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] })) {
  comp.hidden = false;
  comp.addEventListener('click', async () => { try { await navigator.share({ files: [new File([await imagenDiseno(d)], nombre(), { type: 'image/png' })], title: 'Mi diseño en GOAR' }); } catch (e) { if ((e as Error).name !== 'AbortError') avisar('No se pudo compartir. Descarga la imagen y adjúntala desde tu galería.'); } });
}

/* Guardados. El formato anterior era la lista de diseños sin id: se convierte al leer. */
interface Guardado { id: string; d: Diseno }
const nuevoId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const guardados = (): Guardado[] => {
  const v = leerJSON(GUARDADOS);
  return Array.isArray(v) ? v.slice(0, MAX).map((x, i) => (x && typeof x === 'object' && 'd' in x ? { id: String(x.id ?? `v${i}`), d: normalizar(x.d) } : { id: `v${i}`, d: normalizar(x) })) : [];
};
function modo() {
  const b = $('[data-editando]'); b.hidden = !editando && !linea;
  $('[data-editando-texto]').textContent = linea ? 'Estás cambiando un diseño de tu cotización.' : 'Estás editando un diseño guardado.';
  $('[data-volver]').hidden = !linea; $('[data-dejar]').hidden = !!linea || !editando;
  $('[data-guardar-texto]').textContent = editando ? 'Guardar cambios' : 'Guardar diseño'; $('[data-guardar-nuevo]').hidden = !editando;
  $('[data-agregar]').textContent = linea ? 'Guardar en mi cotización' : 'Agregar a mi cotización';
}
function pintarGuardados() {
  const l = guardados(), s = $('[data-guardados]'), ul = $('ul', s), t = $<HTMLTemplateElement>('#t-guardado');
  s.hidden = !l.length;
  ul.replaceChildren(...l.map((g) => {
    const li = t.content.firstElementChild!.cloneNode(true) as HTMLElement, txt = `${g.d.pieza[0].toUpperCase()}${g.d.pieza.slice(1)}. ${describir(g.d).join('. ')}`;
    li.classList.toggle('en-edicion', g.id === editando);
    dibujar($<HTMLCanvasElement>('canvas', li), g.d, 'puesto', 320, 240); $('.abre span', li).textContent = txt;
    const editar = () => { editando = g.id; d = structuredClone(g.d); letras.value = d.letras; ponerVista('puesto'); cambiar(); modo(); pintarGuardados(); scrollTo({ top: 0 }); tela.focus({ preventScroll: true }); };
    $('.abre', li).addEventListener('click', editar); $('.edita', li).addEventListener('click', editar); $('.edita', li).setAttribute('aria-label', `Editar diseño: ${txt}`);
    $('.quita', li).setAttribute('aria-label', `Eliminar diseño: ${txt}`);
    $('.quita', li).addEventListener('click', () => { const antes = guardados(); escribirJSON(GUARDADOS, antes.filter((x) => x.id !== g.id)); if (editando === g.id) editando = null; modo(); pintarGuardados(); avisar('Eliminaste el diseño.', { texto: 'Deshacer', hacer: () => { escribirJSON(GUARDADOS, antes); pintarGuardados(); } }); });
    return li;
  }));
}
function guardar(comoNuevo: boolean) {
  const l = guardados(), i = comoNuevo ? -1 : l.findIndex((g) => g.id === editando);
  if (i >= 0) { l[i] = { id: l[i].id, d: structuredClone(d) }; if (!escribirJSON(GUARDADOS, l)) return avisar('Tu navegador no permitió guardar. Descarga la imagen para no perder el diseño.'); editando = null; modo(); pintarGuardados(); return avisar('Guardaste los cambios.'); }
  if (l.some((g) => mismo(g.d, d))) return avisar('Este diseño ya está guardado.');
  if (l.length >= MAX) return avisar(`Ya tienes ${MAX} diseños guardados. Elimina uno para guardar éste.`);
  if (!escribirJSON(GUARDADOS, [{ id: nuevoId(), d: structuredClone(d) }, ...l])) return avisar('Tu navegador no permitió guardar. Descarga la imagen para no perder el diseño.');
  editando = null; modo(); pintarGuardados(); medir('diseno_guardado', { pieza: d.pieza }); avisar('Guardaste el diseño en este navegador.');
}
$('[data-guardar]').addEventListener('click', () => guardar(false)); $('[data-guardar-nuevo]').addEventListener('click', () => guardar(true));
$('[data-dejar]').addEventListener('click', () => { editando = null; modo(); pintarGuardados(); });

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const n = leerCantidad(cant.value);
  if (!n) { abrir('pedido'); fallo.textContent = 'Escribe la cantidad con números enteros, por ejemplo 300.'; cant.setAttribute('aria-invalid', 'true'); cant.focus(); return; }
  const datos = { ...destino(d, uso.value), cantidad: n, medidas: form.medidas.value, notas: form.notas.value, diseno: structuredClone(d) };
  if (linea) { escribir(leer().map((l) => (l.id === linea.id ? { ...l, ...datos } : l))); location.href = '/cotizacion/'; return; }
  if (!agregar({ ...datos, colores: '' })) return avisar('Tu cotización ya tiene 20 productos. Envíala o quita alguno.', { texto: 'Revisarla', url: '/cotizacion/' });
  medir('cotizacion_agregar', { producto: datos.slug, origen: 'estudio' });
  avisar('Agregaste tu diseño.', { texto: 'Ver mi cotización', url: '/cotizacion/' }, 9000);
});
addEventListener('hashchange', () => { const h = deEnlace(); if (h) { d = normalizar(h); letras.value = d.letras; cambiar(); } });
if (linea) { cant.value = String(linea.cantidad); form.medidas.value = linea.medidas; form.notas.value = linea.notas; }
abrir('modelo'); if (d.lado === 'centro' && d.letras.trim() && d.pieza === 'cuello') ponerVista('extendido');
pintarUI(); if (linea && USOS[d.pieza].some((u) => u.slug === linea.slug)) { uso.value = linea.slug; pintarUI(); }
mover({}); modo(); pintarGuardados();
