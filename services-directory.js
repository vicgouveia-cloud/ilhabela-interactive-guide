(() => {
  const grid = document.getElementById('services-page-grid');
  const filters = document.getElementById('services-page-filters');
  const foodFilters = document.getElementById('services-food-filters');
  if (!grid || !filters) return;

  const initialFilters = new URLSearchParams(window.location.search);
  let category = initialFilters.get('category') === 'tour' ? 'tour' : 'all';
  let directoryLocation = null;
  let locationNoteState = null;
  let locationRequestId = 0;
  let practicalFilter = 'all';
  let mobilityFilter = 'all';
  let tourFilter = category === 'tour' && initialFilters.get('tour') === 'guided-hiking' ? 'guided-hiking' : 'all';
  let stayFilter = 'all';
  let experienceFilter = 'all';
  const foodFilterState = { type: 'all', format: 'all', specialty: 'all', occasion: 'all' };
  const resetCategoryFilters = () => {
    Object.keys(foodFilterState).forEach(key => { foodFilterState[key] = 'all'; });
  };

  const validCoords = coords => Array.isArray(coords)
    && Number.isFinite(coords[0]) && coords[0] >= -90 && coords[0] <= 90
    && Number.isFinite(coords[1]) && coords[1] >= -180 && coords[1] <= 180;
  const getSpotCoords = spot => {
    if (!spot) return null;
    if (validCoords(spot.coords)) return spot.coords;
    const latLng = [spot.lat, spot.lng];
    if (validCoords(latLng)) return latLng;
    const latitudeLongitude = [spot.latitude, spot.longitude];
    if (validCoords(latitudeLongitude)) return latitudeLongitude;
    return null;
  };
  const serviceCoords = service => {
    const ref = service.baseLocation?.spotId || service.baseLocation?.nearSpotId || service.contextSpotIds?.[0];
    return getSpotCoords(touristSpots.find(spot => spot.id === ref));
  };
  const distanceKm = (a, b) => {
    const toRad = value => value * Math.PI / 180, R = 6371;
    const dLat = toRad(b[0] - a[0]), dLon = toRad(b[1] - a[1]);
    const value = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(value));
  };
  const mapUrl = service => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(service.baseLocation?.address ? `${service.name}, ${service.baseLocation.address}` : `${service.name} Ilhabela SP`);

  const labelFor = (dimension, id) => {
    const entry = serviceTaxonomy?.[dimension]?.[id];
    return entry?.[currentLang] || id;
  };
  const renderFoodFilters = () => {
    if (!foodFilters) return;
    const directoryLabels = {
      tourType: { pt: 'Tipo de passeio', en: 'Tour type', fr: 'Type d’excursion', es: 'Tipo de paseo', he: 'סוג סיור' },
      practicalType: { pt: 'Tipo de serviço', en: 'Service type', fr: 'Type de service', es: 'Tipo de servicio', he: 'סוג שירות' },
      stayType: { pt: 'Tipo de hospedagem', en: 'Accommodation type', fr: 'Type d’hébergement', es: 'Tipo de alojamiento', he: 'סוג לינה' },
      experienceType: { pt: 'Tipo de experiência', en: 'Experience type', fr: 'Type d’expérience', es: 'Tipo de experiencia', he: 'סוג חוויה' },
      all: { pt: 'Todos', en: 'All', fr: 'Tous', es: 'Todos', he: 'הכול' },
      health: { pt: 'Saúde e emergência', en: 'Health & emergency', fr: 'Santé et urgences', es: 'Salud y emergencias', he: 'בריאות וחירום' },
      coworking: { pt: 'Coworking', en: 'Coworking', fr: 'Coworking', es: 'Coworking', he: 'חלל עבודה משותף' },
      laundry: { pt: 'Lavanderias', en: 'Laundromats', fr: 'Laveries', es: 'Lavanderías', he: 'מכבסות' },
      nauticalSupport: { pt: 'Apoio náutico e marinas', en: 'Nautical support & marinas', fr: 'Services nautiques et marinas', es: 'Apoyo náutico y marinas', he: 'שירותים ימיים ומרינות' },
      supermarket: { pt: 'Supermercados e conveniência', en: 'Supermarkets & convenience', fr: 'Supermarchés et commerces', es: 'Supermercados y conveniencia', he: 'סופרמרקטים וחנויות נוחות' },
      touristInfo: { pt: 'Informações turísticas', en: 'Tourist information', fr: 'Informations touristiques', es: 'Información turística', he: 'מידע תיירותי' },
      equipmentRental: { pt: 'Aluguel de equipamentos', en: 'Equipment rental', fr: 'Location d’équipements', es: 'Alquiler de equipos', he: 'השכרת ציוד' },
      transfer: { pt: 'Transfer / receptivo', en: 'Transfer / reception', fr: 'Transfert / accueil', es: 'Traslado / receptivo', he: 'הסעות / קבלה' },
      boatTour: { pt: 'Passeios de barco', en: 'Boat tours', fr: 'Excursions en bateau', es: 'Paseos en barco', he: 'סיורי סירה' },
      fourByFour: { pt: 'Passeios 4x4', en: '4x4 tours', fr: 'Excursions 4x4', es: 'Paseos 4x4', he: 'סיורי 4x4' },
      guidedHiking: { pt: 'Trilhas guiadas', en: 'Guided hikes', fr: 'Randonnées guidées', es: 'Senderismo guiado', he: 'טיולים רגליים מודרכים' },
      carRental: { pt: 'Aluguel de veículos', en: 'Vehicle rental', fr: 'Location de véhicules', es: 'Alquiler de vehículos', he: 'השכרת רכב' },
      bikeRental: { pt: 'Aluguel de bicicleta', en: 'Bike rental', fr: 'Location de vélo', es: 'Alquiler de bicicleta', he: 'השכרת אופניים' },
      marina: { pt: 'Marina', en: 'Marina', fr: 'Marina', es: 'Marina', he: 'מרינה' },
      mobility: { pt: 'Mobilidade e Transportes', en: 'Mobility and Transport', fr: 'Mobilité et Transports', es: 'Movilidad y Transportes', he: 'תחבורה והתניידות' },
      mobilityModality: { pt: 'Modalidade de transporte', en: 'Transport mode', fr: 'Mode de transport', es: 'Modalidad de transporte', he: 'אופן תחבורה' },
      allTransport: { pt: 'Todos os transportes', en: 'All transport', fr: 'Tous les transports', es: 'Todos los transportes', he: 'כל אמצעי התחבורה' },
      taxiModal: { pt: 'Táxis', en: 'Taxis', fr: 'Taxis', es: 'Taxis', he: 'מוניות' },
      busModal: { pt: 'Ônibus', en: 'Bus', fr: 'Bus', es: 'Autobús', he: 'אוטובוס' },
      ferryModal: { pt: 'Balsa', en: 'Ferry', fr: 'Ferry', es: 'Ferry', he: 'מעבורת' },
      aquabusModal: { pt: 'Aquabus', en: 'Aquabus', fr: 'Aquabus', es: 'Aquabus', he: 'אקווה-בוס' },
      carRentalModal: { pt: 'Aluguel de carros e motos', en: 'Car and motorcycle rental', fr: 'Location de voitures et motos', es: 'Alquiler de autos y motos', he: 'השכרת רכב ואופנועים' },
      bikeRentalModal: { pt: 'Aluguel de bicicletas', en: 'Bicycle rental', fr: 'Location de vélos', es: 'Alquiler de bicicletas', he: 'השכרת אופניים' },
      transferModal: { pt: 'Transfers', en: 'Transfers', fr: 'Transferts', es: 'Traslados', he: 'הסעות' },
      appTransportModal: { pt: 'Transporte por aplicativo', en: 'Ride-hailing info', fr: 'Transport par application', es: 'Transporte por aplicación', he: 'תחבורה באפליקציה' },
      taxiPoint: { pt: 'Pontos de táxi', en: 'Taxi stands', fr: 'Stations de taxis', es: 'Paradas de taxis', he: 'תחנות מוניות' },
      publicTransport: { pt: 'Ônibus e Aquabus', en: 'Bus and Aquabus', fr: 'Bus et Aquabus', es: 'Autobús y Aquabus', he: 'אוטובוס ואקווה-בוס' },
      ferryCrossing: { pt: 'Travessia de balsa', en: 'Ferry crossing', fr: 'Traversée en ferry', es: 'Travesía en ferry', he: 'מעבורת' },
      transferService: { pt: 'Transfers e translados', en: 'Transfers and shuttles', fr: 'Transferts et navettes', es: 'Traslados y transfers', he: 'הסעות ושאטלים' },
      appTransport: { pt: 'Transporte por app', en: 'Ride-hailing info', fr: 'Transport par appli', es: 'Transporte por app', he: 'תחבורה באפליקציה' }
    };
    const dl = key => directoryLabels[key]?.[currentLang] || directoryLabels[key]?.pt || key;
    if (category === 'tour') {
      const tourOptions = [
        ['all', dl('all')],
        ['transfer', dl('transfer')],
        ['boat-tour', dl('boatTour')],
        ['4x4-tour', dl('fourByFour')],
        ['guided-hiking', dl('guidedHiking')]
      ];
      foodFilters.innerHTML = `<label class="flex flex-col gap-1 text-[11px] font-bold text-on-surface-variant"><span>${dl('tourType')}</span><select id="services-tour-filter" class="min-h-10 px-3 rounded-xl border border-black/10 bg-surface text-xs font-bold text-primary">${tourOptions.map(([id, label]) => `<option value="${id}"${id === tourFilter ? ' selected' : ''}>${label}</option>`).join('')}</select></label>`;
      document.getElementById('services-tour-filter')?.addEventListener('change', event => {
        tourFilter = event.target.value;
        window.renderServicesPage();
      });
      return;
    }
    if (category === 'mobility') {
      const mobilityOptions = [
        ['all', dl('allTransport')],
        ['taxi', dl('taxiModal')],
        ['bus', dl('busModal')],
        ['ferry', dl('ferryModal')],
        ['aquabus', dl('aquabusModal')],
        ['car-rental', dl('carRentalModal')],
        ['bike-rental', dl('bikeRentalModal')],
        ['transfer', dl('transferModal')],
        ['app-transport', dl('appTransportModal')]
      ];
      foodFilters.innerHTML = `<label class="flex flex-col gap-1 text-[11px] font-bold text-on-surface-variant"><span>${dl('mobilityModality')}</span><select id="services-mobility-filter" class="min-h-10 px-3 rounded-xl border border-black/10 bg-surface text-xs font-bold text-primary">${mobilityOptions.map(([id, label]) => `<option value="${id}"${id === mobilityFilter ? ' selected' : ''}>${label}</option>`).join('')}</select></label>`;
      document.getElementById('services-mobility-filter')?.addEventListener('change', event => {
        mobilityFilter = event.target.value;
        window.renderServicesPage();
      });
      return;
    }
    if (category === 'essentials') {
      const practicalOptions = [
        ['all', dl('all')],
        ['health', dl('health')],
        ['coworking', dl('coworking')],
        ['laundry', dl('laundry')],
        ['nautical', dl('nauticalSupport')],
        ['supermarket', dl('supermarket')],
        ['tourist-info', dl('touristInfo')],
        ['equipment', dl('equipmentRental')]
      ];

      foodFilters.innerHTML = `<label class="flex flex-col gap-1 text-[11px] font-bold text-on-surface-variant"><span>${dl('practicalType')}</span><select id="services-practical-filter" class="min-h-10 px-3 rounded-xl border border-black/10 bg-surface text-xs font-bold text-primary">${practicalOptions.map(([id, label]) => `<option value="${id}"${id === practicalFilter ? ' selected' : ''}>${label}</option>`).join('')}</select></label>`;

      document.getElementById('services-practical-filter')?.addEventListener('change', event => {
        practicalFilter = event.target.value;
        window.renderServicesPage();
      });
      return;
    }
    if (category === 'stay' || category === 'experience') {
      const dimension = category === 'stay' ? 'stayType' : 'experienceType';
      const selected = category === 'stay' ? stayFilter : experienceFilter;
      const options = ['all', ...new Set(servicesData.filter(service => service.category === category).map(service => service[dimension]).filter(Boolean))];
      const id = category === 'stay' ? 'services-stay-filter' : 'services-experience-filter';
      foodFilters.innerHTML = `<label class="flex flex-col gap-1 text-[11px] font-bold text-on-surface-variant"><span>${dl(dimension)}</span><select id="${id}" class="min-h-10 px-3 rounded-xl border border-black/10 bg-surface text-xs font-bold text-primary">${options.map(value => `<option value="${value}"${value === selected ? ' selected' : ''}>${value === 'all' ? dl('all') : labelFor(dimension, value)}</option>`).join('')}</select></label>`;
      document.getElementById(id)?.addEventListener('change', event => {
        if (category === 'stay') stayFilter = event.target.value;
        else experienceFilter = event.target.value;
        window.renderServicesPage();
      });
      return;
    }
    if (category !== 'food') {
      foodFilters.innerHTML = '';
      return;
    }

    foodFilters.classList.remove('hidden');
    const fields = [
      ['type', 'serviceType'],
      ['format', 'serviceFormats'],
      ['specialty', 'serviceSpecialties'],
      ['occasion', 'serviceOccasions']
    ];
    const foodTypeShortcuts = [
      ['all', {pt:'Todos',en:'All',fr:'Tous',es:'Todos',he:'הכול'}],
      ['restaurant', {pt:'Restaurantes',en:'Restaurants',fr:'Restaurants',es:'Restaurantes',he:'מסעדות'}],
      ['bar', {pt:'Bares',en:'Bars',fr:'Bars',es:'Bares',he:'ברים'}],
      ['kiosk', {pt:'Quiosques',en:'Beach kiosks',fr:'Kiosques de plage',es:'Quioscos',he:'קיוסקים בחוף'}],
      ['cafe', {pt:'Cafeterias',en:'Cafés',fr:'Cafés',es:'Cafeterías',he:'בתי קפה'}]
    ];
    const shortcutsLabel = {pt:'Filtrar por tipo',en:'Filter by type',fr:'Filtrer par type',es:'Filtrar por tipo',he:'סינון לפי סוג'}[currentLang] || 'Filtrar por tipo';
    const typeButtons = `<div role="group" aria-label="${shortcutsLabel}" class="col-span-full flex flex-wrap items-center gap-2">${foodTypeShortcuts.map(([id, names]) => {
      const active = foodFilterState.type === id;
      const buttonStyle = active ? 'bg-primary text-white border-primary' : 'bg-white text-primary border-black/10 hover:border-primary/50';
      return `<button type="button" data-service-food-shortcut="${id}" aria-pressed="${active}" class="min-h-10 px-3 rounded-xl border text-xs font-bold ${buttonStyle}">${names[currentLang] || names.pt}</button>`;
    }).join('')}</div>`;
    foodFilters.innerHTML = typeButtons + fields.map(([dimension, field]) => {
      const values = [...new Set(servicesData.filter(s => s.category === 'food').flatMap(s => s[field] || []))];
      const options = ['all', ...values].map(id => {
        const selected = id === foodFilterState[dimension] ? ' selected' : '';
        const text = id === 'all' ? serviceTaxonomy.labels.all[currentLang] : labelFor(dimension, id);
        return `<option value="${id}"${selected}>${text}</option>`;
      }).join('');
      return `<label class="flex flex-col gap-1 text-[11px] font-bold text-on-surface-variant"><span>${serviceTaxonomy.labels[dimension][currentLang]}</span><select data-service-food-filter="${dimension}" class="min-h-10 px-3 rounded-xl border border-black/10 bg-surface text-xs font-bold text-primary">${options}</select></label>`;
    }).join('');
    foodFilters.querySelectorAll('[data-service-food-shortcut]').forEach(button => {
      button.addEventListener('click', () => {
        foodFilterState.type = button.dataset.serviceFoodShortcut;
        window.renderServicesPage();
      });
    });
    foodFilters.querySelectorAll('[data-service-food-filter]').forEach(select => {
      select.addEventListener('change', () => {
        foodFilterState[select.dataset.serviceFoodFilter] = select.value;
        window.renderServicesPage();
      });
    });
  };

  const matchesFoodFilters = service => {
    if (service.category !== 'food') return true;
    return (
      (foodFilterState.type === 'all' || (service.serviceType || []).includes(foodFilterState.type)) &&
      (foodFilterState.format === 'all' || (service.serviceFormats || []).includes(foodFilterState.format)) &&
      (foodFilterState.specialty === 'all' || (service.serviceSpecialties || []).includes(foodFilterState.specialty)) &&
      (foodFilterState.occasion === 'all' || (service.serviceOccasions || []).includes(foodFilterState.occasion))
    );
  };

  const distanceLabels = {
    label: { pt: 'Distância:', en: 'Distance:', fr: 'Distance :', es: 'Distancia:', he: 'מרחק:' },
    all: { pt: 'Todos', en: 'All', fr: 'Tous', es: 'Todos', he: 'הכול' },
    upTo: { pt: 'Até', en: 'Up to', fr: 'Jusqu’à', es: 'Hasta', he: 'עד' }
  };
  const renderDistanceLabels = () => {
    const label = document.getElementById('services-distance-label');
    if (label) label.textContent = distanceLabels.label[currentLang] || distanceLabels.label.pt;
    const select = document.getElementById('services-distance');
    if (!select) return;
    [...select.options].forEach(option => {
      option.textContent = option.value === 'all'
        ? (distanceLabels.all[currentLang] || distanceLabels.all.pt)
        : `${distanceLabels.upTo[currentLang] || distanceLabels.upTo.pt} ${option.value} km`;
    });
  };

  const nearbyLabels = {
    idle: { pt: 'Perto de mim', en: 'Near me', fr: 'Près de moi', es: 'Cerca de mí', he: 'קרוב אליי' },
    active: { pt: 'Usando minha localização', en: 'Using my location', fr: 'Position utilisée', es: 'Usando mi ubicación', he: 'משתמש במיקום שלי' }
  };
  const updateNearbyButton = () => {
    const button = document.getElementById('services-nearby');
    if (!button) return;
    const span = button.querySelector('span:last-child');
    if (span) span.textContent = (directoryLocation ? nearbyLabels.active : nearbyLabels.idle)[currentLang] || (directoryLocation ? nearbyLabels.active : nearbyLabels.idle).pt;
    button.classList.toggle('bg-primary/5', Boolean(directoryLocation));
    button.classList.toggle('border-primary/40', Boolean(directoryLocation));
  };

  const messages = {
    success: {
      pt: 'As distâncias são aproximadas, calculadas pela localização editorial de referência de cada serviço.',
      en: 'Distances are approximate, calculated from each service’s editorial reference location.',
      fr: 'Les distances sont approximatives et calculées à partir du lieu de référence éditorial de chaque service.',
      es: 'Las distancias son aproximadas y se calculan desde la ubicación editorial de referencia de cada servicio.',
      he: 'המרחקים משוערים ומחושבים לפי מיקום הייחוס העריכתי של כל שירות.'
    },
    error: {
      pt: 'Não foi possível acessar sua localização. Verifique a permissão do navegador e tente novamente.',
      en: 'Your location could not be accessed. Check your browser permission and try again.',
      fr: 'Impossible d’accéder à votre position. Vérifiez l’autorisation du navigateur et réessayez.',
      es: 'No fue posible acceder a tu ubicación. Verifica el permiso del navegador e inténtalo de nuevo.',
      he: 'לא ניתן לגשת למיקום שלך. יש לבדוק את הרשאת הדפדפן ולנסות שוב.'
    }
  };

  window.renderServicesPage = function renderServicesPage() {
    const categoryOrder = ['all', 'food', 'tour', 'stay', 'mobility', 'essentials', 'experience', 'diving'];
    const availableCategories = new Set(servicesData.map(service => service.category));
    const categories = ['all', ...categoryOrder.filter(c => c !== 'all' && availableCategories.has(c)), ...[...availableCategories].filter(c => !categoryOrder.includes(c))];
    const categoryLabels = {
      prompt: { pt: 'O que você procura?', en: 'What are you looking for?', fr: 'Que recherchez-vous ?', es: '¿Qué estás buscando?', he: 'מה אתם מחפשים?' },
      refinements: { pt: 'Refine sua busca', en: 'Refine your search', fr: 'Affinez votre recherche', es: 'Refina tu búsqueda', he: 'סינון נוסף' },
      refinementHint: { pt: 'Refine sua busca apenas quando a categoria tiver opções adicionais.', en: 'Refine only when the selected category has additional options.', fr: 'Affinez uniquement lorsque la catégorie propose des options supplémentaires.', es: 'Refina solo cuando la categoría tenga opciones adicionales.', he: 'סננו רק כאשר לקטגוריה יש אפשרויות נוספות.' }
    };
    const categoryLabel = document.getElementById('services-category-label');
    if (categoryLabel) categoryLabel.textContent = categoryLabels.prompt[currentLang] || categoryLabels.prompt.pt;
    const refinementTitle = document.getElementById('services-refinement-title');
    if (refinementTitle) refinementTitle.textContent = categoryLabels.refinements[currentLang] || categoryLabels.refinements.pt;
    const refinementIntro = document.getElementById('services-refinement-intro');
    if (refinementIntro) refinementIntro.textContent = categoryLabels.refinementHint[currentLang] || categoryLabels.refinementHint.pt;

    filters.innerHTML = `
      <select id="services-category-select" aria-labelledby="services-category-label" class="w-full min-h-11 px-3.5 rounded-xl border border-black/10 bg-surface text-sm font-bold text-primary shadow-inner">
        ${categories.map(item => `<option value="${item}"${item === category ? ' selected' : ''}>${getServiceCategoryLabel(item)}</option>`).join('')}
      </select>`;
    document.getElementById('services-category-select')?.addEventListener('change', event => {
      const nextCategory = event.target.value;
      if (nextCategory !== category || nextCategory === 'all') resetCategoryFilters();
      category = nextCategory;
      if (category !== 'essentials') {
        practicalFilter = 'all';
      }
      if (category !== 'mobility') {
        mobilityFilter = 'all';
      }
      if (category !== 'tour') tourFilter = 'all';
      if (category !== 'stay') stayFilter = 'all';
      if (category !== 'experience') experienceFilter = 'all';
      window.renderServicesPage();
    });

    renderFoodFilters();
    document.getElementById('services-tour-note')?.classList.toggle('hidden', category !== 'tour');
    const refinementWrap = document.getElementById('services-refinement-wrap');
    const hasRefinements = ['food', 'tour', 'mobility', 'essentials', 'stay', 'experience'].includes(category);
    refinementWrap?.classList.toggle('hidden', !hasRefinements);
    renderDistanceLabels();
    updateNearbyButton();
    const locationNote = document.getElementById('services-location-note');
    if (locationNoteState && locationNote) {
      locationNote.textContent = messages[locationNoteState][currentLang] || messages[locationNoteState].pt;
      locationNote.classList.remove('hidden');
    }

    const limit = document.getElementById('services-distance')?.value || 'all';
    let rows = servicesData.map(service => {
      const coords = serviceCoords(service);
      return { service, distance: directoryLocation && coords ? distanceKm(directoryLocation, coords) : null };
    });
    if (category !== 'all') rows = rows.filter(row => row.service.category === category);
    rows = rows.filter(row => matchesFoodFilters(row.service));
    if (category === 'stay' && stayFilter !== 'all') rows = rows.filter(row => row.service.stayType === stayFilter);
    if (category === 'experience' && experienceFilter !== 'all') rows = rows.filter(row => row.service.experienceType === experienceFilter);
    if (category === 'mobility' && mobilityFilter !== 'all') {
      if (mobilityFilter === 'taxi') {
        rows = rows.filter(row => (row.service.activities || []).includes('taxi-point') || row.service.practicalType === 'taxi-point');
      } else if (mobilityFilter === 'bus') {
        rows = rows.filter(row => (row.service.activities || []).includes('bus'));
      } else if (mobilityFilter === 'ferry') {
        rows = rows.filter(row => (row.service.activities || []).includes('ferry'));
      } else if (mobilityFilter === 'aquabus') {
        rows = rows.filter(row => (row.service.activities || []).includes('water-transport'));
      } else if (mobilityFilter === 'car-rental') {
        rows = rows.filter(row => (row.service.activities || []).includes('car-rental') || row.service.practicalType === 'car-rental');
      } else if (mobilityFilter === 'bike-rental') {
        rows = rows.filter(row => (row.service.activities || []).includes('bike-rental'));
      } else if (mobilityFilter === 'transfer') {
        rows = rows.filter(row => (row.service.activities || []).some(act => ['transfer', 'airport-transfer', 'private-transfer'].includes(act)) || row.service.practicalType === 'transfer');
      } else if (mobilityFilter === 'app-transport') {
        rows = rows.filter(row => (row.service.activities || []).includes('app-transport') || row.service.practicalType === 'app-transport');
      }
    }
    if (category === 'essentials' && practicalFilter !== 'all') {
      if (practicalFilter === 'health') {
        rows = rows.filter(row => (row.service.activities || []).some(act => ['hospital', 'emergency-care', 'pharmacy', 'public-health'].includes(act)));
      } else if (practicalFilter === 'coworking') {
        rows = rows.filter(row => (row.service.activities || []).includes('coworking'));
      } else if (practicalFilter === 'laundry') {
        rows = rows.filter(row => (row.service.activities || []).includes('laundry'));
      } else if (practicalFilter === 'nautical' || practicalFilter === 'nautical-support' || practicalFilter === 'marina') {
        rows = rows.filter(row => (row.service.activities || []).some(act => ['nautical-support', 'marina'].includes(act)));
      } else if (practicalFilter === 'supermarket' || practicalFilter === 'groceries') {
        rows = rows.filter(row => (row.service.activities || []).some(act => ['groceries', 'supermarket', 'beverages', 'liquor-store', 'convenience'].includes(act)));
      } else if (practicalFilter === 'tourist-info' || practicalFilter === 'tourist-information') {
        rows = rows.filter(row => (row.service.activities || []).some(act => ['tourist-information', 'visitor-support'].includes(act)));
      } else if (practicalFilter === 'equipment' || practicalFilter === 'equipment-rental') {
        rows = rows.filter(row => (row.service.activities || []).includes('equipment-rental'));
      } else {
        rows = rows.filter(row => (row.service.activities || []).includes(practicalFilter));
      }
    }
    if (category === 'tour' && tourFilter !== 'all') {
      rows = rows.filter(row => {
        const activities = row.service.activities || [];
        const modes = row.service.serviceArea?.verifiedModes || [];
        return tourFilter === 'transfer'
          ? activities.includes('private-transfer') || activities.includes('airport-transfer') || modes.includes('transfer')
          : activities.includes(tourFilter);
      });
    }
    if (directoryLocation) {
      if (limit !== 'all') rows = rows.filter(row => row.distance !== null && row.distance <= Number(limit));
      rows.sort((a, b) => (a.distance ?? 999) - (b.distance ?? 999));
    }
    // Recommended entries lead every filtered list; featured is a secondary priority.
    // Stable sorting preserves proximity order (when active) or catalogue order within each tier.
    rows.sort((a, b) =>
      Number(Boolean(b.service.recommended)) - Number(Boolean(a.service.recommended)) ||
      Number(Boolean(b.service.featured)) - Number(Boolean(a.service.featured))
    );

    const status = document.getElementById('services-page-status');
    if (status) {
      const resultLabels = {
        pt: { one: 'serviço', other: 'serviços' },
        en: { one: 'service', other: 'services' },
        fr: { one: 'service', other: 'services' },
        es: { one: 'servicio', other: 'servicios' },
        he: { one: 'שירות', other: 'שירותים' }
      };
      const labels = resultLabels[currentLang] || resultLabels.pt;
      status.textContent = `${rows.length} ${rows.length === 1 ? labels.one : labels.other}`;
    }

    if (!rows.length) {
      const emptyMessages = {
        pt: 'Nenhum serviço encontrado com os filtros selecionados.',
        en: 'No services found with the selected filters.',
        fr: 'Aucun service trouvé avec les filtres sélectionnés.',
        es: 'No se encontraron servicios con los filtros seleccionados.',
        he: 'לא נמצאו שירותים התואמים למסננים שנבחרו.'
      };
      grid.innerHTML = `<div class="md:col-span-2 lg:col-span-3 rounded-2xl border border-black/5 bg-white p-6 text-sm text-on-surface-variant text-center">${emptyMessages[currentLang] || emptyMessages.pt}</div>`;
      return;
    }

    grid.innerHTML = rows.map(({ service, distance }) => {
      const tr = getServiceTranslation(service);
      const feeCopy = service.id === ilhabelaFerryFee.serviceId ? ilhabelaFerryFee.copy[currentLang] : null;
      const equipmentCopy = service.id === ilhabelaBeachEquipmentNotice.serviceId ? ilhabelaBeachEquipmentNotice.copy[currentLang] : null;
      const feeInfo = (feeCopy
        ? `<p data-ferry-fee class="text-xs text-on-surface-variant leading-relaxed"><strong class="text-primary">${feeCopy[0]}:</strong> ${feeCopy[1]} <a class="text-primary underline" href="${ilhabelaFerryFee.url}">${feeCopy[2]}</a></p>`
        : '') + (equipmentCopy ? `<p data-beach-equipment-note class="text-xs text-on-surface-variant leading-relaxed">${equipmentCopy[0]} <a class="text-primary underline" href="${ilhabelaBeachEquipmentNotice.url}">${equipmentCopy[1]}</a></p>` : '');
      const activityLabels = {
        'car-rental': { pt: 'Aluguel de carro', en: 'Car rental', fr: 'Location de voiture', es: 'Alquiler de auto', he: 'השכרת רכב' },
        'motorcycle-rental': { pt: 'Aluguel de motos', en: 'Motorcycle rental', fr: 'Location de motos', es: 'Alquiler de motos', he: 'השכרת אופנועים' },
        'bike-rental': { pt: 'Aluguel de bicicleta', en: 'Bike rental', fr: 'Location de vélo', es: 'Alquiler de bicicleta', he: 'השכרת אופניים' },
        'taxi-point': { pt: 'Ponto de táxi', en: 'Taxi stand', fr: 'Station de taxis', es: 'Parada de taxis', he: 'תחנת מוניות' },
        'public-transport': { pt: 'Transporte público', en: 'Public transport', fr: 'Transport public', es: 'Transporte público', he: 'תחבורה ציבורית' },
        'ferry': { pt: 'Travessia de balsa', en: 'Ferry crossing', fr: 'Traversée en ferry', es: 'Travesía en ferry', he: 'מעבורת' },
        'transfer': { pt: 'Transfer executivo', en: 'Executive transfer', fr: 'Transfert exécutif', es: 'Traslado ejecutivo', he: 'הסעות מנהלים' },
        'app-transport': { pt: 'Transporte por app', en: 'Ride-hailing info', fr: 'Transport par appli', es: 'Transporte por app', he: 'תחבורה באפליקציה' },
        'airport-transfer': { pt: 'Transfer aeroporto', en: 'Airport transfer', fr: 'Transfert aéroport', es: 'Traslado al aeropuerto', he: 'הסעה משדה התעופה' },
        'private-transfer': { pt: 'Transfer privativo', en: 'Private transfer', fr: 'Transfert privé', es: 'Traslado privado', he: 'הסעה פרטית' },
        'nautical-support': { pt: 'Apoio náutico', en: 'Nautical support', fr: 'Services nautiques', es: 'Apoyo náutico', he: 'שירותים ימיים' },
        'marina': { pt: 'Marina', en: 'Marina', fr: 'Marina', es: 'Marina', he: 'מרינה' },
        'coworking': { pt: 'Coworking', en: 'Coworking', fr: 'Coworking', es: 'Coworking', he: 'חלל עבודה משותף' },
        'lodging': { pt: 'Hospedagem', en: 'Accommodation', fr: 'Hébergement', es: 'Alojamiento', he: 'אירוח' },
        'yoga': { pt: 'Yoga', en: 'Yoga', fr: 'Yoga', es: 'Yoga', he: 'יוגה' },
        'guided-hiking': { pt: 'Trilhas guiadas', en: 'Guided hikes', fr: 'Randonnées guidées', es: 'Senderismo guiado', he: 'טיולים רגליים מודרכים' },
        'trekking': { pt: 'Trekking', en: 'Trekking', fr: 'Trekking', es: 'Trekking', he: 'טרקים' },
        'waterfall-tour': { pt: 'Passeios a cachoeiras', en: 'Waterfall tours', fr: 'Excursions aux cascades', es: 'Paseos a cascadas', he: 'סיורי מפלים' },
        'birdwatching': { pt: 'Observação de aves', en: 'Birdwatching', fr: 'Observation des oiseaux', es: 'Observación de aves', he: 'צפרות' },
        'boat-tour': { pt: 'Passeios de barco', en: 'Boat tours', fr: 'Excursions en bateau', es: 'Paseos en barco', he: 'סיורי סירה' },
        '4x4-tour': { pt: 'Passeios 4x4', en: '4x4 tours', fr: 'Excursions 4x4', es: 'Paseos 4x4', he: 'סיורי 4x4' },
        'whale-watching': { pt: 'Observação de baleias', en: 'Whale watching', fr: 'Observation des baleines', es: 'Avistamiento de ballenas', he: 'צפייה בלווייתנים' },
        'caicara-canoe': { pt: 'Canoa caiçara', en: 'Caiçara canoe', fr: 'Canoë caiçara', es: 'Canoa caiçara', he: 'קאנו קאיסרה' },
        'introductory-dive': { pt: 'Batismo de mergulho', en: 'Introductory dive', fr: 'Baptême de plongée', es: 'Bautismo de buceo', he: 'צלילת היכרות' },
        'diving': { pt: 'Mergulho', en: 'Diving', fr: 'Plongée', es: 'Buceo', he: 'צלילה' },
        'diving-course': { pt: 'Curso de mergulho', en: 'Diving course', fr: 'Cours de plongée', es: 'Curso de buceo', he: 'קורס צלילה' },
        'equipment-rental': { pt: 'Aluguel de equipamentos', en: 'Equipment rental', fr: 'Location de matériel', es: 'Alquiler de equipos', he: 'השכרת ציוד' },
        'food': { pt: 'Comida', en: 'Food', fr: 'Cuisine', es: 'Comida', he: 'אוכל' },
        'drinks': { pt: 'Bebidas', en: 'Drinks', fr: 'Boissons', es: 'Bebidas', he: 'משקאות' },
        'snorkeling': { pt: 'Snorkeling', en: 'Snorkeling', fr: 'Snorkeling', es: 'Snorkel', he: 'שנורקלינג' }
      };
      const details = (tr.features || tr.tags || []).length
        ? (tr.features || tr.tags || [])
        : (service.activities || []).map(activity => activityLabels[activity]?.[currentLang]).filter(Boolean);
      const fallbackIcon = service.category === 'food' ? 'restaurant' : (service.category === 'mobility' ? 'directions_car' : 'storefront');
      const image = service.image ? `<img src="/${service.image.replace(/^\//, '')}" alt="${service.name}" class="w-full h-full object-cover" loading="lazy" decoding="async">` : `<div class="w-full h-full flex items-center justify-center bg-surface-container/70"><span class="material-symbols-outlined text-primary/35 text-5xl">${fallbackIcon}</span></div>`;
      // Stable action hierarchy: website, social media, messaging, phone, directions.
      const actionBase = 'h-11 min-w-0 px-2 rounded-xl border border-black/10 text-primary text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 overflow-hidden';
      const actionIcon = symbol => `<span aria-hidden="true" class="material-symbols-outlined text-[16px] shrink-0">${symbol}</span>`;
      const actionText = label => `<span class="truncate">${label}</span>`;
      const website = service.url ? `<a href="${service.url}" target="_blank" rel="noopener noreferrer" class="${actionBase}">${actionIcon('language')}${actionText(t('localWebsite'))}</a>` : '';
      const instagramUrl = service.instagram ? `https://www.instagram.com/${service.instagram.replace(/^@/, '')}/` : '';
      const instagram = instagramUrl ? `<a href="${instagramUrl}" target="_blank" rel="noopener noreferrer" class="${actionBase}">${actionIcon('photo_camera')}${actionText('Instagram')}</a>` : '';
      const facebookUrl = typeof service.facebook === 'string' && /^https:\/\//.test(service.facebook) ? service.facebook : '';
      const facebook = facebookUrl ? `<a href="${facebookUrl}" target="_blank" rel="noopener noreferrer" class="${actionBase}">${actionIcon('public')}${actionText('Facebook')}</a>` : '';
      const whatsapp = service.whatsapp ? `<a href="https://wa.me/55${service.whatsapp}?text=${encodeURIComponent(t('localWhatsappMessage'))}" target="_blank" rel="noopener noreferrer" class="${actionBase} bg-[#25D366] text-white border-transparent">${actionIcon('chat')}${actionText('WhatsApp')}</a>` : '';
      const phone = service.phone ? `<a href="tel:+55${service.phone}" dir="ltr" class="${actionBase}" title="${service.phoneDisplay || service.phone}">${actionIcon('call')}<span class="truncate" dir="ltr"><bdi>${service.phoneDisplay || service.phone}</bdi></span></a>` : '';
      const appIos = service.appIos ? `<a href="${service.appIos}" target="_blank" rel="noopener noreferrer" class="${actionBase}" title="Fast Go Drive Passageiro — iPhone">${actionIcon('phone_iphone')}${actionText('iPhone')}</a>` : '';
      const appAndroid = service.appAndroid ? `<a href="${service.appAndroid}" target="_blank" rel="noopener noreferrer" class="${actionBase}" title="Fast Go Drive Passageiro — Android">${actionIcon('phone_android')}${actionText('Android')}</a>` : '';
      const hasPhysicalLocation = service.hasPhysicalLocation !== false && !['fast-go-drive', 'transporte-por-aplicativo-info', 'transfer-executivo-gru-ilhabela', 'onibus-municipal-expresso-fenix', 'aquabus-ilhabela', 'ponto-de-taxi-balsa', 'ponto-de-taxi-vila'].includes(service.id);
      const maps = hasPhysicalLocation ? `<a href="${mapUrl(service)}" target="_blank" rel="noopener noreferrer" class="${actionBase}">${actionIcon('map')}${actionText('Google Maps')}</a>` : '';
      const serviceActions = service.id === 'fast-go-drive'
        ? `${website}${whatsapp}${appIos}${appAndroid}`
        : `${website}${instagram}${facebook}${whatsapp}${phone}${appIos}${appAndroid}${maps}`;
      const recommendedLabel = { pt:'Recomendado', en:'Recommended', fr:'Recommandé', es:'Recomendado', he:'מומלץ' }[currentLang] || 'Recomendado';
      const recommendedBadge = service.recommended ? `<span class="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-white/95 border border-secondary/30 text-[10px] font-extrabold text-secondary">${recommendedLabel}</span>` : '';
      const featured = service.presentation === 'featured';
      const imageHeight = featured ? 'h-56' : 'h-28';
      const cardTitle = featured ? 'text-xl' : 'text-base';
      return `<article class="glass-card rounded-2xl overflow-hidden border border-black/5 shadow-sm flex flex-col ${featured ? 'md:col-span-2' : ''}"><div class="${imageHeight} relative overflow-hidden bg-surface-container">${image}<span class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/90 text-[10px] font-extrabold text-primary uppercase">${tr.type || getServiceCategoryLabel(service.category)}</span>${recommendedBadge}</div><div class="${featured ? 'p-5' : 'p-4'} flex flex-col flex-1 gap-2.5"><div><h2 class="${cardTitle} font-bold text-primary font-heading">${service.name}</h2>${distance !== null ? `<p class="text-xs font-bold text-secondary mt-1"><span class="material-symbols-outlined text-[14px] align-middle">near_me</span> ${distance.toFixed(1)} km</p>` : ''}</div><p class="text-xs text-on-surface-variant leading-relaxed">${tr.description}</p>${feeInfo}${details.length ? `<div class="flex flex-wrap gap-1.5">${details.slice(0,4).map(item => `<span class="px-2 py-1 rounded-md bg-surface-container text-[10px] font-semibold text-on-surface-variant">${item}</span>`).join('')}</div>` : ''}<div class="grid grid-cols-2 gap-2 mt-auto pt-1">${serviceActions}</div></div></article>`;
    }).join('');
  };

  document.getElementById('services-nearby')?.addEventListener('click', () => {
    const requestId = ++locationRequestId;
    const note = document.getElementById('services-location-note');
    const showLocationError = () => {
      if (requestId !== locationRequestId) return;
      directoryLocation = null;
      locationNoteState = 'error';
      const distanceSelect = document.getElementById('services-distance');
      if (distanceSelect) distanceSelect.value = 'all';
      document.getElementById('services-distance-wrap')?.classList.add('hidden');
      document.getElementById('services-distance-wrap')?.classList.remove('flex');
      if (note) {
        note.textContent = messages.error[currentLang] || messages.error.pt;
        note.classList.remove('hidden');
      }
      window.renderServicesPage();
    };
    if (!navigator.geolocation) {
      showLocationError();
      return;
    }
    navigator.geolocation.getCurrentPosition(position => {
      if (requestId !== locationRequestId) return;
      const nextLocation = [position.coords.latitude, position.coords.longitude];
      if (!validCoords(nextLocation)) {
        showLocationError();
        return;
      }
      directoryLocation = nextLocation;
      locationNoteState = 'success';
      document.getElementById('services-distance-wrap')?.classList.remove('hidden');
      document.getElementById('services-distance-wrap')?.classList.add('flex');
      if (note) {
        note.textContent = messages.success[currentLang] || messages.success.pt;
        note.classList.remove('hidden');
      }
      window.renderServicesPage();
    }, showLocationError);
  });
  document.getElementById('services-distance')?.addEventListener('change', () => window.renderServicesPage());
  window.renderServicesPage();
})();
