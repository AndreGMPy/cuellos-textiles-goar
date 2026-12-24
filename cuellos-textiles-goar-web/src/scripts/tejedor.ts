/** Teje fuera del hilo principal para que la página siga respondiendo en teléfonos modestos. */
import { tejer } from '@/lib/punto/tejer';
addEventListener('message', ({ data: q }) => {
  const px = tejer(q.d, q.vista, q.ancho, q.alto, q.suave, q.cam);
  (postMessage as (m: unknown, t: Transferable[]) => void)({ n: q.n, px, ancho: q.ancho, alto: q.alto }, [px.buffer]);
});
