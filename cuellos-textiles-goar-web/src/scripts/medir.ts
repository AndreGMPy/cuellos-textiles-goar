/**
 * Medición de interacciones. Apagada salvo que PUBLIC_ANALYTICS=1.
 * Nunca se envían nombres, ciudades, textos libres ni teléfonos.
 */
type Datos = Record<string, string | number | boolean>;
const activa = import.meta.env.PUBLIC_ANALYTICS === '1';
const modulo = activa ? import('@vercel/analytics') : null;
modulo?.then((m) => m.inject());
export function medir(evento: string, datos: Datos = {}) {
  document.dispatchEvent(new CustomEvent('goar:medir', { detail: { evento, datos } }));
  modulo?.then((m) => m.track(evento, datos)).catch(() => {});
}
