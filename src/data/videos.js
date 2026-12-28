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
    hook: 'Lanzamiento de sede Casa Rengo destacando arquitectura de muro y energía real de comunidad.',
    client: 'Zona Boulder',
    platform: 'Deporte',
    year: '2026',
    date: '2026-03',
    dateLabel: 'Mar 2026',
    location: 'Ñuñoa, Santiago',
    role: 'Dirección, Cámara & Fotografía',
    credits: 'Dirección, Cámara & Fotografía: Renato Follert Pérez',
    format: 'Óptica Angular · Premiere Pro · Lightroom',
    orientation: '16:9',
    cover: '/src/assets/images/cover_zona_boulder_1795716797906.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=ysz5S6PUM-U',
    ambientPalette: ['#1B2430', '#4A6378', '#0D1520'],
    brief: 'Lanzamiento de sede Casa Rengo destacando arquitectura de muro y energía real de comunidad.',
    strategy: 'Combinar ritmo de escalada con escala arquitectónica de la nave principal.',
    execution: 'Montaje rítmico al movimiento, óptica angular cenital y diseño sonoro sincrónico al magnesio.',
    deliverables: ['Pieza principal 16:9', 'Cortes verticales', 'Serie fotográfica'],
    outcome: 'Pieza central de lanzamiento digital y archivo de comunidad para Zona Boulder.',
    tags: ['Deporte', 'Dirección & Video'],
    gallery: [
      {
        src: '/src/assets/images/cover_zona_boulder_1795716797906.jpg',
        caption: 'Escala arquitectónica de la nave principal durante sesión de lanzamiento.',
        orientation: '16:9',
        alt: 'Zona Boulder Casa Rengo — Nave principal',
        featured: true,
        order: 1,
      },
      {
        src: '/src/assets/images/foto_deporte_boulder_1795717214767.jpg',
        caption: 'Luz cenital y suspensión de magnesio sobre muro técnico.',
        orientation: '4:3',
        alt: 'Zona Boulder Casa Rengo — Luz cenital en muro',
        order: 2,
      },
      {
        src: '/src/assets/images/serie_boulder_chalk_grip_1795740797542.jpg',
        caption: 'Detalle de agarre y tensión sobre volumen geométrico.',
        orientation: '3:4',
        alt: 'Zona Boulder Casa Rengo — Detalle de agarre',
        order: 3,
      },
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
    hook: 'Presencia frente a cámara para campaña comercial masiva con timing ágil de pauta digital.',
    client: 'CCU / Kem',
    platform: 'Arte & Campañas',
    year: '2025',
    date: '2025-12',
    dateLabel: 'Dic 2025',
    location: 'Santiago, Chile',
    role: 'Talento Escénico & Lectura de Set',
    credits: 'Talento Escénico: Renato Follert Pérez',
    format: 'Set Comercial · Formato Vertical 9:16',
    orientation: '9:16',
    cover: '/src/assets/images/reel_santiago_vertical_1795717212040.jpg',
    videoUrl: 'https://www.youtube.com/shorts/aqz-KE-bpKQ',
    ambientPalette: ['#1E222B', '#4B627A', '#0D1520'],
    brief: 'Presencia frente a cámara para campaña comercial masiva con timing ágil de pauta digital.',
    strategy: 'Adaptar actitud urbana y ritmo gestual a formato vertical nativo.',
    execution: 'Interpretación gestual precisa y marcación vertical bajo dirección de set comercial.',
    deliverables: ['Pieza vertical 9:16', 'Cortes para pauta digital'],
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
