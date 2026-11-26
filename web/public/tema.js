// Roda antes do bundle: aplica o tema que a pessoa fixou, se houver.
// Sem escolha salva, o CSS segue o sistema (prefers-color-scheme).
(function () {
  try {
    var tema = localStorage.getItem('papiro-tema');
    if (tema === 'dark' || tema === 'light') {
      document.documentElement.dataset.theme = tema;
    }
  } catch (erro) {
    // Armazenamento bloqueado: fica o tema do sistema.
  }
})();
