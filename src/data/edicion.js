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
    trio: ['brotherhood-fight-center', 'escudo-te-la-jugai', 'kem-ccu'],
  },

  /** Ensayo editorial que conecta la roca costera con el muro interior en Inicio. */
  ensayoRocaMuro: {
    eyebrow: 'Ensayo visual',
    title: 'De la roca al muro',
    text: 'Entre el granito húmedo de la costa y el muro interior de Santiago cambia el escenario, pero la lectura es la misma: tensión, distancia, luz que recorta el cuerpo y el instante justo antes de soltarse.',
  },

  /** Curación de fotografías independientes en Inicio (variantes optimizadas vía resolveOptimizedImage). */
  fotosInicio: [
    {
      src: '/src/assets/images/serie_litoral_rocas_mar_1795740797908.jpg',
      title: 'Litoral Central — Serie Costera',
      caption: 'Cantil de granito costero frente a rompiente fría del Pacífico.',
      year: '2026',
      slot: 'fv-photo-slot--lead',
      aspect: 'aspect-[4/3]',
      objectPos: 'object-center',
      sizes: '(max-width: 767px) 94vw, 56vw',
      projectId: 'litoral-central',
    },
    {
      src: '/src/assets/images/serie_retrato_calle_santiago_1795740798081.jpg',
      title: 'Retrato Urbano & Autorregistro',
      caption: 'Cuerpo entero frente a arquitectura brutalista de hormigón claro.',
      year: '2026',
      slot: 'fv-photo-slot--tall',
      aspect: 'aspect-[3/4]',
      objectPos: 'object-[50%_18%]',
      sizes: '(max-width: 767px) 94vw, 34vw',
      projectId: 'retrato-urbano',
    },
    {
      src: '/src/assets/images/foto_producto_minimalista_1795717557235.jpg',
      title: 'La Pata — Objeto & Luz',
      caption: 'Puesta minimalista con control especular en barra urbana.',
      year: '2026',
      slot: 'fv-photo-slot--square',
      aspect: 'aspect-square',
      objectPos: 'object-center',
      sizes: '(max-width: 767px) 94vw, 32vw',
      projectId: 'la-pata-mut',
    },
    {
      src: '/src/assets/images/foto_editorial_santiago_1795717213462.jpg',
      title: 'Estudio Editorial — Santiago',
      caption: 'Presencia escénica en luz fría sobre arquitectura brutalista.',
      year: '2025',
      slot: 'fv-photo-slot--side',
      aspect: 'aspect-[3/4]',
      objectPos: 'object-[50%_18%]',
      sizes: '(max-width: 767px) 94vw, 38vw',
      projectId: 'planta-mundo',
    },
  ],

  /**
   * Puerta de revisión de video.
   * Por defecto en `false` para enlaces de muestra o pendientes de confirmación por Renato.
   * En particular, zona-boulder-casa-rengo, escudo-te-la-jugai y kem-ccu apuntan a URLs de muestra.
   * @type {Record<string, boolean>}
   */
  videosRevisados: {
    'titanes-del-mar': false,
    'zona-boulder-casa-rengo': false,
    'brotherhood-fight-center': false,
    'escudo-te-la-jugai': false,
    'kem-ccu': false,
    'birthday-timetravel': false,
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
