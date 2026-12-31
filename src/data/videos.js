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
    "id": "01",
    "projectId": "zona-boulder-casa-rengo",
    "type": "VIDEO",
    "projectType": "Campaña de lanzamiento",
    "disciplines": [
      "Dirección & Video",
      "Deporte",
      "Fotografía"
    ],
    "title": "Zona Boulder — Casa Rengo",
    "displayTitle": "Zona Boulder — Casa Rengo",
    "hook": "Rediseñé la identidad de Zona Boulder para la apertura de Casa Rengo en Ñuñoa.",
    "client": "Zona Boulder",
    "platform": "Deporte",
    "year": "2026",
    "date": "2026-03",
    "dateLabel": "Mar 2026",
    "location": "Ñuñoa, Santiago",
    "role": "Identidad visual, fotografía y video",
    "credits": "Identidad visual, fotografía y video · Renato Follert Pérez",
    "format": "Gráfica, fotografía y video",
    "orientation": "16:9",
    "cover": "/projects/zona-boulder/casa-rengo-muro.webp",
    "videoUrl": "",
    "ambientPalette": [
      "#1B2430",
      "#4A6378",
      "#0D1520"
    ],
    "brief": "¿Cómo llevar una marca de escalada del litoral a Santiago sin perder su origen?",
    "strategy": "Convertí la Z en un rayo y dibujé una ruta de escalada para la ropa.",
    "execution": "Diseñé las piezas para redes y la gráfica de indumentaria. También fotografié y filmé la apertura.",
    "deliverables": [
      "Identidad visual",
      "Contenido digital",
      "Cobertura audiovisual"
    ],
    "outcome": "",
    "tags": [
      "Deporte",
      "Dirección & Video"
    ],
    "gallery": [
      {
        "src": "/projects/zona-boulder/identidad-logo.webp",
        "alt": "Logotipo blanco de Zona Boulder con símbolo Z.",
        "caption": "La Z y el rayo en una sola tinta.",
        "orientation": "16:9",
        "order": 1,
        "featured": false
      },
      {
        "src": "/projects/zona-boulder/merch-grafica.webp",
        "alt": "Gráfica de merch con presas amarillas y verdes y líneas moradas.",
        "caption": "Una ruta de presas para llevar en la polera.",
        "orientation": "1:1",
        "order": 2,
        "featured": false
      },
      {
        "src": "/projects/zona-boulder/casa-rengo-muro.webp",
        "alt": "Escalador de espaldas en un muro azul con presas de colores.",
        "caption": "La marca en la espalda de un escalador.",
        "orientation": "3:2",
        "order": 3,
        "featured": true
      },
      {
        "src": "/projects/zona-boulder/casa-rengo-apertura.webp",
        "alt": "Asistentes reunidos junto al muro de escalada.",
        "caption": "Palabras de bienvenida junto al muro de Casa Rengo.",
        "orientation": "3:2",
        "order": 4,
        "featured": false
      },
      {
        "src": "/projects/zona-boulder/roca-mar.webp",
        "alt": "Escalador entre roqueríos frente al océano.",
        "caption": "Una pausa frente al Pacífico.",
        "orientation": "3:2",
        "order": 5,
        "featured": false
      },
      {
        "src": "/projects/zona-boulder/roca-comunidad.webp",
        "alt": "Grupo de escaladores y asistentes sobre los roqueríos.",
        "caption": "El grupo entre los bloques del litoral.",
        "orientation": "3:2",
        "order": 6,
        "featured": false
      }
    ]
  },
  {
    "id": "02",
    "projectId": "escudo-te-la-jugai",
    "type": "CAMPAIGN",
    "projectType": "Recreación de un spot",
    "disciplines": [
      "Arte & Campañas",
      "Dirección & Video"
    ],
    "title": "Escudo — ¿Te la jugai?",
    "displayTitle": "Escudo — ¿Te la jugai?",
    "hook": "Volví a dirigir el comercial de Escudo plano por plano como ejercicio de dirección.",
    "client": "Ejercicio de dirección",
    "platform": "Arte & Campañas",
    "year": "2026",
    "date": "2026-02",
    "dateLabel": "Feb 2026",
    "location": "Santiago, Chile",
    "role": "Dirección general y de arte",
    "credits": "Dirección general y de arte · Renato Follert Pérez",
    "format": "Ejercicio audiovisual",
    "orientation": "16:9",
    "cover": "/src/assets/images/hero_cinema_reel_1795716796890.jpg",
    "videoUrl": "",
    "ambientPalette": [
      "#241C16",
      "#7A593E",
      "#0D1520"
    ],
    "brief": "Reconstruir el spot «¿Te la jugai?» a partir de lo que se ve en pantalla.",
    "strategy": "Usé los cortes del original para decidir dónde poner la cámara y en qué momento mover a los actores.",
    "execution": "Trabajé la puesta en escena, la luz y la continuidad entre tomas.",
    "deliverables": [
      "Spot master 16:9",
      "Pruebas de iluminación",
      "Cuadro de color"
    ],
    "outcome": "",
    "tags": [
      "Arte & Campañas",
      "Dirección & Video"
    ],
    "gallery": [
      {
        "src": "/src/assets/images/hero_cinema_reel_1795716796890.jpg",
        "caption": "Referencia visual de estudio para el ejercicio de dirección.",
        "orientation": "16:9",
        "alt": "Cámara de cine en un estudio a contraluz.",
        "featured": true,
        "order": 1
      }
    ]
  },
  {
    "id": "03",
    "projectId": "titanes-del-mar",
    "type": "VIDEO",
    "projectType": "Documental deportivo",
    "disciplines": [
      "Dirección & Video",
      "Deporte"
    ],
    "title": "Titanes del Mar",
    "displayTitle": "Titanes del Mar",
    "hook": "Fotografié y filmé la competencia de Zona Boulder desde el muro y desde el público.",
    "client": "Zona Boulder",
    "platform": "Deporte",
    "year": "2026",
    "date": "2026",
    "dateLabel": "2026",
    "location": "Chile",
    "role": "Dirección, cámara y montaje",
    "credits": "Dirección, cámara y montaje · Renato Follert Pérez",
    "format": "Fotografía y video",
    "orientation": "16:9",
    "cover": "/projects/titanes-del-mar/accion.webp",
    "videoUrl": "https://vimeo.com/1251086670",
    "ambientPalette": [
      "#0B1A26",
      "#2D5873",
      "#060A10"
    ],
    "brief": "Contar un intento de escalada desde los dos lados del muro.",
    "strategy": "Seguir la mirada de quienes están abajo hasta encontrar al escalador.",
    "execution": "Alterné planos del desplome con las pausas entre intentos y los retratos del equipo.",
    "deliverables": [
      "Registro audiovisual",
      "Cobertura fotográfica"
    ],
    "outcome": "",
    "tags": [
      "Deporte",
      "Dirección & Video"
    ],
    "gallery": [
      {
        "src": "/projects/titanes-del-mar/accion.webp",
        "alt": "Escalador en un desplome con presas amarillas.",
        "caption": "En el desplome, los pies quedan por encima de la cabeza.",
        "orientation": "3:2",
        "order": 1,
        "featured": true
      },
      {
        "src": "/projects/titanes-del-mar/muro.webp",
        "alt": "Escaladora en el muro con asistentes al fondo.",
        "caption": "Desde abajo se alcanza a ver al público detrás del muro.",
        "orientation": "3:2",
        "order": 2,
        "featured": false
      },
      {
        "src": "/projects/titanes-del-mar/recorrido.webp",
        "alt": "Escalador con camiseta de Zona Boulder trepando bajo iluminación lineal.",
        "caption": "La luz del techo sigue la diagonal del cuerpo.",
        "orientation": "2:3",
        "order": 3,
        "featured": false
      },
      {
        "src": "/projects/titanes-del-mar/observacion.webp",
        "alt": "Persona con camiseta del evento observando a una escaladora.",
        "caption": "Una planilla en primer plano y la vista puesta en la escaladora.",
        "orientation": "3:2",
        "order": 4,
        "featured": false
      },
      {
        "src": "/projects/titanes-del-mar/comunidad.webp",
        "alt": "Integrante de Zona Boulder mostrando una colección de stickers.",
        "caption": "La colección de stickers de Zona Boulder.",
        "orientation": "3:2",
        "order": 5,
        "featured": false
      }
    ]
  },
  {
    "id": "04",
    "projectId": "kem-ccu",
    "type": "CAMPAIGN",
    "projectType": "Actuación en televisión",
    "disciplines": [
      "Arte & Campañas"
    ],
    "title": "Kem (CCU)",
    "displayTitle": "Kem (CCU)",
    "hook": "En octubre de 2026 participé como actor en un comercial de televisión para Kem.",
    "client": "CCU / Kem",
    "platform": "Arte & Campañas",
    "year": "2026",
    "date": "2026-10",
    "dateLabel": "Oct 2026",
    "location": "Santiago, Chile",
    "role": "Actuación",
    "credits": "Actuación · Renato Follert Pérez",
    "format": "Spot de televisión",
    "orientation": "9:16",
    "cover": "/projects/perfil/renato-litoral.webp",
    "videoUrl": "",
    "ambientPalette": [
      "#1E222B",
      "#4B627A",
      "#0D1520"
    ],
    "brief": "Esta vez me tocó estar delante de la cámara.",
    "strategy": "",
    "execution": "Actué en el spot de Kem para CCU bajo la dirección del equipo de rodaje.",
    "deliverables": [
      "Spot televisivo"
    ],
    "outcome": "",
    "tags": [
      "Arte & Campañas"
    ],
    "gallery": [
      {
        "src": "/projects/perfil/renato-litoral.webp",
        "caption": "Retrato personal de Renato Follert, actor del spot.",
        "orientation": "9:16",
        "alt": "Renato con camisa blanca frente al mar.",
        "featured": true,
        "order": 1
      }
    ]
  }
];
