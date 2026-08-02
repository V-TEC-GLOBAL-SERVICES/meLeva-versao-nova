document.addEventListener('DOMContentLoaded', () => {
  const abas = document.querySelectorAll('.aba-notificacao');
  const itens = document.querySelectorAll('.notificacao-item');
  const lista = document.getElementById('lista-notificacoes');
  const estadoVazio = document.getElementById('estado-vazio-notificacoes');
  const botaoMarcarLidas = document.getElementById('botao-marcar-lidas');

  function aplicarFiltro(filtro) {
    let visiveis = 0;

    itens.forEach((item) => {
      const lida = item.dataset.lida === 'true';
      const corresponde = filtro === 'todas' || !lida;

      item.style.display = corresponde ? 'flex' : 'none';
      if (corresponde) visiveis++;
    });

    const semResultados = visiveis === 0;
    lista.hidden = semResultados;
    estadoVazio.hidden = !semResultados;
  }

  function filtroAtivo() {
    const aba = document.querySelector('.aba-notificacao.ativa');
    return aba ? aba.dataset.filtro : 'todas';
  }

  abas.forEach((aba) => {
    aba.addEventListener('click', () => {
      abas.forEach((item) => item.classList.remove('ativa'));
      aba.classList.add('ativa');
      aplicarFiltro(aba.dataset.filtro);
    });
  });

  // Marcar uma notificação como lida ao clicar nela
  itens.forEach((item) => {
    item.addEventListener('click', () => {
      item.dataset.lida = 'true';
      item.classList.remove('nao-lida');
      const ponto = item.querySelector('.notificacao-ponto');
      if (ponto) ponto.remove();

      // Se a aba "Não lidas" estiver ativa, reaplica o filtro pra sumir a notificação já lida
      if (filtroAtivo() === 'nao-lidas') {
        aplicarFiltro('nao-lidas');
      }
    });
  });

  // Marcar todas como lidas
  botaoMarcarLidas.addEventListener('click', () => {
    itens.forEach((item) => {
      item.dataset.lida = 'true';
      item.classList.remove('nao-lida');
      const ponto = item.querySelector('.notificacao-ponto');
      if (ponto) ponto.remove();
    });
    aplicarFiltro(filtroAtivo());
  });

  aplicarFiltro(filtroAtivo());
});
