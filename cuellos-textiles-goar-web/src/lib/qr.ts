/** Código QR versión 4, corrección M, modo byte: alcanza para enlaces de hasta 62 caracteres. */
const N = 33, DATOS = 64, EC = 18, EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x = (x << 1) ^ (x & 128 ? 0x11d : 0); }
const por = (a: number, b: number) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

function correccion(b: number[]) {
  let g = [1];
  for (let i = 0; i < EC; i++) { const n = new Array(g.length + 1).fill(0); g.forEach((c, j) => { n[j] ^= c; n[j + 1] ^= por(c, EXP[i]); }); g = n; }
  const r = [...b, ...new Array(EC).fill(0)];
  for (let i = 0; i < b.length; i++) { const f = r[i]; if (f) g.forEach((c, j) => (r[i + j] ^= por(c, f))); }
  return r.slice(b.length);
}
/** Devuelve la matriz: true es módulo oscuro. */
export function qr(texto: string): boolean[][] {
  const t = [...new TextEncoder().encode(texto)];
  if (t.length > 62) throw new Error(`El enlace del QR es muy largo (${t.length} de 62).`);
  const bits: number[] = [], mete = (v: number, n: number) => { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1); };
  mete(4, 4); mete(t.length, 8); t.forEach((b) => mete(b, 8)); mete(0, Math.min(4, DATOS * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const cod: number[] = []; for (let i = 0; i < bits.length; i += 8) cod.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let i = 0; cod.length < DATOS; i++) cod.push(i % 2 ? 17 : 236);
  const a = cod.slice(0, 32), b = cod.slice(32), ea = correccion(a), eb = correccion(b);
  const flujo = [...a.flatMap((x, i) => [x, b[i]]), ...ea.flatMap((x, i) => [x, eb[i]])].flatMap((x) => [7, 6, 5, 4, 3, 2, 1, 0].map((k) => (x >> k) & 1));

  const m = Array.from({ length: N }, () => new Array<boolean>(N).fill(false)), fijo = Array.from({ length: N }, () => new Array<boolean>(N).fill(false));
  const pon = (y: number, x: number, v: boolean) => { if (y >= 0 && x >= 0 && y < N && x < N) { m[y][x] = v; fijo[y][x] = true; } };
  for (const [cy, cx] of [[3, 3], [3, N - 4], [N - 4, 3]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const r = Math.max(Math.abs(x), Math.abs(y)); pon(cy + y, cx + x, r !== 2 && r !== 4); }
  for (let i = 8; i < N - 8; i++) { pon(6, i, i % 2 === 0); pon(i, 6, i % 2 === 0); }
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) pon(26 + y, 26 + x, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  // Formato: corrección M (00) y máscara 0.
  let resto = 0; for (let i = 0; i < 10; i++) resto = (resto << 1) ^ ((resto >> 9) * 0x537);
  const formato = resto ^ 0x5412, f = (i: number) => ((formato >> i) & 1) === 1;
  for (let i = 0; i < 6; i++) pon(i, 8, f(i));
  pon(7, 8, f(6)); pon(8, 8, f(7)); pon(8, 7, f(8));
  for (let i = 9; i < 15; i++) pon(8, 14 - i, f(i));
  for (let i = 0; i < 8; i++) pon(8, N - 1 - i, f(i));
  for (let i = 8; i < 15; i++) pon(N - 15 + i, 8, f(i));
  pon(N - 8, 8, true);
  let k = 0;
  for (let d = N - 1, sube = true; d > 0; d -= 2, sube = !sube) {
    if (d === 6) d--;
    for (let i = 0; i < N; i++) for (const x of [d, d - 1]) { const y = sube ? N - 1 - i : i; if (!fijo[y][x]) m[y][x] = ((flujo[k++] ?? 0) === 1) !== ((x + y) % 2 === 0); }
  }
  return m;
}
