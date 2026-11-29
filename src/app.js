// (patch: conectar botón Exportar portafolio a /portafolio)
// Busca el botón existente y le asigna href + target.

const exportBtn = document.querySelector('[data-export-portfolio], #export-portfolio, a[href*="export"]');

if (exportBtn) {
  exportBtn.setAttribute('href', '/portafolio');
  exportBtn.setAttribute('target', '_blank');
  exportBtn.setAttribute('rel', 'noopener');
}
