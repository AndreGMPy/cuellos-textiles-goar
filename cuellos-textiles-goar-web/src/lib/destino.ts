import type { Diseno } from './punto/diseno.ts';
export const USOS = {
  cuello: [],
  cinta: [{ slug: 'cinta-lisa-o-rayada', nombre: 'Vivos y acabados' }, { slug: 'cinta-para-pants', nombre: 'Pants' }, { slug: 'cinta-para-chamarra', nombre: 'Chamarra' }],
  pretina: [{ slug: 'pretina-doble', nombre: 'Pretina doble' }, { slug: 'pretina-doble-hilo-3-30', nombre: 'Pretina doble hilo 3/30' }],
} as const;
/** Una pretina con franjas todavía es propuesta por confirmar con el taller, así que va sin precio. */
/** A qué producto y versión del catálogo corresponde un diseño. Lo que se sale de la lista va a cotizar. */
export function destino(d: Diseno, uso?: string): { slug: string; variante: string } {
  // El canalé es el tejido normal de una pretina; en las demás piezas la textura se cotiza aparte.
  const textura = d.textura === 'rombos' || (d.textura === 'canale' && d.pieza !== 'pretina');
  const patron = textura || (d.patron !== 'liso' && d.patron !== 'franjas'), letras = !!d.letras.trim();
  if (d.pieza === 'cuello') {
    if (textura) return { slug: 'cuello-texturizado', variante: 'especial' };
    if (patron) return { slug: letras ? 'cuello-con-letras' : 'cuello-rayado', variante: 'especial' };
    if (letras) return { slug: 'cuello-con-letras', variante: 'letras' };
    return { slug: d.patron === 'liso' ? 'cuello-liso' : 'cuello-rayado', variante: 'liso-rayado' };
  }
  const usos = USOS[d.pieza];
  return { slug: usos.find((u) => u.slug === uso)?.slug ?? usos[0].slug, variante: patron || letras || (d.pieza === 'pretina' && d.patron === 'franjas') ? 'especial' : 'base' };
}
