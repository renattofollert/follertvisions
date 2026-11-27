// @ts-check

/**
 * ============================================================================
 * CATÁLOGO DE VIDEO & CAMPAÑAS — FOLLERTVISIONS®
 * Agrega o edita piezas aquí sin tocar la lógica de la aplicación.
 * ============================================================================
 * @typedef {Object} WorkItem
 * @property {string} id
 * @property {"VIDEO" | "PHOTO" | "CAMPAIGN"} type
 * @property {string} title
 * @property {string} hook
 * @property {string} client
 * @property {string} platform
 * @property {string} year
 * @property {string} role
 * @property {string} format
 * @property {"16:9" | "9:16" | "3:4" | "4:3" | "1:1"} orientation
 * @property {string} cover
 * @property {string} videoUrl
 * @property {string} brief
 * @property {string} execution
 * @property {string[]} tags
 */

/** @type {WorkItem[]} */
export const VIDEO_WORKS = [
  {
    id: '01',
    type: 'VIDEO',
    title: 'ZONA BOULDER — CASA RENGO',
    hook: 'La escalada como ritual nocturno.',
    client: 'Zona Boulder',
    platform: 'Campaña integral',
    year: '2024',
    role: 'Dirección & Creatividad',
    format: 'Pieza audiovisual · 16:9',
    orientation: '16:9',
    cover: '/src/assets/images/cover_zona_boulder_1795716797906.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=ysz5S6PUM-U',
    brief:
      'Construir el lanzamiento de Casa Rengo lejos de la estética deportiva convencional. La marca buscaba retratar la escalada como un ritual nocturno de concentración, comunidad y desafío físico.',
    execution:
      'Narrativa basada en la tensión previa al movimiento, el sonido del magnesio en el aire y un montaje seco que convierte cada intento en una secuencia de pulso continuo.',
    tags: ['VIDEO', 'CAMPAÑAS', 'DIRECCIÓN & VIDEO', 'DEPORTE'],
  },
  {
    id: '02',
    type: 'VIDEO',
    title: 'TITANES DEL MAR — COBERTURA',
    hook: 'Resistencia, océano y épica silenciosa.',
    client: 'Titanes del Mar',
    platform: 'Documental de marca',
    year: '2024',
    role: 'Dirección Documental',
    format: 'Crónica visual · 16:9',
    orientation: '16:9',
    cover: '/src/assets/images/cover_titanes_mar_1795716797957.jpg',
    videoUrl: 'https://vimeo.com/76979871',
    brief:
      'Transformar una competencia de aguas abiertas en el Pacífico chileno en un relato humano sobre resistencia, respeto por el océano y épica silenciosa al amanecer.',
    execution:
      'Relato íntimo desde la orilla y el agua que acompaña el esfuerzo real de los nadadores, priorizando atmósferas frías, silencio y ritmo emocional sobre el resumen deportivo clásico.',
    tags: ['VIDEO', 'DIRECCIÓN & VIDEO', 'DEPORTE'],
  },
  {
    id: '03',
    type: 'CAMPAIGN',
    title: 'BROTHERHOOD FIGHT CENTER',
    hook: 'La disciplina antes del ring.',
    client: 'Brotherhood Fight Center',
    platform: 'Campaña de lanzamiento',
    year: '2023',
    role: 'Dirección Creativa & Arte',
    format: 'Campaña integral · 16:9',
    orientation: '16:9',
    cover: '/src/assets/images/cover_brotherhood_fight_1795716798496.jpg',
    videoUrl: 'jNQXAC9IVRw',
    brief:
      'Posicionar un club de combate urbano con un lenguaje editorial crudo y sobrio, alejándose de los códigos estridentes de los gimnasios comerciales.',
    execution:
      'Dirección de arte centrada en la disciplina diaria, la textura del cuero y la luz cenital como metáfora del enfoque mental antes de subir al ring.',
    tags: ['VIDEO', 'CAMPAÑAS', 'ARTE & CAMPAÑAS', 'DEPORTE'],
  },
  {
    id: '04',
    type: 'CAMPAIGN',
    title: 'SANTIAGO NOCTURNO',
    hook: 'La ciudad como pulso continuo.',
    client: 'Infinima Films',
    platform: 'Reel editorial',
    year: '2025',
    role: 'Dirección & Concepto',
    format: 'Pieza vertical · 9:16',
    orientation: '9:16',
    cover: '/src/assets/images/reel_santiago_vertical_1795717212040.jpg',
    videoUrl: 'https://www.youtube.com/shorts/aqz-KE-bpKQ',
    brief:
      'Capturar la energía nocturna de Santiago como un manifiesto visual en formato vertical para abrir nuevas conversaciones creativas con marcas urbanas.',
    execution:
      'Estudio rítmico de movimiento continuo entre arquitectura brutalista y reflejos sobre asfalto húmedo, editado como un pulso ininterrumpido.',
    tags: ['VIDEO', 'CAMPAÑAS', 'ARTE & CAMPAÑAS', 'EDITORIAL'],
  },
  {
    id: '05',
    type: 'VIDEO',
    title: 'EL QUISCO — SWELL INVERNAL',
    hook: 'La fuerza del litoral central.',
    client: 'Archivo Costero',
    platform: 'Ensayo audiovisual',
    year: '2025',
    role: 'Dirección & Montaje',
    format: 'Pieza vertical · 9:16',
    orientation: '9:16',
    cover: '/src/assets/images/reel_elquisco_vertical_1795717213334.jpg',
    videoUrl: 'https://vimeo.com/1084537',
    brief:
      'Retratar la fuerza invernal del litoral central como ensayo visual sobre escala, intemperie y pausa contemplativa.',
    execution:
      'Composición vertical de contraste profundo entre roca oscura y espuma marina, guiada por el tempo natural de la marejada.',
    tags: ['VIDEO', 'DIRECCIÓN & VIDEO', 'EDITORIAL'],
  },
];
