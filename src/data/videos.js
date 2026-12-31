// @ts-check

/**
 * ============================================================================
 * 01. OBRAS AUDIOVISUALES Y CAMPAÑAS — FOLLERTVISIONS®
 * Fuente de datos para la grilla audiovisual de inicio (#works-index),
 * el visor de dirección (#director-modal) y metadatos de /arte.
 * ============================================================================
 *
 * @typedef {Object} WorkGalleryFrame
 * @property {string} src
 * @property {string} caption
 * @property {"4:5" | "3:4" | "4:3" | "16:9" | "1:1" | "9:16" | string} [orientation]
 * @property {string} [alt]
 * @property {boolean} [featured]
 * @property {number} [order]
 *
 * @typedef {Object} WorkItem
 * @property {string} id
 * @property {string} projectId
 * @property {"VIDEO" | "CAMPAIGN" | "PHOTO"} type
 * @property {string} projectType
 * @property {string[]} disciplines
 * @property {string} title
 * @property {string} displayTitle
 * @property {string} hook
 * @property {string} client
 * @property {string} platform
 * @property {string} year
 * @property {string} date
 * @property {string} dateLabel
 * @property {string} location
 * @property {string} role
 * @property {string} credits
 * @property {string} format
 * @property {string} orientation
 * @property {string} cover
 * @property {string} videoUrl
 * @property {[string, string, string]} ambientPalette
 * @property {string} brief
 * @property {string} strategy
 * @property {string} execution
 * @property {string[]} deliverables
 * @property {string} outcome
 * @property {string[]} tags
 * @property {WorkGalleryFrame[]} gallery
 */

/** @type {WorkItem[]} */
export const VIDEO_WORKS = [
  {
    id: '01',
    projectId: 'zona-boulder-casa-rengo',
    type: 'VIDEO',
    projectType: 'Campaña de lanzamiento',
    disciplines: ['Dirección & Video', 'Deporte', 'Fotografía'],
    title: 'Zona Boulder — Casa Rengo',
    displayTitle: 'Zona Boulder — Casa Rengo',
    hook: 'Rebranding visual, estrategia de contenidos y cobertura audiovisual de la apertura de Casa Rengo en Ñuñoa.',
    client: 'Zona Boulder',
    platform: 'Deporte',
    year: '2026',
    date: '2026-03',
    dateLabel: 'Mar 2026',
    location: 'Ñuñoa, Santiago',
    role: 'Identidad visual, contenido y realización audiovisual',
    credits: 'Renato Follert Pérez',
    format: 'Óptica Angular · Premiere Pro · Lightroom',
    orientation: '16:9',
    cover: '/projects/zona-boulder/casa-rengo-muro.webp',
    videoUrl: 'https://www.youtube.com/watch?v=ysz5S6PUM-U',
    ambientPalette: ['#1B2430', '#4A6378', '#0D1520'],
    brief: 'Rebranding visual, estrategia de contenidos y cobertura audiovisual de la apertura de Casa Rengo en Ñuñoa.',
    strategy: 'Trasladar la identidad de Zona Boulder a su nueva sede en Santiago.',
    execution: 'Desarrollo del sistema visual, contenido digital y registro audiovisual de la inauguración.',
    deliverables: ['Identidad visual', 'Contenido digital', 'Cobertura audiovisual'],
    outcome: 'Material visual para el lanzamiento de la sede de Santiago.',
    tags: ['Deporte', 'Dirección & Video'],
    gallery: [
      {
        "src": "/projects/zona-boulder/merch-grafica.webp",
        "caption": "Gráfica de indumentaria: circuito de presas, tipografía y colores.",
        "orientation": "1:1",
        "alt": "Gráfica de merch con presas amarillas y verdes y líneas moradas.",
        "featured": true,
        "order": 1
      },
      {
        "src": "/projects/zona-boulder/casa-rengo-muro.webp",
        "caption": "Registro de actividad en el muro de la nueva sede.",
        "orientation": "3:2",
        "alt": "Escalador de espaldas en un muro azul con presas de colores.",
        "featured": false,
        "order": 2
      },
      {
        "src": "/projects/zona-boulder/casa-rengo-apertura.webp",
        "caption": "Encuentro de la comunidad durante la apertura de Casa Rengo.",
        "orientation": "3:2",
        "alt": "Asistentes reunidos junto al muro de escalada.",
        "featured": false,
        "order": 3
      },
      {
        "src": "/projects/zona-boulder/roca-mar.webp",
        "caption": "Escalada en el litoral, con el Pacífico como fondo.",
        "orientation": "3:2",
        "alt": "Escalador entre roqueríos frente al océano.",
        "featured": false,
        "order": 4
      },
      {
        "src": "/projects/zona-boulder/roca-comunidad.webp",
        "caption": "Comunidad de escaladores en torno a los bloques de roca.",
        "orientation": "3:2",
        "alt": "Grupo de escaladores y asistentes sobre los roqueríos.",
        "featured": false,
        "order": 5
      }
    ],
  },
  {
    id: '02',
    projectId: 'escudo-te-la-jugai',
    type: 'CAMPAIGN',
    projectType: 'Dirección de arte & spot',
    disciplines: ['Arte & Campañas', 'Dirección & Video'],
    title: 'Escudo — ¿Te la jugai?',
    displayTitle: 'Escudo — ¿Te la jugai?',
    hook: 'Remake plano a plano de comercial chileno icónico para validar rigor técnico y dirección.',
    client: 'Estudio Publicitario',
    platform: 'Arte & Campañas',
    year: '2026',
    date: '2026-02',
    dateLabel: 'Feb 2026',
    location: 'Santiago, Chile',
    role: 'Dirección General & Dirección de Arte',
    credits: 'Dirección General & Dirección de Arte: Renato Follert Pérez',
    format: 'Set Estudio · Iluminación Cine · Etalonaje',
    orientation: '16:9',
    cover: '/src/assets/images/hero_cinema_reel_1795716796890.jpg',
    videoUrl: 'https://vimeo.com/76979871',
    ambientPalette: ['#241C16', '#7A593E', '#0D1520'],
    brief: 'Remake plano a plano de comercial chileno icónico para validar rigor técnico y dirección.',
    strategy: 'Reproducir lenguaje publicitario de set con precisión de continuidad y luz.',
    execution: 'Reconstrucción exacta de encuadres, dirección actoral, continuidad lumínica y color cálido.',
    deliverables: ['Spot master 16:9', 'Pruebas de iluminación', 'Cuadro de color'],
    outcome: 'Ejercicio integral de dirección publicitaria y puesta en escena en estudio.',
    tags: ['Arte & Campañas', 'Dirección & Video'],
    gallery: [
      {
        src: '/src/assets/images/hero_cinema_reel_1795716796890.jpg',
        caption: 'Puesta en escena principal y reconstrucción milimétrica de encuadre.',
        orientation: '16:9',
        alt: 'Escudo — Puesta en escena en set',
        featured: true,
        order: 1,
      },
      {
        src: '/src/assets/images/hero_minimal_aura_1795717556132.jpg',
        caption: 'Prueba de iluminación cálida, contraste lateral y textura fílmica.',
        orientation: '16:9',
        alt: 'Escudo — Prueba de iluminación cálida',
        order: 2,
      },
    ],
  },
  {
    id: '03',
    projectId: 'titanes-del-mar',
    type: 'VIDEO',
    projectType: 'Documental deportivo',
    disciplines: ['Dirección & Video', 'Deporte'],
    title: 'Titanes del Mar',
    displayTitle: 'Titanes del Mar',
    hook: 'Documentar competencia de escalada en roca costera integrando tensión deportiva y rompiente del Pacífico.',
    client: 'Zona Boulder',
    platform: 'Deporte',
    year: '2026',
    date: '2026-01',
    dateLabel: 'Ene 2026',
    location: 'Litoral Central, Chile',
    role: 'Dirección, Cámara & Montaje',
    credits: 'Dirección, Cámara & Montaje: Renato Follert Pérez',
    format: 'Canon T8i · Premiere Pro',
    orientation: '16:9',
    cover: '/src/assets/images/cover_titanes_mar_1795716797957.jpg',
    videoUrl: 'https://vimeo.com/1251086670',
    ambientPalette: ['#0B1A26', '#2D5873', '#060A10'],
    brief: 'Documentar competencia de escalada en roca costera integrando tensión deportiva y rompiente del Pacífico.',
    strategy: 'Cruzar la intensidad física del bloque con el paisaje salino del litoral.',
    execution: 'Cámara ágil en terreno con teleobjetivo rápido, planos costeros amplios y montaje percusivo.',
    deliverables: ['Aftermovie 16:9', 'Cobertura fotográfica', 'Teaser'],
    outcome: 'Registro documental de competencia outdoor en el Litoral Central.',
    tags: ['Deporte', 'Dirección & Video'],
    gallery: [
      {
        src: '/src/assets/images/cover_titanes_mar_1795716797957.jpg',
        caption: 'Lance exterior en granito frente a la marejada del Litoral Central.',
        orientation: '16:9',
        alt: 'Titanes del Mar — Lance exterior frente al océano',
        featured: true,
        order: 1,
      },
      {
        src: '/src/assets/images/serie_litoral_rocas_mar_1795740797908.jpg',
        caption: 'Cantiles de roca costera bajo luz oblicua de última hora.',
        orientation: '4:3',
        alt: 'Titanes del Mar — Cantiles de roca en el litoral',
        order: 2,
      },
    ],
  },
  {
    id: '04',
    projectId: 'kem-ccu',
    type: 'CAMPAIGN',
    projectType: 'Campaña comercial',
    disciplines: ['Arte & Campañas'],
    title: 'Kem (CCU)',
    displayTitle: 'Kem (CCU)',
    hook: 'Participación frente a cámara en spot televisivo de Kem (CCU), realizado en octubre de 2026.',
    client: 'CCU / Kem',
    platform: 'Arte & Campañas',
    year: '2026',
    date: '2026-10',
    dateLabel: 'Oct 2026',
    location: 'Santiago, Chile',
    role: 'Talento Escénico & Lectura de Set',
    credits: 'Talento Escénico: Renato Follert Pérez',
    format: 'Spot televisivo',
    orientation: '9:16',
    cover: '/src/assets/images/reel_santiago_vertical_1795717212040.jpg',
    videoUrl: 'https://www.youtube.com/shorts/aqz-KE-bpKQ',
    ambientPalette: ['#1E222B', '#4B627A', '#0D1520'],
    brief: 'Participación frente a cámara en spot televisivo de Kem (CCU), realizado en octubre de 2026.',
    strategy: 'Interpretación frente a cámara dentro de una producción publicitaria.',
    execution: 'Trabajo actoral bajo dirección de set comercial.',
    deliverables: ['Spot televisivo'],
    outcome: 'Participación en campaña comercial de alcance nacional para CCU / Kem.',
    tags: ['Arte & Campañas'],
    gallery: [
      {
        src: '/src/assets/images/reel_santiago_vertical_1795717212040.jpg',
        caption: 'Encuadre vertical 9:16 trabajando geometría urbana y presencia escénica.',
        orientation: '9:16',
        alt: 'Kem CCU — Cuadro vertical en Santiago',
        featured: true,
        order: 1,
      },
      {
        src: '/src/assets/images/serie_retrato_calle_santiago_1795740798081.jpg',
        caption: 'Escala humana frente a fachada arquitectónica en vía pública.',
        orientation: '3:4',
        alt: 'Kem CCU — Escala arquitectónica en vía pública',
        order: 2,
      },
    ],
  },
  {
    id: '05',
    projectId: 'brotherhood-fight-center',
    type: 'VIDEO',
    projectType: 'Pieza de marca',
    disciplines: ['Dirección & Video', 'Deporte'],
    title: 'Brotherhood Fight Center',
    displayTitle: 'Brotherhood Fight Center',
    hook: 'Pieza de posicionamiento enfocada en disciplina física, rigor de cuadrilátero y carácter propio.',
    client: 'Brotherhood Fight Center',
    platform: 'Dirección & Video',
    year: '2026',
    date: '2026-02',
    dateLabel: 'Feb 2026',
    location: 'Barrio Italia, Santiago',
    role: 'Dirección & Dirección de Fotografía',
    credits: 'Dirección & Dirección de Fotografía: Renato Follert Pérez',
    format: 'Iluminación Dura · DaVinci Resolve',
    orientation: '16:9',
    cover: '/src/assets/images/cover_brotherhood_fight_1795716798496.jpg',
    videoUrl: '/media/hero-reel-720p.mp4',
    ambientPalette: ['#15181E', '#3A4654', '#060A10'],
    brief: 'Pieza de posicionamiento enfocada en disciplina física, rigor de cuadrilátero y carácter propio.',
    strategy: 'Retratar el entrenamiento desde la sobriedad, el contraste y el silencio previo al impacto.',
    execution: 'Luz dura direccional de alto contraste, planos cerrados de impacto y cortes secos.',
    deliverables: ['Pieza de marca 16:9', 'Retratos de estudio'],
    outcome: 'Pieza audiovisual de posicionamiento para Brotherhood Fight Center.',
    tags: ['Dirección & Video', 'Deporte'],
    gallery: [
      {
        src: '/src/assets/images/cover_brotherhood_fight_1795716798496.jpg',
        caption: 'Atmósfera nocturna de cuadrilátero en Barrio Italia.',
        orientation: '16:9',
        alt: 'Brotherhood Fight Center — Cuadrilátero',
        featured: true,
        order: 1,
      },
      {
        src: '/src/assets/images/foto_retrato_estudio_1795717215359.jpg',
        caption: 'Retrato de carácter y foco cerrado previo a sesión de sparring.',
        orientation: '3:4',
        alt: 'Brotherhood Fight Center — Retrato previo',
        order: 2,
      },
    ],
  },
];
