// ===== Configuração inicial =====
const HUAMBO_CENTRO = [-12.7761, 15.7392]; // Centro, Huambo

// Área aproximada da província do Huambo, usada para limitar a busca de endereços
const HUAMBO_BOUNDS = {
  minLat: -13.6,
  maxLat: -11.7,
  minLon: 14.6,
  maxLon: 16.4,
};

// Cores alinhadas com o :root global (import.css)
const COR_ACCENT = '#5dd428';   // var(--color-green-cl)
const COR_SUPERFICIE = '#131716'; // var(--color-escuro-n)

let map;
let originMarker;
let destMarker;
let routeLine;

let originCoords = { lat: HUAMBO_CENTRO[0], lng: HUAMBO_CENTRO[1] };
let destCoords = null;

let searchDebounceTimer;
let searchAbortController;
let suggestionsBox;

// ===== Inicializar mapa =====
function initMap() {
  map = L.map('map', {
    zoomControl: false,
    attributionControl: true,
  }).setView(HUAMBO_CENTRO, 15);

  // Tema escuro (CartoDB Dark Matter)
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    subdomains: 'abcd',
    maxZoom: 20,
  }).addTo(map);

  originMarker = createPinMarker(originCoords.lat, originCoords.lng).addTo(map);
}

// ===== Marcador customizado (pin verde) =====
function createPinMarker(lat, lng) {
  const icon = L.divIcon({
    className: '',
    html: `
      <div class="pin-marker">
        <svg width="34" height="44" viewBox="0 0 34 44" fill="none">
          <path d="M17 0C7.6 0 0 7.6 0 17c0 12 17 27 17 27s17-15 17-27C34 7.6 26.4 0 17 0z" fill="${COR_ACCENT}"/>
          <circle cx="17" cy="17" r="7" fill="${COR_SUPERFICIE}"/>
        </svg>
        <div class="pin-glow"></div>
      </div>`,
    iconSize: [34, 50],
    iconAnchor: [17, 50],
  });
  return L.marker([lat, lng], { icon, interactive: false });
}

// ===== Localização automática do passageiro =====
function useCurrentLocation() {
  const originLabel = document.getElementById('origin-value');

  if (!navigator.geolocation) {
    setOrigin(HUAMBO_CENTRO[0], HUAMBO_CENTRO[1], 'Huambo (localização indisponível)');
    return;
  }

  if (originLabel) originLabel.textContent = 'A localizar...';

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      setOrigin(pos.coords.latitude, pos.coords.longitude, 'A minha localização');
      map.setView([pos.coords.latitude, pos.coords.longitude], 16);
    },
    () => {
      // Permissão negada ou erro: mantém o centro do Huambo, mas avisa que não é a localização real
      setOrigin(HUAMBO_CENTRO[0], HUAMBO_CENTRO[1], 'Huambo (localização indisponível)');
    },
    { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
  );
}

function setOrigin(lat, lng, label) {
  originCoords = { lat, lng };
  const originLabel = document.getElementById('origin-value');
  if (originLabel) originLabel.textContent = label;

  if (originMarker) map.removeLayer(originMarker);
  originMarker = createPinMarker(lat, lng).addTo(map);
  if (destCoords) drawRoute();
}

// ===== Recentralizar mapa =====
function recenterMap() {
  map.setView([originCoords.lat, originCoords.lng], 16, { animate: true });
}

// ===== Selecionar destino (sugestões recentes OU resultado de busca) =====
function selectDestination(name, address, lat, lng) {
  destCoords = { lat, lng };
  document.getElementById('dest-input').value = `${name} — ${address}`;

  if (destMarker) map.removeLayer(destMarker);
  destMarker = L.marker([lat, lng], {
    icon: L.divIcon({
      className: '',
      html: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none"><circle cx="13" cy="13" r="9" fill="${COR_SUPERFICIE}" stroke="${COR_ACCENT}" stroke-width="2.5"/><circle cx="13" cy="13" r="3.5" fill="${COR_ACCENT}"/></svg>`,
      iconSize: [26, 26],
      iconAnchor: [13, 13],
    }),
  }).addTo(map);

  drawRoute();
  showTripDetails(lat, lng);

  const bounds = L.latLngBounds([
    [originCoords.lat, originCoords.lng],
    [lat, lng],
  ]);
  map.fitBounds(bounds, { padding: [60, 60] });
}

// ===== Desenhar linha de rota =====
function drawRoute() {
  if (!destCoords) return;
  if (routeLine) map.removeLayer(routeLine);
  routeLine = L.polyline(
    [
      [originCoords.lat, originCoords.lng],
      [destCoords.lat, destCoords.lng],
    ],
    {
      color: COR_ACCENT,
      weight: 4,
      opacity: 0.85,
      dashArray: '1, 8',
      lineCap: 'round',
    }
  ).addTo(map);
}

// ===== Calcular distância (haversine) e exibir estimativas =====
function showTripDetails(lat, lng) {
  const distanceKm = haversineDistance(originCoords.lat, originCoords.lng, lat, lng);
  const timeMin = Math.max(3, Math.round((distanceKm / 28) * 60)); // ~28km/h média urbana
  const pricePerKm = 480; // Kz por km (estimativa)
  const baseFare = 400;
  const price = Math.round(baseFare + distanceKm * pricePerKm);

  document.getElementById('stat-distance').textContent = `${distanceKm.toFixed(1).replace('.', ',')} km`;
  document.getElementById('stat-time').textContent = `${timeMin} min`;
  document.getElementById('stat-price').textContent = `${formatKz(price)} Kz`;

  document.getElementById('trip-stats').classList.add('visible');
  document.getElementById('confirm-btn').classList.add('visible');
}

function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
function toRad(deg) {
  return (deg * Math.PI) / 180;
}
function formatKz(num) {
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

// ===== Busca de endereço (autocomplete) via Nominatim, limitada ao Huambo =====
function ensureSuggestionsBox() {
  if (suggestionsBox) return suggestionsBox;

  suggestionsBox = document.createElement('div');
  suggestionsBox.id = 'dest-suggestions';
  suggestionsBox.className = 'recent-list';
  suggestionsBox.style.display = 'none';

  const recentList = document.getElementById('recent-list');
  recentList.insertAdjacentElement('beforebegin', suggestionsBox);

  return suggestionsBox;
}

async function searchAddress(query) {
  if (searchAbortController) searchAbortController.abort();
  searchAbortController = new AbortController();

  const params = new URLSearchParams({
    format: 'jsonv2',
    q: `${query}, Huambo, Angola`,
    countrycodes: 'ao',
    addressdetails: '1',
    limit: '6',
    viewbox: `${HUAMBO_BOUNDS.minLon},${HUAMBO_BOUNDS.maxLat},${HUAMBO_BOUNDS.maxLon},${HUAMBO_BOUNDS.minLat}`,
    bounded: '1',
  });

  const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
    signal: searchAbortController.signal,
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) throw new Error('Falha na busca de endereço');
  return res.json();
}

function renderSuggestions(results) {
  const box = ensureSuggestionsBox();
  box.innerHTML = '';

  if (!results.length) {
    const empty = document.createElement('div');
    empty.className = 'recent-item';
    empty.style.cursor = 'default';
    empty.textContent = 'Nenhum endereço encontrado no Huambo';
    box.appendChild(empty);
    box.style.display = 'block';
    toggleRecentList(false);
    return;
  }

  results.forEach((place) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'recent-item';

    const iconSpan = document.createElement('span');
    iconSpan.className = 'recent-icon';
    iconSpan.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 21s-7-5.5-7-11a7 7 0 1114 0c0 5.5-7 11-7 11z" stroke="white" stroke-width="2"/><circle cx="12" cy="10" r="2.5" stroke="white" stroke-width="2"/></svg>`;

    const textSpan = document.createElement('span');
    textSpan.className = 'recent-text';

    const titleSpan = document.createElement('span');
    titleSpan.className = 'recent-title';
    titleSpan.textContent = place.name || place.display_name.split(',')[0];

    const subSpan = document.createElement('span');
    subSpan.className = 'recent-sub';
    subSpan.textContent = place.display_name;

    textSpan.appendChild(titleSpan);
    textSpan.appendChild(subSpan);
    item.appendChild(iconSpan);
    item.appendChild(textSpan);

    item.addEventListener('click', () => {
      selectDestination(
        titleSpan.textContent,
        subSpan.textContent,
        parseFloat(place.lat),
        parseFloat(place.lon)
      );
      hideSuggestions();
    });

    box.appendChild(item);
  });

  box.style.display = 'block';
  toggleRecentList(false);
}

function toggleRecentList(show) {
  const recentList = document.getElementById('recent-list');
  const recentHeader = document.querySelector('.recent-header');
  if (recentList) recentList.style.display = show ? '' : 'none';
  if (recentHeader) recentHeader.style.display = show ? '' : 'none';
}

function hideSuggestions() {
  const box = ensureSuggestionsBox();
  box.style.display = 'none';
  box.innerHTML = '';
  toggleRecentList(true);
}

function handleDestInput(e) {
  const query = e.target.value.trim();
  clearTimeout(searchDebounceTimer);

  if (query.length < 3) {
    hideSuggestions();
    return;
  }

  searchDebounceTimer = setTimeout(async () => {
    try {
      const results = await searchAddress(query);
      renderSuggestions(results);
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('Erro ao buscar endereços:', err);
      }
    }
  }, 450);
}

// ===== Eventos =====
document.addEventListener('DOMContentLoaded', () => {
  initMap();
  useCurrentLocation(); // pega a localização real do passageiro automaticamente

  document.getElementById('use-current-location').addEventListener('click', useCurrentLocation);
  document.getElementById('recenter-btn').addEventListener('click', recenterMap);

  document.querySelectorAll('.recent-item').forEach((item) => {
    item.addEventListener('click', () => {
      const { name, address, lat, lng } = item.dataset;
      selectDestination(name, address, parseFloat(lat), parseFloat(lng));
      hideSuggestions();
    });
  });

  document.getElementById('dest-input').addEventListener('input', handleDestInput);

  document.addEventListener('click', (e) => {
    const destField = document.getElementById('dest-field');
    const box = ensureSuggestionsBox();
    if (!destField.contains(e.target) && !box.contains(e.target)) {
      hideSuggestions();
    }
  });

  document.getElementById('confirm-btn').addEventListener('click', () => {
    alert('Destino confirmado! A procurar motorista...');
  });

  document.getElementById('back-btn').addEventListener('click', () => {
    history.back();
  });
});