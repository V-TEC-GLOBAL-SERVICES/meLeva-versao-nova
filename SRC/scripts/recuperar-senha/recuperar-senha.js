document.addEventListener('DOMContentLoaded', () => {
  const CHAVE_UTILIZADORES = 'meleva-utilizadores';

  const etapas = document.querySelectorAll('.etapa-recuperacao');
  let codigoGerado = null;
  let identificadorAtual = null;

  function irParaEtapa(etapa) {
    etapas.forEach((el) => {
      el.classList.toggle('ativa', el.dataset.etapa === String(etapa));
    });
    window.scrollTo(0, 0);
  }

  function mostrarErro(elemento, mensagem) {
    elemento.textContent = mensagem;
    elemento.hidden = false;
  }

  function obterUtilizadores() {
    try {
      return JSON.parse(localStorage.getItem(CHAVE_UTILIZADORES)) || [];
    } catch (erro) {
      console.error('Erro ao ler utilizadores guardados:', erro);
      return [];
    }
  }

  function gerarEEnviarCodigo() {
    codigoGerado = String(Math.floor(100000 + Math.random() * 900000));
    // Simulação: sem backend/serviço de e-mail/SMS real, o código só aparece no console.
    console.info(`[meLeva] Código de recuperação para ${identificadorAtual}: ${codigoGerado}`);
  }

  // ===== Passo 1: pedir código =====
  const formularioPedirCodigo = document.getElementById('formulario-pedir-codigo');
  const erroPedirCodigo = document.getElementById('erro-pedir-codigo');

  formularioPedirCodigo.addEventListener('submit', (evento) => {
    evento.preventDefault();
    erroPedirCodigo.hidden = true;

    const identificador = document.getElementById('recuperar-identificador').value.trim();
    if (!identificador) {
      mostrarErro(erroPedirCodigo, 'Informe o seu telefone ou e-mail.');
      return;
    }

    const utilizadores = obterUtilizadores();
    const existe = utilizadores.some(
      (u) => u.email.toLowerCase() === identificador.toLowerCase() || u.telefone === identificador
    );

    if (!existe) {
      mostrarErro(erroPedirCodigo, 'Não encontrámos nenhuma conta com esse telefone/e-mail.');
      return;
    }

    identificadorAtual = identificador;
    document.getElementById('destino-codigo').textContent = identificador;

    gerarEEnviarCodigo();
    irParaEtapa(2);
  });

  // ===== Passo 2: código + nova senha =====
  const formularioRedefinir = document.getElementById('formulario-redefinir-senha');
  const erroRedefinir = document.getElementById('erro-redefinir-senha');

  formularioRedefinir.addEventListener('submit', (evento) => {
    evento.preventDefault();
    erroRedefinir.hidden = true;

    const codigo = document.getElementById('codigo-verificacao').value.trim();
    const novaSenha = document.getElementById('nova-senha-recuperacao').value;
    const confirmarSenha = document.getElementById('confirmar-senha-recuperacao').value;

    if (!codigo || !novaSenha || !confirmarSenha) {
      mostrarErro(erroRedefinir, 'Preencha todos os campos.');
      return;
    }

    if (codigo !== codigoGerado) {
      mostrarErro(erroRedefinir, 'Código incorreto. Verifique e tente novamente.');
      return;
    }

    if (novaSenha.length < 6 || !/[a-zA-Z]/.test(novaSenha) || !/[0-9]/.test(novaSenha)) {
      mostrarErro(erroRedefinir, 'A senha deve ter pelo menos 6 caracteres, com letras e números.');
      return;
    }

    if (novaSenha !== confirmarSenha) {
      mostrarErro(erroRedefinir, 'As senhas não coincidem.');
      return;
    }

    const utilizadores = obterUtilizadores();
    const indice = utilizadores.findIndex(
      (u) => u.email.toLowerCase() === identificadorAtual.toLowerCase() || u.telefone === identificadorAtual
    );

    if (indice === -1) {
      mostrarErro(erroRedefinir, 'Não foi possível encontrar a sua conta. Tente novamente.');
      return;
    }

    utilizadores[indice].senha = novaSenha;
    localStorage.setItem(CHAVE_UTILIZADORES, JSON.stringify(utilizadores));

    irParaEtapa('sucesso');
  });

  // Reenviar código
  document.getElementById('botao-reenviar-codigo').addEventListener('click', () => {
    gerarEEnviarCodigo();
    alert('Um novo código foi enviado (ambiente de teste: veja o console).');
  });

  // Botões de mostrar/ocultar senha (mesma lógica usada em login/cadastro)
  document.querySelectorAll('.botao-olho').forEach((botao) => {
    botao.addEventListener('click', () => {
      const alvo = document.getElementById(botao.dataset.alvo);
      const icone = botao.querySelector('i');
      const vaiMostrar = alvo.type === 'password';

      alvo.type = vaiMostrar ? 'text' : 'password';
      icone.classList.toggle('fa-eye', !vaiMostrar);
      icone.classList.toggle('fa-eye-slash', vaiMostrar);
    });
  });
});
