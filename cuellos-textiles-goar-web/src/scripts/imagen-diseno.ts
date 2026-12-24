import { describir, type Diseno } from '@/lib/punto/diseno';
import { dibujar } from './lienzo';
const NOMBRE = { cuello: 'Cuello', cinta: 'Cinta', pretina: 'Pretina' };
/** Imagen de referencia con la descripción escrita, para que se entienda fuera del sitio. */
export async function imagenDiseno(d: Diseno): Promise<Blob> {
  await Promise.all([document.fonts.load('600 48px "Besley Variable"'), document.fonts.load('400 30px "Archivo Variable"')]).catch(() => {});
  const c = document.createElement('canvas'); c.width = 1600; c.height = 1560;
  const x = c.getContext('2d')!, a = document.createElement('canvas');
  x.fillStyle = '#ebe7e2'; x.fillRect(0, 0, 1600, 1160); x.fillStyle = '#fbfaf7'; x.fillRect(0, 1160, 1600, 400);
  dibujar(a, d, 'puesto', 1400, 1050); x.drawImage(a, 100, 50);
  x.fillStyle = '#0f1f38'; x.font = '600 50px "Besley Variable", Georgia, serif'; x.fillText(`${NOMBRE[d.pieza]} de punto tejido`, 80, 1250);
  x.font = '400 31px "Archivo Variable", sans-serif'; describir(d).forEach((l, i) => x.fillText(l, 80, 1306 + i * 44));
  x.fillStyle = '#535d6b'; x.font = '400 26px "Archivo Variable", sans-serif'; x.fillText('Referencia ilustrativa. El taller confirma si se puede fabricar.  Cuellos y Textiles GOAR, WhatsApp 445 462 2803', 80, 1510);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('sin imagen'))), 'image/png'));
}
export function bajar(b: Blob, nombre: string) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nombre; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}
