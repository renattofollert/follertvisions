// @ts-check

/**
 * ============================================================================
 * FOLLERTVISIONS® — SINGLE SOURCE OF TRUTH CATALOG
 * Only references verified local assets in /public/optimized/images/ & /public/media/
 * ============================================================================
 * @typedef {'audiovisual' | 'fotografia' | 'arte' | 'campanas'} CatalogDiscipline
 * @typedef {'16/9' | '4/5' | '1/1'} CatalogAspectRatio
 * @typedef {'cold' | 'neutral' | 'warm'} CatalogColorTemp
 *
 * @typedef {{
 *   base: string;
 *   caption: string;
 *   aspectRatio?: CatalogAspectRatio;
 *   alt: string;
 * }} CatalogGalleryFrame
 *
 * @typedef {{
 *   id: string;
 *   title: string;
 *   client: string;
 *   year: string;
 *   discipline: CatalogDiscipline;
 *   disciplineLabel: string;
 *   featuredHome: boolean;
 *   featuredSeries: boolean;
 *   aspectRatio: CatalogAspectRatio;
 *   colorTemp: CatalogColorTemp;
 *   role: string;
 *   tools: string;
 *   briefShort: string;
 *   executionShort: string;
 *   coverBase: string;
 *   videoSrc?: string;
 *   videoUrl?: string;
 *   galleryImages: CatalogGalleryFrame[];
 *   alt: string;
 * }} CatalogItem
 */

/**
 * Verified local image stem metadata matching exact files on disk in /public/optimized/images/ & /public/media/
 * @type {Record<string, { w: number; h: number; avif: boolean; w640: boolean; folder?: 'media' }>}
 */
export const VERIFIED_IMAGE_STEMS = {
  cover_brotherhood_fight_1795716798496: { w: 1376, h: 768, avif: true, w640: true },
  cover_titanes_mar_1795716797957: { w: 1376, h: 768, avif: true, w640: true },
  cover_zona_boulder_1795716797906: { w: 1376, h: 768, avif: true, w640: true },
  foto_deporte_boulder_1795717214767: { w: 1200, h: 896, avif: true, w640: true },
  foto_editorial_santiago_1795717213462: { w: 896, h: 1200, avif: true, w640: true },
  foto_producto_lente_1795717214582: { w: 1024, h: 1024, avif: true, w640: true },
  foto_producto_minimalista_1795717557235: { w: 1024, h: 1024, avif: true, w640: true },
  foto_retrato_estudio_1795717215359: { w: 896, h: 1200, avif: true, w640: true },
  hero_cinema_reel_1795716796890: { w: 1376, h: 768, avif: true, w640: true },
  hero_minimal_aura_1795717556132: { w: 1376, h: 768, avif: true, w640: true },
  perfil_renato_follert_1795716799083: { w: 896, h: 1200, avif: true, w640: true },
  perfil_renato_follert_7611: { w: 1302, h: 1926, avif: true, w640: true },
  perfil_renato_follert_male_1795716810912: { w: 896, h: 1200, avif: true, w640: true },
  reel_elquisco_vertical_1795717213334: { w: 768, h: 1376, avif: true, w640: true },
  reel_santiago_vertical_1795717212040: { w: 768, h: 1376, avif: true, w640: true },
  serie_boulder_chalk_grip_1795740797542: { w: 896, h: 1200, avif: true, w640: true },
  IMG_7611_e96eb861: { w: 1302, h: 1926, avif: true, w640: true },
  serie_gastronomia_mut_1795740799151: { w: 896, h: 1200, avif: false, w640: false },
  serie_litoral_rocas_mar_1795740797908: { w: 1200, h: 896, avif: false, w640: false },
  serie_retrato_calle_santiago_1795740798081: { w: 896, h: 1200, avif: false, w640: false },
  'hero-poster': { w: 1600, h: 900, avif: true, w640: true, folder: 'media' },
};

/**
 * Resolve verified URLs, srcset strings, and natural dimensions for a given local stem.
 * Prevents 404s by omitting `-640w` and `.avif` on stems that only exist in `-960w.webp`/`-1600w.webp`.
 * @param {string} coverBase
 * @param {boolean} [preferHiRes]
 */
export function resolveVerifiedImage(coverBase, preferHiRes = false) {
  const clean = (coverBase || '').trim();
  const meta = VERIFIED_IMAGE_STEMS[clean] || VERIFIED_IMAGE_STEMS.hero_cinema_reel_1795716796890;

  if (meta.folder === 'media') {
    const src960 = '/media/hero-poster.webp';
    const src1600 = '/media/hero-poster-1600w.webp';
    return {
      src: preferHiRes ? src1600 : src960,
      srcHd: src1600,
      webpSrcset: '/media/hero-poster-640w.webp 640w, /media/hero-poster.webp 960w, /media/hero-poster-1600w.webp 1600w',
      avifSrcset: '/media/hero-poster-640w.avif 640w, /media/hero-poster.avif 960w, /media/hero-poster-1600w.avif 1600w',
      width: meta.w,
      height: meta.h,
    };
  }

  const prefix = `/optimized/images/${clean}`;
  const webpParts = meta.w640
    ? [`${prefix}-640w.webp 640w`, `${prefix}-960w.webp 960w`, `${prefix}-1600w.webp 1600w`]
    : [`${prefix}-960w.webp 960w`, `${prefix}-1600w.webp 1600w`];

  const avifParts = meta.avif
    ? meta.w640
      ? [`${prefix}-640w.avif 640w`, `${prefix}-960w.avif 960w`, `${prefix}-1600w.avif 1600w`]
      : [`${prefix}-960w.avif 960w`, `${prefix}-1600w.avif 1600w`]
    : [];

  return {
    src: `${prefix}-${preferHiRes ? '1600w' : '960w'}.webp`,
    srcHd: `${prefix}-1600w.webp`,
    webpSrcset: webpParts.join(', '),
    avifSrcset: avifParts.join(', '),
    width: meta.w,
    height: meta.h,
  };
}

/**
 * Render clean `<picture>` HTML string with only verified formats/widths on disk.
 * @param {string} coverBase
 * @param {string} alt
 * @param {{ sizes?: string; className?: string; loading?: 'lazy' | 'eager'; fetchPriority?: 'high' | 'auto'; preferHiRes?: boolean }} [opts]
 */
export function buildPictureHTML(coverBase, alt, opts = {}) {
  const info = resolveVerifiedImage(coverBase, Boolean(opts.preferHiRes));
  const sizes = opts.sizes || '(max-width: 767px) 92vw, 50vw';
  const className = opts.className || 'w-full h-full object-cover';
  const loading = opts.loading || 'lazy';
  const fetchAttr = opts.fetchPriority ? ` fetchpriority="${opts.fetchPriority}"` : '';
  const safeAlt = (alt || '').replace(/"/g, '&quot;');
  const avifSource = info.avifSrcset
    ? `<source type="image/avif" srcset="${info.avifSrcset}" sizes="${sizes}" />`
    : '';

  return `<picture>${avifSource}<source type="image/webp" srcset="${info.webpSrcset}" sizes="${sizes}" /><img src="${info.src}" alt="${safeAlt}" width="${info.width}" height="${info.height}" loading="${loading}" decoding="async"${fetchAttr} class="${className}" /></picture>`;
}

/** @type {CatalogItem[]} */
export const CATALOG_ITEMS = [
  /* ==================== 5 FEATURED HOME PROJECTS (#trabajo) ==================== */
  {
    id: 'titanes-del-mar',
    title: 'Titanes del Mar',
    client: 'Zona Boulder',
    year: '2026',
    discipline: 'audiovisual',
    disciplineLabel: 'Audiovisual',
    featuredHome: true,
    featuredSeries: false,
    aspectRatio: '16/9',
    colorTemp: 'cold',
    role: 'Dirección, Cámara & Montaje',
    tools: 'Canon T8i · Premiere Pro',
    briefShort: 'Documentar competencia de escalada en roca costera integrando tensión deportiva y rompiente del Pacífico.',
    executionShort: 'Cámara ágil en terreno con teleobjetivo rápido, planos costeros amplios y montaje percusivo.',
    coverBase: 'cover_titanes_mar_1795716797957',
    videoUrl: 'https://vimeo.com/1251086670',
    alt: 'Escalada en bloque costero frente a la rompiente del Pacífico en Titanes del Mar',
    galleryImages: [
      {
        base: 'cover_titanes_mar_1795716797957',
        caption: 'Lance exterior en granito frente a la marejada del Litoral Central.',
        aspectRatio: '16/9',
        alt: 'Titanes del Mar — Lance exterior frente al océano',
      },
      {
        base: 'serie_litoral_rocas_mar_1795740797908',
        caption: 'Cantiles de roca costera bajo luz oblicua de última hora.',
        aspectRatio: '16/9',
        alt: 'Titanes del Mar — Cantiles de roca en el litoral',
      },
      {
        base: 'foto_deporte_boulder_1795717214767',
        caption: 'Concentración previa y lectura técnica de agarre.',
        aspectRatio: '4/5',
        alt: 'Titanes del Mar — Lectura técnica de bloque',
      },
    ],
  },
  {
    id: 'zona-boulder-casa-rengo',
    title: 'Zona Boulder — Casa Rengo',
    client: 'Zona Boulder',
    year: '2026',
    discipline: 'campanas',
    disciplineLabel: 'Campañas',
    featuredHome: true,
    featuredSeries: false,
    aspectRatio: '16/9',
    colorTemp: 'warm',
    role: 'Dirección, Cámara & Fotografía',
    tools: 'Óptica Angular · Premiere Pro · Lightroom',
    briefShort: 'Lanzamiento de sede Casa Rengo destacando arquitectura de muro y energía real de comunidad.',
    executionShort: 'Montaje rítmico al movimiento, óptica angular cenital y diseño sonoro sincrónico al magnesio.',
    coverBase: 'cover_zona_boulder_1795716797906',
    videoUrl: 'https://www.youtube.com/watch?v=ysz5S6PUM-U',
    alt: 'Nave principal e iluminación natural en Zona Boulder Casa Rengo, Ñuñoa',
    galleryImages: [
      {
        base: 'cover_zona_boulder_1795716797906',
        caption: 'Escala arquitectónica de la nave principal durante sesión de lanzamiento.',
        aspectRatio: '16/9',
        alt: 'Zona Boulder Casa Rengo — Nave principal',
      },
      {
        base: 'foto_deporte_boulder_1795717214767',
        caption: 'Luz cenital y suspensión de magnesio sobre muro técnico.',
        aspectRatio: '16/9',
        alt: 'Zona Boulder Casa Rengo — Luz cenital en muro',
      },
      {
        base: 'serie_boulder_chalk_grip_1795740797542',
        caption: 'Detalle de agarre y tensión sobre volumen geométrico.',
        aspectRatio: '4/5',
        alt: 'Zona Boulder Casa Rengo — Detalle de agarre',
      },
    ],
  },
  {
    id: 'brotherhood-fight-center',
    title: 'Brotherhood Fight Center',
    client: 'Brotherhood Fight Center',
    year: '2026',
    discipline: 'audiovisual',
    disciplineLabel: 'Audiovisual',
    featuredHome: true,
    featuredSeries: false,
    aspectRatio: '16/9',
    colorTemp: 'neutral',
    role: 'Dirección & Dirección de Fotografía',
    tools: 'Iluminación Dura · DaVinci Resolve',
    briefShort: 'Pieza de posicionamiento enfocada en disciplina física, rigor de cuadrilátero y carácter propio.',
    executionShort: 'Luz dura direccional de alto contraste, planos cerrados de impacto y cortes secos.',
    coverBase: 'cover_brotherhood_fight_1795716798496',
    videoSrc: '/media/hero-reel-720p.mp4',
    alt: 'Atmósfera de cuadrilátero con luz direccional en Brotherhood Fight Center',
    galleryImages: [
      {
        base: 'cover_brotherhood_fight_1795716798496',
        caption: 'Atmósfera nocturna de cuadrilátero en Barrio Italia.',
        aspectRatio: '16/9',
        alt: 'Brotherhood Fight Center — Cuadrilátero',
      },
      {
        base: 'foto_retrato_estudio_1795717215359',
        caption: 'Retrato de carácter y foco cerrado previo a sesión de sparring.',
        aspectRatio: '4/5',
        alt: 'Brotherhood Fight Center — Retrato previo',
      },
      {
        base: 'hero-poster',
        caption: 'Registro de cámara en rodaje de estudio.',
        aspectRatio: '16/9',
        alt: 'Brotherhood Fight Center — Registro en set',
      },
    ],
  },
  {
    id: 'kem-ccu',
    title: 'Kem (CCU)',
    client: 'CCU / Kem',
    year: '2025',
    discipline: 'campanas',
    disciplineLabel: 'Campañas',
    featuredHome: true,
    featuredSeries: false,
    aspectRatio: '4/5',
    colorTemp: 'warm',
    role: 'Talento Escénico & Lectura de Set',
    tools: 'Set Comercial · Formato Vertical 9:16',
    briefShort: 'Presencia frente a cámara para campaña comercial masiva con timing ágil de pauta digital.',
    executionShort: 'Interpretación gestual precisa y marcación vertical bajo dirección de set comercial.',
    coverBase: 'reel_santiago_vertical_1795717212040',
    videoUrl: 'https://www.youtube.com/shorts/aqz-KE-bpKQ',
    alt: 'Encuadre vertical urbano para campaña comercial Kem CCU en Santiago',
    galleryImages: [
      {
        base: 'reel_santiago_vertical_1795717212040',
        caption: 'Encuadre vertical 9:16 trabajando geometría urbana y presencia escénica.',
        aspectRatio: '4/5',
        alt: 'Kem CCU — Cuadro vertical en Santiago',
      },
      {
        base: 'serie_retrato_calle_santiago_1795740798081',
        caption: 'Escala humana frente a fachada arquitectónica en vía pública.',
        aspectRatio: '4/5',
        alt: 'Kem CCU — Escala arquitectónica en vía pública',
      },
    ],
  },
  {
    id: 'escudo-te-la-jugai',
    title: 'Escudo — ¿Te la jugai?',
    client: 'Estudio Publicitario',
    year: '2026',
    discipline: 'campanas',
    disciplineLabel: 'Campañas',
    featuredHome: true,
    featuredSeries: false,
    aspectRatio: '16/9',
    colorTemp: 'warm',
    role: 'Dirección General & Dirección de Arte',
    tools: 'Set Estudio · Iluminación Cine · Etalonaje',
    briefShort: 'Remake plano a plano de comercial chileno icónico para validar rigor técnico y dirección.',
    executionShort: 'Reconstrucción exacta de encuadres, dirección actoral, continuidad lumínica y color cálido.',
    coverBase: 'hero_cinema_reel_1795716796890',
    videoUrl: 'https://vimeo.com/76979871',
    alt: 'Set cinematográfico y reconstrucción de cuadro para Escudo ¿Te la jugai?',
    galleryImages: [
      {
        base: 'hero_cinema_reel_1795716796890',
        caption: 'Puesta en escena principal y reconstrucción milimétrica de encuadre.',
        aspectRatio: '16/9',
        alt: 'Escudo — Puesta en escena en set',
      },
      {
        base: 'hero_minimal_aura_1795717556132',
        caption: 'Prueba de iluminación cálida, contraste lateral y textura fílmica.',
        aspectRatio: '16/9',
        alt: 'Escudo — Prueba de iluminación cálida',
      },
      {
        base: 'hero-poster',
        caption: 'Referencia monocromática de continuidad en rodaje.',
        aspectRatio: '16/9',
        alt: 'Escudo — Referencia de continuidad',
      },
    ],
  },

  /* ==================== 3 FEATURED PHOTOGRAPHIC SERIES (#series-destacadas) ==================== */
  {
    id: 'litoral-central',
    title: 'Litoral Central — Roca & Rompiente',
    client: 'Archivo Personal',
    year: '2026',
    discipline: 'fotografia',
    disciplineLabel: 'Fotografía',
    featuredHome: false,
    featuredSeries: true,
    aspectRatio: '16/9',
    colorTemp: 'cold',
    role: 'Fotografía Editorial & Paisaje',
    tools: 'Formato Medio 6×7 · 90mm',
    briefShort: 'Exploración costera entre El Quisco y Algarrobo retratando granito, sal y rompiente fría.',
    executionShort: 'Luz oblicua de última hora equilibrando atmósfera oceánica y volumen mineral.',
    coverBase: 'serie_litoral_rocas_mar_1795740797908',
    alt: 'Cantil de granito costero frente a la rompiente fría del Litoral Central',
    galleryImages: [
      {
        base: 'serie_litoral_rocas_mar_1795740797908',
        caption: 'Cantil de granito frente al oleaje frío del Pacífico sur.',
        aspectRatio: '16/9',
        alt: 'Litoral Central — Cantil de granito',
      },
      {
        base: 'reel_elquisco_vertical_1795717213334',
        caption: 'Silueta y horizonte limpio con luz oblicua en El Quisco.',
        aspectRatio: '4/5',
        alt: 'Litoral Central — Silueta y horizonte en El Quisco',
      },
    ],
  },
  {
    id: 'retrato-urbano',
    title: 'Retrato Urbano & Autorregistro',
    client: 'Archivo Personal',
    year: '2026',
    discipline: 'fotografia',
    disciplineLabel: 'Fotografía',
    featuredHome: false,
    featuredSeries: true,
    aspectRatio: '4/5',
    colorTemp: 'neutral',
    role: 'Retrato & Dirección',
    tools: '85mm f/2.8 · 50mm Luz Lateral',
    briefShort: 'Estudios de carácter, presencia e identidad frente a arquitectura brutalista de Santiago Centro.',
    executionShort: 'Luz direccional cruda y encuadre cerrado priorizando actitud y textura superficial.',
    coverBase: 'serie_retrato_calle_santiago_1795740798081',
    alt: 'Retrato de cuerpo entero frente a hormigón brutalista en Santiago Centro',
    galleryImages: [
      {
        base: 'serie_retrato_calle_santiago_1795740798081',
        caption: 'Cuerpo entero frente a geometría brutalista de hormigón claro.',
        aspectRatio: '4/5',
        alt: 'Retrato Urbano — Hormigón brutalista',
      },
      {
        base: 'IMG_7611_e96eb861',
        caption: 'Autorretrato monocromático en clave alta con recorte lateral.',
        aspectRatio: '4/5',
        alt: 'Retrato Urbano — Autorretrato monocromático',
      },
      {
        base: 'perfil_renato_follert_1795716799083',
        caption: 'Estudio de perfil y atmósfera neutra en sombra suave.',
        aspectRatio: '4/5',
        alt: 'Retrato Urbano — Estudio de perfil',
      },
    ],
  },
  {
    id: 'la-pata-mut',
    title: 'La Pata — Mercado Urbano Tobalaba',
    client: 'Editorial Urbano / MUT',
    year: '2026',
    discipline: 'fotografia',
    disciplineLabel: 'Fotografía',
    featuredHome: false,
    featuredSeries: true,
    aspectRatio: '1/1',
    colorTemp: 'warm',
    role: 'Fotografía Editorial & Objeto',
    tools: '50mm · Luz Direccional',
    briefShort: 'Observación material de gastronomía y objeto sobre hormigón visto y acero cepillado.',
    executionShort: 'Control especular en barra urbana destacando temperatura cálida sobre metal frío.',
    coverBase: 'foto_producto_minimalista_1795717557235',
    alt: 'Puesta minimalista de producto sobre acero cepillado en Mercado Urbano Tobalaba',
    galleryImages: [
      {
        base: 'foto_producto_minimalista_1795717557235',
        caption: 'Puesta minimalista con control especular en barra urbana.',
        aspectRatio: '1/1',
        alt: 'La Pata MUT — Puesta minimalista',
      },
      {
        base: 'serie_gastronomia_mut_1795740799151',
        caption: 'Servicio gastronómico sobre hormigón y acero cepillado.',
        aspectRatio: '4/5',
        alt: 'La Pata MUT — Servicio en barra',
      },
    ],
  },

  /* ==================== ADDITIONAL ARCHIVE AUDIOVISUAL, PHOTO & ARTE ITEMS ==================== */
  {
    id: 'birthday-timetravel',
    title: 'Birthday Timetravel',
    client: 'Laboratorio Personal',
    year: '2026',
    discipline: 'audiovisual',
    disciplineLabel: 'Audiovisual',
    featuredHome: false,
    featuredSeries: false,
    aspectRatio: '16/9',
    colorTemp: 'cold',
    role: 'Dirección Escénica & Prompting',
    tools: 'Dirección de Escena · IA Generativa',
    briefShort: 'Cruce entre interpretación real de escena y herramientas generativas mediante pauta visual estricta.',
    executionShort: 'Continuidad narrativa y temporal controlada cuadro a cuadro desde dirección actoral.',
    coverBase: 'hero-poster',
    videoUrl: 'https://vimeo.com/1251090940',
    alt: 'Cuadro cinematográfico experimental de Birthday Timetravel',
    galleryImages: [
      {
        base: 'hero-poster',
        caption: 'Cuadro principal de laboratorio audiovisual e interpretación escénica.',
        aspectRatio: '16/9',
        alt: 'Birthday Timetravel — Cuadro principal',
      },
    ],
  },
  {
    id: 'estudios-botanicos-optica',
    title: 'Estudios Botánicos & Óptica',
    client: 'Serie Editorial',
    year: '2025',
    discipline: 'fotografia',
    disciplineLabel: 'Fotografía',
    featuredHome: false,
    featuredSeries: false,
    aspectRatio: '1/1',
    colorTemp: 'neutral',
    role: 'Dirección de Arte & Macro',
    tools: 'Macro 90mm · Difusión Natural',
    briefShort: 'Equilibrio entre materia orgánica, refracción óptica y luz difundida sobre base mineral.',
    executionShort: 'Óptica macro de profundidad mínima capturando transparencia y grano natural.',
    coverBase: 'foto_producto_lente_1795717214582',
    alt: 'Estudio óptico y detalle minimalista sobre superficie mineral',
    galleryImages: [
      {
        base: 'foto_producto_lente_1795717214582',
        caption: 'Refracción directa y geometría óptica en estudio.',
        aspectRatio: '1/1',
        alt: 'Estudios Botánicos — Refracción óptica',
      },
      {
        base: 'foto_editorial_santiago_1795717213462',
        caption: 'Composición botánica en luz difundida sobre mineral.',
        aspectRatio: '4/5',
        alt: 'Estudios Botánicos — Composición en luz difundida',
      },
    ],
  },
  {
    id: 'estudio-aura-minima',
    title: 'Estudio Aura Mínima',
    client: 'FOLLERTVISIONS®',
    year: '2026',
    discipline: 'fotografia',
    disciplineLabel: 'Fotografía',
    featuredHome: false,
    featuredSeries: false,
    aspectRatio: '16/9',
    colorTemp: 'warm',
    role: 'Dirección de Arte & Iluminación',
    tools: 'Óptica Cine · Tungsteno',
    briefShort: 'Prueba de iluminación cálida, contraste lateral y textura atmosférica en set de estudio.',
    executionShort: 'Recorte tonal sobre superficie oscura manteniendo calidez natural en piel y bordes.',
    coverBase: 'hero_minimal_aura_1795717556132',
    alt: 'Prueba de iluminación cálida y contraste lateral en estudio',
    galleryImages: [
      {
        base: 'hero_minimal_aura_1795717556132',
        caption: 'Contraste cálido y volumen atmosférico en estudio.',
        aspectRatio: '16/9',
        alt: 'Estudio Aura Mínima — Atmósfera cálida',
      },
      {
        base: 'foto_retrato_estudio_1795717215359',
        caption: 'Control tonal y recorte de luz sobre fondo oscuro.',
        aspectRatio: '4/5',
        alt: 'Estudio Aura Mínima — Recorte tonal',
      },
    ],
  },
  {
    id: 'arte-grafica',
    title: 'Mi universo de bolsillo',
    client: 'Follert Creations',
    year: '2026',
    discipline: 'arte',
    disciplineLabel: 'Arte',
    featuredHome: false,
    featuredSeries: false,
    aspectRatio: '4/5',
    colorTemp: 'cold',
    role: 'Autoría Plástica & Visual',
    tools: 'Archivo Esférico 3D · Obra de Autor',
    briefShort: 'Pieza central del archivo esférico donde retrato, mar y materia conviven fuera de cámara.',
    executionShort: 'Composición plástica e impresión de archivo montada en instalación orbital.',
    coverBase: 'perfil_renato_follert_7611',
    alt: 'Mi universo de bolsillo — Pieza central del archivo de arte',
    galleryImages: [
      {
        base: 'perfil_renato_follert_7611',
        caption: 'Autorregistro monocromático central del archivo orbital 3D.',
        aspectRatio: '4/5',
        alt: 'Mi universo de bolsillo — Lámina principal',
      },
      {
        base: 'perfil_renato_follert_male_1795716810912',
        caption: 'Contraplano de carácter y estudio postural.',
        aspectRatio: '4/5',
        alt: 'Mi universo de bolsillo — Contraplano',
      },
    ],
  },
  {
    id: 'arte-costa-pacifico',
    title: 'Marea & Granito',
    client: 'Follert Creations',
    year: '2026',
    discipline: 'arte',
    disciplineLabel: 'Arte',
    featuredHome: false,
    featuredSeries: false,
    aspectRatio: '16/9',
    colorTemp: 'cold',
    role: 'Registro Plástico & Litoral',
    tools: 'Algarrobo · Litoral Central',
    briefShort: 'Diálogo matérico entre roca costera, espuma y horizonte frío en el Litoral Central.',
    executionShort: 'Lectura geométrica del borde oceánico preservando grano natural y contraste salino.',
    coverBase: 'serie_litoral_rocas_mar_1795740797908',
    alt: 'Marea & Granito — Exploración matérica del litoral',
    galleryImages: [
      {
        base: 'serie_litoral_rocas_mar_1795740797908',
        caption: 'Roca costera y rompiente en atmósfera azul abisal.',
        aspectRatio: '16/9',
        alt: 'Marea & Granito — Rompiente',
      },
    ],
  },
  {
    id: 'arte-relieve-boulder',
    title: 'Relieve & Magnesio',
    client: 'Follert Creations',
    year: '2026',
    discipline: 'arte',
    disciplineLabel: 'Arte',
    featuredHome: false,
    featuredSeries: false,
    aspectRatio: '4/5',
    colorTemp: 'neutral',
    role: 'Estudio de Textura & Forma',
    tools: 'Tacto Mineral · Luz Cenital',
    briefShort: 'Abordaje plástico sobre textura de roca, huella de magnesio y geometría en tensión.',
    executionShort: 'Plano cerrado sobre superficie rugosa resaltando aristas y polvo suspendido.',
    coverBase: 'serie_boulder_chalk_grip_1795740797542',
    alt: 'Relieve & Magnesio — Textura mineral y agarre',
    galleryImages: [
      {
        base: 'serie_boulder_chalk_grip_1795740797542',
        caption: 'Huella blanca y tensión táctil sobre volumen geométrico.',
        aspectRatio: '4/5',
        alt: 'Relieve & Magnesio — Detalle táctil',
      },
    ],
  },
  {
    id: 'arte-pulso-cuadrilatero',
    title: 'Pulso de Cuadrilátero',
    client: 'Follert Creations',
    year: '2026',
    discipline: 'arte',
    disciplineLabel: 'Arte',
    featuredHome: false,
    featuredSeries: false,
    aspectRatio: '16/9',
    colorTemp: 'warm',
    role: 'Imagen & Atmósfera',
    tools: 'Luz Dura · Grano 35mm',
    briefShort: 'Exploración visual de sombra profunda y quietud tensa en espacio de combate.',
    executionShort: 'Recorte de silueta contra haz puntual cálido en penumbra absoluta.',
    coverBase: 'cover_brotherhood_fight_1795716798496',
    alt: 'Pulso de Cuadrilátero — Luz puntual en penumbra',
    galleryImages: [
      {
        base: 'cover_brotherhood_fight_1795716798496',
        caption: 'Luz puntual y atmósfera en penumbra.',
        aspectRatio: '16/9',
        alt: 'Pulso de Cuadrilátero — Luz puntual',
      },
    ],
  },
];

export const FEATURED_HOME_PROJECTS = CATALOG_ITEMS.filter((item) => item.featuredHome);
export const FEATURED_HOME_SERIES = CATALOG_ITEMS.filter((item) => item.featuredSeries);

/** @type {Record<CatalogColorTemp, number>} */
export const COLOR_TEMP_ORDER = {
  cold: 0,
  neutral: 1,
  warm: 2,
};

/**
 * Resolve item by id cleanly.
 * @param {string} id
 * @returns {CatalogItem | null}
 */
export function getCatalogItemById(id) {
  return CATALOG_ITEMS.find((item) => item.id === id) || null;
}
