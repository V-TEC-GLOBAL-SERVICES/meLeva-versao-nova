const menuBtn = document.querySelector(".btn-menu");
const sidebar = document.getElementById("sidebar-top");
const overlay = document.querySelector(".overlay");

document.addEventListener('DOMContentLoaded', () => {
  const botaoSair = document.querySelector('#logout-btn');

  if (!botaoSair) return; // segurança, caso a página não tenha o botão

  botaoSair.addEventListener('click', (evento) => {
    evento.preventDefault();

    const confirmou = confirm('Tem a certeza que deseja sair da sua conta?');
    if (confirmou) {
      localStorage.removeItem('meleva-perfil'); // mesma chave usada no perfil
      window.location.href = 'login.html';
    }
  });
});

menuBtn.addEventListener("click", () => {
    sidebar.classList.add("active");
    overlay.classList.add("active");
    document.body.classList.add("menu-open");
});

overlay.addEventListener("click", () => {
    sidebar.classList.remove("active");
    overlay.classList.remove("active");
    document.body.classList.remove("menu-open");
});


