// @ts-check

/**
 * ============================================================================
 * 02. ARCHIVO FOTOGRÁFICO MULTIFOTO — FOLLERTVISIONS®
 * Estructura ordenada por series/proyectos para agregar múltiples fotos por
 * rodaje o sesión sin duplicar metadatos repetitivos.
 *
 * Para sumar nuevas tandas de fotos:
 * Agrega un objeto en PHOTO_SERIES o suma tomas dentro de `frames[]`.
 * El catálogo calcula automáticamente los filtros de Fecha, Tema y Proyecto.
 * ============================================================================
 * @typedef {import('./videos.js').WorkItem} WorkItem
 *
 * @typedef {Object} PhotoFrameInput
 * @property {string} id
 * @property {string} src
 * @property {string} caption
 * @property {"4:5" | "3:4" | "4:3" | "16:9" | "1:1" | "9:16"} [orientation]
 * @property {string} [camera]
 * @property {boolean} [featured]
 * @property {number} [order]
 *
 * @typedef {Object} PhotoSeries
 * @property {string} seriesCode
 * @property {string} projectId
 * @property {string} project
 * @property {string} theme
 * @property {string} date       Formato YYYY-MM para orden cronológico exacto
 * @property {string} dateLabel  Etiqueta visible (ej. "Abr 2026")
 * @property {string} year
 * @property {string} client
 * @property {string} location
 * @property {string} role
 * @property {string} camera
 * @property {string} summary
 * @property {PhotoFrameInput[]} frames
 *
 * @typedef {Object} PhotoFrame
 * @property {string} id
 * @property {string} seriesCode
 * @property {string} projectId
 * @property {string} project
 * @property {string} theme
 * @property {string} date
 * @property {string} dateLabel
 * @property {string} year
 * @property {string} client
 * @property {string} location
 * @property {string} role
 * @property {string} camera
 * @property {string} src
 * @property {string} caption
 * @property {string} orientation
 * @property {number} frameIndex
 * @property {number} seriesTotal
 * @property {boolean} [featured]
 * @property {number} [order]
 */

/** @type {PhotoSeries[]} */
export const PHOTO_SERIES = [
  {
    seriesCode: '06',
    projectId: 'casa-rengo',
    project: 'Casa Rengo — Inauguración',
    theme: 'Deporte',
    date: '2026-04',
    dateLabel: 'Abr 2026',
    year: '2026',
    client: 'Zona Boulder',
    location: 'Ñuñoa, Santiago',
    role: 'Fotografía Documental',
    camera: 'Leica 35mm · f/2.0',
    summary:
      'Registro documental de escalada indoor en Ñuñoa. Tensión física, magnesio en suspensión y geometría arquitectónica.',
    frames: [
      {
        id: 'CR-01',
        src: '/src/assets/images/foto_deporte_boulder_1795717214767.jpg',
        caption: 'Lectura de ruta bajo luz cenital y polvo de magnesio en suspensión.',
        orientation: '4:3',
      },
      {
        id: 'CR-02',
        src: '/src/assets/images/serie_boulder_chalk_grip_1795740797542.jpg',
        caption: 'Plano detalle de agarre sobre volumen geométrico de hormigón.',
        orientation: '3:4',
        featured: true,
        order: 2,
      },
      {
        id: 'CR-03',
        src: '/src/assets/images/cover_zona_boulder_1795716797906.jpg',
        caption: 'Escala espacial de la nave principal durante sesión inaugural.',
        orientation: '16:9',
      },
    ],
  },
  {
    seriesCode: '07',
    projectId: 'litoral-central',
    project: 'Litoral Central — Serie Costera',
    theme: 'Editorial',
    date: '2026-03',
    dateLabel: 'Mar 2026',
    year: '2026',
    client: 'Archivo Personal',
    location: 'El Quisco — Algarrobo',
    role: 'Fotografía Editorial',
    camera: 'Formato Medio 6x7 · 90mm',
    summary:
      'Exploración visual entre El Quisco y Algarrobo. Luz dura de tarde y narrativa silenciosa de borde costero.',
    frames: [
      {
        id: 'LC-01',
        src: '/src/assets/images/reel_elquisco_vertical_1795717213334.jpg',
        caption: 'Silueta y horizonte limpio con luz oblicua de última hora.',
        orientation: '4:5',
      },
      {
        id: 'LC-02',
        src: '/src/assets/images/serie_litoral_rocas_mar_1795740797908.jpg',
        caption: 'Cantil de granito costero frente a rompiente fría del Pacífico.',
        orientation: '4:3',
        featured: true,
        order: 3,
      },
    ],
  },
  {
    seriesCode: '08',
    projectId: 'la-pata-mut',
    project: 'La Pata — Mercado Urbano Tobalaba',
    theme: 'Producto',
    date: '2026-02',
    dateLabel: 'Feb 2026',
    year: '2026',
    client: 'La Pata (MUT)',
    location: 'Providencia, Santiago',
    role: 'Fotografía Comercial & Producto',
    camera: '50mm · Luz Direccional',
    summary:
      'Fotografía comercial y gastronómica en Santiago. Control de luz para destacar textura y color en entorno urbano.',
    frames: [
      {
        id: 'LP-01',
        src: '/src/assets/images/foto_producto_minimalista_1795717557235.jpg',
        caption: 'Puesta minimalista de producto con control especular en barra.',
        orientation: '1:1',
        featured: true,
        order: 4,
      },
      {
        id: 'LP-02',
        src: '/src/assets/images/serie_gastronomia_mut_1795740799151.jpg',
        caption: 'Servicio sobre hormigón visto y acero cepillado en mercado urbano.',
        orientation: '3:4',
      },
    ],
  },
  {
    seriesCode: '09',
    projectId: 'retrato-urbano',
    project: 'Retrato Urbano — Santiago',
    theme: 'Retrato',
    date: '2026-01',
    dateLabel: 'Ene 2026',
    year: '2026',
    client: 'Editorial / Personal',
    location: 'Santiago Centro',
    role: 'Retrato & Dirección',
    camera: '85mm · f/2.8',
    summary:
      'Estudio de carácter con estética streetwear. Luz direccional y encuadre cerrado priorizando actitud y presencia.',
    frames: [
      {
        id: 'RU-01',
        src: '/src/assets/images/foto_retrato_estudio_1795717215359.jpg',
        caption: 'Retrato cerrado de mirada firme con contraste lateral controlado.',
        orientation: '4:5',
      },
      {
        id: 'RU-02',
        src: '/src/assets/images/serie_retrato_calle_santiago_1795740798081.jpg',
        caption: 'Cuerpo entero frente a arquitectura brutalista de hormigón claro.',
        orientation: '3:4',
        featured: true,
        order: 5,
      },
    ],
  },
  {
    seriesCode: '10',
    projectId: 'titanes-del-mar',
    project: 'Titanes del Mar — Bloque Exterior',
    theme: 'Deporte',
    date: '2025-12',
    dateLabel: 'Dic 2025',
    year: '2025',
    client: 'Zona Boulder',
    location: 'Litoral Central',
    role: 'Fotografía Deportiva',
    camera: '70-200mm · 1/2000s',
    summary:
      'Acción deportiva en roca natural frente al Pacífico. Obturación rápida para congelar el movimiento crítico en ruta.',
    frames: [
      {
        id: 'TM-D01',
        src: 'https://drive.google.com/thumbnail?id=1ENYbTePkMdtzL8FLpDD77NSpWnISxjxa&sz=w2000',
        caption: 'Titanes del Mar — imagen 01',
        orientation: '16:9',
        featured: true,
        order: 1,
      },
      {
        id: 'TM-D02',
        src: 'https://drive.google.com/thumbnail?id=1zL4llTDqbU_FXqwbC_bIS7C4dDVGbeX7&sz=w2000',
        caption: 'Titanes del Mar — imagen 02',
        orientation: '16:9',
      },
      {
        id: 'TM-D03',
        src: 'https://drive.google.com/thumbnail?id=1oGlmeuIDMGUiJFdZfE6p5b1EWrxfk11K&sz=w2000',
        caption: 'Titanes del Mar — imagen 03',
        orientation: '16:9',
      },
      {
        id: 'TM-D04',
        src: 'https://drive.google.com/thumbnail?id=1rRkLZaWoR0IBonW_4xMWQrlntYhC4TZ0&sz=w2000',
        caption: 'Titanes del Mar — imagen 04',
        orientation: '16:9',
      },
      {
        id: 'TM-D05',
        src: 'https://drive.google.com/thumbnail?id=1dGJnmgAZKGEXFNq08NAdlgMQillJglR7&sz=w2000',
        caption: 'Titanes del Mar — imagen 05',
        orientation: '16:9',
      },
      {
        id: 'TM-D06',
        src: 'https://drive.google.com/thumbnail?id=1rGxp315kDcuswMljejtXKiuyWj_7J3XA&sz=w2000',
        caption: 'Titanes del Mar — imagen 06',
        orientation: '16:9',
      },
      {
        id: 'TM-D07',
        src: 'https://drive.google.com/thumbnail?id=14ltAUWO1ls4hJr1EiFdj_rwONAmI9bW2&sz=w2000',
        caption: 'Titanes del Mar — imagen 07',
        orientation: '16:9',
      },
      {
        id: 'TM-01',
        src: '/src/assets/images/cover_titanes_mar_1795716797957.jpg',
        caption: 'Lance en bloque exterior con rompiente oceánica al fondo.',
        orientation: '4:3',
      },
      {
        id: 'TM-02',
        src: '/src/assets/images/cover_brotherhood_fight_1795716798496.jpg',
        caption: 'Preparación y foco físico previo a la ronda eliminatoria.',
        orientation: '16:9',
      },
    ],
  },
  {
    seriesCode: '11',
    projectId: 'planta-mundo',
    project: 'Planta Mundo — Catálogo Botánico',
    theme: 'Producto',
    date: '2025-10',
    dateLabel: 'Oct 2025',
    year: '2025',
    client: 'Planta Mundo',
    location: 'Santiago, CL',
    role: 'Dirección de Arte & Producto',
    camera: 'Macro 90mm · Difusión Natural',
    summary:
      'Dirección de arte y fotografía de producto orgánico, equilibrando luz natural suave y composición limpia.',
    frames: [
      {
        id: 'PM-01',
        src: '/src/assets/images/foto_editorial_santiago_1795717213462.jpg',
        caption: 'Composición botánica en luz natural difundida sobre base mineral.',
        orientation: '3:4',
        featured: true,
        order: 6,
      },
      {
        id: 'PM-02',
        src: '/src/assets/images/foto_producto_lente_1795717214582.jpg',
        caption: 'Detalle de textura orgánica y óptica de estudio limpia.',
        orientation: '4:3',
      },
    ],
  },
];

/**
 * Arreglo plano de todas las fotografías individuales derivadas de PHOTO_SERIES,
 * ordenado por fecha descendente para alimentar filtros de Fecha, Tema y Proyecto.
 * @type {PhotoFrame[]}
 */
export const PHOTO_FRAMES = PHOTO_SERIES.flatMap((series) =>
  series.frames.map((frame, idx) => ({
    id: frame.id,
    seriesCode: series.seriesCode,
    projectId: series.projectId,
    project: series.project,
    theme: series.theme,
    date: series.date,
    dateLabel: series.dateLabel,
    year: series.year,
    client: series.client,
    location: series.location,
    role: series.role,
    camera: frame.camera || series.camera,
    src: frame.src,
    caption: frame.caption,
    orientation: frame.orientation || '4:5',
    frameIndex: idx + 1,
    seriesTotal: series.frames.length,
    featured: Boolean(frame.featured),
    order: frame.order,
  }))
);

const SERIES_PALETTES = {
  'casa-rengo': ['#2E261F', '#8C5A3C', '#141311'],
  'litoral-central': ['#1E282E', '#6D685E', '#C7BFB0'],
  'la-pata-mut': ['#33281E', '#9B7A54', '#161412'],
  'retrato-urbano': ['#222220', '#69665F', '#111110'],
  'titanes-del-mar': ['#16232B', '#4A5D68', '#D8CFC2'],
  'planta-mundo': ['#1F2921', '#5D6E59', '#D6D1C6'],
};

/**
 * Representación resumida por serie fotográfica para compatibilidad con WORKS
 * @type {WorkItem[]}
 */
export const PHOTO_WORKS = PHOTO_SERIES.map((series) => ({
  id: series.seriesCode,
  projectId: series.projectId,
  type: 'PHOTO',
  title: series.project,
  displayTitle: series.project,
  hook: series.summary,
  client: series.client,
  platform: series.theme,
  year: series.year,
  date: series.date,
  dateLabel: series.dateLabel,
  location: series.location,
  role: series.role,
  format: `${series.frames.length} tomas · ${series.camera}`,
  orientation: series.frames[0]?.orientation || '4:5',
  cover: series.frames[0]?.src || '',
  videoUrl: '',
  ambientPalette: /** @type {[string, string, string]} */ (
    SERIES_PALETTES[/** @type {keyof typeof SERIES_PALETTES} */ (series.projectId)] || ['#1A1917', '#5E5B54', '#0B0B0A']
  ),
  brief: series.summary,
  execution: `${series.frames.length} fotografías catalogadas en ${series.location}.`,
  tags: ['FOTOGRAFÍA', series.theme],
  gallery: series.frames.map((frame) => ({
    src: frame.src,
    caption: frame.caption,
    orientation: frame.orientation || '4:5',
    alt: `${series.project} — ${frame.caption}`,
    featured: Boolean(frame.featured),
    order: frame.order,
  })),
}));
