// @ts-check

/**
 * ============================================================================
 * 01. CASOS DE ESTUDIO COMERCIALES & DIRECCIÓN — FOLLERTVISIONS®
 * Cada proyecto comercial vive aquí con una entrada única integral:
 * Portada, Brief/Desafío, Dirección/Estrategia, Ejecución audiovisual,
 * Galería exclusiva del proyecto, Créditos y Resultado.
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
 * @property {string} projectType
 * @property {string[]} disciplines
 * @property {boolean} [isReel]
 * @property {string} title
 * @property {string} hook
 * @property {string} client
 * @property {string} platform
 * @property {string} year
 * @property {string} [date]
 * @property {string} [dateLabel]
 * @property {string} role
 * @property {string} [credits]
 * @property {string} format
 * @property {"16:9" | "9:16" | "3:4" | "4:3" | "4:5" | "1:1"} orientation
 * @property {string} cover
 * @property {string} videoUrl
 * @property {string} brief
 * @property {string} strategy
 * @property {string} execution
 * @property {string[]} deliverables
 * @property {string} outcome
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
    type: 'CAMPAIGN',
    projectType: 'Campaña de lanzamiento',
    disciplines: ['Dirección audiovisual', 'Cámara & Montaje', 'Fotografía documental'],
    isReel: true,
    selected: true,
    featured: true,
    order: 1,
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
    credits: 'Dirección, cámara, montaje y registro fotográfico: Renato Follert Pérez · Producción: FOLLERTVISIONS®.',
    format: 'Pieza audiovisual · 16:9',
    orientation: '16:9',
    cover: '/src/assets/images/cover_zona_boulder_1795716797906.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=ysz5S6PUM-U',
    ambientPalette: ['#2E261F', '#8C5A3C', '#141311'],
    brief:
      'Lanzamiento de la nueva sede Casa Rengo en Ñuñoa bajo el rebranding de Zona Boulder. El desafío fue capturar la energía real de la comunidad y la arquitectura del muro sin caer en el formato convencional de video promocional de gimnasio.',
    strategy:
      'Construir una narrativa sensorial centrada en el cuerpo en tensión, la textura del magnesio y la geometría espacial de la nave principal para posicionar la sede como punto de encuentro cultural y deportivo.',
    execution:
      'Dirección de cámara y montaje rítmico con cortes al movimiento. Óptica angular para dar escala espacial, luz natural cenital contrastada y diseño sonoro sincronizado con cada agarre en el bloque.',
    deliverables: [
      'Master audiovisual de lanzamiento (16:9)',
      'Serie fotográfica documental de inauguración (03 cuadros)',
      'Cortes verticales para difusión digital',
    ],
    outcome:
      'Pieza central de lanzamiento para la nueva sede Casa Rengo. Documentación cuantitativa de campaña en actualización.',
    tags: ['VIDEO', 'Dirección & Video', 'Deporte'],
    gallery: [
      {
        src: '/src/assets/images/cover_zona_boulder_1795716797906.jpg',
        caption: 'Escala espacial de la nave principal y luz natural en Ñuñoa.',
        orientation: '16:9',
        alt: 'Zona Boulder Casa Rengo — Escala espacial de la nave principal',
        featured: true,
        order: 1,
      },
      {
        src: '/src/assets/images/foto_deporte_boulder_1795717214767.jpg',
        caption: 'Lectura de ruta bajo luz cenital y polvo de magnesio en suspensión.',
        orientation: '4:3',
        alt: 'Zona Boulder Casa Rengo — Lectura de ruta bajo luz cenital',
        order: 2,
      },
      {
        src: '/src/assets/images/serie_boulder_chalk_grip_1795740797542.jpg',
        caption: 'Plano detalle de agarre sobre volumen geométrico de hormigón.',
        orientation: '3:4',
        alt: 'Zona Boulder Casa Rengo — Detalle de agarre sobre volumen geométrico',
        order: 3,
      },
    ],
  },
  {
    id: '02',
    projectId: 'escudo-remake',
    type: 'CAMPAIGN',
    projectType: 'Spot publicitario',
    disciplines: ['Dirección general', 'Dirección de arte', 'Iluminación & Color'],
    selected: true,
    featured: true,
    order: 2,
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
    credits: 'Dirección general y dirección de arte: Renato Follert Pérez · Estudio: FOLLERTVISIONS®.',
    format: 'Campaña comercial · 16:9',
    orientation: '16:9',
    cover: '/src/assets/images/hero_cinema_reel_1795716796890.jpg',
    videoUrl: 'https://vimeo.com/76979871',
    ambientPalette: ['#2B2014', '#7A4F21', '#12100E'],
    brief:
      'Remake plano a plano de un comercial chileno icónico, ejecutado como ejercicio de dirección publicitaria para validar rigor técnico, narrativa en set y fidelidad de tono de marca.',
    strategy:
      'Desglosar el timing humorístico y la puesta en escena original cuadro por cuadro, equilibrando dirección de actores, continuidad lumínica y estética comercial contemporánea.',
    execution:
      'Reconstrucción exacta de encuadres, dirección de arte, casting y continuidad lumínica en set. Control de ritmo actoral y etalonaje cálido fiel al carácter irreverente de la campaña.',
    deliverables: [
      'Spot comercial remake (16:9)',
      'Desglose de cuadro y pruebas de iluminación en estudio',
    ],
    outcome:
      'Validación integral de flujo de dirección publicitaria, continuidad y puesta en escena. Métricas comparativas en archivo.',
    tags: ['VIDEO', 'Campañas', 'Arte & Campañas'],
    gallery: [
      {
        src: '/src/assets/images/hero_cinema_reel_1795716796890.jpg',
        caption: 'Cuadro principal de set y reconstrucción de encuadre publicitario.',
        orientation: '16:9',
        alt: 'Escudo — ¿Te la jugai? Cuadro principal de set',
        featured: true,
        order: 1,
      },
      {
        src: '/src/assets/images/hero_minimal_aura_1795717556132.jpg',
        caption: 'Prueba de iluminación cálida y textura cinematográfica en estudio.',
        orientation: '4:5',
        alt: 'Escudo — Estudio de iluminación y textura',
        order: 2,
      },
    ],
  },
  {
    id: '03',
    projectId: 'titanes-del-mar',
    type: 'VIDEO',
    projectType: 'Documental outdoor',
    disciplines: ['Dirección audiovisual', 'Cámara en terreno', 'Fotografía deportiva'],
    selected: true,
    featured: true,
    order: 3,
    title: 'TITANES DEL MAR — COMPETENCIA OUTDOOR',
    displayTitle: 'Titanes del Mar',
    hook: 'Tensión competitiva y escalada en roca frente al mar.',
    client: 'Zona Boulder',
    platform: 'Dirección & Video',
    year: '2026',
    date: '2026-02',
    dateLabel: 'Feb 2026',
    location: 'Litoral Central',
    role: 'Realización integral · Self made',
    credits: 'Dirección, cámara, fotografía y montaje: Renato Follert Pérez · Canon T8i & Premiere Pro.',
    format: 'Documental outdoor · 16:9',
    orientation: '16:9',
    cover: '/src/assets/images/cover_titanes_mar_1795716797957.jpg',
    videoUrl: 'https://vimeo.com/1251086670',
    ambientPalette: ['#16232B', '#4A5D68', '#D8CFC2'],
    brief:
      'Registrar la competencia de escalada en roca Titanes del Mar 2026 en el Litoral Central, integrando el relato deportivo con el entorno costero del Pacífico.',
    strategy:
      'Operar con equipo ágil en terreno para acompañar la tensión previa, los intentos críticos en bloque y la atmósfera colectiva entre roca y rompiente oceánica.',
    execution:
      'Producción y edición self made con Canon T8i y Premiere Pro. Alternancia de teleobjetivo rápido para congelar acción con planos abiertos de costa y montaje percusivo.',
    deliverables: [
      'Recap documental Titanes del Mar 2026 (16:9)',
      'Cobertura fotográfica completa en terreno (08 imágenes)',
    ],
    outcome:
      'Registro audiovisual y fotográfico integral de la edición 2026 de Titanes del Mar en el Litoral Central.',
    tags: ['VIDEO', 'Dirección & Video', 'Deporte'],
    gallery: [
      {
        src: '/src/assets/images/cover_titanes_mar_1795716797957.jpg',
        caption: 'Lance en bloque exterior con rompiente oceánica al fondo.',
        orientation: '16:9',
        alt: 'Titanes del Mar — Escalada en roca frente al Pacífico',
        featured: true,
        order: 1,
      },
      {
        src: 'https://drive.google.com/thumbnail?id=1ENYbTePkMdtzL8FLpDD77NSpWnISxjxa&sz=w2000',
        caption: 'Titanes del Mar — Lectura de bloque en costa.',
        orientation: '16:9',
        alt: 'Titanes del Mar — imagen 01',
        order: 2,
      },
      {
        src: 'https://drive.google.com/thumbnail?id=1zL4llTDqbU_FXqwbC_bIS7C4dDVGbeX7&sz=w2000',
        caption: 'Titanes del Mar — Acción en roca frente al mar.',
        orientation: '16:9',
        alt: 'Titanes del Mar — imagen 02',
        order: 3,
      },
      {
        src: 'https://drive.google.com/thumbnail?id=1oGlmeuIDMGUiJFdZfE6p5b1EWrxfk11K&sz=w2000',
        caption: 'Titanes del Mar — Tensión y concentración en competencia.',
        orientation: '16:9',
        alt: 'Titanes del Mar — imagen 03',
        order: 4,
      },
      {
        src: 'https://drive.google.com/thumbnail?id=1rRkLZaWoR0IBonW_4xMWQrlntYhC4TZ0&sz=w2000',
        caption: 'Titanes del Mar — Despliegue en sector rocoso.',
        orientation: '16:9',
        alt: 'Titanes del Mar — imagen 04',
        order: 5,
      },
      {
        src: 'https://drive.google.com/thumbnail?id=1dGJnmgAZKGEXFNq08NAdlgMQillJglR7&sz=w2000',
        caption: 'Titanes del Mar — Comunidad y entorno costero.',
        orientation: '16:9',
        alt: 'Titanes del Mar — imagen 05',
        order: 6,
      },
      {
        src: 'https://drive.google.com/thumbnail?id=1rGxp315kDcuswMljejtXKiuyWj_7J3XA&sz=w2000',
        caption: 'Titanes del Mar — Ascenso en jornada eliminatoria.',
        orientation: '16:9',
        alt: 'Titanes del Mar — imagen 06',
        order: 7,
      },
      {
        src: 'https://drive.google.com/thumbnail?id=14ltAUWO1ls4hJr1EiFdj_rwONAmI9bW2&sz=w2000',
        caption: 'Titanes del Mar — Cierre de ronda frente al Pacífico.',
        orientation: '16:9',
        alt: 'Titanes del Mar — imagen 07',
        order: 8,
      },
    ],
  },
  {
    id: '04',
    projectId: 'kem-ccu',
    type: 'CAMPAIGN',
    projectType: 'Campaña comercial',
    disciplines: ['Talento frente a cámara', 'Actuación publicitaria', 'Lectura de set'],
    featured: true,
    order: 4,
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
    credits: 'Talento frente a cámara: Renato Follert Pérez · Campaña comercial CCU / Kem.',
    format: 'Spot comercial · 9:16',
    orientation: '9:16',
    cover: '/src/assets/images/reel_santiago_vertical_1795717212040.jpg',
    videoUrl: 'https://www.youtube.com/shorts/aqz-KE-bpKQ',
    ambientPalette: ['#2D2318', '#A66E38', '#15120F'],
    brief:
      'Participación frente a cámara en campaña publicitaria masiva para Kem (CCU), aportando naturalidad, expresividad y lectura precisa del ritmo de set comercial.',
    strategy:
      'Sostener consistencia corporal y respuesta actoral ágil bajo tiempos acotados de rodaje comercial y encuadre vertical orientado a plataformas digitales.',
    execution:
      'Actuación publicitaria y modelaje bajo dirección de set profesional, adaptando gestualidad, energía y marcación de cámara al timing estricto de pauta comercial.',
    deliverables: [
      'Pieza comercial vertical (9:16)',
      'Cuadro de presencia y registro de set',
    ],
    outcome:
      'Campaña emitida en pauta digital de alcance nacional. Métricas detalladas de pauta sujetas a confidencialidad de marca.',
    tags: ['VIDEO', 'Campañas', 'Arte & Campañas'],
    gallery: [
      {
        src: '/src/assets/images/reel_santiago_vertical_1795717212040.jpg',
        caption: 'Cuadro de presencia y marcación vertical 9:16 para campaña comercial.',
        orientation: '9:16',
        alt: 'Kem (CCU) — Cuadro vertical de set comercial',
        featured: true,
        order: 1,
      },
    ],
  },
  {
    id: '05',
    projectId: 'brotherhood-fight',
    type: 'VIDEO',
    projectType: 'Pieza de marca',
    disciplines: ['Dirección audiovisual', 'Dirección de fotografía', 'Diseño sonoro'],
    order: 5,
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
    credits: 'Dirección y fotografía: Renato Follert Pérez · Producción: FOLLERTVISIONS®.',
    format: 'Pieza de atmósfera · 16:9',
    orientation: '16:9',
    cover: '/src/assets/images/cover_brotherhood_fight_1795716798496.jpg',
    videoUrl: 'jNQXAC9IVRw',
    ambientPalette: ['#241B19', '#6B3B2B', '#111010'],
    brief:
      'Pieza de atmósfera y posicionamiento para Brotherhood Fight Center en Barrio Italia, enfocada en proyectar disciplina física, intensidad y carácter visual propio.',
    strategy:
      'Alejar el registro del comercial genérico de fitness apostando por luz dura direccional, texturas crudas de cuadrilátero y ritmo seco de impacto.',
    execution:
      'Iluminación de alto contraste, planos detalle de sudor, vendaje e impacto, articulados con cortes percusivos que marcan el pulso real del entrenamiento.',
    deliverables: [
      'Pieza de posicionamiento de marca (16:9)',
      'Registro fotográfico de carácter e iluminación en cuadrilátero',
    ],
    outcome:
      'Material de posicionamiento visual para identidad de academia. En espera de corte público definitivo.',
    tags: ['VIDEO', 'Dirección & Video', 'Deporte'],
    gallery: [
      {
        src: '/src/assets/images/cover_brotherhood_fight_1795716798496.jpg',
        caption: 'Atmósfera de cuadrilátero con luz dura direccional en Barrio Italia.',
        orientation: '16:9',
        alt: 'Brotherhood Fight Center — Atmósfera en cuadrilátero',
        featured: true,
        order: 1,
      },
      {
        src: '/src/assets/images/foto_retrato_estudio_1795717215359.jpg',
        caption: 'Estudio de carácter y presencia previo a sesión de sparring.',
        orientation: '4:5',
        alt: 'Brotherhood Fight Center — Retrato de carácter',
        order: 2,
      },
    ],
  },
  {
    id: '06',
    projectId: 'birthday-timetravel',
    type: 'VIDEO',
    projectType: 'Pieza experimental / IA',
    disciplines: ['Dirección escénica', 'Prompting avanzado', 'Montaje experimental'],
    order: 6,
    title: 'BIRTHDAY TIMETRAVEL',
    displayTitle: 'Birthday Timetravel',
    hook: 'Interpretación de escena y trabajo de prompt avanzado.',
    client: 'Proyecto personal',
    platform: 'IA & Video',
    year: '2026',
    date: '2026-11',
    dateLabel: 'Nov 2026',
    location: 'Santiago, CL',
    role: 'Self made · Dirección & IA',
    credits: 'Concepto, interpretación escénica y prompting avanzado: Renato Follert Pérez.',
    format: 'Pieza audiovisual · 16:9',
    orientation: '16:9',
    cover: 'https://vumbnail.com/1251090940.jpg',
    videoUrl: 'https://vimeo.com/1251090940',
    ambientPalette: ['#1B1B1B', '#4E4A44', '#0A0A0A'],
    brief:
      'Explorar el cruce entre interpretación actoral real, dirección de escena clásica y herramientas generativas mediante trabajo de prompt avanzado.',
    strategy:
      'Construir continuidad narrativa y temporal desde una pauta visual controlada para demostrar aplicaciones creativas de IA en dirección audiovisual.',
    execution:
      'Dirección de interpretación, diseño de escena y desarrollo iterativo de prompts avanzados para sostener atmósfera, ritmo y coherencia de plano.',
    deliverables: [
      'Corto audiovisual experimental (16:9)',
      'Flujo documentado de dirección + prompting',
    ],
    outcome:
      'Pieza laboratorio de I+D audiovisual aplicada a narrativa visual.',
    tags: ['VIDEO', 'IA & Video', 'Experimental'],
    gallery: [
      {
        src: 'https://vumbnail.com/1251090940.jpg',
        caption: 'Cuadro principal de Birthday Timetravel — Dirección escénica & IA.',
        orientation: '16:9',
        alt: 'Birthday Timetravel — Cuadro audiovisual experimental',
        featured: true,
        order: 1,
      },
    ],
  },
];
