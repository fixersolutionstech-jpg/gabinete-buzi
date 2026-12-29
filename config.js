// Tudo o que muda ao passar de protótipo para sistema real está aqui. Ver INTEGRACAO.md.
export const VERSAO = '0.3.1', DATA = '30/12/2026';
// Zona vista pelo satélite: vila do Búzi e arredores. Não é a localização confirmada das parcelas.
export const ZONA = { nome: 'Vila do Búzi e arredores', lat: -19.89, lon: 34.60, leste: 0, norte: 3000, lado: 12000, quadricula: '36KXD' };
export const FONTES = {
  operacoes: { modo: 'ficticio', url: '' },   // 'servidor' + endereço https do Gabinete
  beatriz: { modo: 'ficticia', url: '' },     // 'servidor' + endereço https; a chave da IA fica sempre no servidor
  camaras: []                                 // [{id:'bomba', url:'https://.../bomba.jpg'}] substitui a ilustração
};
