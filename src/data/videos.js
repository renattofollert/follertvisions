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
    platform: 'Campaña de lanzamiento',
    year: '2024',
    role: 'Dirección & Concepto Publicitario',
    format: 'Pieza audiovisual · 16:9',
    orientation: '16:9',
    cover: '/src/assets/images/cover_zona_boulder_1795716797906.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=ysz5S6PUM-U',
    brief:
      'Posicionar la sede Casa Rengo fuera del cliché motivacional del deporte urbano. El objetivo fue instalar la escalada en bloque como un código nocturno de precisión, foco mental y pertenencia.',
    execution:
      'Planteamos planos cerrados sobre el magnesio en suspensión, el silencio previo al pegue y un montaje cortado al pulso seco del movimiento para sostener tensión desde el primer cuadro.',
    tags: ['VIDEO', 'CAMPAÑAS', 'DIRECCIÓN & VIDEO', 'DEPORTE'],
  },
  {
    id: '02',
    type: 'VIDEO',
    title: 'TITANES DEL MAR — COBERTURA',
    hook: 'Resistencia, océano y épica contenida.',
    client: 'Titanes del Mar',
    platform: 'Documental de marca',
    year: '2024',
    role: 'Dirección Documental & Montaje',
    format: 'Crónica visual · 16:9',
    orientation: '16:9',
    cover: '/src/assets/images/cover_titanes_mar_1795716797957.jpg',
    videoUrl: 'https://vimeo.com/76979871',
    brief:
      'Convertir una travesía de aguas abiertas en el Pacífico en una pieza de marca con peso cinematográfico, evitando el resumen deportivo tradicional de evento.',
    execution:
      'Seguimiento a ras de agua con cámara contenida, priorizando la respiración entre brazadas, la escala real del mar frío y un montaje que respeta el desgaste físico del cruce.',
    tags: ['VIDEO', 'DIRECCIÓN & VIDEO', 'DEPORTE'],
  },
  {
    id: '03',
    type: 'CAMPAIGN',
    title: 'BROTHERHOOD FIGHT CENTER',
    hook: 'La disciplina antes del ring.',
    client: 'Brotherhood Fight Center',
    platform: 'Campaña integral',
    year: '2023',
    role: 'Dirección Creativa & Arte',
    format: 'Campaña de marca · 16:9',
    orientation: '16:9',
    cover: '/src/assets/images/cover_brotherhood_fight_1795716798496.jpg',
    videoUrl: 'jNQXAC9IVRw',
    brief:
      'Diferenciar un club de boxeo y combate urbano de la estética estridente de gimnasio comercial, construyendo una identidad sobria basada en el oficio diario.',
    execution:
      'Luz cenital dura sobre vendajes, cuero gastado y sudor real; estructura narrativa armada en tres tiempos desde el vestuario hasta el primer round, con cortes secos de impacto.',
    tags: ['VIDEO', 'CAMPAÑAS', 'ARTE & CAMPAÑAS', 'DEPORTE'],
  },
  {
    id: '04',
    type: 'CAMPAIGN',
    title: 'SANTIAGO NOCTURNO',
    hook: 'La ciudad como pulso continuo.',
    client: 'FOLLERTVISIONS®',
    platform: 'Pieza de manifiesto',
    year: '2025',
    role: 'Dirección & Concepto',
    format: 'Pieza vertical · 9:16',
    orientation: '9:16',
    cover: '/src/assets/images/reel_santiago_vertical_1795717212040.jpg',
    videoUrl: 'https://www.youtube.com/shorts/aqz-KE-bpKQ',
    brief:
      'Sintetizar la mirada urbana de FOLLERTVISIONS® en formato vertical para marcas y agencias que buscan narrativa callejera con factura publicitaria.',
    execution:
      'Recorrido nocturno entre hormigón, tráfico y reflejos sobre asfalto húmedo, editado en ritmo continuo por corte directo de movimiento y diseño sonoro seco.',
    tags: ['VIDEO', 'CAMPAÑAS', 'ARTE & CAMPAÑAS', 'EDITORIAL'],
  },
  {
    id: '05',
    type: 'VIDEO',
    title: 'LITORAL CENTRAL — SWELL INVERNAL',
    hook: 'La fuerza fría del Pacífico central.',
    client: 'Archivo Costero',
    platform: 'Ensayo audiovisual',
    year: '2025',
    role: 'Dirección & Montaje',
    format: 'Pieza vertical · 9:16',
    orientation: '9:16',
    cover: '/src/assets/images/reel_elquisco_vertical_1795717213334.jpg',
    videoUrl: 'https://vimeo.com/1084537',
    brief:
      'Retratar la crudeza invernal del Litoral Central desde una escala austera, poniendo la fuerza de la marejada como eje dramático.',
    execution:
      'Encuadres verticales estáticos y cortes rítmicos entre roca oscura y rompiente blanca, dejando que la cadencia natural del oleaje ordene el montaje.',
    tags: ['VIDEO', 'DIRECCIÓN & VIDEO', 'EDITORIAL'],
  },
];
