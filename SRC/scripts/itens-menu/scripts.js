document.addEventListener('DOMContentLoaded', () => {

  // ===== Copiar código (promoções / convite) =====
  document.querySelectorAll('.botao-copiar').forEach((botao) => {
    botao.addEventListener('click', async () => {
      const codigo = botao.dataset.codigo;
      const textoOriginal = botao.textContent;

      try {
        await navigator.clipboard.writeText(codigo);
        botao.textContent = 'Copiado!';
      } catch (erro) {
        console.error('Não foi possível copiar o código:', erro);
        botao.textContent = 'Erro';
      }

      setTimeout(() => {
        botao.textContent = textoOriginal;
      }, 1800);
    });
  });

  // ===== Partilhar código de convite =====
  const botaoPartilharConvite = document.getElementById('botao-partilhar-convite');
  if (botaoPartilharConvite) {
    botaoPartilharConvite.addEventListener('click', async () => {
      const codigo = document.getElementById('codigo-convite').textContent;
      const texto = `Usa o meu código ${codigo} no app meLeva e ganha 500 Kz na tua primeira viagem!`;

      if (navigator.share) {
        try {
          await navigator.share({ text: texto });
        } catch (erro) {
          console.log('Partilha cancelada ou não suportada:', erro);
        }
      } else {
        try {
          await navigator.clipboard.writeText(texto);
          alert('Link copiado! Cole numa conversa para partilhar.');
        } catch (erro) {
          console.error('Não foi possível copiar o texto de convite:', erro);
        }
      }
    });
  }

  // ===== Acordeão de perguntas frequentes =====
  document.querySelectorAll('.faq-pergunta').forEach((pergunta) => {
    pergunta.addEventListener('click', () => {
      const item = pergunta.closest('.faq-item');
      const jaAberta = item.classList.contains('aberta');

      document.querySelectorAll('.faq-item.aberta').forEach((aberta) => {
        aberta.classList.remove('aberta');
      });

      if (!jaAberta) {
        item.classList.add('aberta');
      }
    });
  });

  // ===== Falar com o suporte =====
  const botaoFalarSuporte = document.getElementById('botao-falar-suporte');
  if (botaoFalarSuporte) {
    botaoFalarSuporte.addEventListener('click', () => {
      window.location.href = 'mailto:suporte@meleva.co.ao';
    });
  }

  // ===== Eliminar conta (confirmação) =====
  const botaoEliminarConta = document.getElementById('botao-eliminar-conta');
  if (botaoEliminarConta) {
    botaoEliminarConta.addEventListener('click', () => {
      const confirmou = confirm(
        'Tem a certeza que deseja eliminar a sua conta? Esta ação não pode ser desfeita.'
      );
      if (confirmou) {
        // Substituir por chamada real à API de eliminação de conta
        alert('Pedido de eliminação de conta enviado.');
      }
    });
  }
});