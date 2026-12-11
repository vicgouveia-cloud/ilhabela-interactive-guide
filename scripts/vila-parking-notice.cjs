const source = 'https://www.ilhabela.sp.gov.br/portal/noticias/0/3/18734/ilhabela-regulamenta-estacionamento-rotativo-zona-verde-azul-para-a-temporada-20262027/';
const strings = {
  pt: ['Estacionamento rotativo (temporada 2026/2027):', 'De 24 de dezembro de 2026 a 10 de fevereiro de 2027, apenas nas vagas sinalizadas do Centro Histórico, todos os dias das 15h à meia-noite. A tarifa é de R$ 5 por hora, com 15 minutos gratuitos e limite de 4 horas consecutivas na mesma vaga.', 'Orientações da Prefeitura'],
  en: ['Seasonal street parking (2026/2027):', 'From December 24, 2026 to February 10, 2027, only in marked spaces in the historic center, daily from 3 p.m. to midnight. Parking costs R$ 5 per hour, with 15 minutes free and a limit of 4 consecutive hours in the same space.', 'City parking information (in Portuguese)'],
  es: ['Estacionamiento regulado (temporada 2026/2027):', 'Del 24 de diciembre de 2026 al 10 de febrero de 2027, solo en las plazas señalizadas del centro histórico, todos los días de 15:00 a medianoche. La tarifa es de R$ 5 por hora, con 15 minutos gratis y un límite de 4 horas consecutivas en la misma plaza.', 'Información del Ayuntamiento (en portugués)'],
  fr: ['Stationnement réglementé (saison 2026/2027) :', 'Du 24 décembre 2026 au 10 février 2027, uniquement sur les places signalées du centre historique, tous les jours de 15 h à minuit. Le tarif est de R$ 5 par heure, avec 15 minutes gratuites et une limite de 4 heures consécutives sur la même place.', 'Informations de la mairie (en portugais)'],
  he: ['חניה מוסדרת (עונת 2026/2027):', 'מ־24 בדצמבר 2026 עד 10 בפברואר 2027, רק במקומות חניה מסומנים במרכז ההיסטורי, מדי יום מ־15:00 עד חצות. המחיר הוא 5 ריאל לשעה, עם 15 דקות חינם ומגבלה של 4 שעות רצופות באותו מקום חניה.', 'מידע מעיריית איליאבלה (בפורטוגזית)'],
};
module.exports = (spotId, lang) => {
  if (spotId !== 'centro-historico-vila') return '';
  const [title, detail, link] = strings[lang];
  return `<p data-vila-parking-season="2026-2027"><strong>${title}</strong> ${detail} <a href="${source}" hreflang="pt-BR">${link}</a>.</p>`;
};
