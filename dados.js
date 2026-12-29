// Operações do dia. No protótipo são FICTÍCIAS; o servidor do Gabinete devolverá a mesma forma (ver INTEGRACAO.md).
import { FONTES } from './config.js';
export const HA = 7.5;
export const FASES = ['Lavoura', 'Gradagem', 'Sementeira', '1.ª rega'];
export const OPCOES = {
  rega: { reserva: ['Ligar a bomba 2 e autorizar a peça', 'Autorizou a bomba 2 e a peça'], peca: ['Autorizar só a peça', 'Autorizou só a peça'], nao: ['Não autorizar', 'Não autorizou'] },
  gasoleo: { sim: ['Autorizar a encomenda', 'Autorizou 1.000 L de gasóleo'], adiar: ['Adiar para amanhã', 'Adiou a encomenda de gasóleo'] }
};
// A decisão válida é a última registada; reverter acrescenta um registo, nunca apaga.
export const valida = (reg, id) => { const r = reg.filter(x => x.id === id).pop(); return r && r.opcao !== 'revertida' ? r.opcao : null; };

export function ficticia(momento, reg) {
  const fim = momento === 'fim', rega = valida(reg, 'rega'), gas = valida(reg, 'gasoleo'), voltou = fim && rega === 'reserva';
  const grad = fim ? 7.5 : 5;
  const p1 = voltou ? ['ok', 'Com água', 'A água voltou às 16:10 com a bomba 2. Confirmado pelo Gabinete.']
    : ['mau', 'Sem água', rega === 'reserva' ? 'Bomba 2 autorizada. À espera de confirmação no local.' : rega === 'peca' ? 'Peça autorizada. Sem água até à reparação, amanhã.' : rega === 'nao' ? 'Nada autorizado. Falta uma alternativa para regar.' : 'A bomba 1 avariou às 09:40. Falta a sua decisão.'];
  return {
    ficticio: true, hora: fim ? '18:00' : '14:20', momento,
    caso: { titulo: 'Avaria na rega em Inhamita', local: 'Inhamita', aberto: !voltou, area: '7,5 ha, parcela 1', quem: 'Isac, oficina', desde: '09:40', retoma: voltou ? '16:10' : null,
      passos: [['Avaria', '09:40'], ['Atribuída', '09:50'], ['Decisão', rega ? 'Tomada' : null], ['Retoma', voltou ? '16:10' : null], ['Confirmada', voltou ? '16:20' : null]] },
    semAgua: voltou ? 0 : HA, semAguaDesde: '09:40', gradado: grad,
    parcelas: [
      { n: 1, fases: [1, 1, 1, voltou ? 1 : 0], ha: HA, estado: p1[0], curto: p1[1], texto: p1[2], quem: 'Isac, oficina' },
      { n: 2, fases: [1, grad / HA, 0, 0], ha: HA, estado: fim ? 'ok' : 'anda', curto: fim ? 'Gradada' : 'A gradar', texto: fim ? '7,5 ha gradados. O relato e o GPS coincidem.' : '5 de 7,5 ha gradados. O tractor 1 está no local.', quem: 'Lurdes, encarregada' },
      { n: 3, fases: [1, 1, 1, 1], ha: HA, estado: 'ok', curto: 'Regada', texto: 'Semeada e com a primeira rega feita ontem.', quem: 'Lurdes, encarregada' },
      { n: 4, fases: [1, 0, 0, 0], ha: HA, estado: 'esp', curto: 'Lavrada', texto: 'Gradagem marcada para amanhã com o tractor 1.', quem: 'Lurdes, encarregada' }
    ],
    semana: [['Qui', 7.5, 7.5], ['Sex', 7.5, 6], ['Seg', 7.5, 7.5], ['Ter', 7.5, 0, 'Chuva: o tractor não entrou no terreno.'], ['Hoje', 7.5, grad, fim ? 'Meta do dia cumprida.' : 'Trabalho ainda em curso.']],
    maquinas: [
      { nome: 'Tractor 1', estado: fim ? 'esp' : 'anda', txt: fim ? 'Recolhido' : 'A gradar a parcela 2' },
      { nome: 'Tractor 2', estado: 'esp', txt: 'Disponível' },
      { nome: 'Bomba 1', estado: 'mau', txt: rega === 'reserva' || rega === 'peca' ? 'Avariada, peça autorizada' : 'Avariada, falta uma peça' },
      { nome: 'Bomba 2, reserva', estado: voltou ? 'anda' : 'esp', txt: voltou ? 'A regar a parcela 1' : rega === 'reserva' ? 'Autorizada, a ser ligada' : 'Parada, disponível' }
    ],
    gasoleo: { litros: fim ? 1760 : 1840, capacidade: 3000, dia: 310 },
    eventos: [
      ['06:30', 'Plano do dia confirmado', 'Lurdes, encarregada'], ['09:40', 'A bomba 1 parou', 'Sensor da bomba'], ['09:45', 'Avaria confirmada no local', 'Lurdes, encarregada'],
      ['09:50', 'Reparação atribuída a Isac', 'Jorge, Gabinete'], ['10:15', 'Falta o vedante da bomba', 'Isac, oficina'], ['14:00', '5 ha gradados na parcela 2', 'GPS do tractor 1'],
      ...(voltou ? [['16:10', 'A água voltou à parcela 1', 'Lurdes, encarregada'], ['16:20', 'Retoma da rega confirmada', 'Jorge, Gabinete']] : []),
      ...(fim ? [['17:00', 'Dia fechado: 7,5 ha gradados', 'Lurdes, encarregada'], ['17:10', 'Relato conferido com o GPS', 'Jorge, Gabinete']] : [])
    ],
    decisoes: [
      { id: 'rega', titulo: 'Como regar a parcela 1?', area: 'Rega', custo: 4500, recomenda: 'reserva', porque: 'A parcela 1 foi semeada e ainda não teve a primeira rega. A bomba 2 está disponível.', duvida: 'Não sei se a bomba 2 tem caudal para toda a parcela. O Gabinete deve confirmar no local.', dados: [['Área sem água', '7,5 ha'], ['Peça', 'Vedante da bomba'], ['Chegada da peça', 'Amanhã']] },
      { id: 'gasoleo', titulo: 'Encomendar gasóleo?', area: 'Combustível', custo: 90000, recomenda: 'sim', porque: `Ao ritmo desta semana, o depósito dá para cerca de ${Math.floor((fim ? 1760 : 1840) / 310)} dias. A entrega demora 3.`, duvida: 'Não sei se o preço se mantém até à entrega.', dados: [['Quantidade', '1.000 L'], ['No depósito', (fim ? '1.760' : '1.840') + ' L'], ['Consumo médio', '310 L por dia']] }
    ].map(d => ({ ...d, escolhida: d.id === 'rega' ? rega : gas }))
  };
}
export async function situacao(momento, reg) {
  if (FONTES.operacoes.modo !== 'servidor') return ficticia(momento, reg);
  const r = await fetch(FONTES.operacoes.url + '/situacao', { credentials: 'include', signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error('O Gabinete não respondeu (' + r.status + ')');
  const s = await r.json();
  if (!Array.isArray(s.parcelas) || !Array.isArray(s.decisoes)) throw new Error('Resposta incompleta do Gabinete');
  return s;
}
const uuid = () => { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128; return [...b].map((x, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + x.toString(16).padStart(2, '0')).join(''); };
export async function decide(id, opcao) {
  const r = { uuid: uuid(), id, opcao, em: new Date().toISOString() };
  if (FONTES.operacoes.modo === 'servidor') {
    const x = await fetch(FONTES.operacoes.url + '/decisoes', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(r), signal: AbortSignal.timeout(15000) });
    if (!x.ok) throw new Error('A decisão não foi recebida pelo Gabinete');
  }
  return r;
}
