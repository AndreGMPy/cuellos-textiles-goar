let t = 0;
export function avisar(texto: string, accion?: { texto: string; url?: string; hacer?: () => void }, ms = 6000) {
  const a = document.querySelector<HTMLElement>('.aviso-flotante')!;
  a.querySelector('[data-aviso-texto]')!.textContent = texto;
  const h = a.querySelector('[data-aviso-accion]')!;
  h.replaceChildren();
  if (accion) {
    const e = document.createElement(accion.url ? 'a' : 'button');
    e.textContent = accion.texto;
    if (accion.url) (e as HTMLAnchorElement).href = accion.url;
    else { (e as HTMLButtonElement).type = 'button'; e.addEventListener('click', () => { accion.hacer?.(); a.dataset.visible = 'no'; }); }
    h.append(e);
  }
  a.dataset.visible = 'si';
  clearTimeout(t);
  t = window.setTimeout(() => (a.dataset.visible = 'no'), ms);
}
