document.addEventListener('DOMContentLoaded', () => {
  const CHAVE_ARMAZENAMENTO = 'meleva-perfil';

  const botaoEditar = document.getElementById('perfil-botao-editar');
  const botaoCancelar = document.getElementById('perfil-botao-cancelar');
  const botaoGuardar = document.getElementById('perfil-botao-guardar');
  const acoesEdicao = document.getElementById('perfil-acoes-edicao');

  const inputNome = document.getElementById('perfil-input-nome');
  const inputTelefone = document.getElementById('perfil-input-telefone');
  const inputEmail = document.getElementById('perfil-input-email');
  const camposEditaveis = [inputNome, inputTelefone, inputEmail];

  const nomeExibicao = document.getElementById('perfil-nome-exibicao');
  const foto = document.getElementById('perfil-foto');
  const botaoEditarFoto = document.getElementById('perfil-editar-foto');
  const inputFoto = document.getElementById('perfil-input-foto');

  const toast = document.getElementById('perfil-toast');
  const botaoSair = document.getElementById('perfil-botao-sair');

  let valoresAntesDaEdicao = {};

  // ===== Carregar dados guardados (se existirem) =====
  function carregarPerfil() {
    const dados = localStorage.getItem(CHAVE_ARMAZENAMENTO);
    if (!dados) return;

    try {
      const perfil = JSON.parse(dados);
      if (perfil.nome) {
        inputNome.value = perfil.nome;
        nomeExibicao.textContent = perfil.nome;
      }
      if (perfil.telefone) inputTelefone.value = perfil.telefone;
      if (perfil.email) inputEmail.value = perfil.email;
      if (perfil.foto) foto.src = perfil.foto;
    } catch (erro) {
      console.error('Erro ao carregar perfil guardado:', erro);
    }
  }

  function guardarPerfilNoArmazenamento() {
    const perfil = {
      nome: inputNome.value.trim(),
      telefone: inputTelefone.value.trim(),
      email: inputEmail.value.trim(),
      foto: foto.getAttribute('src'),
    };
    localStorage.setItem(CHAVE_ARMAZENAMENTO, JSON.stringify(perfil));
  }

  // ===== Alternar modo de edição =====
  function entrarModoEdicao() {
    valoresAntesDaEdicao = {
      nome: inputNome.value,
      telefone: inputTelefone.value,
      email: inputEmail.value,
    };

    camposEditaveis.forEach((campo) => (campo.disabled = false));
    acoesEdicao.hidden = false;
    botaoEditar.hidden = true;
    inputNome.focus();
  }

  function sairModoEdicao() {
    camposEditaveis.forEach((campo) => (campo.disabled = true));
    acoesEdicao.hidden = true;
    botaoEditar.hidden = false;
  }

  function mostrarToast(mensagem) {
    toast.textContent = mensagem;
    toast.hidden = false;
    clearTimeout(mostrarToast._timer);
    mostrarToast._timer = setTimeout(() => {
      toast.hidden = true;
    }, 2500);
  }

  botaoEditar.addEventListener('click', entrarModoEdicao);

  botaoCancelar.addEventListener('click', () => {
    inputNome.value = valoresAntesDaEdicao.nome;
    inputTelefone.value = valoresAntesDaEdicao.telefone;
    inputEmail.value = valoresAntesDaEdicao.email;
    sairModoEdicao();
  });

  botaoGuardar.addEventListener('click', () => {
    const nome = inputNome.value.trim();
    const telefone = inputTelefone.value.trim();
    const email = inputEmail.value.trim();

    if (!nome) {
      mostrarToast('O nome não pode ficar vazio');
      inputNome.focus();
      return;
    }

    if (email && !email.includes('@')) {
      mostrarToast('Introduza um email válido');
      inputEmail.focus();
      return;
    }

    nomeExibicao.textContent = nome;
    guardarPerfilNoArmazenamento();
    sairModoEdicao();
    mostrarToast('Alterações guardadas com sucesso');
  });

  // ===== Alterar foto de perfil =====
  botaoEditarFoto.addEventListener('click', () => {
    inputFoto.click();
  });

  inputFoto.addEventListener('change', (evento) => {
    const arquivo = evento.target.files[0];
    if (!arquivo) return;

    if (!arquivo.type.startsWith('image/')) {
      mostrarToast('Escolha um ficheiro de imagem válido');
      return;
    }

    const leitor = new FileReader();
    leitor.onload = () => {
      foto.src = leitor.result;
      guardarPerfilNoArmazenamento();
      mostrarToast('Foto de perfil atualizada');
    };
    leitor.readAsDataURL(arquivo);
  });

  // ===== Sair da conta =====
  botaoSair.addEventListener('click', () => {
    const confirmou = confirm('Tem a certeza que deseja sair da sua conta?');
    if (confirmou) {
      localStorage.removeItem(CHAVE_ARMAZENAMENTO);
      window.location.href = 'index.html';
    }
  });

  carregarPerfil();
});