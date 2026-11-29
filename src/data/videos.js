// @ts-check

/**
 * ============================================================================
 * 01. ARCHIVO AUDIOVISUAL — FOLLERTVISIONS®
 * Agrega o edita piezas audiovisuales aquí sin tocar la lógica de la interfaz.
 * ============================================================================
 * @typedef {Object} ProjectGalleryItem
 * @property {string} src
 * @property {string} caption
 * @property {"16:9" | "9:16" | "3:4" | "4:3" | "4:5" | "1:1"} [orientation]
 * @property {string} [alt]
 * @property {boolean} [featured]
 * @property {number} [order]
 *
 * @typedef {Object} WorkItem
 * @property {string} id
 * @property {string} [projectId]
 * @property {"VIDEO" | "PHOTO" | "CAMPAIGN"} type
 * @property {boolean} [isReel]
 * @property {string} title
 * @property {string} hook
 * @property {string} client
 * @property {string} platform
 * @property {string} year
 * @property {string} [date]
 * @property {string} [dateLabel]
 * @property {string} role
 * @property {string} format
 * @property {"16:9" | "9:16" | "3:4" | "4:3" | "4:5" | "1:1"} orientation
 * @property {string} cover
 * @property {string} videoUrl
 * @property {string} brief
 * @property {string} execution
 * @property {string[]} tags
 * @property {string} [location]
 * @property {string} [displayTitle]
 * @property {boolean} [selected]
 * @property {[string, string, string]} [ambientPalette]
 * @property {ProjectGalleryItem[]} [gallery]
 * @property {boolean} [featured]
 * @property {number} [order]
 */

/** @type {WorkItem[]} */
export const VIDEO_WORKS = [
  {
    id: '01',
    projectId: 'casa-rengo',
    type: 'VIDEO',
    isReel: true,
    selected: true,
    title: 'ZONA BOULDER — CASA RENGO',
    displayTitle: 'Zona Boulder — Casa Rengo',
    hook: 'Energía de comunidad y arquitectura del muro en Ñuñoa.',
    client: 'Zona Boulder',
    platform: 'Dirección & Video',
    year: '2026',
    date: '2026-04',
    dateLabel: 'Abr 2026',
    location: 'Ñuñoa, Santiago',
    role: 'Dirección, Cámara & Montaje',
    format: 'Pieza audiovisual · 16:9',
    orientation: '16:9',
    cover: '/src/assets/images/cover_zona_boulder_1795716797906.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=ysz5S6PUM-U',
    ambientPalette: ['#2E261F', '#8C5A3C', '#141311'],
    brief:
      'Lanzamiento de la nueva sede en Ñuñoa bajo el rebranding de la marca. El objetivo fue capturar la energía de la comunidad y la arquitectura del muro sin caer en el típico video promocional de gimnasio.',
    execution:
      'Dirección de cámara y montaje rítmico con cortes al movimiento. Óptica angular para dar escala espacial, luz natural contrastada y diseño sonoro sincronizado con cada movimiento en el bloque.',
    tags: ['VIDEO', 'Dirección & Video', 'Deporte'],
  },
  {
    id: '02',
    type: 'CAMPAIGN',
    selected: true,
    title: 'ESCUDO — ¿TE LA JUGAI?',
    displayTitle: 'Escudo — ¿Te la jugai?',
    hook: 'Remake plano a plano ejecutado bajo rigor publicitario.',
    client: 'Proyecto Publicitario (Remake)',
    platform: 'Arte & Campañas',
    year: '2026',
    date: '2026-03',
    dateLabel: 'Mar 2026',
    location: 'Santiago, CL',
    role: 'Dirección General & Dirección de Arte',
    format: 'Campaña comercial · 16:9',
    orientation: '16:9',
    cover: '/src/assets/images/hero_cinema_reel_1795716796890.jpg',
    videoUrl: 'https://vimeo.com/76979871',
    ambientPalette: ['#2B2014', '#7A4F21', '#12100E'],
    brief:
      'Remake plano a plano del icónico comercial chileno, ejecutado como pieza de dirección publicitaria para validar rigor técnico, narrativa y tono de marca.',
    execution:
      'Reconstrucción exacta de encuadres, dirección de arte, casting y continuidad lumínica. Control de timing actoral y etalonaje fiel al carácter irreverente de la campaña original.',
    tags: ['VIDEO', 'Campañas', 'Arte & Campañas'],
    gallery: [
      {
        src: '/src/assets/images/hero_cinema_reel_1795716796890.jpg',
        caption: 'Cuadro principal de set y reconstrucción de encuadre publicitario.',
        orientation: '16:9',
        alt: 'Escudo — ¿Te la jugai? Cuadro principal de set',
      },
      {
        src: '/src/assets/images/hero_minimal_aura_1795717556132.jpg',
        caption: 'Prueba de iluminación cálida y textura cinematográfica en estudio.',
        orientation: '4:5',
        alt: 'Escudo — Estudio de iluminación y textura',
        featured: true,
        order: 1,
      },
    ],
  },
  {
    id: '03',
    projectId: 'titanes-del-mar',
    type: 'VIDEO',
    selected: true,
    title: 'TITANES DEL MAR — COMPETENCIA OUTDOOR',
    displayTitle: 'Titanes del Mar',
    hook: 'Tensión competitiva y escalada en roca frente al mar.',
    client: 'Zona Boulder',
    platform: 'Dirección & Video',
    year: '2026',
    date: '2026-02',
    dateLabel: 'Feb 2026',
    location: 'Litoral Central',
    role: 'Self made',
    format: 'Documental outdoor · 16:9',
    orientation: '16:9',
    cover: '/src/assets/images/cover_titanes_mar_1795716797957.jpg',
    videoUrl: 'https://vimeo.com/1251086670',
    ambientPalette: ['#16232B', '#4A5D68', '#D8CFC2'],
    brief:
      'Un vistazo de lo que fue Titanes del Mar 2026.',
    execution:
      'Producción y edición self made con Canon T8i y Premiere Pro. Montaje orientado a transmitir la energía, la competencia y la atmósfera de Titanes del Mar 2026.',
    tags: ['VIDEO', 'Dirección & Video', 'Deporte'],
  },
  {
    id: '04',
    type: 'CAMPAIGN',
    title: 'KEM (CCU) — SPOT COMERCIAL',
    displayTitle: 'Kem (CCU) — Spot Comercial',
    hook: 'Presencia escénica y lectura rápida en set comercial.',
    client: 'CCU / Kem',
    platform: 'Arte & Campañas',
    year: '2025',
    date: '2025-11',
    dateLabel: 'Nov 2025',
    location: 'Santiago, CL',
    role: 'Talento / Actuación & Modelaje',
    format: 'Spot comercial · 9:16',
    orientation: '9:16',
    cover: '/src/assets/images/reel_santiago_vertical_1795717212040.jpg',
    videoUrl: 'https://www.youtube.com/shorts/aqz-KE-bpKQ',
    ambientPalette: ['#2D2318', '#A66E38', '#15120F'],
    brief:
      'Participación frente a cámara en campaña publicitaria masiva, aportando presencia escénica, naturalidad y lectura rápida de cámara en set comercial.',
    execution:
      'Actuación publicitaria y modelaje bajo dirección de set profesional, adaptando ritmo corporal y expresividad al timing estricto de difusión comercial.',
    tags: ['VIDEO', 'Campañas', 'Arte & Campañas'],
  },
  {
    id: '05',
    type: 'VIDEO',
    title: 'BROTHERHOOD FIGHT CENTER',
    displayTitle: 'Brotherhood Fight Center',
    hook: 'Disciplina, intensidad y carácter en Barrio Italia.',
    client: 'Brotherhood Fight Center (Barrio Italia)',
    platform: 'Dirección & Video',
    year: '2026',
    date: '2026-01',
    dateLabel: 'Ene 2026',
    location: 'Barrio Italia, Santiago',
    role: 'Dirección & Fotografía',
    format: 'Pieza de atmósfera · 16:9',
    orientation: '16:9',
    cover: '/src/assets/images/cover_brotherhood_fight_1795716798496.jpg',
    videoUrl: 'jNQXAC9IVRw',
    ambientPalette: ['#241B19', '#6B3B2B', '#111010'],
    brief:
      'Pieza de atmósfera y posicionamiento para centro de entrenamiento en Barrio Italia, enfocada en proyectar disciplina, intensidad y carácter de marca.',
    execution:
      'Iluminación de alto contraste, planos detalle de impacto y textura, con un montaje seco y cortes percusivos que marcan el pulso real del entrenamiento.',
    tags: ['VIDEO', 'Dirección & Video', 'Deporte'],
    gallery: [
      {
        src: '/src/assets/images/cover_brotherhood_fight_1795716798496.jpg',
        caption: 'Atmósfera de cuadrilátero con luz dura direccional en Barrio Italia.',
        orientation: '16:9',
        alt: 'Brotherhood Fight Center — Atmósfera en cuadrilátero',
      },
      {
        src: '/src/assets/images/foto_retrato_estudio_1795717215359.jpg',
        caption: 'Estudio de carácter y presencia previo a sesión de sparring.',
        orientation: '4:5',
        alt: 'Brotherhood Fight Center — Retrato de carácter',
      },
    ],
  },
  {
    id: '06',
    projectId: 'birthday-timetravel',
    type: 'VIDEO',
    title: 'BIRTHDAY TIMETRAVEL',
    displayTitle: 'Birthday Timetravel',
    hook: 'Interpretación de escena y trabajo de prompt avanzado.',
    client: 'Proyecto personal',
    platform: 'IA & Video',
    year: '2026',
    date: '2026-11',
    dateLabel: 'Nov 2026',
    role: 'Self made',
    format: 'Pieza audiovisual · 16:9',
    orientation: '16:9',
    cover: 'https://drive.google.com/thumbnail?id=1ENYbTePkMdtzL8FLpDD77NSpWnISxjxa&sz=w2000',
    videoUrl: 'https://vimeo.com/1251090940',
    ambientPalette: ['#1B1B1B', '#4E4A44', '#0A0A0A'],
    brief:
      'Interpretación de escena y trabajo de prompt avanzado.',
    execution:
      'Dirección de interpretación, construcción de escena y desarrollo de prompts avanzados para generar una pieza audiovisual experimental.',
    tags: ['VIDEO', 'IA & Video', 'Experimental'],
    gallery: [
      {
        src: 'https://drive.google.com/thumbnail?id=1ENYbTePkMdtzL8FLpDD77NSpWnISxjxa&sz=w2000',
        caption: 'Birthday Timetravel — imagen 01',
        orientation: '16:9',
        alt: 'Birthday Timetravel — imagen 01',
        featured: true,
        order: 1,
      },
      {
        src: 'https://drive.google.com/thumbnail?id=1zL4llTDqbU_FXqwbC_bIS7C4dDVGbeX7&sz=w2000',
        caption: 'Birthday Timetravel — imagen 02',
        orientation: '16:9',
        alt: 'Birthday Timetravel — imagen 02',
        order: 2,
      },
      {
        src: 'https://drive.google.com/thumbnail?id=1oGlmeuIDMGUiJFdZfE6p5b1EWrxfk11K&sz=w2000',
        caption: 'Birthday Timetravel — imagen 03',
        orientation: '16:9',
        alt: 'Birthday Timetravel — imagen 03',
        order: 3,
      },
      {
        src: 'https://drive.google.com/thumbnail?id=1rRkLZaWoR0IBonW_4xMWQrlntYhC4TZ0&sz=w2000',
        caption: 'Birthday Timetravel — imagen 04',
        orientation: '16:9',
        alt: 'Birthday Timetravel — imagen 04',
        order: 4,
      },
      {
        src: 'https://drive.google.com/thumbnail?id=1dGJnmgAZKGEXFNq08NAdlgMQillJglR7&sz=w2000',
        caption: 'Birthday Timetravel — imagen 05',
        orientation: '16:9',
        alt: 'Birthday Timetravel — imagen 05',
        order: 5,
      },
      {
        src: 'https://drive.google.com/thumbnail?id=1rGxp315kDcuswMljejtXKiuyWj_7J3XA&sz=w2000',
        caption: 'Birthday Timetravel — imagen 06',
        orientation: '16:9',
        alt: 'Birthday Timetravel — imagen 06',
        order: 6,
      },
      {
        src: 'https://drive.google.com/thumbnail?id=14ltAUWO1ls4hJr1EiFdj_rwONAmI9bW2&sz=w2000',
        caption: 'Birthday Timetravel — imagen 07',
        orientation: '16:9',
        alt: 'Birthday Timetravel — imagen 07',
        order: 7,
      },
    ],
  },
];
