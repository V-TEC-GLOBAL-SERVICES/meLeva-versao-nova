document.addEventListener('DOMContentLoaded', () => {
  const CHAVE_UTILIZADORES = 'meleva-utilizadores';
  const CHAVE_SESSAO = 'meleva-sessao';

  // ===== Mostrar/ocultar senha (login e cadastro) =====
  document.querySelectorAll('.botao-olho').forEach((botao) => {
    botao.addEventListener('click', () => {
      const alvo = document.getElementById(botao.dataset.alvo);
      const icone = botao.querySelector('i');
      const vaiMostrar = alvo.type === 'password';

      alvo.type = vaiMostrar ? 'text' : 'password';
      icone.classList.toggle('fa-eye', !vaiMostrar);
      icone.classList.toggle('fa-eye-slash', vaiMostrar);
      botao.classList.toggle('mostrando', vaiMostrar);
    });
  });

  function obterUtilizadores() {
    try {
      return JSON.parse(localStorage.getItem(CHAVE_UTILIZADORES)) || [];
    } catch (erro) {
      console.error('Erro ao ler utilizadores guardados:', erro);
      return [];
    }
  }

  function guardarUtilizadores(lista) {
    localStorage.setItem(CHAVE_UTILIZADORES, JSON.stringify(lista));
  }

  function mostrarErro(elemento, mensagem) {
    if (!elemento) return;
    elemento.textContent = mensagem;
    elemento.hidden = false;
  }

  function ocultarErro(elemento) {
    if (!elemento) return;
    elemento.hidden = true;
  }

  // ===================== LOGIN =====================
  const formularioLogin = document.getElementById('formulario-login');
  if (formularioLogin) {
    const erroLogin = document.getElementById('login-erro');

    formularioLogin.addEventListener('submit', (evento) => {
      evento.preventDefault();
      ocultarErro(erroLogin);

      const identificador = document.getElementById('login-identificador').value.trim();
      const senha = document.getElementById('login-senha').value;

      if (!identificador || !senha) {
        mostrarErro(erroLogin, 'Preencha todos os campos.');
        return;
      }

      const utilizadores = obterUtilizadores();
      const utilizador = utilizadores.find(
        (u) =>
          (u.email.toLowerCase() === identificador.toLowerCase() || u.telefone === identificador) &&
          u.senha === senha
      );

      if (!utilizador) {
        mostrarErro(erroLogin, 'Telefone/e-mail ou senha incorretos.');
        return;
      }

      localStorage.setItem(CHAVE_SESSAO, utilizador.email);
      window.location.href = 'home.html';
    });
  }

  // ===================== CADASTRO (fluxo em passos) =====================
  const telas = document.querySelectorAll('.tela-cadastro');
  if (!telas.length) return;

  const circulos = document.querySelectorAll('.passo-circulo');
  const linhas = document.querySelectorAll('.passo-linha');
  const dadosCadastro = {};

  function irParaPasso(passo) {
    telas.forEach((tela) => {
      tela.classList.toggle('ativa', tela.dataset.passo === String(passo));
    });

    circulos.forEach((circulo) => {
      const indice = Number(circulo.dataset.indice);
      const passoAtual = Number(passo);
      circulo.classList.remove('ativo', 'concluido');

      if (!Number.isNaN(passoAtual)) {
        if (indice < passoAtual) circulo.classList.add('concluido');
        else if (indice === passoAtual) circulo.classList.add('ativo');
      } else {
        // "sucesso": todos os passos ficam marcados como concluídos
        circulo.classList.add('concluido');
      }
    });

    linhas.forEach((linha, i) => {
      const passoAtual = Number(passo);
      linha.classList.toggle('concluida', Number.isNaN(passoAtual) || passoAtual > i + 1);
    });

    window.scrollTo(0, 0);
  }

  // ----- Passo 1 -----
  const formularioPasso1 = document.getElementById('formulario-passo1');
  const erroPasso1 = document.getElementById('erro-passo1');

  formularioPasso1.addEventListener('submit', (evento) => {
    evento.preventDefault();
    ocultarErro(erroPasso1);

    const nome = document.getElementById('cadastro-nome').value.trim();
    const telefone = document.getElementById('cadastro-telefone').value.trim();
    const email = document.getElementById('cadastro-email').value.trim();
    const senha = document.getElementById('cadastro-senha').value;

    if (!nome || !telefone || !email || !senha) {
      mostrarErro(erroPasso1, 'Preencha todos os campos.');
      return;
    }
    if (!email.includes('@') || !email.includes('.')) {
      mostrarErro(erroPasso1, 'Introduza um e-mail válido.');
      return;
    }
    if (senha.length < 6 || !/[a-zA-Z]/.test(senha) || !/[0-9]/.test(senha)) {
      mostrarErro(erroPasso1, 'A senha deve ter pelo menos 6 caracteres, com letras e números.');
      return;
    }

    const utilizadores = obterUtilizadores();
    if (utilizadores.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      mostrarErro(erroPasso1, 'Já existe uma conta com este e-mail.');
      return;
    }

    Object.assign(dadosCadastro, { nome, telefone: `+244${telefone}`, email, senha });
    irParaPasso(2);
  });

  document.getElementById('voltar-passo1').addEventListener('click', () => {
    window.location.href = 'login.html';
  });

  // ----- Passo 2 -----
  const formularioPasso2 = document.getElementById('formulario-passo2');
  const erroPasso2 = document.getElementById('erro-passo2');

  formularioPasso2.addEventListener('submit', (evento) => {
    evento.preventDefault();
    ocultarErro(erroPasso2);

    const dataNascimento = document.getElementById('cadastro-data-nascimento').value;
    const sexo = document.getElementById('cadastro-sexo').value;
    const provincia = document.getElementById('cadastro-provincia').value;
    const municipio = document.getElementById('cadastro-municipio').value.trim();

    if (!dataNascimento || !provincia || !municipio) {
      mostrarErro(erroPasso2, 'Preencha os campos obrigatórios.');
      return;
    }

    Object.assign(dadosCadastro, { dataNascimento, sexo, provincia, municipio });
    irParaPasso(3);
  });

  document.getElementById('voltar-passo2').addEventListener('click', () => irParaPasso(1));

  // ----- Passo 3 -----
  const checkboxTermos = document.getElementById('aceitar-termos');
  const checkboxPrivacidade = document.getElementById('aceitar-privacidade');
  const checkboxNovidades = document.getElementById('aceitar-novidades');
  const botaoCriarConta = document.getElementById('botao-criar-conta');
  const erroPasso3 = document.getElementById('erro-passo3');

  function atualizarBotaoCriarConta() {
    botaoCriarConta.disabled = !(checkboxTermos.checked && checkboxPrivacidade.checked);
  }
  checkboxTermos.addEventListener('change', atualizarBotaoCriarConta);
  checkboxPrivacidade.addEventListener('change', atualizarBotaoCriarConta);
  atualizarBotaoCriarConta();

  document.getElementById('voltar-passo3').addEventListener('click', () => irParaPasso(2));

  botaoCriarConta.addEventListener('click', () => {
    ocultarErro(erroPasso3);

    if (!checkboxTermos.checked || !checkboxPrivacidade.checked) {
      mostrarErro(erroPasso3, 'É necessário aceitar os termos e a política de privacidade.');
      return;
    }

    const utilizadores = obterUtilizadores();
    utilizadores.push({
      ...dadosCadastro,
      newsletter: checkboxNovidades.checked,
      criadoEm: new Date().toISOString(),
    });
    guardarUtilizadores(utilizadores);
    localStorage.setItem(CHAVE_SESSAO, dadosCadastro.email);

    irParaPasso('sucesso');
  });

  // ----- Sucesso -----
  const botaoVerificarAgora = document.getElementById('botao-verificar-agora');
  if (botaoVerificarAgora) {
    botaoVerificarAgora.addEventListener('click', () => {
      window.location.href = 'verificacao-estudante.html';
    });
  }

  const botaoFazerDepois = document.getElementById('botao-fazer-depois');
  if (botaoFazerDepois) {
    botaoFazerDepois.addEventListener('click', () => {
      window.location.href = 'home.html';
    });
  }
});