// @ts-check
// Capa ligera de coordinación transversal (sin fades genéricos ni blobs decorativos).

const isArtePage = document.body.classList.contains('arte-page');

if (!isArtePage) {
  document.documentElement.dataset.fvPerfReady = '1';
}
