document.addEventListener('DOMContentLoaded', () => {
  const CHAVE_UTILIZADORES = 'meleva-utilizadores';
  const CHAVE_SESSAO = 'meleva-sessao';

  const formulario = document.getElementById('formulario-alterar-senha');
  if (!formulario) return;

  const erro = document.getElementById('erro-alterar-senha');
  const sucesso = document.getElementById('sucesso-alterar-senha');

  function mostrarErro(mensagem) {
    sucesso.hidden = true;
    erro.textContent = mensagem;
    erro.hidden = false;
  }

  function mostrarSucesso(mensagem) {
    erro.hidden = true;
    sucesso.textContent = mensagem;
    sucesso.hidden = false;
  }

  function obterUtilizadores() {
    try {
      return JSON.parse(localStorage.getItem(CHAVE_UTILIZADORES)) || [];
    } catch (erroLeitura) {
      console.error('Erro ao ler utilizadores guardados:', erroLeitura);
      return [];
    }
  }

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();

    const senhaAtual = document.getElementById('senha-atual').value;
    const novaSenha = document.getElementById('nova-senha').value;
    const confirmarNovaSenha = document.getElementById('confirmar-nova-senha').value;

    if (!senhaAtual || !novaSenha || !confirmarNovaSenha) {
      mostrarErro('Preencha todos os campos.');
      return;
    }

    if (novaSenha.length < 6 || !/[a-zA-Z]/.test(novaSenha) || !/[0-9]/.test(novaSenha)) {
      mostrarErro('A nova senha deve ter pelo menos 6 caracteres, com letras e números.');
      return;
    }

    if (novaSenha !== confirmarNovaSenha) {
      mostrarErro('As senhas não coincidem.');
      return;
    }

    const emailSessao = localStorage.getItem(CHAVE_SESSAO);
    const utilizadores = obterUtilizadores();
    const indice = utilizadores.findIndex((u) => u.email === emailSessao);

    if (indice === -1) {
      mostrarErro('Não foi possível confirmar a sua sessão. Inicie sessão novamente.');
      return;
    }

    if (utilizadores[indice].senha !== senhaAtual) {
      mostrarErro('A senha atual está incorreta.');
      return;
    }

    if (novaSenha === senhaAtual) {
      mostrarErro('A nova senha deve ser diferente da senha atual.');
      return;
    }

    utilizadores[indice].senha = novaSenha;
    localStorage.setItem(CHAVE_UTILIZADORES, JSON.stringify(utilizadores));

    mostrarSucesso('Senha alterada com sucesso.');
    formulario.reset();

    setTimeout(() => {
      window.location.href = 'perfil.html';
    }, 1500);
  });
});
