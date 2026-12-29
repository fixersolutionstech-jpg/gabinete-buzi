// Leitor mínimo de imagens Sentinel-2 (GeoTIFF em blocos) directamente no telemóvel, sem servidor nem chave.
// Origem: catálogo aberto Earth Search; dados Copernicus Sentinel. Lê só os blocos da zona pedida.
export const CATALOGO = 'https://earth-search.aws.element84.com/v1/search';
export const utm = (lat, lon, fuso = 36) => { // WGS84 → UTM sul
  const r = Math.PI / 180, a = 6378137, e = 0.00669438, k = 0.9996, f = lat * r, d = (lon - (fuso * 6 - 183)) * r, ep = e / (1 - e);
  const s = Math.sin(f), c = Math.cos(f), t = Math.tan(f) ** 2, C = ep * c * c, A = d * c, N = a / Math.sqrt(1 - e * s * s);
  const M = a * ((1 - e / 4 - 3 * e * e / 64) * f - (3 * e / 8 + 3 * e * e / 32) * Math.sin(2 * f) + (15 * e * e / 256) * Math.sin(4 * f));
  return [5e5 + k * N * (A + (1 - t + C) * A ** 3 / 6), 1e7 + k * (M + N * Math.tan(f) * (A * A / 2 + (5 - t + 9 * C + 4 * C * C) * A ** 4 / 24))];
};
const pedaco = async (u, a, n, sinal) => { const r = await fetch(u, { headers: { Range: `bytes=${a}-${a + n - 1}` }, signal: sinal }); if (r.status !== 206) throw new Error('Satélite: resposta ' + r.status); return r.arrayBuffer(); };
const TAM = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 11: 4, 12: 8, 16: 8 };
async function cabecalho(u, sinal) {
  let n = 65536, b = new DataView(await pedaco(u, 0, n, sinal));
  if (b.getUint16(0) !== 0x4949 || b.getUint16(2, true) !== 42) throw new Error('Formato de imagem inesperado');
  const niveis = []; let p = b.getUint32(4, true);
  while (p) {
    if (p + 6 > n) { n = p + 65536; b = new DataView(await pedaco(u, 0, n, sinal)); }
    const q = b.getUint16(p, true), t = {};
    for (let i = 0; i < q; i++) {
      const o = p + 2 + i * 12, id = b.getUint16(o, true), tp = b.getUint16(o + 2, true), c = b.getUint32(o + 4, true), z = (TAM[tp] || 1) * c;
      const w = z <= 4 ? o + 8 : b.getUint32(o + 8, true);
      if (![256, 257, 258, 259, 277, 317, 322, 323, 324, 325, 33550, 33922].includes(id)) continue;
      if (w + z > n) { n = w + z + 32768; b = new DataView(await pedaco(u, 0, n, sinal)); }
      t[id] = Array.from({ length: c }, (_, j) => tp === 3 ? b.getUint16(w + j * 2, true) : tp === 12 ? b.getFloat64(w + j * 8, true) : b.getUint32(w + j * 4, true));
    }
    niveis.push(t); p = b.getUint32(p + 2 + q * 12, true);
  }
  return niveis;
}
const abreZlib = async b => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
// Recorta `lado` metros à volta do centro [E,N]. Devolve {w,h,canais,px,res}.
export async function recorta(u, centro, lado, sinal, maxPx = 1100) {
  const nv = await cabecalho(u, sinal), g = nv[0], X0 = g[33922][3], Y0 = g[33922][4], R0 = g[33550][0];
  const fator = i => Math.round(g[256][0] / nv[i][256][0]);
  let k = 0; while (k + 1 < nv.length && nv[k + 1][322] && lado / (R0 * fator(k)) > maxPx) k++;
  const t = nv[k], res = R0 * fator(k), W = t[322][0], H = t[323][0], can = t[277]?.[0] || 1, B = t[258][0] / 8, col = Math.ceil(t[256][0] / W);
  if (t[259][0] !== 8 && t[259][0] !== 32946) throw new Error('Compressão não suportada: ' + t[259][0]);
  const w = Math.round(lado / res), x0 = Math.round((centro[0] - lado / 2 - X0) / res), y0 = Math.round((Y0 - centro[1] - lado / 2) / res);
  if (x0 < 0 || y0 < 0 || x0 + w > t[256][0] || y0 + w > t[257][0]) throw new Error('Zona fora desta imagem');
  const px = B === 2 ? new Uint16Array(w * w * can) : new Uint8Array(w * w * can), faz = [];
  for (let ty = Math.floor(y0 / H); ty <= Math.floor((y0 + w - 1) / H); ty++) for (let tx = Math.floor(x0 / W); tx <= Math.floor((x0 + w - 1) / W); tx++) faz.push((async () => {
    const i = ty * col + tx; if (!t[325][i]) return;
    const d = await abreZlib(await pedaco(u, t[324][i], t[325][i], sinal)), v = B === 2 ? new Uint16Array(d.buffer) : d;
    if (t[317]?.[0] === 2) for (let y = 0; y < H; y++) { const o = y * W * can; for (let x = can; x < W * can; x++) v[o + x] += v[o + x - can]; }
    for (let y = Math.max(y0, ty * H); y < Math.min(y0 + w, (ty + 1) * H); y++) { const a = Math.max(x0, tx * W), z = Math.min(x0 + w, (tx + 1) * W), o = ((y - ty * H) * W + a - tx * W) * can; px.set(v.subarray(o, o + (z - a) * can), ((y - y0) * w + a - x0) * can); }
  })());
  await Promise.all(faz); return { w, h: w, canais: can, px, res };
}
export async function passagens(lat, lon, desde, ate, sinal) {
  const r = await fetch(CATALOGO, { method: 'POST', signal: sinal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ collections: ['sentinel-2-l2a'], intersects: { type: 'Point', coordinates: [lon, lat] }, datetime: `${desde}/${ate}`, limit: 60, sortby: [{ field: 'properties.datetime', direction: 'desc' }] }) });
  if (!r.ok) throw new Error('Catálogo: resposta ' + r.status);
  return (await r.json()).features.map(f => ({ id: f.id, quando: f.properties.datetime, nuvens: Math.round(f.properties['eo:cloud_cover']), cor: f.assets.visual.href, verm: f.assets.red.href, infra: f.assets.nir.href }));
}
// Vigor da vegetação (NDVI) por pixel, a partir das bandas vermelha e infravermelha próxima.
export function vigor(verm, infra) { const o = new Float32Array(verm.px.length); for (let i = 0; i < o.length; i++) { const r = verm.px[i], n = infra.px[i]; o[i] = r && n ? (n - r) / (n + r) : NaN; } return o; }
