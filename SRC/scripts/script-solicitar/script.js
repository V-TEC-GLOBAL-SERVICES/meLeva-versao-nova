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

const CHAVE_VIAGEM_ATUAL = 'meleva-viagem-atual';

let map;
let originMarker;
let destMarker;
let routeLine;

let originCoords = { lat: HUAMBO_CENTRO[0], lng: HUAMBO_CENTRO[1] };
let originLabelTexto = 'A minha localização';
let destCoords = null;
let destInfo = null; // { nome, endereco }
let referenciaPonto = null;

let distanciaAtualKm = null;
let tempoAtualMin = null;

let searchDebounceTimer;
let searchAbortController;
let suggestionsBox;

// ===== Inicializar mapa =====
function initMap() {
  map = L.map('map', {
    zoomControl: false,
    attributionControl: true,
  }).setView(HUAMBO_CENTRO, 15);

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
      setOrigin(HUAMBO_CENTRO[0], HUAMBO_CENTRO[1], 'Huambo (localização indisponível)');
    },
    { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
  );
}

function setOrigin(lat, lng, label) {
  originCoords = { lat, lng };
  originLabelTexto = label;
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
  destInfo = { nome: name, endereco: address };
  document.getElementById('dest-input').value = `${name} — ${address}`;

  // Atualiza a UI (campo de referência) ANTES de mexer no mapa —
  // assim, mesmo que o Leaflet falhe por algum motivo, a seleção do
  // destino já fica visível e o ponto de referência já é liberado.
  habilitarReferencia(name);

  try {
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

    const bounds = L.latLngBounds([
      [originCoords.lat, originCoords.lng],
      [lat, lng],
    ]);
    map.fitBounds(bounds, { padding: [60, 60] });
  } catch (erro) {
    console.error('Erro ao atualizar o mapa para o destino escolhido:', erro);
  }

  showTripDetails(lat, lng);
}

// ===== Marcar visualmente qual item da lista está selecionado =====
function marcarItemSelecionado(itemClicado, listaSeletor) {
  document.querySelectorAll(listaSeletor).forEach((item) => {
    item.classList.remove('selecionado');
  });
  itemClicado.classList.add('selecionado');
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

// ===== Distância e tempo estimado (sem preço — preço é decidido por plano) =====
function showTripDetails(lat, lng) {
  const distanceKm = haversineDistance(originCoords.lat, originCoords.lng, lat, lng);
  const timeMin = Math.max(3, Math.round((distanceKm / 28) * 60)); // ~28km/h média urbana

  distanciaAtualKm = distanceKm;
  tempoAtualMin = timeMin;

  document.getElementById('stat-distance').textContent = `${distanceKm.toFixed(1).replace('.', ',')} km`;
  document.getElementById('stat-time').textContent = `${timeMin} min`;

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

// ===== Ponto de referência específico =====
function habilitarReferencia(nomeDestino) {
  referenciaPonto = null;

  const trigger = document.getElementById('referencia-trigger');
  const valor = document.getElementById('referencia-trigger-valor');

  trigger.disabled = false;
  trigger.classList.remove('preenchido');
  valor.textContent = `Adicionar ponto perto de ${nomeDestino}`;
}

function desabilitarReferencia() {
  const trigger = document.getElementById('referencia-trigger');
  const valor = document.getElementById('referencia-trigger-valor');

  trigger.disabled = true;
  trigger.classList.remove('preenchido');
  valor.textContent = 'Escolha um destino primeiro';
}

function abrirModalReferencia() {
  if (!destCoords || !destInfo) return; // segurança extra: só abre com destino escolhido

  document.getElementById('modal-bairro-nome').textContent = destInfo.nome;
  document.getElementById('input-referencia').value = referenciaPonto || '';
  document.getElementById('sugestoes-referencia-lista').innerHTML = '';
  document.getElementById('dica-referencia-vazia').hidden = true;

  document.querySelectorAll('.categoria-referencia-item').forEach((chip) => {
    chip.classList.remove('selecionado');
  });

  document.getElementById('modal-referencia').classList.add('ativo');
}

function fecharModalReferencia() {
  document.getElementById('modal-referencia').classList.remove('ativo');
}

function guardarReferencia() {
  const texto = document.getElementById('input-referencia').value.trim();
  const trigger = document.getElementById('referencia-trigger');
  const valor = document.getElementById('referencia-trigger-valor');

  if (texto) {
    referenciaPonto = texto;
    valor.textContent = texto;
    trigger.classList.add('preenchido');
  } else {
    referenciaPonto = null;
    valor.textContent = destInfo ? `Adicionar ponto perto de ${destInfo.nome}` : 'Escolha um destino primeiro';
    trigger.classList.remove('preenchido');
  }

  fecharModalReferencia();
}

// ===== Busca de pontos de referência, restrita à área do destino escolhido =====
let referenciaSearchTimer;
let referenciaAbortController;

async function buscarPontoReferencia(query) {
  if (referenciaAbortController) referenciaAbortController.abort();
  referenciaAbortController = new AbortController();

  // Janela pequena (~1,2 km) ao redor do destino — é isso que garante
  // que só aparecem pontos DENTRO da localização escolhida, não do Huambo inteiro.
  const delta = 0.012;
  const params = new URLSearchParams({
    format: 'jsonv2',
    q: query,
    addressdetails: '1',
    limit: '6',
    viewbox: `${destCoords.lng - delta},${destCoords.lat + delta},${destCoords.lng + delta},${destCoords.lat - delta}`,
    bounded: '1',
  });

  const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
    signal: referenciaAbortController.signal,
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) throw new Error('Falha na busca do ponto de referência');
  return res.json();
}

function renderizarResultadosReferencia(results) {
  const lista = document.getElementById('sugestoes-referencia-lista');
  const dicaVazia = document.getElementById('dica-referencia-vazia');
  lista.innerHTML = '';

  if (!results.length) {
    dicaVazia.hidden = false;
    return;
  }
  dicaVazia.hidden = true;

  results.forEach((place) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'item-referencia-resultado';

    const nomeCurto = place.name || place.display_name.split(',')[0];

    item.innerHTML = `
      <i class="fa-solid fa-map-pin"></i>
      <span class="item-referencia-resultado-texto">
        <span class="item-referencia-resultado-titulo">${nomeCurto}</span>
        <span class="item-referencia-resultado-sub">${place.display_name}</span>
      </span>
    `;

    item.addEventListener('click', () => {
      document.querySelectorAll('.item-referencia-resultado').forEach((el) => el.classList.remove('selecionado'));
      item.classList.add('selecionado');
      document.getElementById('input-referencia').value = nomeCurto;
    });

    lista.appendChild(item);
  });
}

function handleReferenciaInput(e) {
  const query = e.target.value.trim();
  clearTimeout(referenciaSearchTimer);

  // Ao digitar algo diferente, os "chips" de categoria deixam de refletir a escolha
  document.querySelectorAll('.categoria-referencia-item').forEach((chip) => {
    chip.classList.toggle('selecionado', chip.dataset.categoria === query);
  });

  if (query.length < 3) {
    document.getElementById('sugestoes-referencia-lista').innerHTML = '';
    document.getElementById('dica-referencia-vazia').hidden = true;
    return;
  }

  referenciaSearchTimer = setTimeout(async () => {
    try {
      const results = await buscarPontoReferencia(query);
      renderizarResultadosReferencia(results);
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('Erro ao buscar ponto de referência:', err);
      }
    }
  }, 450);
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
      marcarItemSelecionado(item, '#dest-suggestions .recent-item');
      selectDestination(
        titleSpan.textContent,
        subSpan.textContent,
        parseFloat(place.lat),
        parseFloat(place.lon)
      );
      // Fecha a lista um instante depois, pra dar tempo do utilizador ver o item marcado
      setTimeout(hideSuggestions, 250);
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

  // Campo de destino apagado: desfaz a seleção atual e desliga o ponto de referência
  if (!query) {
    destCoords = null;
    destInfo = null;
    referenciaPonto = null;
    document.getElementById('trip-stats').classList.remove('visible');
    document.getElementById('confirm-btn').classList.remove('visible');
    desabilitarReferencia();
    hideSuggestions();
    return;
  }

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

// ===== Avançar para "Escolher plano" =====
function confirmarDestino() {
  if (!destCoords || !destInfo) {
    alert('Escolha um destino antes de continuar.');
    return;
  }

  const viagem = {
    origem: { lat: originCoords.lat, lng: originCoords.lng, label: originLabelTexto },
    destino: { lat: destCoords.lat, lng: destCoords.lng, nome: destInfo.nome, endereco: destInfo.endereco },
    referencia: referenciaPonto,
    distanciaKm: distanciaAtualKm,
    tempoMin: tempoAtualMin,
  };

  sessionStorage.setItem(CHAVE_VIAGEM_ATUAL, JSON.stringify(viagem));
  window.location.href = 'escolher-plano.html';
}

// ===== Eventos =====
document.addEventListener('DOMContentLoaded', () => {
  initMap();
  useCurrentLocation();

  document.getElementById('use-current-location').addEventListener('click', useCurrentLocation);
  document.getElementById('recenter-btn').addEventListener('click', recenterMap);

  document.querySelectorAll('.recent-item').forEach((item) => {
    item.addEventListener('click', () => {
      marcarItemSelecionado(item, '#recent-list .recent-item');
      const { name, address, lat, lng } = item.dataset;
      selectDestination(name, address, parseFloat(lat), parseFloat(lng));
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

  // Ponto de referência
  document.getElementById('referencia-trigger').addEventListener('click', abrirModalReferencia);
  document.getElementById('fechar-modal-referencia').addEventListener('click', fecharModalReferencia);
  document.getElementById('botao-confirmar-referencia').addEventListener('click', guardarReferencia);
  document.getElementById('modal-referencia').addEventListener('click', (e) => {
    if (e.target.id === 'modal-referencia') fecharModalReferencia();
  });
  document.getElementById('input-referencia').addEventListener('input', handleReferenciaInput);

  document.querySelectorAll('.categoria-referencia-item').forEach((botao) => {
    botao.addEventListener('click', () => {
      const input = document.getElementById('input-referencia');
      input.value = botao.dataset.categoria;
      handleReferenciaInput({ target: input });
    });
  });

  // Desliga o ponto de referência por padrão até haver destino escolhido
  desabilitarReferencia();

  document.getElementById('confirm-btn').addEventListener('click', confirmarDestino);

  document.getElementById('back-btn').addEventListener('click', () => {
    history.back();
  });
});
