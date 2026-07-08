document.addEventListener('DOMContentLoaded', () => {
  const menuLateral = document.getElementById('menu-lateral');
  const sobreposicao = document.getElementById("sobreposicao-menu");

  
  const botaoAbrirMenu = document.querySelector('.btn-menu');

  function abrirMenu() {
    menuLateral.classList.add('ativo');
    sobreposicao.classList.add('ativo');
  }

  function fecharMenu() {
    menuLateral.classList.remove('ativo');
    sobreposicao.classList.remove('ativo');
  }

  if (botaoAbrirMenu) {
    botaoAbrirMenu.addEventListener('click', abrirMenu);
  }

  sobreposicao.addEventListener('click', fecharMenu);

  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape') fecharMenu();
  });

  // Fecha o menu automaticamente ao clicar em qualquer item de navegação
  document.querySelectorAll('.menu-lateral-item a').forEach((link) => {
    link.addEventListener('click', fecharMenu);
  });

  // ===== Destacar o item correspondente à página atual =====
  const paginaAtual = window.location.pathname.split('/').pop() || 'index.html';

  document.querySelectorAll('.menu-lateral-item').forEach((item) => {
    const link = item.querySelector('a');
    const href = link ? link.getAttribute('href') : null;

    item.classList.remove('atual');
    if (href === paginaAtual) {
      item.classList.add('atual');
    }
  });

  // Expor funções globalmente, caso precise chamá-las de outro lugar (ex: onclick inline)
  window.abrirMenuLateral = abrirMenu;
  window.fecharMenuLateral = fecharMenu;
});

document.addEventListener('DOMContentLoaded', () => {
  const botaoSair = document.querySelector('#logout-btn');

  if (!botaoSair) return; // segurança, caso a página não tenha o botão

  botaoSair.addEventListener('click', (evento) => {
    evento.preventDefault();

    const confirmou = confirm('Tem a certeza que deseja sair da sua conta?');
    if (confirmou) {
      localStorage.removeItem('meleva-perfil'); // mesma chave usada no perfil
      window.location.href = 'index.html';
    }
  });
});