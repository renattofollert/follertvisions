// @ts-check

/**
 * ============================================================================
 * [01] PORTAFOLIO DE VIDEO — FOLLERTVISIONS®
 * Edita o agrega piezas modificando este arreglo.
 * `videoUrl` acepta YouTube, Vimeo, Instagram o archivos .mp4/.webm/.mov directos.
 * `orientacion`: "16:9" (horizontal) | "9:16" (vertical)
 * ============================================================================
 * @typedef {Object} VideoProject
 * @property {string} id
 * @property {string} titulo
 * @property {"DIRECCIÓN & VIDEO" | "ARTE & CAMPAÑAS"} categoria
 * @property {"16:9" | "9:16"} orientacion
 * @property {string} cliente
 * @property {string} rol
 * @property {string} anio
 * @property {string} formato
 * @property {string} videoUrl
 * @property {string} cover
 * @property {string} brief
 * @property {string} ejecucion
 */

/** @type {VideoProject[]} */
export const VIDEO_PROJECTS = [
  {
    id: '01',
    titulo: 'ZONA BOULDER — CASA RENGO',
    categoria: 'DIRECCIÓN & VIDEO',
    orientacion: '16:9',
    cliente: 'Zona Boulder',
    rol: 'Dirección & Creatividad',
    anio: '2024',
    formato: 'Pieza Audiovisual · 16:9',
    videoUrl: 'https://www.youtube.com/watch?v=ysz5S6PUM-U',
    cover: '/src/assets/images/cover_zona_boulder_1795716797906.jpg',
    brief:
      'Construir el lanzamiento de Casa Rengo lejos de la estética deportiva convencional. La marca buscaba retratar la escalada como un ritual nocturno de concentración, comunidad y desafío físico.',
    ejecucion:
      'Narrativa basada en la tensión previa al movimiento, el sonido del magnesio en el aire y un montaje seco que convierte cada intento en una secuencia de pulso continuo.',
  },
  {
    id: '02',
    titulo: 'TITANES DEL MAR — COBERTURA',
    categoria: 'DIRECCIÓN & VIDEO',
    orientacion: '16:9',
    cliente: 'Titanes del Mar',
    rol: 'Dirección Documental',
    anio: '2024',
    formato: 'Crónica Visual · 16:9',
    videoUrl: 'https://vimeo.com/76979871',
    cover: '/src/assets/images/cover_titanes_mar_1795716797957.jpg',
    brief:
      'Transformar una competencia de aguas abiertas en el Pacífico chileno en un relato humano sobre resistencia, respeto por el océano y épica silenciosa al amanecer.',
    ejecucion:
      'Relato íntimo desde la orilla y el agua que acompaña el esfuerzo real de los nadadores, priorizando atmósferas frías, silencio y ritmo emocional sobre el resumen deportivo clásico.',
  },
  {
    id: '03',
    titulo: 'BROTHERHOOD FIGHT CENTER',
    categoria: 'ARTE & CAMPAÑAS',
    orientacion: '16:9',
    cliente: 'Brotherhood Fight Center',
    rol: 'Dirección Creativa & Arte',
    anio: '2023',
    formato: 'Campaña Integral · 16:9',
    videoUrl: 'jNQXAC9IVRw',
    cover: '/src/assets/images/cover_brotherhood_fight_1795716798496.jpg',
    brief:
      'Posicionar un club de combate urbano con un lenguaje editorial crudo y sobrio, alejándose de los códigos estridentes de los gimnasios comerciales.',
    ejecucion:
      'Dirección de arte centrada en la disciplina diaria, la textura del cuero y la luz cenital como metáfora del enfoque mental antes de subir al ring.',
  },
  {
    id: '04',
    titulo: 'SANTIAGO NOCTURNO',
    categoria: 'ARTE & CAMPAÑAS',
    orientacion: '9:16',
    cliente: 'Infinima Films',
    rol: 'Dirección & Concepto',
    anio: '2025',
    formato: 'Reel Editorial · 9:16',
    videoUrl: 'https://www.youtube.com/shorts/aqz-KE-bpKQ',
    cover: '/src/assets/images/reel_santiago_vertical_1795717212040.jpg',
    brief:
      'Capturar la energía nocturna de Santiago como un manifiesto visual en formato vertical para abrir nuevas conversaciones creativas con marcas urbanas.',
    ejecucion:
      'Estudio rítmico de movimiento continuo entre arquitectura brutalista y reflejos sobre asfalto húmedo, editado como un pulso ininterrumpido.',
  },
  {
    id: '05',
    titulo: 'EL QUISCO — SWELL INVERNAL',
    categoria: 'DIRECCIÓN & VIDEO',
    orientacion: '9:16',
    cliente: 'Archivo Costero',
    rol: 'Dirección & Montaje',
    anio: '2025',
    formato: 'Pieza Vertical · 9:16',
    videoUrl: 'https://vimeo.com/1084537',
    cover: '/src/assets/images/reel_elquisco_vertical_1795717213334.jpg',
    brief:
      'Retratar la fuerza invernal del litoral central como ensayo visual sobre escala, intemperie y pausa contemplativa.',
    ejecucion:
      'Composición vertical de contraste profundo entre roca oscura y espuma marina, guiada por el tempo natural de la marejada.',
  },
];
