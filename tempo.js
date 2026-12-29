// Meteorologia real: MET Norway (api.met.no), sem chave. Guarda a última resposta para uso sem rede.
import { ZONA } from './config.js';
const CH = 'buzi_tempo_1', dia = t => new Date(new Date(t).getTime() + 72e5).toISOString().slice(0, 10); // Maputo = UTC+2
export function resume(j, agora = Date.now()) {
  const ts = j.properties.timeseries.filter(x => new Date(x.time).getTime() >= agora - 36e5), dias = {}; let ate = 0;
  if (!ts.length) return null;
  for (const x of ts) {
    const t = new Date(x.time).getTime(), d = dias[dia(x.time)] ??= { data: dia(x.time), max: -99, min: 99, mm: 0, simb: '', dist: 99 }, T = x.data.instant.details.air_temperature;
    d.max = Math.max(d.max, T); d.min = Math.min(d.min, T);
    const h = x.data.next_1_hours ? [x.data.next_1_hours, 1] : x.data.next_6_hours ? [x.data.next_6_hours, 6] : null; if (!h) continue;
    if (t >= ate) { d.mm += h[0].details.precipitation_amount || 0; ate = t + h[1] * 36e5; }
    const q = Math.abs(new Date(t + 72e5).getUTCHours() - 13); if (q < d.dist) { d.dist = q; d.simb = h[0].summary.symbol_code; }
  }
  const a = ts[0].data, i = a.instant.details;
  return { temp: Math.round(i.air_temperature), vento: Math.round(i.wind_speed * 3.6), hum: Math.round(i.relative_humidity), simb: (a.next_1_hours || a.next_6_hours).summary.symbol_code, dias: Object.values(dias).slice(0, 5) };
}
export async function tempo() {
  let g = null; try { g = JSON.parse(localStorage.getItem(CH)); } catch {}
  if (!g || Date.now() - g.em > 18e5) try {
    const r = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${ZONA.lat}&lon=${ZONA.lon}`, { signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw 0; g = { em: Date.now(), j: await r.json() }; try { localStorage.setItem(CH, JSON.stringify(g)); } catch {}
  } catch {}
  const s = g && resume(g.j); return s ? { ...s, em: g.em } : null;
}
