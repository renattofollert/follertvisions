// @ts-check

/**
 * Configuración de curación de portada y verificación audiovisual.
 * - `destacados`: orden e IDs de obras audiovisuales mostradas en Inicio.
 * - `fotosInicio`: selección de fotografías independientes para Inicio.
 * - `videosRevisados`: habilitar a `true` SOLO cuando Renato confirme que el enlace/archivo es la pieza final correcta.
 */

export const EDICION = {
  /** IDs verificados de VIDEO_WORKS (conserva fichas e identificadores en src/data/videos.js). */
  destacados: {
    principal: 'titanes-del-mar',
    secundario: 'zona-boulder-casa-rengo',
    duo: [],
  },

  /** Ensayo editorial que conecta la roca costera con el muro interior en Inicio. */
  ensayoRocaMuro: {
    eyebrow: 'Ensayo visual',
    title: 'De la roca al muro',
    text: 'Cuando escalo, trato de anticipar dónde va a quedar mi cuerpo después del próximo movimiento. Con la cámara hago el mismo cálculo desde abajo.',
  },

  /** Curación de fotografías independientes en Inicio (variantes optimizadas vía resolveOptimizedImage). */
  fotosInicio: [
    {src:'/projects/zona-boulder/casa-rengo-muro.webp',title:'Zona Boulder',caption:'Escalador en Casa Rengo'},
    {src:'/projects/titanes-del-mar/observacion.webp',title:'Titanes del Mar',caption:'Una mirada desde el jurado'},
    {src:'/projects/versus-2026/visual.webp',title:'Versus 2026',caption:'Propuesta de vestuario'},
    {src:'/projects/viterra/ceramica.webp',title:'Viterra',caption:'Cerámica en la feria'}
  ],
  /** @type {Record<string, boolean>} */
  videosRevisados: {
    'titanes-del-mar': false,
    'zona-boulder-casa-rengo': false,
    'escudo-te-la-jugai': false,
    'birthday-timetravel': true,
  },
};

/**
 * Indica si el video asociado a un proyecto fue confirmado por Renato para reproducción.
 * @param {string | undefined | null} projectId
 * @returns {boolean}
 */
export function isVideoApproved(projectId) {
  if (!projectId) return false;
  return EDICION.videosRevisados[projectId] === true;
}
