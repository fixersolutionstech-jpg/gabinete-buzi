// Beatriz. No protótipo responde por regras sobre os registos; em modo 'servidor' a pergunta vai ao Gabinete, que chama a IA.
// Contrato único: perguntar(texto, ctx) → { texto, fontes: [], ir?: separador }. Ela recomenda; nunca decide.
import { FONTES } from './config.js';
const n = v => String(Math.round(v * 10) / 10).replace('.', ','), sem = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const pend = s => s.decisoes.filter(d => !d.escolhida);
const chuva = t => t ? t.dias.slice(0, 2).reduce((a, d) => a + d.mm, 0) : null;
export function recomenda(s, t) {
  const p = pend(s), d = p[0], mm = chuva(t);
  if (d?.id === 'rega') return { titulo: 'Ligue a bomba 2 ainda hoje', texto: `A parcela 1 está semeada e sem água desde as ${s.semAguaDesde}.` + (mm == null ? '' : mm < .5 ? ' A previsão não dá chuva até amanhã.' : mm < 5 ? ` A previsão dá só ${n(mm)} mm de chuva até amanhã, pouco para a substituir.` : ` A previsão dá ${n(mm)} mm até amanhã, mas a chuva prevista não é certa.`), ir: 'decisoes' };
  if (d) return { titulo: 'Encomende o gasóleo hoje', texto: d.porque, ir: 'decisoes' };
  if (s.semAgua) return { titulo: 'Acompanhe a parcela 1', texto: s.parcelas[0].texto, ir: 'terreno' };
  return { titulo: 'Amanhã: gradar a parcela 4', texto: 'A rega voltou e a parcela 2 ficou gradada. A parcela 4 é a próxima do plano.', ir: 'terreno' };
}
const T = [
  [/\b(autoriz|aprov|liga a|ligar a|encomenda ja|decide)/, () => ({ texto: 'Eu recomendo, mas quem decide é o Coordenador. Pode decidir em Decisões, com o custo e as dúvidas à vista.', fontes: ['Regra do sistema'], ir: 'decisoes' })],
  [/decis|precisa de mim|pendente/, (s) => { const p = pend(s); return { texto: p.length ? `${p.length === 1 ? 'Uma decisão' : p.length + ' decisões'}: ${p.map(d => d.titulo.replace('?', '').toLowerCase()).join('; ')}.` : 'Neste momento, nada espera pela sua decisão.', fontes: ['Decisões'], ir: p.length ? 'decisoes' : undefined }; }],
  [/quem/, (s) => ({ texto: s.semAgua ? 'O Isac, da oficina, trata da bomba 1. O Jorge, do Gabinete, acompanha e confirma.' : 'O Isac continua com a reparação da bomba 1. A rega já voltou com a bomba 2.', fontes: ['Gabinete, 09:50'] })],
  [/agua|rega|bomba|retom|inhamita|avaria/, (s) => ({ texto: s.semAgua ? `${n(s.semAgua)} ha estão sem água, na parcela 1, desde as ${s.semAguaDesde}. ${s.parcelas[0].texto}` : 'Nenhuma área está sem água. ' + s.parcelas[0].texto, fontes: ['Sensor da bomba, 09:40', 'Relato da encarregada'] })],
  [/chov|chuva|tempo|vento|calor|previs/, (s, t) => t ? { texto: `Estão ${t.temp} °C no Búzi. ${chuva(t) < .5 ? 'Não há chuva prevista até ao fim de amanhã.' : `Até ao fim de amanhã estão previstos ${n(chuva(t))} mm de chuva.`} É previsão, não chuva medida.`, fontes: ['MET Norway, dados reais'] } : { texto: 'Não tenho a previsão do tempo neste momento.', fontes: [] }],
  [/satelit|vegeta|vigor|imagem/, (s, t, x) => ({ texto: x?.limpa ? `A última imagem limpa é de ${x.limpa}. Mostra a zona do Búzi, mas ainda não sei onde ficam as parcelas. ${x.marca ? 'Já há um local marcado por si, por confirmar no terreno.' : 'Pode marcá-las em Terreno.'}` : 'Ainda não consegui consultar o satélite.', fontes: ['Sentinel-2, dados reais'], ir: 'terreno' })],
  [/gasoleo|combust|diesel/, (s) => ({ texto: `Há ${s.gasoleo.litros.toLocaleString('pt-PT').replace(/\s/g, '.')} L no depósito. A 310 L por dia, dão para cerca de ${Math.floor(s.gasoleo.litros / s.gasoleo.dia)} dias.`, fontes: ['Registo do armazém'] })],
  [/tractor|trator|grada|maquina/, (s) => ({ texto: `Gradagem na parcela 2: ${n(s.gradado)} de 7,5 ha. ${s.maquinas[0].nome}: ${s.maquinas[0].txt.toLowerCase()}. ${s.maquinas[1].nome}: ${s.maquinas[1].txt.toLowerCase()}.`, fontes: ['GPS do tractor 1', 'Relato da encarregada'] })],
  [/semana|atras|meta|plano/, (s) => { const p = s.semana.reduce((a, d) => a + d[1], 0), f = s.semana.reduce((a, d) => a + d[2], 0); return { texto: `Nos últimos 5 dias de trabalho fizeram-se ${n(f)} de ${n(p)} ha planeados. O maior atraso foi na terça-feira, por causa da chuva.`, fontes: ['Relatos diários'] }; }],
  [/amanha|recomend|suger|fazer/, (s, t) => { const r = recomenda(s, t); return { texto: `${r.titulo}. ${r.texto}`, fontes: ['Registos do dia', ...(t ? ['MET Norway'] : [])], ir: r.ir }; }],
  [/resum|dia|hoje|passa|situac/, (s) => ({ texto: `Às ${s.hora}: ${s.semAgua ? n(s.semAgua) + ' ha sem água na parcela 1' : 'todas as áreas semeadas têm água'}; ${n(s.gradado)} de 7,5 ha gradados na parcela 2; ${pend(s).length || 'nenhuma'} ${pend(s).length > 1 ? 'decisões' : 'decisão'} à sua espera.`, fontes: ['Registos do dia'] })]
];
export const SUGESTOES = ['Resumo de hoje', 'Que área está sem água?', 'Vai chover?', 'O que recomenda?', 'Quem está a resolver?', 'Como vai a semana?'];
export async function perguntar(texto, { s, t, sat }) {
  if (FONTES.beatriz.modo === 'servidor') {
    const r = await fetch(FONTES.beatriz.url + '/beatriz', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pergunta: texto }), signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error('Beatriz sem ligação');
    const j = await r.json(); if (typeof j.texto !== 'string') throw new Error('Resposta inesperada');
    return { texto: j.texto, fontes: Array.isArray(j.fontes) ? j.fontes.map(String) : [], ir: ['hoje', 'terreno', 'camaras', 'decisoes'].includes(j.ir) ? j.ir : undefined };
  }
  await new Promise(r => setTimeout(r, 650));
  const q = sem(texto), k = T.find(x => x[0].test(q));
  return k ? k[1](s, t, sat) : { texto: 'Não tenho registos sobre isso, por isso não respondo por palpite. Posso falar de rega, máquinas, gasóleo, tempo, satélite e decisões.', fontes: [] };
}
