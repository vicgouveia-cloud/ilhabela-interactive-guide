// The ferry's operator URL and five descriptions are independently covered by
// audit-mobility-discovery. Preserve all other baseline fields and record order.
function stableServiceFacts(services) {
  return services.map(service => {
    if (service.id !== 'travessia-balsa-ilhabela') return service;
    const { url, translations, ...facts } = service;
    return {
      ...facts,
      translations: Object.fromEntries(Object.entries(translations).map(
        ([lang, { description, ...text }]) => [lang, text]
      ))
    };
  });
}

module.exports = { stableServiceFacts };
