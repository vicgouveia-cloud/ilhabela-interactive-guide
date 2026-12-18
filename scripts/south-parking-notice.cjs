const source = 'https://www.ilhabela.sp.gov.br/portal/noticias/0/3/18734/ilhabela-regulamenta-estacionamento-rotativo-zona-verde-azul-para-a-temporada-20262027/';
const ids = new Set(['mirante-do-piuva', 'santuario-ilha-das-cabras', 'praia-da-feiticeira', 'praia-grande']);
const strings = {
  pt: ['Estacionamento rotativo (verão 2026/2027):', 'De 24/12/2026 a 10/02/2027, todos os dias, das 10h às 17h, somente no estacionamento público sinalizado. R$ 5 por hora, até 15 minutos grátis e limite de 5 horas na mesma vaga.', 'Orientações da Prefeitura'],
  en: ['Seasonal paid parking (2026/2027):', 'From December 24, 2026 to February 10, 2027, daily from 10 a.m. to 5 p.m., only in the marked public parking area. R$ 5 per hour, up to 15 minutes free, and a 5-hour limit in the same space.', 'City parking information (in Portuguese)'],
  es: ['Estacionamiento regulado (temporada 2026/2027):', 'Del 24 de diciembre de 2026 al 10 de febrero de 2027, todos los días de 10:00 a 17:00, solo en el estacionamiento público señalizado. R$ 5 por hora, hasta 15 minutos gratis y un máximo de 5 horas en la misma plaza.', 'Información del Ayuntamiento (en portugués)'],
  fr: ['Stationnement payant (saison 2026/2027) :', 'Du 24 décembre 2026 au 10 février 2027, tous les jours de 10 h à 17 h, uniquement dans le parking public signalé. R$ 5 par heure, jusqu’à 15 minutes gratuites et 5 heures maximum sur la même place.', 'Informations de la mairie (en portugais)'],
  he: ['חניה בתשלום (עונת 2026/2027):', 'מ־24 בדצמבר 2026 עד 10 בפברואר 2027, מדי יום מ־10:00 עד 17:00, רק בחניון הציבורי המסומן. התעריף הוא 5 ריאל לשעה, עד 15 דקות חינם ומגבלה של 5 שעות באותו מקום חניה.', 'מידע מעיריית איליאבלה (בפורטוגזית)'],
};
function notice(id, lang) {
  if (!ids.has(id)) return '';
  const [title, detail, link] = strings[lang];
  return `<p data-south-parking-season="2026-2027"><strong>${title}</strong> ${detail} <a href="${source}" hreflang="pt-BR">${link}</a>.</p>`;
}
module.exports = { ids, notice };
