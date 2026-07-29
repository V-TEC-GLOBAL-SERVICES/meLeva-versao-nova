// ===== Configuração =====
const HUAMBO_CENTRO = [-12.7761, 15.7392];
const COR_ACCENT = '#5dd428';
const COR_SUPERFICIE = '#131716';

const CHAVE_VIAGEM_ATUAL = 'meleva-viagem-atual';
const CHAVE_ESTUDANTE_VERIFICADO = 'meleva-estudante-verificado';

// Preço do plano Conforto: único calculado por distância (os demais são fixos)
const CONFORTO_TARIFA_BASE = 900;
const CONFORTO_PRECO_POR_KM = 550;

let map;

// ===== Mapa =====
function initMap(origem, destino) {
  const centro = origem ? [origem.lat, origem.lng] : HUAMBO_CENTRO;

  map = L.map('map', {
    zoomControl: false,
    attributionControl: true,
    dragging: false,
    scrollWheelZoom: false,
    doubleClickZoom: false,
    touchZoom: false,
  }).setView(centro, 14);

  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    subdomains: 'abcd',
    maxZoom: 20,
  }).addTo(map);

  if (!origem || !destino) return;

  const iconeOrigem = L.divIcon({
    className: '',
    html: `<div style="width:14px;height:14px;border-radius:50%;background:${COR_ACCENT};box-shadow:0 0 0 6px rgba(93,212,40,0.2)"></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
  const iconeDestino = L.divIcon({
    className: '',
    html: `<svg width="26" height="26" viewBox="0 0 26 26" fill="none"><circle cx="13" cy="13" r="9" fill="${COR_SUPERFICIE}" stroke="${COR_ACCENT}" stroke-width="2.5"/><circle cx="13" cy="13" r="3.5" fill="${COR_ACCENT}"/></svg>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });

  L.marker([origem.lat, origem.lng], { icon: iconeOrigem, interactive: false }).addTo(map);
  L.marker([destino.lat, destino.lng], { icon: iconeDestino, interactive: false }).addTo(map);

  L.polyline(
    [
      [origem.lat, origem.lng],
      [destino.lat, destino.lng],
    ],
    { color: COR_ACCENT, weight: 4, opacity: 0.85, dashArray: '1, 8', lineCap: 'round' }
  ).addTo(map);

  const bounds = L.latLngBounds([
    [origem.lat, origem.lng],
    [destino.lat, destino.lng],
  ]);
  map.fitBounds(bounds, { padding: [50, 50] });
}

function formatKz(num) {
  return Math.round(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

document.addEventListener('DOMContentLoaded', () => {
  // ===== Carregar dados da viagem (vindos de Solicitar viagem) =====
  let viagem = null;
  try {
    viagem = JSON.parse(sessionStorage.getItem(CHAVE_VIAGEM_ATUAL));
  } catch (erro) {
    console.error('Erro ao ler dados da viagem:', erro);
  }

  if (viagem) {
    document.getElementById('plano-origin-value').textContent = viagem.origem.label;

    let textoDestino = viagem.destino.nome;
    if (viagem.referencia) textoDestino += ` (${viagem.referencia})`;
    document.getElementById('plano-dest-value').textContent = textoDestino;

    if (typeof viagem.distanciaKm === 'number') {
      document.getElementById('stat-distance').textContent = `${viagem.distanciaKm.toFixed(1).replace('.', ',')} km`;
    }
    if (typeof viagem.tempoMin === 'number') {
      document.getElementById('stat-time').textContent = `${viagem.tempoMin} min`;
    }

    // Preço do Conforto: o único calculado por distância
    const distancia = viagem.distanciaKm || 0;
    const precoConforto = CONFORTO_TARIFA_BASE + distancia * CONFORTO_PRECO_POR_KM;
    document.getElementById('preco-conforto').textContent = `${formatKz(precoConforto)} Kz`;

    initMap(viagem.origem, viagem.destino);
  } else {
    // Sem dados de viagem (acesso direto à página): mantém os valores de exemplo do HTML
    document.getElementById('preco-conforto').textContent = '3.200 Kz';
    initMap(null, null);
  }

  // ===== Seleção de plano =====
  const cards = document.querySelectorAll('.card-item');
  const erroPlano = document.getElementById('erro-plano');

  cards.forEach((card) => {
    card.addEventListener('click', () => {
      cards.forEach((c) => c.classList.remove('selecionado'));
      card.classList.add('selecionado');
      erroPlano.hidden = true;
    });

    card.addEventListener('keydown', (evento) => {
      if (evento.key === 'Enter' || evento.key === ' ') {
        evento.preventDefault();
        card.click();
      }
    });
  });

  // ===== Verificação de estudante =====
  const avisoVerificacao = document.getElementById('aviso-verificacao-estudante');
  const estudanteVerificado = localStorage.getItem(CHAVE_ESTUDANTE_VERIFICADO) === 'true';

  if (estudanteVerificado) {
    avisoVerificacao.classList.add('oculto');
  }

  // ===== Confirmar pedido =====
  document.getElementById('confirmac-btn').addEventListener('click', () => {
    const cardSelecionado = document.querySelector('.card-item.selecionado');

    if (!cardSelecionado) {
      erroPlano.textContent = 'Escolha um plano para continuar.';
      erroPlano.hidden = false;
      return;
    }

    const plano = cardSelecionado.dataset.plano;

    if (plano === 'estudante' && !estudanteVerificado) {
      erroPlano.textContent = 'Verifique a sua conta como estudante para usar este plano.';
      erroPlano.hidden = false;
      avisoVerificacao.classList.add('destaque');
      avisoVerificacao.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => avisoVerificacao.classList.remove('destaque'), 1500);
      return;
    }

    erroPlano.hidden = true;

    const precoTexto =
      plano === 'conforto'
        ? document.getElementById('preco-conforto').textContent
        : cardSelecionado.querySelector('.card-price span').textContent;

    if (viagem) {
      viagem.plano = {
        tipo: plano,
        nome: cardSelecionado.querySelector('h3').textContent,
        preco: precoTexto,
      };
      sessionStorage.setItem(CHAVE_VIAGEM_ATUAL, JSON.stringify(viagem));
    }

    window.location.href = 'procurando-motorista.html';
  });

  document.getElementById('back-btn').addEventListener('click', () => {
    history.back();
  });
});
