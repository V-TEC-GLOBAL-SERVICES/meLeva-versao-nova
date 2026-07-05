document.addEventListener('DOMContentLoaded', () => {
  const abas = document.querySelectorAll('.aba-viagem');
  const itens = document.querySelectorAll('.viagem-item');
  const listaViagens = document.getElementById('lista-viagens');
  const estadoVazio = document.getElementById('estado-vazio');

  function aplicarFiltro(filtro) {
    let visiveis = 0;

    itens.forEach((item) => {
      const status = item.dataset.status;
      const corresponde = filtro === 'todas' || status === filtro.replace('concluidas', 'concluida').replace('canceladas', 'cancelada');

      item.style.display = corresponde ? 'flex' : 'none';
      if (corresponde) visiveis++;
    });

    const semResultados = visiveis === 0;
    listaViagens.hidden = semResultados;
    estadoVazio.hidden = !semResultados;
  }

  abas.forEach((aba) => {
    aba.addEventListener('click', () => {
      abas.forEach((item) => item.classList.remove('ativa'));
      aba.classList.add('ativa');
      aplicarFiltro(aba.dataset.filtro);
    });
  });

  // Filtro inicial (aba "Todas" já vem marcada como ativa no HTML)
  const abaAtiva = document.querySelector('.aba-viagem.ativa');
  aplicarFiltro(abaAtiva ? abaAtiva.dataset.filtro : 'todas');
});