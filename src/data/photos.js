// @ts-check

/**
 * ============================================================================
 * 02. ARCHIVO FOTOGRÁFICO EDITORIAL E INDEPENDIENTE — FOLLERTVISIONS®
 * Contiene únicamente series personales, editoriales, retrato, paisaje,
 * documental y experimentación visual.
 * REGLA CENTRAL: Cero duplicación con los Casos de Estudio comerciales.
 * ============================================================================
 * @typedef {import('./videos.js').WorkItem} WorkItem
 *
 * @typedef {"Editorial" | "Retrato" | "Paisaje" | "Documental" | "Serie personal"} EditorialCategory
 *
 * @typedef {Object} PhotoFrameInput
 * @property {string} id
 * @property {string} src
 * @property {string} caption
 * @property {EditorialCategory} [category]
 * @property {"4:5" | "3:4" | "4:3" | "16:9" | "1:1" | "9:16"} [orientation]
 * @property {string} [camera]
 * @property {boolean} [featured]
 * @property {number} [order]
 *
 * @typedef {Object} PhotoSeries
 * @property {string} seriesCode
 * @property {string} projectId
 * @property {string} project
 * @property {EditorialCategory} theme
 * @property {string} date
 * @property {string} dateLabel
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
 * @property {EditorialCategory} theme
 * @property {EditorialCategory} category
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
    seriesCode: '07',
    projectId: 'litoral-central',
    project: 'Litoral Central — Serie Costera',
    theme: 'Paisaje',
    date: '2026-03',
    dateLabel: 'Mar 2026',
    year: '2026',
    client: 'Archivo Personal',
    location: 'El Quisco — Algarrobo',
    role: 'Fotografía Editorial & Paisaje',
    camera: 'Formato Medio 6x7 · 90mm',
    summary:
      'Exploración visual entre El Quisco y Algarrobo. Luz dura de tarde y narrativa silenciosa de borde costero.',
    frames: [
      {
        id: 'LC-01',
        src: '/src/assets/images/serie_litoral_rocas_mar_1795740797908.jpg',
        caption: 'Cantil de granito costero frente a rompiente fría del Pacífico.',
        category: 'Paisaje',
        orientation: '4:3',
        featured: true,
        order: 1,
      },
      {
        id: 'LC-02',
        src: '/src/assets/images/reel_elquisco_vertical_1795717213334.jpg',
        caption: 'Silueta y horizonte limpio con luz oblicua de última hora.',
        category: 'Paisaje',
        orientation: '9:16',
        featured: true,
        order: 2,
      },
    ],
  },
  {
    seriesCode: '08',
    projectId: 'retrato-urbano',
    project: 'Retrato Urbano & Autorregistro',
    theme: 'Retrato',
    date: '2026-02',
    dateLabel: 'Feb 2026',
    year: '2026',
    client: 'Archivo Personal',
    location: 'Santiago Centro',
    role: 'Retrato & Dirección',
    camera: '85mm · f/2.8',
    summary:
      'Estudios de carácter, presencia e identidad en luz direccional y arquitectura brutalista santiaguina.',
    frames: [
      {
        id: 'RU-01',
        src: '/src/assets/images/serie_retrato_calle_santiago_1795740798081.jpg',
        caption: 'Cuerpo entero frente a arquitectura brutalista de hormigón claro.',
        category: 'Retrato',
        orientation: '3:4',
        featured: true,
        order: 3,
      },
      {
        id: 'RU-02',
        src: '/assets/aistudio/IMG_7611_e96eb861.JPEG',
        caption: 'Autorretrato monocromático en clave alta y recorte lateral.',
        category: 'Retrato',
        orientation: '3:4',
        camera: '50mm · Luz natural lateral',
        featured: true,
        order: 4,
      },
      {
        id: 'RU-03',
        src: '/src/assets/images/perfil_renato_follert_1795716799083.jpg',
        caption: 'Estudio de perfil y atmósfera minimalista en sombra suave.',
        category: 'Retrato',
        orientation: '3:4',
        order: 9,
      },
      {
        id: 'RU-04',
        src: '/src/assets/images/perfil_renato_follert_male_1795716810912.jpg',
        caption: 'Retrato de director con foco cerrado y temperatura neutra.',
        category: 'Retrato',
        orientation: '3:4',
        order: 10,
      },
    ],
  },
  {
    seriesCode: '09',
    projectId: 'la-pata-mut',
    project: 'La Pata — Mercado Urbano Tobalaba',
    theme: 'Editorial',
    date: '2026-01',
    dateLabel: 'Ene 2026',
    year: '2026',
    client: 'Editorial Urbano / MUT',
    location: 'Providencia, Santiago',
    role: 'Fotografía Editorial & Objeto',
    camera: '50mm · Luz Direccional',
    summary:
      'Observación material en entorno urbano de hormigón visto, acero cepillado y luz controlada.',
    frames: [
      {
        id: 'LP-01',
        src: '/src/assets/images/foto_producto_minimalista_1795717557235.jpg',
        caption: 'Puesta minimalista con control especular en barra urbana.',
        category: 'Editorial',
        orientation: '1:1',
        featured: true,
        order: 5,
      },
      {
        id: 'LP-02',
        src: '/src/assets/images/serie_gastronomia_mut_1795740799151.jpg',
        caption: 'Servicio sobre hormigón visto y acero cepillado en mercado urbano.',
        category: 'Documental',
        orientation: '3:4',
        order: 8,
      },
    ],
  },
  {
    seriesCode: '10',
    projectId: 'planta-mundo',
    project: 'Estudios Botánicos & Óptica',
    theme: 'Editorial',
    date: '2025-11',
    dateLabel: 'Nov 2025',
    year: '2025',
    client: 'Serie Editorial',
    location: 'Santiago, CL',
    role: 'Dirección de Arte & Macro',
    camera: 'Macro 90mm · Difusión Natural',
    summary:
      'Equilibrio entre materia orgánica, refracción óptica y luz natural difundida sobre base mineral.',
    frames: [
      {
        id: 'PM-01',
        src: '/src/assets/images/foto_editorial_santiago_1795717213462.jpg',
        caption: 'Composición botánica en luz natural difundida sobre base mineral.',
        category: 'Editorial',
        orientation: '3:4',
        featured: true,
        order: 6,
      },
      {
        id: 'PM-02',
        src: '/src/assets/images/foto_producto_lente_1795717214582.jpg',
        caption: 'Detalle de textura orgánica y superficie óptica limpia.',
        category: 'Editorial',
        orientation: '1:1',
        order: 11,
      },
    ],
  },
  {
    seriesCode: '11',
    projectId: 'taller-alerce',
    project: 'Taller Alerce — Oficio & Materia',
    theme: 'Documental',
    date: '2025-09',
    dateLabel: 'Sep 2025',
    year: '2025',
    client: 'Archivo Documental',
    location: 'Santiago, CL',
    role: 'Documental & Dirección Visual',
    camera: '35mm / 50mm · Luz Natural',
    summary:
      'Registro documental de arquitectura interior y carpintería en maderas nativas: alerce, castaño, roble y nogal.',
    frames: [
      {
        id: 'TA-01',
        src: '/src/assets/images/hero_taller_alerce_1795716647860.jpg',
        caption: 'Vista general de taller, carpintería y proporción interior.',
        category: 'Documental',
        orientation: '16:9',
        featured: true,
        order: 7,
      },
      {
        id: 'TA-02',
        src: '/src/assets/images/proyecto_cocina_castano_1795716648851.jpg',
        caption: 'Superficies en castaño: grano de madera y luz lateral.',
        category: 'Documental',
        orientation: '4:3',
        order: 12,
      },
      {
        id: 'TA-03',
        src: '/src/assets/images/proyecto_libreria_alerce_1795716649890.jpg',
        caption: 'Librería en alerce: ritmo vertical y sombra arquitectónica.',
        category: 'Serie personal',
        orientation: '4:3',
        order: 13,
      },
      {
        id: 'TA-04',
        src: '/src/assets/images/proyecto_celosia_roble_1795716647285.jpg',
        caption: 'Celosía en roble: repetición lineal y calidez estructural.',
        category: 'Serie personal',
        orientation: '4:3',
        order: 14,
      },
      {
        id: 'TA-05',
        src: '/src/assets/images/proyecto_mesa_nogal_1795716649022.jpg',
        caption: 'Mesa en nogal americano bajo luz natural de tarde.',
        category: 'Serie personal',
        orientation: '4:3',
        order: 15,
      },
    ],
  },
  {
    seriesCode: '12',
    projectId: 'cuaderno-visual',
    project: 'Cuaderno Visual — Santiago / Costa',
    theme: 'Serie personal',
    date: '2026-04',
    dateLabel: 'Abr 2026',
    year: '2026',
    client: 'Serie Personal',
    location: 'Santiago / Algarrobo',
    role: 'Observación & Registro',
    camera: 'Digital 35mm · Archivo abierto',
    summary:
      'Apuntes visuales independientes capturados entre rodajes, trayectos costeros y observación cotidiana.',
    frames: [
      {
        id: 'CV-01',
        src: '/assets/aistudio/IMG_0984_a27c49e6.jpg',
        caption: 'Apunte visual I — Luz baja y tránsito atmosférico.',
        category: 'Serie personal',
        orientation: '3:4',
        order: 16,
      },
      {
        id: 'CV-02',
        src: '/assets/aistudio/IMG_0900_55f0a756.jpg',
        caption: 'Apunte visual II — Registro de encuadre y temperatura natural.',
        category: 'Paisaje',
        orientation: '4:3',
        order: 17,
      },
      {
        id: 'CV-03',
        src: '/assets/aistudio/IMG_2237_739ce7c7.JPG',
        caption: 'Apunte visual III — Backstage y textura en terreno.',
        category: 'Documental',
        orientation: '4:3',
        order: 18,
      },
    ],
  },
];

/**
 * Arreglo plano de todas las fotografías editoriales independientes,
 * ordenado por fecha descendente para filtros y lightbox.
 * @type {PhotoFrame[]}
 */
export const PHOTO_FRAMES = PHOTO_SERIES.flatMap((series) =>
  series.frames.map((frame, idx) => ({
    id: frame.id,
    seriesCode: series.seriesCode,
    projectId: series.projectId,
    project: series.project,
    theme: frame.category || series.theme,
    category: frame.category || series.theme,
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
  'litoral-central': ['#1E282E', '#6D685E', '#C7BFB0'],
  'retrato-urbano': ['#222220', '#69665F', '#111110'],
  'la-pata-mut': ['#33281E', '#9B7A54', '#161412'],
  'planta-mundo': ['#1F2921', '#5D6E59', '#D6D1C6'],
  'taller-alerce': ['#26211B', '#7C6245', '#12110F'],
  'cuaderno-visual': ['#18191B', '#4B5056', '#0B0B0A'],
};

/**
 * Representación resumida por serie fotográfica para compatibilidad con WORKS y /archivo
 * @type {WorkItem[]}
 */
export const PHOTO_WORKS = PHOTO_SERIES.map((series) => ({
  id: series.seriesCode,
  projectId: series.projectId,
  type: 'PHOTO',
  projectType: 'Serie editorial',
  disciplines: [series.theme, 'Fotografía'],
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
  credits: `${series.role}: Renato Follert Pérez`,
  format: `${series.frames.length} tomas · ${series.camera}`,
  orientation: series.frames[0]?.orientation || '4:5',
  cover: series.frames[0]?.src || '',
  videoUrl: '',
  ambientPalette: /** @type {[string, string, string]} */ (
    SERIES_PALETTES[/** @type {keyof typeof SERIES_PALETTES} */ (series.projectId)] || ['#1A1917', '#5E5B54', '#0B0B0A']
  ),
  brief: series.summary,
  strategy: series.summary,
  execution: `${series.frames.length} fotografías catalogadas en ${series.location}.`,
  deliverables: [`Serie curada (${series.frames.length} tomas)`],
  outcome: `${series.frames.length} piezas fotográficas catalogadas en archivo visual.`,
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
