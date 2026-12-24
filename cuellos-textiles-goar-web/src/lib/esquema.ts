import { negocio, precioDe, rutaProducto, type Producto } from './datos.ts';
const d = negocio.direccion;
const abs = (u: string) => new URL(u, negocio.sitio).href;
export const negocioLocal = {
  '@context': 'https://schema.org', '@type': 'LocalBusiness', '@id': `${negocio.sitio}/#negocio`,
  name: negocio.nombre, url: `${negocio.sitio}/`, image: abs('/compartir.jpg'), telephone: negocio.telefono.internacional, email: negocio.correo,
  description: 'Taller que fabrica cuellos, cintas, pretinas y prendas de punto tejido por mayoreo.',
  address: { '@type': 'PostalAddress', streetAddress: d.calle, addressLocality: d.ciudad, addressRegion: d.estado, postalCode: d.cp, addressCountry: d.paisCodigo },
  founder: undefined, employee: undefined, hasMap: negocio.mapa, sameAs: [negocio.facebook], areaServed: { '@type': 'Country', name: 'México' }, currenciesAccepted: 'MXN',
};
/** Sólo productos con precio y unidad confirmados: publicar una oferta incierta sería engañoso. */
export function esquemaProducto(p: Producto, imagenes: string[]) {
  if (p.estado !== 'publicado') return null;
  const pr = p.variantes.map((v) => precioDe(v.precio)).filter((x) => x?.unidadConfirmada).map((x) => x!.monto);
  if (!pr.length) return null;
  return {
    '@context': 'https://schema.org', '@type': 'Product', name: p.nombre, description: p.descripcion, image: imagenes.map(abs), url: abs(rutaProducto(p)),
    brand: { '@type': 'Brand', name: 'GOAR' },
    offers: { '@type': 'Offer', url: abs(rutaProducto(p)), price: Math.min(...pr), priceCurrency: 'MXN', eligibleQuantity: { '@type': 'QuantitativeValue', minValue: negocio.pedidoMinimo, unitText: 'pieza' }, seller: { '@id': `${negocio.sitio}/#negocio` } },
  };
}
