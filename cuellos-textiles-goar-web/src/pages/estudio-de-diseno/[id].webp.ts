import type { APIRoute } from 'astro';
import sharp from 'sharp';
import estudio from '@/data/es/estudio.json';
import { normalizar } from '@/lib/punto/diseno';
import { tejer } from '@/lib/punto/tejer';
/** Miniaturas de los diseños de partida: salen del mismo motor, así siempre coinciden con el estudio. */
export const getStaticPaths = () => estudio.disenos.map((x) => ({ params: { id: x.id }, props: { d: x.d } }));
export const GET: APIRoute = async ({ props }) => {
  const W = 360, H = 270, px = tejer(normalizar(props.d), 'puesto', W, H, 2);
  const b = await sharp(Buffer.from(px.buffer), { raw: { width: W, height: H, channels: 4 } }).flatten({ background: '#ebe7e2' }).webp({ quality: 80 }).toBuffer();
  return new Response(new Uint8Array(b), { headers: { 'Content-Type': 'image/webp' } });
};
