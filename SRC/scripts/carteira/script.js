document.addEventListener('DOMContentLoaded', () => {

  // ===== Flip do cartão (frente/verso) =====
  const cartao = document.getElementById('cartao-carteira');

  cartao.addEventListener('click', () => {
    cartao.classList.toggle('virado');
  });

  // ===== Revelar número completo ao clicar nos dígitos =====
  const numeroCartao = document.getElementById('cartao-numero');
  let numeroRevelado = false;

  numeroCartao.addEventListener('click', (evento) => {
    evento.stopPropagation(); // não deixa o clique também virar o cartão

    numeroRevelado = !numeroRevelado;
    numeroCartao.textContent = numeroRevelado
      ? numeroCartao.dataset.completo
      : numeroCartao.dataset.mascarado;
  });

  // ===== Filtro do histórico de transações =====
  const abas = document.querySelectorAll('.aba-transacao');
  const itens = document.querySelectorAll('.transacao-item');
  const listaTransacoes = document.getElementById('lista-transacoes');
  const estadoVazio = document.getElementById('estado-vazio-transacoes');

  function tipoCorresponde(filtro, tipoItem) {
    if (filtro === 'todas') return true;
    if (filtro === 'entradas') return tipoItem === 'entrada';
    if (filtro === 'saidas') return tipoItem === 'saida';
    return false;
  }

  function aplicarFiltro(filtro) {
    let visiveis = 0;

    itens.forEach((item) => {
      const corresponde = tipoCorresponde(filtro, item.dataset.tipo);
      item.style.display = corresponde ? 'flex' : 'none';
      if (corresponde) visiveis++;
    });

    const semResultados = visiveis === 0;
    listaTransacoes.hidden = semResultados;
    estadoVazio.hidden = !semResultados;
  }

  abas.forEach((aba) => {
    aba.addEventListener('click', () => {
      abas.forEach((item) => item.classList.remove('ativa'));
      aba.classList.add('ativa');
      aplicarFiltro(aba.dataset.filtro);
    });
  });

  // Estado inicial (aba "Todas" já vem marcada como ativa no HTML)
  const abaAtiva = document.querySelector('.aba-transacao.ativa');
  aplicarFiltro(abaAtiva ? abaAtiva.dataset.filtro : 'todas');
});