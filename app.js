// Ilhabela Interactive Guide - Main Application Logic
let map = null;
let mapLayers = {};
let currentMapLayerKey = 'satellite';
let mapMarkers = [];
let mapMarkerCluster = null;
const mobileMapQuery = window.matchMedia('(max-width: 767px)');
let currentLang = readStorage('ilhabela_lang', null);
let currentCategory = 'all';
let activeAttributes = new Set();
let searchQuery = '';
let quickCardSpotId = null;
let selectedSpotId = null;
let userLocationMarker = null;
let userLocationControl = null;
let lastUserLocation = null;

// Attraction photos are reconciled by attraction-photos.js, loaded before this script.

// Initialize on DOM Loaded
document.addEventListener('DOMContentLoaded', () => {
  initI18n();
  if (document.getElementById('map')) initMap();
  renderCategoryCounts();
  renderSpotsGrid();
  renderGuides();
  renderServicesDirectory();
  populateBookingGuides();
  initFilterCarousel();

  const initialParams = new URLSearchParams(window.location.search);
  const initialSpotId = initialParams.get('spot');
  if (initialSpotId && touristSpots.some(spot => spot.id === initialSpotId)) {
    openSpotModal(initialSpotId, { updateUrl: false });
  }
  document.querySelector('header a[href$="?view=trip"]')?.addEventListener('click', event => {
    event.preventDefault();
    openPlannerSummary();
  });

  // Set default booking date to tomorrow
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dateInput = document.getElementById('booking-date');
  if (dateInput) {
    dateInput.value = tomorrow.toISOString().split('T')[0];
    dateInput.min = new Date().toISOString().split('T')[0];
  }
});

// --- I18N SYSTEM ---
const supportedLanguages = ['pt', 'en', 'fr', 'es', 'he'];

// Respect a saved choice. On the first visit, use the first supported browser language.
// Unrecognized browser languages fall back to English for international visitors.
function detectInitialLanguage() {
  const pathMatch = typeof window !== 'undefined' && window.location?.pathname?.match(/^\/(en|es|fr|he)\b/);
  if (pathMatch && supportedLanguages.includes(pathMatch[1])) return pathMatch[1];
  if (supportedLanguages.includes(currentLang)) return currentLang;
  let browserLanguages = [];
  try {
    browserLanguages = navigator.languages?.length ? navigator.languages : [navigator.language];
  } catch { /* Some browsers may restrict language information. */ }
  for (const language of browserLanguages) {
    const base = typeof language === 'string' ? language.toLowerCase().split(/[-_]/)[0] : '';
    if (supportedLanguages.includes(base)) return base;
  }
  return 'en';
}
currentLang = detectInitialLanguage();

function readStorage(key, fallback) {
  try { return localStorage.getItem(key) || fallback; } catch { return fallback; }
}
function writeStorage(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Browsing still works when storage is disabled. */ }
}
// Missing content is an explicit error, never a silent language substitution.
function resolveTranslation(catalog, language, context) {
  const value = catalog?.[language];
  if (value === undefined || value === null || value === '') throw new Error(`Missing translation: ${context}.${language}`);
  return value;
}
function t(key) { return resolveTranslation(translations[currentLang], key, `ui.${currentLang}`); }
function getSpotTranslation(spot) { return resolveTranslation(spot.translations, currentLang, spot.id); }
function getGuideTranslation(guide) { return resolveTranslation(guide.translations, currentLang, guide.id); }
function getServiceTranslation(service) {
  return resolveTranslation(service.translations, currentLang, service.id);
}
function closeLanguageMenu(restoreFocus = false) {
  const menu = document.getElementById('language-menu');
  const button = document.getElementById('lang-btn');
  if (menu) menu.hidden = true;
  button?.setAttribute('aria-expanded', 'false');
  if (restoreFocus) button?.focus();
}
function initI18n() {
  const selector = document.getElementById('language-selector');
  const button = document.getElementById('lang-btn');
  const menu = document.getElementById('language-menu');
  button?.addEventListener('click', () => {
    menu.hidden = !menu.hidden;
    button.setAttribute('aria-expanded', String(!menu.hidden));
  });
  document.addEventListener('click', event => {
    if (!selector?.contains(event.target)) closeLanguageMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      if (menu && !menu.hidden) { closeLanguageMenu(true); return; }
      closeBookingModal(); closeSpotModal(); hideMapQuickCard();
    }
  });
  selector?.addEventListener('focusout', event => {
    if (!selector.contains(event.relatedTarget)) closeLanguageMenu();
  });
  setLanguage(currentLang, false);
}
function rerenderServicesPage() {
  const root = document.getElementById('services-page-grid');
  if (!root || typeof window.renderServicesPage !== 'function') return;
  window.renderServicesPage();
}

function setLanguage(lang, rerender = true) {
  currentLang = supportedLanguages.includes(lang) ? lang : 'pt';
  writeStorage('ilhabela_lang', currentLang);
  document.documentElement.lang = currentLang;
  document.documentElement.dir = currentLang === 'he' ? 'rtl' : 'ltr';
  const currentLangLabel = document.getElementById('current-lang-label');
  if (currentLangLabel) currentLangLabel.textContent = currentLang.toUpperCase();
  document.querySelectorAll('[data-language-select]').forEach(el => { el.value = currentLang; });
  const menu = document.getElementById('language-menu');
  const restoreFocus = menu && !menu.hidden;
  closeLanguageMenu(restoreFocus);
  translateMapControls();
  updateUserLocationControl();
  if (userLocationMarker && lastUserLocation) {
    userLocationMarker.setPopupContent(t('youAreHere'));
    userLocationMarker.getElement()?.setAttribute('aria-label', t('youAreHere'));
  }
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  for (const attr of ['placeholder', 'aria-label', 'title', 'alt']) {
    document.querySelectorAll(`[data-i18n-${attr}]`).forEach(el => {
      el.setAttribute(attr, t(el.getAttribute(`data-i18n-${attr}`)));
    });
  }
  window.dispatchEvent(new Event('guide-language-change'));
  if (typeof updatePlannerHeading === 'function') updatePlannerHeading();
  if (rerender && typeof currentPlannerView !== 'undefined' && document.body.classList.contains('planner-open')) {
    if (currentPlannerView === 'summary') renderSummary();
    else { renderPlannerFilters(); renderDeckCard(); }
  }
  document.querySelectorAll('[data-spot-id]').forEach(el => {
    el.textContent = getSpotTranslation(touristSpots.find(s => s.id === el.dataset.spotId)).title;
  });
  if (rerender) {
    renderSpotsGrid(); renderGuides(); renderServicesDirectory(); rerenderServicesPage(); updateMapMarkers(); populateBookingGuides(); updateBookingEstimate();
    window.dispatchEvent(new Event('resize'));
    if (quickCardSpotId && !document.getElementById('map-quick-card')?.classList.contains('hidden')) {
      showMapQuickCard(touristSpots.find(s => s.id === quickCardSpotId));
    }
    if (selectedSpotId) {
      const index = currentModalImageIndex;
      const sheet = document.querySelector('#spot-modal .modal-sheet');
      const scroll = sheet.scrollTop;
      openSpotModal(selectedSpotId); setModalImage(index); sheet.scrollTop = scroll;
    }
  }
}

// --- LEAFLET MAP INITIALIZATION ---
function initMap() {
  const ilhabelaCenter = [-23.824, -45.365];
  const archipelagoBounds = L.latLngBounds(
    [-24.02, -45.50],
    [-23.65, -45.18]
  );
  
  map = L.map('map', {
    center: ilhabelaCenter,
    zoom: 11,
    minZoom: 10,
    maxZoom: 18,
    zoomControl: false,
    maxBounds: archipelagoBounds,
    maxBoundsViscosity: 1.0,
    worldCopyJump: false
  });

  // A map preview is transient: map gestures, background clicks and leaving
  // the map dismiss it so it never lingers over the user's next action.
  map.on('click movestart zoomstart', hideMapQuickCard);
  document.querySelector('.map-frame')?.addEventListener('pointerleave', hideMapQuickCard);

  // Custom Zoom Control (bottom-right)
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  initMobileMapLayerToggle();
  initUserLocationControl();
  translateMapControls();
  L.control.scale({ position: 'bottomleft', imperial: false, maxWidth: 120 }).addTo(map);

  // Map Tile Layers (100% Free & Sem necessidade de API Key)
  mapLayers.voyager = L.tileLayer('https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, Tiles style by <a href="https://www.hotosm.org/">Humanitarian OpenStreetMap Team</a>',
    maxZoom: 19,
    noWrap: true,
    bounds: archipelagoBounds
  });

  mapLayers.satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    attribution: '&copy; Esri & Earthstar Geographics',
    maxZoom: 19,
    noWrap: true,
    bounds: archipelagoBounds
  });

  mapLayers.topo = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', {
    attribution: '&copy; Esri, USGS, NOAA, OpenStreetMap contributors',
    maxZoom: 18,
    noWrap: true,
    bounds: archipelagoBounds
  });

  // Keep the initial and reset view focused on the municipality's archipelago.
  map.fitBounds([[-23.98, -45.46], [-23.69, -45.23]], { padding: [18, 18] });
  // Attach tiles only after the final initial viewport, avoiding discarded initial requests.
  mapLayers.satellite.addTo(map);

  // Invalidate size on container resize (fixes mobile orientation change / layout shifts)
  if (window.ResizeObserver) {
    const mapEl = document.getElementById('map');
    if (mapEl) {
      new ResizeObserver(() => {
        map.invalidateSize({ animate: false });
      }).observe(mapEl.parentElement || mapEl);
    }
  }

  // Resize across the mobile breakpoint without changing filters or selection.
  mobileMapQuery.addEventListener('change', updateMapMarkers);

  // Render Markers
  updateMapMarkers();
}

function initUserLocationControl() {
  const LocationControl = L.Control.extend({
    options: { position: 'bottomright' },
    onAdd() {
      const container = L.DomUtil.create('div', 'leaflet-bar');
      const button = L.DomUtil.create('button', '', container);
      button.type = 'button';
      button.id = 'map-user-location-btn';
      button.style.width = '34px';
      button.style.height = '34px';
      button.style.display = 'flex';
      button.style.alignItems = 'center';
      button.style.justifyContent = 'center';
      button.style.background = '#fff';
      button.style.border = '0';
      button.style.cursor = 'pointer';
      button.innerHTML = '<span class="material-symbols-outlined" style="font-size:20px">my_location</span>';
      L.DomEvent.disableClickPropagation(container);
      L.DomEvent.on(button, 'click', locateUserOnMap);
      return container;
    }
  });
  userLocationControl = new LocationControl();
  userLocationControl.addTo(map);
  updateUserLocationControl();
}

function updateUserLocationControl(state = 'idle') {
  const button = document.getElementById('map-user-location-btn');
  if (!button) return;
  const locating = state === 'loading';
  button.disabled = locating;
  button.setAttribute('aria-label', t(locating ? 'locatingUser' : 'locateMe'));
  button.title = t(locating ? 'locatingUser' : 'locateMe');
  const icon = button.querySelector('.material-symbols-outlined');
  if (icon) icon.textContent = locating ? 'progress_activity' : 'my_location';
}

function locateUserOnMap() {
  if (!map || !navigator.geolocation) {
    updateUserLocationControl();
    window.alert(t('locationUnavailable'));
    return;
  }
  updateUserLocationControl('loading');
  navigator.geolocation.getCurrentPosition(
    position => {
      const latlng = [position.coords.latitude, position.coords.longitude];
      lastUserLocation = latlng;
      if (userLocationMarker) {
        userLocationMarker.setLatLng(latlng);
      } else {
        userLocationMarker = L.circleMarker(latlng, {
          radius: 9,
          color: '#ffffff',
          weight: 3,
          fillColor: '#2563eb',
          fillOpacity: 1
        }).addTo(map);
        userLocationMarker.bindPopup('');
      }
      userLocationMarker.setPopupContent(t('youAreHere'));
      userLocationMarker.getElement()?.setAttribute('aria-label', t('youAreHere'));
      map.flyTo(latlng, Math.max(map.getZoom(), 15), { duration: 0.8 });
      updateUserLocationControl();
    },
    error => {
      updateUserLocationControl();
      window.alert(t(error.code === 1 ? 'locationDenied' : 'locationUnavailable'));
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
  );
}

function resetMapView() {
  if (!map) return;
  map.closePopup();
  hideMapQuickCard();
  map.fitBounds([[-23.98, -45.46], [-23.69, -45.23]], { padding: [18, 18], animate: true });
}

function switchMapLayer(layerKey) {
  Object.values(mapLayers).forEach(layer => map.removeLayer(layer));
  if (mapLayers[layerKey]) {
    mapLayers[layerKey].addTo(map);
    currentMapLayerKey = layerKey;
  }

  ['voyager', 'satellite', 'topo'].forEach(key => {
    const btn = document.getElementById(`layer-${key}`);
    if (btn) btn.classList.toggle('active', key === currentMapLayerKey);
  });
  updateMobileMapLayerToggle();
}

function initMobileMapLayerToggle() {
  if (!map || typeof L === 'undefined') return;
  const LayerToggleControl = L.Control.extend({
    options: { position: 'bottomright' },
    onAdd() {
      const container = L.DomUtil.create('div', 'leaflet-bar mobile-map-layer-control');
      const button = L.DomUtil.create('button', 'mobile-map-layer-toggle', container);
      button.type = 'button';
      button.id = 'mobile-map-layer-toggle';
      button.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">layers</span>';
      L.DomEvent.disableClickPropagation(container);
      L.DomEvent.disableScrollPropagation(container);
      L.DomEvent.on(button, 'click', () => {
        switchMapLayer(currentMapLayerKey === 'satellite' ? 'voyager' : 'satellite');
      });
      return container;
    }
  });
  new LayerToggleControl().addTo(map);
  updateMobileMapLayerToggle();
}

function updateMobileMapLayerToggle() {
  const button = document.getElementById('mobile-map-layer-toggle');
  if (!button) return;
  const nextIsSatellite = currentMapLayerKey !== 'satellite';
  const label = nextIsSatellite ? 'Alternar para satélite' : 'Alternar para mapa';
  button.setAttribute('aria-label', label);
  button.title = label;
}

function getCategoryIcon(cat) {
  switch (cat) {
    case 'praias': return 'beach_access';
    case 'cachoeiras': return 'water_drop';
    case 'trilhas': return 'hiking';
    case 'picos': return 'terrain';
    case 'baleias': return 'water_lux';
    case 'mergulho': return 'scuba_diving';
    case 'cultura': return 'museum';
    case 'mirantes': return 'visibility';
    default: return 'place';
  }
}

function getCategoryLabel(cat) {
  const keys = {
    praias: 'filterBeaches', cachoeiras: 'filterWaterfalls', trilhas: 'filterTrails',
    picos: 'filterPeaks', baleias: 'filterWhales', mergulho: 'filterDiving',
    cultura: 'filterCulture', mirantes: 'filterLookouts'
  };
  return t(keys[cat] || cat);
}

function getRatingLabel(spot, withReviews = false) {
  if (typeof spot.rating !== 'number') return t('newInGuide');
  return `★ ${spot.rating}${withReviews ? ` (${spot.reviews})` : ''}`;
}

function updateMapMarkers() {
  if (!map) return;

  // Desktop keeps individual markers. On mobile, every filtered attraction
  // belongs to the cluster layer and reappears as the user zooms or spiderfies.
  if (mapMarkerCluster) {
    mapMarkerCluster.clearLayers();
    map.removeLayer(mapMarkerCluster);
    mapMarkerCluster = null;
  }
  mapMarkers.forEach(m => map.removeLayer(m));
  mapMarkers = [];
  const mobile = mobileMapQuery.matches;
  if (mobile && typeof L.markerClusterGroup === 'function') {
    mapMarkerCluster = L.markerClusterGroup({
      maxClusterRadius: 28,
      showCoverageOnHover: false,
      zoomToBoundsOnClick: true,
      spiderfyOnMaxZoom: true,
      spiderfyDistanceMultiplier: 1.35,
      removeOutsideVisibleBounds: false,
      iconCreateFunction: cluster => {
        const categories = [...new Set(cluster.getAllChildMarkers().map(marker => marker.options.spotCategory))];
        const count = cluster.getChildCount();
        const label = t('mapClusterLabel').replace('{n}', count);
        const categoryNames = categories.map(getCategoryLabel).join(' · ');
        return L.divIcon({
          className: 'map-category-cluster',
          html: `<div class="map-cluster-content" role="img" aria-label="${label} ${categoryNames}" title="${categoryNames}"><strong>${count}</strong><div class="map-cluster-categories">${categories.slice(0, 2).map(category => `<span class="pin-${category} material-symbols-outlined" title="${getCategoryLabel(category)}">${getCategoryIcon(category)}</span>`).join('')}</div></div>`,
          iconSize: [48, 44],
          iconAnchor: [24, 22]
        });
      }
    }).addTo(map);
  }

  const filtered = getFilteredSpots();

  filtered.forEach(spot => {
    const tr = getSpotTranslation(spot);
    const catIcon = getCategoryIcon(spot.category);

    const customIcon = L.divIcon({
      className: 'custom-pin-container main-map-pin',
      html: `
        <div class="custom-pin" id="pin-${spot.id}">
          <div class="pin-pulse pin-${spot.category}"></div>
          <div class="pin-icon-wrap pin-${spot.category}">
            <span class="material-symbols-outlined text-[16px]">${catIcon}</span>
          </div>
        </div>
      `,
      iconSize: mobile ? [27, 27] : [30, 30],
      iconAnchor: mobile ? [13.5, 13.5] : [15, 15]
    });

    const marker = L.marker(spot.coords, {
      icon: customIcon,
      spotCategory: spot.category,
      keyboard: true,
      title: tr.title || '',
      alt: `${tr.title} — ${t('spotDetails')}`
    });
    marker.addTo(mapMarkerCluster || map);
    marker.getElement()?.setAttribute('aria-label', `${tr.title} — ${t('spotDetails')}`);

    // Hover Tooltip
    marker.bindTooltip(`
      <div class="text-xs font-semibold">
        <strong class="text-primary block text-sm font-heading">${tr.title || ''}</strong>
        <span class="text-on-surface-variant">${tr.subtitle || ''}</span>
      </div>
    `, {
      className: 'leaflet-tooltip-custom',
      direction: 'auto',
      offset: [0, -17]
    });

    // Hover previews are for mouse/trackpad only; touch selection goes straight
    // to the full detail modal instead of leaving a floating card behind.
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      marker.on('mouseover', () => showMapQuickCard(spot));
    }

    // Click to Open Modal
    marker.on('click', () => {
      hideMapQuickCard();
      map.flyTo(spot.coords, 14, { duration: 1.2 });
      openSpotModal(spot.id);
    });

    mapMarkers.push(marker);
  });
}

function showMapQuickCard(spot) {
  if (!spot) return;
  quickCardSpotId = spot.id;
  const card = document.getElementById('map-quick-card');
  if (!card) return;

  const tr = getSpotTranslation(spot);
  const diffLabel = t(`difficulty${spot.specs.difficulty.charAt(0).toUpperCase() + spot.specs.difficulty.slice(1)}`);
  
  card.innerHTML = `
    <div class="flex gap-3 items-center">
      <img src="${spot.image}"${responsiveImageAttrs(spot.image, '80px')}${spot.id === 'pico-de-sao-sebastiao' ? ' style="object-position:center bottom"' : ''} alt="${spot.id === 'pico-de-sao-sebastiao' ? spot.photoCaption[currentLang] : tr.title}" class="w-20 h-20 rounded-xl object-cover shadow-sm flex-shrink-0" />
      <div class="flex-1 min-w-0 space-y-1">
        <div class="flex items-center gap-1.5">
          <span class="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${getDifficultyBadgeClass(spot.specs.difficulty)}">
            ${diffLabel}
          </span>
          <span class="text-[11px] font-bold text-amber-600 flex items-center gap-0.5">
            ${getRatingLabel(spot)}
          </span>
        </div>
        <h4 class="text-sm font-bold text-primary leading-tight font-heading">${tr.title}</h4>
        <p class="text-xs text-on-surface-variant line-clamp-2">${tr.subtitle}</p>${responsiveImageAttrs.attribution(spot, currentLang)}
        <button onclick="openSpotModal('${spot.id}')" class="map-quick-card-action text-xs font-bold text-primary hover:underline flex items-center gap-1 pt-0.5">
          <span>${t('spotDetails')}</span>
          <span class="material-symbols-outlined text-[14px]">arrow_forward</span>
        </button>
      </div>
    </div>
    <button type="button" onclick="hideMapQuickCard()" aria-label="${t('closeModal')}" class="map-quick-card-action absolute top-2 right-2 w-8 h-8 rounded-full bg-white/90 text-primary shadow flex items-center justify-center">
      <span class="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
    </button>
  `;
  card.setAttribute('aria-hidden', 'false');
  card.classList.remove('hidden');
}

function hideMapQuickCard() {
  quickCardSpotId = null;
  const card = document.getElementById('map-quick-card');
  if (!card) return;
  card.classList.add('hidden');
  card.setAttribute('aria-hidden', 'true');
  card.replaceChildren();
}

function initFilterCarousel() {
  const track = document.getElementById('category-filter-list');
  if (!track) return;
  const left = document.querySelector('[data-filter-scroll="left"]');
  const right = document.querySelector('[data-filter-scroll="right"]');
  const update = () => {
    const max = Math.max(0, track.scrollWidth - track.clientWidth);
    const position = Math.abs(track.scrollLeft);
    if (left) left.disabled = position <= 4;
    if (right) right.disabled = position >= max - 4;
  };
  const scroll = direction => track.scrollBy({ left: direction * (currentLang === 'he' ? -1 : 1) * Math.max(220, track.clientWidth * .72), behavior: 'smooth' });
  left?.addEventListener('click', () => scroll(-1));
  right?.addEventListener('click', () => scroll(1));
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  requestAnimationFrame(update);
}

// --- FILTERING LOGIC ---
function normalizeSearchText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function getFilteredSpots() {
  return touristSpots.filter(spot => {
    // Category filter
    if (currentCategory !== 'all' && spot.category !== currentCategory) {
      return false;
    }

    // Attribute filters
    for (let attr of activeAttributes) {
      if (!spot.attributes[attr]) return false;
    }

    // Search query filter
    if (searchQuery.trim()) {
      const q = normalizeSearchText(searchQuery);
      const tr = getSpotTranslation(spot);
      const matchTitle = normalizeSearchText(tr.title).includes(q);
      const matchSub = normalizeSearchText(tr.subtitle).includes(q);
      const matchDesc = normalizeSearchText(tr.description).includes(q);
      const matchTags = [...(tr.highlights || []), ...(spot.tags || [])].some(tag => normalizeSearchText(tag).includes(q));
      if (!matchTitle && !matchSub && !matchDesc && !matchTags) {
        return false;
      }
    }

    return true;
  });
}

function filterCategory(cat) {
  currentCategory = cat;
  document.querySelectorAll('.cat-pill').forEach(btn => {
    const isCat = btn.getAttribute('data-cat') === cat;
    btn.classList.toggle('active', isCat);
    btn.setAttribute('aria-pressed', String(isCat));
    if (isCat && window.matchMedia('(max-width: 767px)').matches) {
      btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  });

  renderSpotsGrid();
  updateMapMarkers();
}

function toggleAttributeFilter(attr) {
  const btn = document.getElementById(`attr-${attr}`);
  if (activeAttributes.has(attr)) activeAttributes.delete(attr);
  else activeAttributes.add(attr);

  const isActive = activeAttributes.has(attr);
  if (btn) {
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', String(isActive));
    if (isActive && window.matchMedia('(max-width: 767px)').matches) {
      btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }

  renderSpotsGrid();
  updateMapMarkers();
}

function handleSearch(val) {
  searchQuery = val;
  const clearBtn = document.getElementById('clear-search-btn');
  if (clearBtn) {
    clearBtn.classList.toggle('hidden', !val);
  }
  renderSpotsGrid();
  updateMapMarkers();
}

function clearSearch() {
  const input = document.getElementById('search-input');
  if (input) input.value = '';
  searchQuery = '';
  handleSearch('');
}

function renderCategoryCounts() {
  const counts = { all: touristSpots.length, praias: 0, cachoeiras: 0, trilhas: 0, picos: 0, baleias: 0, mergulho: 0, cultura: 0, mirantes: 0 };
  touristSpots.forEach(s => {
    if (counts[s.category] !== undefined) counts[s.category]++;
  });

  Object.keys(counts).forEach(key => {
    const el = document.getElementById(`count-${key}`);
    if (el) el.innerText = counts[key];
  });
}

// --- BENTO GRID RENDERER ---
function renderSpotsGrid() {
  const filtered = getFilteredSpots();
  renderCustomSpotsList(filtered);
}

function renderCustomSpotsList(spots) {
  const grid = document.getElementById('spots-grid');
  const countDisplay = document.getElementById('results-count-num');
  if (countDisplay) countDisplay.innerText = spots.length;

  if (!grid) return;

  if (spots.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full py-16 text-center space-y-4">
        <span class="material-symbols-outlined text-5xl text-gray-400">search_off</span>
        <p class="text-base text-on-surface-variant font-medium">${t('noResults')}</p>
        <button onclick="filterCategory('all'); clearSearch();" class="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold shadow-md hover:bg-primary-container transition-colors">
          ${t('clearFilters')}
        </button>
      </div>
    `;
    return;
  }

  const cards = spots.map(spot => {
    try {
      const tr = getSpotTranslation(spot);
      const subtitle = tr.subtitle || tr.description || '';

      // Discovery cards use existing editorial data; technical access stays in details.
      return `
        <article onclick="openSpotModal('${spot.id}')" data-category="${spot.category}" class="glass-card attraction-card rounded-2xl overflow-hidden cursor-pointer flex flex-col group relative animate-fade-in">
          <div class="attraction-card-photo relative w-full overflow-hidden bg-gray-100">
            <img src="${spot.image}"${responsiveImageAttrs(spot.image, '(max-width: 640px) 100vw, 400px')}${spot.id === 'pico-de-sao-sebastiao' ? ' style="object-position:center bottom"' : ''} alt="${spot.id === 'pico-de-sao-sebastiao' ? spot.photoCaption[currentLang] : tr.title}" loading="lazy" decoding="async" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
          </div>
          <div class="attraction-card-body flex-1 flex flex-col">
            <span class="attraction-card-category">
              <span aria-hidden="true" class="material-symbols-outlined">${getCategoryIcon(spot.category)}</span>
              ${getCategoryLabel(spot.category)}
            </span>
            <h3 class="attraction-card-title font-heading">${tr.title}</h3>
            <p class="attraction-card-summary">${subtitle}</p>${responsiveImageAttrs.attribution(spot, currentLang)}
            <button type="button" class="attraction-card-details" aria-label="${t('spotDetails')}: ${tr.title}">
              <span>${t('spotDetails')}</span>
              <span aria-hidden="true" class="material-symbols-outlined">arrow_forward</span>
            </button>
          </div>
        </article>
      `;
    } catch (error) {
      console.warn('[home] could not render attraction card', spot?.id, error);
      return '';
    }
  }).filter(Boolean);

  if (!cards.length) {
    grid.innerHTML = `
      <div class="col-span-full py-16 text-center space-y-3">
        <span class="material-symbols-outlined text-5xl text-gray-400">error_outline</span>
        <p class="text-base text-on-surface-variant font-medium">${t('noResults')}</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = cards.join('');
}

function getDifficultyBadgeClass(diff) {
  switch (diff) {
    case 'easy': return 'bg-emerald-100 text-emerald-800 border border-emerald-300';
    case 'moderate': return 'bg-amber-100 text-amber-800 border border-amber-300';
    case 'hard': return 'bg-purple-100 text-purple-800 border border-purple-300';
    case 'extreme': return 'bg-red-100 text-red-800 border border-red-300';
    default: return 'bg-gray-100 text-gray-800';
  }
}

// --- VIEW MODE SWITCHER (MAP / GRID) ---
function setViewMode(mode) {
  const mapSec = document.getElementById('map-section');
  const gridSec = document.getElementById('explore-section');
  const btnMap = document.getElementById('tab-map');
  const btnGrid = document.getElementById('tab-grid');

  // Top tab buttons
  if (mode === 'map') {
    if (btnMap) btnMap.className = 'view-tab active px-4 py-1.5 flex items-center gap-1.5';
    if (btnGrid) btnGrid.className = 'view-tab px-4 py-1.5 flex items-center gap-1.5';
    if (map) { setTimeout(() => map.invalidateSize(), 120); }
  } else {
    if (btnGrid) btnGrid.className = 'view-tab active px-4 py-1.5 flex items-center gap-1.5';
    if (btnMap) btnMap.className = 'view-tab px-4 py-1.5 flex items-center gap-1.5';
  }

  // Measure the actual fixed bars, including translated content and text zoom.
  const section = mode === 'map' ? mapSec : gridSec;
  if (section) {
    const header = document.querySelector('.site-header');
    const filters = document.querySelector('.home-discovery');
    const offset = (header ? header.getBoundingClientRect().height : 0)
      + (window.matchMedia('(min-width: 768px)').matches && filters ? filters.offsetHeight : 0) + 12;
    window.scrollTo({
      top: Math.max(0, section.getBoundingClientRect().top + window.scrollY - offset),
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    });
  }

  // The mobile Explore item navigates to /o-que-fazer/ and is not the card view.
  const bnMap = document.getElementById('bn-map');
  if (bnMap) bnMap.classList.toggle('active', mode === 'map');
}


// --- SPOT DETAILS MODAL & PHOTO GALLERY ---
let currentModalImages = [];
let currentModalImageIndex = 0;

function getSpotRoadNavigationCoords(spot) {
  if (!spot) return null;
  if (typeof resolvePlannerAccess === 'function') {
    const access = resolvePlannerAccess(spot, 'auto');
    if (access?.coords) return access.coords;
  }
  return spot.routing?.roadRoutable === true ? spot.coords : null;
}

function setSpotUrl(spotId, replace = false) {
  const url = new URL(window.location.href);
  if (spotId) url.searchParams.set('spot', spotId);
  else url.searchParams.delete('spot');
  const state = spotId ? { spotId } : {};
  window.history[replace ? 'replaceState' : 'pushState'](state, '', url);
}

let spotModalReturnFocus = null;

function toggleSpotTripFromModal(spotId) {
  if (typeof toggleSpotInTrip !== 'function') return;
  toggleSpotInTrip(spotId);
  openSpotModal(spotId, { updateUrl: false });
  document.querySelector('#spot-modal .spot-trip-toggle')?.focus({ preventScroll: true });
}

function openTripFromSpotModal() {
  closeSpotModal();
  if (typeof openPlannerSummary === 'function') openPlannerSummary();
}

function openSpotModal(spotId, options = {}) {
  const spot = touristSpots.find(s => s.id === spotId);
  if (!spot) return;
  if (!selectedSpotId) spotModalReturnFocus = document.activeElement;
  const previousFocus = document.activeElement;
  hideMapQuickCard();
  selectedSpotId = spotId;
  if (options.updateUrl !== false) {
    const currentSpotId = new URLSearchParams(window.location.search).get('spot');
    if (currentSpotId !== spotId) setSpotUrl(spotId);
  }

  // Setup Gallery
  currentModalImages = (spot.images && spot.images.length > 0) ? spot.images : [spot.image];
  currentModalImageIndex = 0;

  const tr = getSpotTranslation(spot);
  const seasonalEvent = spot.id === ilhabelaSeasonalVisit.spotId ? ilhabelaSeasonalVisit : null;
  const seasonalCopy = seasonalEvent && Date.now() < Date.parse(seasonalEvent.expiresAt)
    ? seasonalEvent.copy[currentLang] : null;
  const modal = document.getElementById('spot-modal');
  const content = document.getElementById('spot-modal-content');
  if (!modal || !content) return;

  const diffClass = getDifficultyBadgeClass(spot.specs.difficulty);
  const diffLabel = ['easy', 'moderate', 'hard', 'extreme'].includes(spot.specs.difficulty)
    ? t(`difficulty${spot.specs.difficulty.charAt(0).toUpperCase() + spot.specs.difficulty.slice(1)}`) : '';
  const isInTrip = typeof isSpotInTrip === 'function' && isSpotInTrip(spot.id);

  content.innerHTML = `
    <!-- Modal Hero Gallery Slider -->
    <div class="spot-detail-hero relative w-full rounded-2xl overflow-hidden bg-gray-900 shadow-md">
      
      <!-- Main Slide Image -->
      <div class="relative h-64 sm:h-80 md:h-96 w-full overflow-hidden flex items-center justify-center">
        <img id="modal-main-img" src="${currentModalImages[0]}"${responsiveImageAttrs(currentModalImages[0], '(max-width: 768px) 100vw, 900px')}${spot.id === 'pico-de-sao-sebastiao' ? ' style="object-position:center bottom"' : ''} alt="${spot.id === 'pico-de-sao-sebastiao' ? spot.photoCaption[currentLang] : tr.title}" class="w-full h-full object-cover transition-all duration-500" onerror="this.removeAttribute('srcset');this.removeAttribute('sizes');this.onerror=null;this.src='${spot.id === 'pico-de-sao-sebastiao' ? spot.image : 'assets/images/baia-de-castelhanos_verified.jpg'}'" />
        <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none"></div>

        <!-- Prev / Next Slider Arrows -->
        ${currentModalImages.length > 1 ? `
          <button aria-label="${t('previousPhoto')}" onclick="prevModalImage(event)" class="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center backdrop-blur-md shadow-lg transition-all z-20">
            <span class="material-symbols-outlined text-[24px]">chevron_left</span>
          </button>
          <button aria-label="${t('nextPhoto')}" onclick="nextModalImage(event)" class="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center backdrop-blur-md shadow-lg transition-all z-20">
            <span class="material-symbols-outlined text-[24px]">chevron_right</span>
          </button>
          
          <!-- Image Index Indicator -->
          <div class="absolute top-4 left-4 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-white text-[11px] font-bold z-20" id="modal-img-counter">
            <bdi>1 / ${currentModalImages.length}</bdi> ${t('photos')}
          </div>
        ` : ''}
      </div>

      ${spot.photoSource ? `
        <a id="modal-photo-credit" href="${spot.photoSource}" target="_blank" rel="noopener noreferrer" class="absolute bottom-3 right-3 z-20 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md text-[10px] font-semibold text-white/90 hover:bg-black/75 transition-colors" onclick="event.stopPropagation()">
          ${t('photoCredit')}: ${spot.photoCredit}
        </a>
      ` : ''}


    </div>

    <!-- License and accurate photo subject for newly added CC-licensed images. -->
    <div id="modal-photo-license" class="text-[11px] text-on-surface-variant leading-relaxed px-1 ${spot.photoLicense && spot.photoLicenseUrl ? '' : 'hidden'}" data-photo-license>
      ${spot.photoLicense && spot.photoLicenseUrl ? `
        ${spot.id === 'pico-de-sao-sebastiao' ? `<details class="rounded-lg border border-black/10 px-2 py-1"><summary class="cursor-pointer font-semibold text-primary">${photoDetailsLabel(currentLang)}</summary><div class="mt-1">` : ''}
        <a href="${spot.photoLicenseUrl}" target="_blank" rel="noopener noreferrer" class="underline font-semibold">${spot.photoLicense}</a>
        · ${t('photoCredit')}: <a href="${spot.photoSource}" target="_blank" rel="noopener noreferrer" class="underline">${spot.photoCredit}</a>
        ${(() => {
          const adapt = (spot.photoAttributions && spot.photoAttributions[0]?.adaptation) || spot.photoAdaptation;
          const adaptText = formatPhotoAdaptation(adapt, currentLang);
          return adaptText ? ` · ${adaptText}` : '';
        })()}
        ${spot.photoCaption ? ` · ${(spot.photoCaption[currentLang] || spot.photoCaption.pt)}` : ''}
        ${spot.id === 'pico-de-sao-sebastiao' ? '</div></details>' : ''}
      ` : ''}
    </div>

    <!-- Thumbnails Gallery Strip -->
    ${currentModalImages.length > 1 ? `
      <div class="flex items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar" id="modal-thumbnails">
        ${currentModalImages.map((img, idx) => `
          <button aria-label="${t('photos')} ${idx + 1}" onclick="setModalImage(${idx})" class="modal-thumb-btn w-20 h-14 rounded-xl overflow-hidden flex-shrink-0 border-2 ${idx === 0 ? 'border-primary scale-105' : 'border-transparent opacity-70 hover:opacity-100'} transition-all shadow-sm">
            <img src="${img}"${responsiveImageAttrs(img, '80px')} alt="" loading="lazy" decoding="async" class="w-full h-full object-cover" onerror="this.parentElement.style.display='none'" />
          </button>
        `).join('')}
      </div>
    ` : ''}

    <header class="spot-detail-heading">
      <span class="spot-detail-category"><span aria-hidden="true" class="material-symbols-outlined">${getCategoryIcon(spot.category)}</span>${getCategoryLabel(spot.category)}</span>
      <h2 id="spot-modal-title">${tr.title}</h2>
      <p class="spot-detail-summary">${tr.subtitle}</p>
      <div class="spot-detail-meta">${diffLabel ? `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${diffClass}">${diffLabel}</span>` : ''}<span>${typeof spot.rating === 'number' ? `${getRatingLabel(spot, true)} ${t('reviews')}` : getRatingLabel(spot)}</span></div>
    </header>
    <div class="spot-detail-trip" aria-live="polite">
      <button type="button" class="spot-trip-toggle" aria-pressed="${isInTrip}" onclick="toggleSpotTripFromModal('${spot.id}')"><span aria-hidden="true" class="material-symbols-outlined">${isInTrip ? 'playlist_remove' : 'playlist_add'}</span><span>${t(isInTrip ? 'spotRemoveTrip' : 'spotAddTrip')}</span></button>
      ${isInTrip ? `<button type="button" class="spot-trip-view" onclick="openTripFromSpotModal()">${t('spotViewTrip')}<span aria-hidden="true" class="material-symbols-outlined">route</span></button>` : ''}
    </div>
    <!-- Description & Highlights -->
    <div class="space-y-4">
      <p class="text-sm md:text-base text-on-surface-variant leading-relaxed">${tr.description}</p>
      
      ${tr.highlights ? `
        <div class="space-y-2">
          <h4 class="text-xs font-bold text-primary uppercase tracking-wider">${t('experienceHighlights')}</h4>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            ${tr.highlights.map(h => `
              <div class="flex items-center gap-2 p-2.5 rounded-xl bg-surface-container/60 text-xs font-semibold text-primary">
                <span class="material-symbols-outlined text-secondary text-[18px]">check_circle</span>
                <span>${h}</span>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>

    ${seasonalCopy ? `<section data-seasonal-visit class="p-4 rounded-2xl bg-surface-container/80 border border-black/5 space-y-2">
      <h4 class="font-bold text-primary">${seasonalEvent.title}</h4>
      <p class="text-sm text-on-surface-variant">${seasonalCopy[0]}</p>
      <a class="text-sm font-bold text-primary underline" href="${seasonalEvent.url}">${seasonalCopy[1]}</a>
    </section>` : ''}

    <!-- TECHNICAL SPECS GRID -->
    <div class="p-5 rounded-2xl bg-surface-container/80 border border-black/5 space-y-3">
      <h4 class="text-xs font-bold text-primary uppercase tracking-wider">${t('technicalSpecs')}</h4>
      
      <!-- Distance, duration and elevation require explicit per-measure validation before display. -->

      <div class="pt-3 border-t border-black/5 space-y-2 text-xs">
        <div>
          <strong class="text-primary">${t('accessType')}:</strong>
          <span class="text-on-surface-variant ml-1">${tr.specs.access}</span>
        </div>
        <div>
          <strong class="text-primary">${t('seaCondition')}:</strong>
          <span class="text-on-surface-variant ml-1">${tr.specs.sea}</span>
        </div>
        <div>
          <strong class="text-primary">${t('infrastructure')}:</strong>
          <span class="text-on-surface-variant ml-1">${tr.specs.structure}</span>
        </div>
      </div>
    </div>

    <!-- Eco & Borrachudos Tips -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
      <div class="p-4 rounded-2xl bg-secondary-container/30 border border-secondary/20 space-y-1">
        <strong class="text-secondary font-bold flex items-center gap-1.5">
          <span class="material-symbols-outlined text-[16px]">eco</span>
          ${t('ecoTipTitle')}
        </strong>
        <p class="text-on-surface-variant">${tr.ecoTip}</p>
      </div>


    </div>

    ${renderLocalRecommendations(spot.id)}

    <a href="/lugares/${spot.id}/" class="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline">
      <span class="material-symbols-outlined text-[17px]">article</span>
      <span>${t('attractionPageLink')}</span>
    </a>

    <!-- Action Buttons -->
    <div class="flex flex-col sm:flex-row gap-3 pt-2">
      ${(() => {
        const navigationCoords = getSpotRoadNavigationCoords(spot);
        return navigationCoords ? `<a href="https://www.google.com/maps/dir/?api=1&destination=${navigationCoords[0]},${navigationCoords[1]}" target="_blank" rel="noopener noreferrer" class="flex-1 py-3.5 rounded-xl border-2 border-primary text-primary hover:bg-primary/5 text-xs font-bold flex items-center justify-center gap-2 transition-colors">
          <span class="material-symbols-outlined text-[18px]">directions</span>
          <span>${t('openInGoogleMaps')}</span>
        </a>` : '';
      })()}

      <button onclick="closeSpotModal(); openBookingForSpot('${spot.id}')" class="flex-1 py-3.5 rounded-xl bg-primary text-white hover:bg-primary-container text-xs font-bold shadow-lg flex items-center justify-center gap-2 transition-colors">
        <span class="material-symbols-outlined text-[18px]">person_pin</span>
        <span>${t('bookThisTour')}</span>
      </button>
    </div>
  `;

  modal.classList.remove('hidden');
  modal.classList.add('flex');
  if (!modal.contains(previousFocus) || !previousFocus.isConnected) {
    modal.querySelector('.spot-trip-toggle')?.focus({ preventScroll: true });
  }
}

document.addEventListener('keydown', event => {
  const modal = document.getElementById('spot-modal');
  if (event.key !== 'Tab' || !modal?.classList.contains('flex')) return;
  const controls = [...modal.querySelectorAll('button, a[href], select, [tabindex="0"]')].filter(el => el.getClientRects().length);
  const first = controls[0], last = controls[controls.length - 1];
  if (event.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) { event.preventDefault(); last?.focus(); }
  else if (!event.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) { event.preventDefault(); first?.focus(); }
});

function photoDetailsLabel(lang) {
  return ({ pt: 'Detalhes da fotografia', en: 'Photo details', es: 'Detalles de la fotografía', fr: 'Détails de la photo', he: 'פרטי התמונה' })[lang] || 'Photo details';
}

function formatPhotoAdaptation(adapt, lang) {
  if (!adapt) return '';
  if (typeof adapt === 'object') return adapt[lang] || adapt.pt || adapt.en || '';
  if (typeof adapt === 'string') {
    if (adapt === 'Imagem redimensionada.') {
      const map = {
        pt: 'Imagem redimensionada.',
        en: 'Resized image.',
        fr: 'Image redimensionnée.',
        es: 'Imagen redimensionada.',
        he: 'תמונה שונה בגודלה.'
      };
      return map[lang] || adapt;
    }
    return adapt;
  }
  return '';
}

function setModalImage(idx) {
  if (!currentModalImages || currentModalImages.length === 0) return;
  currentModalImageIndex = (idx + currentModalImages.length) % currentModalImages.length;
  
  const imgEl = document.getElementById('modal-main-img');
  if (imgEl) {
    // Clear the previous photo's candidates before switching the gallery image.
    imgEl.removeAttribute('srcset');
    imgEl.removeAttribute('sizes');
    const attrs = responsiveImageAttrs(currentModalImages[currentModalImageIndex], '(max-width: 768px) 100vw, 900px');
    if (attrs) {
      const template = document.createElement('template');
      template.innerHTML = '<img' + attrs + '>';
      imgEl.sizes = template.content.firstChild.sizes;
      imgEl.srcset = template.content.firstChild.srcset;
    }
    imgEl.src = currentModalImages[currentModalImageIndex];
  }

  const counterEl = document.getElementById('modal-img-counter');
  if (counterEl) {
    counterEl.innerHTML = `<bdi>${currentModalImageIndex + 1} / ${currentModalImages.length}</bdi> ${t('photos')}`;
  }

  const thumbBtns = document.querySelectorAll('.modal-thumb-btn');
  thumbBtns.forEach((btn, i) => {
    if (i === currentModalImageIndex) {
      btn.className = 'modal-thumb-btn w-20 h-14 rounded-xl overflow-hidden flex-shrink-0 border-2 border-primary scale-105 transition-all shadow-sm';
    } else {
      btn.className = 'modal-thumb-btn w-20 h-14 rounded-xl overflow-hidden flex-shrink-0 border-2 border-transparent opacity-70 hover:opacity-100 transition-all shadow-sm';
    }
  });

  const spot = typeof touristSpots !== 'undefined' && touristSpots.find(s => s.id === selectedSpotId);
  if (spot) {
    const attr = (spot.photoAttributions && spot.photoAttributions[currentModalImageIndex]) || (currentModalImageIndex === 0 ? {
      credit: spot.photoCredit,
      source: spot.photoSource,
      license: spot.photoLicense,
      licenseUrl: spot.photoLicenseUrl,
      adaptation: spot.photoAdaptation,
      caption: spot.photoCaption
    } : null);

    const creditEl = document.getElementById('modal-photo-credit');
    if (creditEl) {
      if (attr && attr.credit && attr.source) {
        creditEl.href = attr.source;
        creditEl.innerHTML = `${t('photoCredit')}: ${attr.credit}`;
        creditEl.classList.remove('hidden');
      } else {
        creditEl.classList.add('hidden');
      }
    }

    const licenseEl = document.getElementById('modal-photo-license');
    if (licenseEl) {
      if (attr && attr.license && attr.licenseUrl && attr.source && attr.credit) {
        const adapt = attr.adaptation || (currentModalImageIndex === 0 ? spot.photoAdaptation : null);
        const adaptText = formatPhotoAdaptation(adapt, currentLang);
        const captionText = attr.caption ? (attr.caption[currentLang] || attr.caption.pt || attr.caption) : (currentModalImageIndex === 0 && spot.photoCaption ? (spot.photoCaption[currentLang] || spot.photoCaption.pt) : '');
        const licenseLine = `<a href="${attr.licenseUrl}" target="_blank" rel="noopener noreferrer" class="underline font-semibold">${attr.license}</a> · ${t('photoCredit')}: <a href="${attr.source}" target="_blank" rel="noopener noreferrer" class="underline">${attr.credit}</a>${adaptText ? ` · ${adaptText}` : ''}${captionText ? ` · ${captionText}` : ''}`;
        licenseEl.innerHTML = spot.id === 'pico-de-sao-sebastiao'
          ? `<details class="rounded-lg border border-black/10 px-2 py-1"><summary class="cursor-pointer font-semibold text-primary">${photoDetailsLabel(currentLang)}</summary><div class="mt-1">${licenseLine}</div></details>`
          : licenseLine;
        licenseEl.classList.remove('hidden');
      } else {
        licenseEl.classList.add('hidden');
      }
    }
  }
}

function prevModalImage(e) {
  if (e) e.stopPropagation();
  setModalImage(currentModalImageIndex - 1);
}

function nextModalImage(e) {
  if (e) e.stopPropagation();
  setModalImage(currentModalImageIndex + 1);
}

function closeSpotModal(options = {}) {
  const hadSpot = selectedSpotId;
  selectedSpotId = null;
  if (hadSpot && options.updateUrl !== false && new URLSearchParams(window.location.search).has('spot')) {
    setSpotUrl(null, true);
  }
  const modal = document.getElementById('spot-modal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
  if (hadSpot && spotModalReturnFocus?.isConnected) spotModalReturnFocus.focus({ preventScroll: true });
  spotModalReturnFocus = null;
}

window.addEventListener('popstate', () => {
  const spotId = new URLSearchParams(window.location.search).get('spot');
  if (spotId && touristSpots.some(spot => spot.id === spotId)) {
    openSpotModal(spotId, { updateUrl: false });
  } else if (selectedSpotId) {
    closeSpotModal({ updateUrl: false });
  }
});

// --- GLOBAL SERVICES DIRECTORY ---
let currentServiceCategory = 'all';

function getServiceCategoryLabel(category) {
  const keys = {
    all: 'servicesAll',
    tour: 'servicesTours',
    diving: 'servicesDiving',
    food: 'servicesFood',
    stay: 'servicesStay',
    experience: 'servicesExperiences',
    essentials: 'servicesPractical',
    mobility: 'servicesMobility'
  };
  return t(keys[category] || 'servicesAll');
}

function setServiceCategory(category) {
  currentServiceCategory = category;
  renderServicesDirectory();
}

function renderServicesDirectory() {
  const grid = document.getElementById('services-grid');
  const filters = document.getElementById('services-filters');
  if (!grid || !filters) return;

  const categories = ['all', ...new Set(servicesData.map(service => service.category))];
  filters.innerHTML = categories.map(category => {
    const active = category === currentServiceCategory;
    return `<button type="button" onclick="setServiceCategory('${category}')" class="shrink-0 px-3.5 py-2 rounded-full border text-xs font-bold transition-colors ${active ? 'bg-primary text-white border-primary' : 'bg-white/70 text-on-surface-variant border-black/10 hover:text-primary'}">${getServiceCategoryLabel(category)}</button>`;
  }).join('');

  const visible = (currentServiceCategory === 'all'
    ? servicesData
    : servicesData.filter(service => service.category === currentServiceCategory))
    .slice().sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));

  grid.innerHTML = visible.map(service => {
    const tr = getServiceTranslation(service);
    const details = tr.features || tr.tags || [];
    const whatsapp = service.whatsapp
      ? `<a href="https://wa.me/55${service.whatsapp}?text=${encodeURIComponent(t('localWhatsappMessage'))}" target="_blank" rel="noopener noreferrer" class="flex-1 min-h-11 px-3 py-2.5 rounded-xl bg-[#25D366] text-white text-[11px] font-bold flex items-center justify-center gap-1.5"><span class="material-symbols-outlined text-[16px]">chat</span><span>WhatsApp</span></a>`
      : '';
    const phone = service.phone
      ? `<a href="tel:+55${service.phone}" class="flex-1 min-h-11 px-3 py-2.5 rounded-xl glass-panel border border-black/10 text-[11px] font-bold text-primary flex items-center justify-center gap-1.5"><span class="material-symbols-outlined text-[16px]">call</span><span>${service.phoneDisplay || service.phone}</span></a>`
      : '';
    const website = service.url
      ? `<a href="${service.url}" target="_blank" rel="noopener noreferrer" class="min-h-11 px-3 py-2.5 rounded-xl glass-panel border border-black/10 text-[11px] font-bold text-on-surface-variant hover:text-primary flex items-center justify-center gap-1.5"><span class="material-symbols-outlined text-[16px]">language</span><span>${t('localWebsite')}</span></a>`
      : '';

    return `<article class="glass-card rounded-2xl overflow-hidden border border-black/5 shadow-sm flex flex-col">
      <div class="h-40 relative overflow-hidden bg-surface-container">
        ${service.image ? `<img src="${service.image}" alt="${service.name}" class="w-full h-full object-cover" loading="lazy" decoding="async">` : `<div class="w-full h-full flex items-center justify-center bg-surface-container/70"><span class="material-symbols-outlined text-primary/35 text-5xl">${service.category === 'food' ? 'restaurant' : 'storefront'}</span></div>`}
        <span class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-md text-[10px] font-extrabold text-primary uppercase shadow-sm">${tr.type || getServiceCategoryLabel(service.category)}</span>
      </div>
      <div class="p-4 flex flex-col flex-1 gap-3">
        <div>
          <h3 class="text-lg font-bold text-primary font-heading">${service.name}</h3>
          ${tr.tagline ? `<p class="text-xs font-semibold text-secondary mt-0.5">${tr.tagline}</p>` : ''}
        </div>
        <p class="text-xs text-on-surface-variant leading-relaxed">${tr.description || ''}</p>
        ${details.length ? `<div class="flex flex-wrap gap-1.5">${details.slice(0,4).map(item => `<span class="px-2 py-1 rounded-md bg-surface-container/80 text-[10px] font-semibold text-on-surface-variant">${item}</span>`).join('')}</div>` : ''}
        <div class="flex flex-wrap gap-2 pt-1 mt-auto">${whatsapp}${phone}${website}</div>
      </div>
    </article>`;
  }).join('');
}

// --- CERTIFIED LOCAL GUIDES RENDERER ---
function renderGuides() {
  const grid = document.getElementById('guides-grid');
  if (!grid) return;

  grid.innerHTML = guidesData.map(guide => {
    const tr = getGuideTranslation(guide);

    return `
      <div class="glass-card rounded-2xl p-5 flex flex-col justify-between space-y-4 group">
        
        <!-- Profile Header -->
        <div class="space-y-3">
          <div class="flex items-center gap-3">
            ${guide.photo ? `<img src="${guide.photo}" alt="${guide.name}" class="w-16 h-16 rounded-2xl object-cover shadow-md border-2 border-white flex-shrink-0" />` : `<div class="w-16 h-16 rounded-2xl bg-secondary-container text-secondary flex items-center justify-center flex-shrink-0"><span class="material-symbols-outlined text-3xl">hiking</span></div>`}
            <div>
              <div class="flex items-center gap-1">
                <h3 class="text-base font-bold text-primary font-heading">${guide.name}</h3>
                ${guide.verification ? `<span class="material-symbols-outlined text-secondary text-[16px]" title="${guide.verification.label}">verified</span>` : ''}
              </div>
              <p class="text-xs font-bold text-secondary">${tr.role}</p>
              ${guide.rating != null && guide.reviewsCount != null ? `<div class="text-[11px] text-on-surface-variant/80 flex items-center gap-1 mt-0.5"><span class="text-amber-500">★</span> ${guide.rating} (${guide.reviewsCount})</div>` : ''}
            </div>
          </div>

          <!-- Bio -->
          <p class="text-xs text-on-surface-variant line-clamp-3 leading-relaxed">${tr.bio}</p>

          <!-- Specialties Badges -->
          <div class="flex flex-wrap gap-1.5">
            ${tr.specialties.map(spec => `
              <span class="px-2 py-0.5 rounded-md bg-surface-container text-[10px] font-semibold text-primary">
                ${spec}
              </span>
            `).join('')}
          </div>

          <!-- Languages Spoken -->
          <div class="text-[11px] text-on-surface-variant font-medium pt-1">
            <strong class="text-primary">${t('languagesSpoken')}</strong> ${guide.languagesList.map(code => new Intl.DisplayNames([currentLang], {type: 'language'}).of(code)).join(', ')}
          </div>
        </div>

        <!-- Footer: Price & Hire CTA -->
        <div class="pt-3 border-t border-black/5 space-y-2">
          ${guide.pricePerDay ? `<div class="flex items-center justify-between"><span class="text-xs text-on-surface-variant">${t('dailyFrom')}</span><strong class="text-base font-bold text-primary">R$ ${guide.pricePerDay}<span class="text-xs font-normal text-on-surface-variant">${t('guidePricePerDay')}</span></strong></div>` : ''}
          ${guide.pricePerDay ? `<button onclick="openBookingModal('${guide.id}')" class="w-full py-2.5 rounded-xl bg-primary hover:bg-primary-container text-white text-xs font-bold shadow-md transition-colors flex items-center justify-center gap-1.5"><span class="material-symbols-outlined text-[16px]">calendar_add_on</span><span>${t('bookNow')}</span></button>` : `<a href="https://wa.me/${guide.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(guide.whatsappText || '')}" target="_blank" rel="noopener noreferrer" class="w-full py-2.5 rounded-xl bg-primary hover:bg-primary-container text-white text-xs font-bold shadow-md transition-colors flex items-center justify-center gap-1.5"><span class="material-symbols-outlined text-[16px]">chat</span><span>${t('bookNow')}</span></a>`}
        </div>

      </div>
    `;
  }).join('');
}

// --- BOOKING MODAL LOGIC ---
function populateBookingGuides() {
  const select = document.getElementById('booking-guide');
  if (!select) return;

  const selected = select.value;
  select.innerHTML = guidesData.map(g => `
    <option value="${g.id}">
      ${g.name}${Number.isFinite(Number(g.pricePerDay)) ? ` • ${t(g.specialtyKey)} (R$ ${g.pricePerDay}${t('guidePricePerDay')})` : ''}
    </option>
  `).join('');
  if (selected && guidesData.some(g => g.id === selected)) select.value = selected;
}

function openBookingModal(guideId = null) {
  const modal = document.getElementById('booking-modal');
  if (!modal) return;

  if (guideId) {
    const select = document.getElementById('booking-guide');
    if (select) select.value = guideId;
  }

  updateBookingEstimate();
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function openBookingForSpot(spotId) {
  const spot = touristSpots.find(item => item.id === spotId);
  const select = document.getElementById('booking-tour');
  if (spot && select) {
    let option = Array.from(select.options).find(item => item.value === spotId);
    if (!option) { option = new Option('', spotId); option.dataset.spotId = spotId; select.add(option); }
    option.textContent = getSpotTranslation(spot).title;
    select.value = spotId;
  }
  openBookingModal();
}

function closeBookingModal() {
  const modal = document.getElementById('booking-modal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

function updateBookingEstimate() {
  const guideSelect = document.getElementById('booking-guide');
  const shiftSelect = document.getElementById('booking-shift');
  const participantsInput = document.getElementById('booking-participants');
  const priceDisplay = document.getElementById('booking-price-display');

  if (!guideSelect || !shiftSelect || !participantsInput || !priceDisplay) return;

  const guide = guidesData.find(g => g.id === guideSelect.value) || guidesData[0];
  const basePrice = Number(guide?.pricePerDay);
  if (!Number.isFinite(basePrice)) {
    priceDisplay.innerText = 'A confirmar';
    return;
  }

  const participants = parseInt(participantsInput.value, 10) || 1;
  const shift = shiftSelect.value;

  let multiplier = 1.0;
  if (shift === 'Dia Inteiro') multiplier = 1.4;
  if (participants > 4) multiplier += (participants - 4) * 0.15;

  const estimated = Math.round(basePrice * multiplier);
  priceDisplay.innerText = `R$ ${estimated},00`;
}

function submitBooking(event) {
  event.preventDefault();

  const guideSelect = document.getElementById('booking-guide');
  const tourSelect = document.getElementById('booking-tour');
  const dateInput = document.getElementById('booking-date');
  const shiftSelect = document.getElementById('booking-shift');
  const participantsInput = document.getElementById('booking-participants');
  const levelSelect = document.getElementById('booking-level');
  const notesInput = document.getElementById('booking-notes');
  const priceDisplay = document.getElementById('booking-price-display');

  const guide = guidesData.find(g => g.id === guideSelect.value) || guidesData[0];
  const date = dateInput.value;
  const tour = tourSelect.selectedOptions[0]?.textContent.trim();
  const shift = shiftSelect.selectedOptions[0]?.textContent.trim();
  const participants = participantsInput.value;
  const level = levelSelect.selectedOptions[0]?.textContent.trim();
  const notes = notesInput.value;
  const price = priceDisplay.innerText;

  // Format WhatsApp text based on current language
  let message = '🌿 *' + t('bookingRequest') + '*\n\n';
  for (const [key, value] of [['labelGuide', guide.name + (guide.verification?.label ? ' (' + guide.verification.label + ')' : '')], ['labelTour', tour], ['labelDate', date], ['labelShift', shift], ['labelParticipants', participants], ['labelPhysicalLevel', level], ['labelObservations', notes], ['estimatedTotal', price]]) {
    if (value) message += '*' + t(key) + '*: ' + value + '\n';
  }
  message += '\n' + t('bookingAvailability');

  const encodedUrl = `https://wa.me/${guide.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(message)}`;
  
  // Open WhatsApp in new tab
  window.open(encodedUrl, '_blank');
  closeBookingModal();
}
function renderLocalRecommendations(spotId) {
    const contextualServices = servicesData.filter(service => service.contextSpotIds?.includes(spotId));
    const recs = contextualServices.filter(service => service.category !== 'stay');
    const stays = contextualServices.filter(service => service.category === 'stay');
    if (!recs.length && !stays.length) return '';

    const spot = touristSpots.find(item => item.id === spotId);
    const spotTitle = spot ? (getSpotTranslation(spot).title || 'Ilhabela') : 'Ilhabela';
    const renderTags = items => items?.length ? `<div class="flex flex-wrap gap-1.5 pt-1">${items.map(item => `<span class="px-2 py-1 rounded-md bg-surface-container/80 text-[10px] font-semibold text-on-surface-variant border border-black/5 whitespace-nowrap"><span class="material-symbols-outlined text-[12px] text-primary align-middle mr-0.5">check</span>${item}</span>`).join('')}</div>` : '';
    const whatsappLink = item => item.whatsapp ? `<a href="https://wa.me/55${item.whatsapp}?text=${encodeURIComponent(t('localWhatsappMessage'))}" target="_blank" rel="noopener noreferrer" class="flex-1 min-h-11 py-2.5 px-4 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white text-[11px] font-bold shadow-md flex items-center justify-center gap-1.5 transition-colors"><span class="material-symbols-outlined text-[16px]">chat</span><span>${item.whatsappDisplay || 'WhatsApp'}</span></a>` : '';
    const siteLink = item => item.url ? `<a href="${item.url}" target="_blank" rel="noopener noreferrer" class="min-h-11 py-2.5 px-4 rounded-xl glass-panel text-on-surface-variant hover:text-primary text-[11px] font-bold border border-black/10 flex items-center justify-center gap-1.5 transition-colors"><span class="material-symbols-outlined text-[16px]">language</span><span>${t('localWebsite')}</span></a>` : '';

    let html = '';
    if (recs.length) {
      html += `<section class="pt-6 border-t border-black/10 mt-6 space-y-4"><div><h3 class="text-lg md:text-xl font-extrabold text-primary font-heading uppercase tracking-wide">${t('localServicesTitle')} ${spotTitle}</h3><p class="text-xs md:text-sm text-on-surface-variant mt-1">${t('localServicesSubtitle')}</p></div><div class="grid grid-cols-1 gap-5">`;
      html += recs.map(rec => {
        const tr = getServiceTranslation(rec);
        const type = tr.type || '';
        const tagline = tr.tagline || '';
        const description = tr.description || '';
        const features = tr.features || tr.tags;
        const alsoOffers = tr.alsoOffers;
        const highlightTitle = tr.highlightTitle;
        const highlightDesc = tr.highlightDesc;
        return `<article class="glass-card rounded-2xl overflow-hidden flex flex-col md:flex-row border border-black/5 shadow-sm group"><div class="w-full md:w-2/5 h-48 md:h-auto relative shrink-0">${rec.image ? `<img src="${rec.image}" alt="${rec.name}" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy" decoding="async">` : `<div class="w-full h-full bg-surface-container flex flex-col items-center justify-center text-on-surface-variant/50"><span class="material-symbols-outlined text-[32px] mb-2">image</span><span class="text-[10px] uppercase font-bold tracking-wider">${t('localImagePending')}</span></div>`}<div class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-md text-[10px] font-extrabold text-primary uppercase shadow-sm">${type}</div></div><div class="p-4 md:p-5 flex flex-col justify-center flex-1 space-y-3"><div><h4 class="text-lg font-bold text-primary font-heading leading-tight">${rec.name}</h4>${tagline ? `<p class="text-xs font-semibold text-secondary mt-0.5">${tagline}</p>` : ''}</div><p class="text-xs text-on-surface-variant leading-relaxed">${description}</p>${highlightTitle ? `<div class="bg-primary/5 rounded-lg p-2.5 border-l-2 border-primary"><span class="block text-[10px] font-bold text-primary uppercase mb-0.5">${highlightTitle}</span><span class="text-xs font-semibold text-on-surface-variant">${highlightDesc || ''}</span></div>` : ''}${renderTags(features)}${alsoOffers?.length ? `<p class="text-[11px] text-on-surface-variant"><strong>${t('localAlsoOffers')}</strong> ${alsoOffers.join('; ')}.</p>` : ''}<div class="flex flex-wrap gap-2 pt-2 mt-auto">${whatsappLink(rec)}${rec.instagram ? `<a href="https://instagram.com/${rec.instagram.replace('@','')}" target="_blank" rel="noopener noreferrer" class="min-h-11 py-2.5 px-4 rounded-xl glass-panel text-on-surface-variant hover:text-primary text-[11px] font-bold border border-black/10 flex items-center justify-center gap-1.5 transition-colors"><span>@</span><span>Instagram</span></a>` : ''}${siteLink(rec)}</div></div></article>`;
      }).join('');
      html += '</div></section>';
    }

    if (stays.length) {
      html += `<section class="pt-6 border-t border-black/10 mt-6 space-y-4"><div><h3 class="text-lg md:text-xl font-extrabold text-primary font-heading uppercase tracking-wide">${t('localStayTitle')} ${spotTitle}</h3><p class="text-xs md:text-sm text-on-surface-variant mt-1">${t('localStaySubtitle')}</p></div><div class="grid grid-cols-1 gap-5">`;
      html += stays.map(stay => {
        const tr = getServiceTranslation(stay);
        const type = tr.type || '';
        const description = tr.description || '';
        const features = tr.features;
        return `<article class="glass-card rounded-2xl overflow-hidden flex flex-col md:flex-row border border-black/5 shadow-sm group"><div class="w-full md:w-2/5 h-48 md:h-auto relative shrink-0"><img src="${stay.image}" alt="${stay.name}" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy" decoding="async"><div class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-md text-[10px] font-extrabold text-primary uppercase shadow-sm">${type}</div></div><div class="p-4 md:p-5 flex flex-col justify-center flex-1 space-y-3"><div><h4 class="text-lg font-bold text-primary font-heading leading-tight">${stay.name}</h4><p class="text-xs text-on-surface-variant leading-relaxed mt-1.5">${description}</p></div>${renderTags(features)}<div class="flex flex-wrap gap-2 pt-2 mt-auto">${whatsappLink(stay)}${siteLink(stay)}</div></div></article>`;
      }).join('');
      html += '</div></section>';
    }

    return html;
}

function translateMapControls() {
  for (const [selector, key] of [['.leaflet-control-zoom-in', 'zoomIn'], ['.leaflet-control-zoom-out', 'zoomOut']]) {
    const el = document.querySelector(selector);
    if (el) { el.title = t(key); el.setAttribute('aria-label', t(key)); }
  }
}
