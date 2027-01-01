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
    "seriesCode": "07",
    "projectId": "litoral-central",
    "project": "Entre El Quisco y Algarrobo",
    "theme": "Paisaje",
    "date": "2026-03",
    "dateLabel": "Mar 2026",
    "year": "2026",
    "client": "Archivo Personal",
    "location": "El Quisco — Algarrobo",
    "role": "Fotografía",
    "camera": "",
    "summary": "Entre El Quisco y Algarrobo, la misma costa cambia de escala según cuánto mar dejo entrar en la foto.",
    "frames": [
      {
        "id": "LC-01",
        "src": "/src/assets/images/serie_litoral_rocas_mar_1795740797908.jpg",
        "caption": "Las olas rompen contra los roqueríos.",
        "category": "Paisaje",
        "orientation": "4:3",
        "featured": true,
        "order": 1
      },
      {
        "id": "LC-02",
        "src": "/src/assets/images/reel_elquisco_vertical_1795717213334.jpg",
        "caption": "Espuma entre las rocas al caer la tarde.",
        "category": "Paisaje",
        "orientation": "9:16",
        "featured": true,
        "order": 2
      }
    ]
  },
  {
    "seriesCode": "08",
    "projectId": "retrato-urbano",
    "project": "Retratos en Santiago",
    "theme": "Retrato",
    "date": "2026-02",
    "dateLabel": "Feb 2026",
    "year": "2026",
    "client": "Archivo Personal",
    "location": "Santiago Centro",
    "role": "Fotografía",
    "camera": "",
    "summary": "Un retrato en la calle y otro en blanco y negro. En el primero se ve la fachada completa. En el segundo, apenas queda espacio alrededor de la cara.",
    "frames": [
      {
        "id": "RU-01",
        "src": "/src/assets/images/serie_retrato_calle_santiago_1795740798081.jpg",
        "caption": "Retrato junto a una fachada de hormigón.",
        "category": "Retrato",
        "orientation": "3:4",
        "featured": true,
        "order": 3
      },
      {
        "id": "RU-02",
        "src": "/assets/aistudio/IMG_7611_e96eb861.JPEG",
        "caption": "Renato Follert en blanco y negro.",
        "category": "Retrato",
        "orientation": "3:4",
        "featured": true,
        "order": 4
      }
    ]
  },
  {
    "seriesCode": "09",
    "projectId": "la-pata-mut",
    "project": "La Pata — Mercado Urbano Tobalaba",
    "theme": "Editorial",
    "date": "2026-01",
    "dateLabel": "Ene 2026",
    "year": "2026",
    "client": "La Pata · MUT",
    "location": "Providencia, Santiago",
    "role": "Fotografía",
    "camera": "",
    "summary": "En La Pata, en el Mercado Urbano Tobalaba, la barra es un buen lugar para seguir el paso de un plato desde la cocina.",
    "frames": [
      {
        "id": "LP-02",
        "src": "/src/assets/images/serie_gastronomia_mut_1795740799151.jpg",
        "caption": "La barra de La Pata en el MUT.",
        "category": "Editorial",
        "orientation": "3:4",
        "order": 8
      }
    ]
  },
  {
    "seriesCode": "12",
    "projectId": "cuaderno-visual",
    "project": "Escalar en roca y en muro",
    "theme": "Serie personal",
    "date": "2026-04",
    "dateLabel": "Abr 2026",
    "year": "2026",
    "client": "Serie Personal",
    "location": "Santiago / Algarrobo",
    "role": "Fotografía",
    "camera": "",
    "summary": "Dos maneras de escalar que conozco bien. En la costa busco dónde apoyar el pie. En Santiago, la presa está marcada por un color.",
    "frames": [
      {
        "id": "CV-01",
        "src": "/assets/aistudio/IMG_0984_a27c49e6.jpg",
        "caption": "Escalada en roca sobre el mar.",
        "category": "Serie personal",
        "orientation": "3:4",
        "order": 16
      },
      {
        "id": "CV-02",
        "src": "/assets/aistudio/IMG_0900_55f0a756.jpg",
        "caption": "Descanso frente a la bahía.",
        "category": "Paisaje",
        "orientation": "4:3",
        "order": 17
      },
      {
        "id": "CV-03",
        "src": "/assets/aistudio/IMG_2237_739ce7c7.JPG",
        "caption": "Una mano busca la siguiente presa bajo las luces del gimnasio.",
        "category": "Documental",
        "orientation": "4:3",
        "order": 18
      }
    ]
  },
  {
    "seriesCode": "13",
    "projectId": "viterra",
    "project": "Viterra — Objetos y encuentros",
    "theme": "Documental",
    "date": "2026",
    "dateLabel": "Archivo incorporado en 2026",
    "year": "Archivo 2026",
    "client": "Archivo Viterra",
    "location": "Feria al aire libre",
    "role": "Fotografía",
    "camera": "",
    "summary": "La serie empieza sobre una mesa de cerámica y termina en el pasillo de la feria.",
    "frames": [
      {
        "id": "VT-01",
        "src": "/projects/viterra/ceramica.webp",
        "caption": "Azul, blanco y terracota sobre la mesa.",
        "category": "Documental",
        "orientation": "4:3",
        "featured": true,
        "order": 19
      },
      {
        "id": "VT-02",
        "src": "/projects/viterra/intercambio.webp",
        "caption": "Un intercambio bajo el quitasol.",
        "category": "Documental",
        "orientation": "4:3",
        "featured": false,
        "order": 20
      },
      {
        "id": "VT-03",
        "src": "/projects/viterra/puesto.webp",
        "caption": "Retrato detrás del puesto de cerámica.",
        "category": "Documental",
        "orientation": "4:3",
        "featured": false,
        "order": 21
      },
      {
        "id": "VT-04",
        "src": "/projects/viterra/feria.webp",
        "caption": "La feria vista desde el pasillo.",
        "category": "Documental",
        "orientation": "4:3",
        "featured": false,
        "order": 22
      }
    ]
  }
];

import seleccion from '../../contenido/fotos.json' with { type: 'json' };
for (const serie of PHOTO_SERIES) {
  for (const frame of serie.frames) {
    const cambio = /** @type {Record<string, {src:string,alt:string}>} */ (seleccion.archivo)[frame.id];
    if (cambio) {
      frame.src = cambio.src;
      frame.caption = cambio.alt;
    }
  }
}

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
  'viterra': ['#235B85', '#E2D7BF', '#57634D'],
  'litoral-central': ['#1E282E', '#6D685E', '#C7BFB0'],
  'retrato-urbano': ['#222220', '#69665F', '#111110'],
  'la-pata-mut': ['#33281E', '#9B7A54', '#161412'],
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
  format: `${series.frames.length} fotografías`,
  orientation: series.frames[0]?.orientation || '4:5',
  cover: series.frames[0]?.src || '',
  videoUrl: '',
  ambientPalette: /** @type {[string, string, string]} */ (
    SERIES_PALETTES[/** @type {keyof typeof SERIES_PALETTES} */ (series.projectId)] || ['#1A1917', '#5E5B54', '#0B0B0A']
  ),
  brief: series.summary,
  strategy: series.summary,
  execution: '',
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
