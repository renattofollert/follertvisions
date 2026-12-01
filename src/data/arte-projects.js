// @ts-check
import { VIDEO_WORKS } from './videos.js';
import { PHOTO_SERIES } from './photos.js';

/**
 * Resolve raw /src/assets/images/<name>.jpg into verified served /optimized/images/<name>-960w.webp or -1600w.webp
 * @param {string} rawPath
 * @param {boolean} [hd]
 */
export function toOptimizedPath(rawPath, hd = false) {
  if (!rawPath) return '';
  if (rawPath.startsWith('/optimized/')) {
    return hd ? rawPath.replace('-960w.webp', '-1600w.webp') : rawPath;
  }
  const m = rawPath.match(/\/([^/]+)\.(jpg|jpeg|png|webp)$/i);
  if (!m) return rawPath;
  const suffix = hd ? '-1600w.webp' : '-960w.webp';
  return `/optimized/images/${m[1]}${suffix}`;
}

const byVideoId = Object.fromEntries(VIDEO_WORKS.map((w) => [w.id, w]));
const bySeriesCode = Object.fromEntries(PHOTO_SERIES.map((s) => [s.seriesCode, s]));
const bySeriesProjectId = Object.fromEntries(PHOTO_SERIES.map((s) => [s.projectId, s]));

/**
 * Rich, factual project metadata & multi-asset gallery data keyed by /arte slug.
 * Never fabricates clients, dates, or external imagery.
 */
export const ARTE_PROJECT_META = {
  'aura-minima': {
    client: 'Proyecto Publicitario / Estudio',
    year: '2026',
    creativeDirection: 'Renato Follert — Dirección de Arte',
    production: 'FOLLERTVISIONS®',
    location: 'Santiago, Chile',
    camera: 'Iluminación de estudio · Óptica cine',
    galleryLayout: 'atelier',
    execution: byVideoId['02']?.execution || 'Prueba de iluminación cálida, contraste lateral y textura cinematográfica.',
    videoUrl: '',
    media: [
      {
        src: '/optimized/images/hero_minimal_aura_1795717556132-960w.webp',
        hd: '/optimized/images/hero_minimal_aura_1795717556132-1600w.webp',
        caption: 'Estudio de iluminación cálida y textura cinematográfica en estudio.',
        aspect: 0.8,
        role: 'hero',
      },
      {
        src: '/optimized/images/hero_cinema_reel_1795716796890-960w.webp',
        hd: '/optimized/images/hero_cinema_reel_1795716796890-1600w.webp',
        caption: 'Referencia de cuadro y continuidad cromática en set.',
        aspect: 1.5,
        role: 'wide',
      },
      {
        src: '/optimized/images/foto_retrato_estudio_1795717215359-960w.webp',
        hd: '/optimized/images/foto_retrato_estudio_1795717215359-1600w.webp',
        caption: 'Control tonal y recorte de luz sobre superficie oscura.',
        aspect: 0.8,
        role: 'detail',
      },
    ],
  },

  'taller-alerce': {
    client: 'Taller Alerce',
    year: '2025',
    creativeDirection: 'Renato Follert — Dirección de Arte & Registro',
    production: 'FOLLERTVISIONS®',
    location: 'Santiago, Chile',
    camera: 'Luz natural difundida · 50mm',
    galleryLayout: 'architectural',
    execution: 'Registro espacial de carpintería en maderas nativas, veta, uniones y ritmo geométrico.',
    videoUrl: '',
    media: [
      {
        src: '/optimized/images/hero_taller_alerce_1795716647860-960w.webp',
        hd: '/optimized/images/hero_taller_alerce_1795716647860-1600w.webp',
        caption: 'Vista general de arquitectura interior y carpintería en madera nativa.',
        aspect: 1.25,
        role: 'hero',
      },
      {
        src: '/optimized/images/proyecto_cocina_castano_1795716648851-960w.webp',
        hd: '/optimized/images/proyecto_cocina_castano_1795716648851-1600w.webp',
        caption: 'Serie cocina en castaño: proporción, grano de madera y luz lateral.',
        aspect: 1.25,
        role: 'wide',
      },
      {
        src: '/optimized/images/proyecto_libreria_alerce_1795716649890-960w.webp',
        hd: '/optimized/images/proyecto_libreria_alerce_1795716649890-1600w.webp',
        caption: 'Librería en alerce: ritmo vertical y sombra arquitectónica.',
        aspect: 0.85,
        role: 'detail',
      },
      {
        src: '/optimized/images/proyecto_celosia_roble_1795716647285-960w.webp',
        hd: '/optimized/images/proyecto_celosia_roble_1795716647285-1600w.webp',
        caption: 'Celosía en roble: repetición lineal y calidez estructural.',
        aspect: 1.25,
        role: 'strip',
      },
    ],
  },

  'mut-gastronomia': {
    client: 'Mercado Urbano Tobalaba (MUT)',
    year: '2026',
    creativeDirection: 'Renato Follert — Dirección Visual',
    production: 'FOLLERTVISIONS®',
    location: 'Providencia, Santiago',
    camera: bySeriesCode['08']?.camera || '50mm · Luz Direccional',
    galleryLayout: 'vertical-strip',
    execution: 'Composición urbana cruzando hormigón visto, acero cepillado y fotografía gastronómica.',
    videoUrl: '',
    media: [
      {
        src: '/optimized/images/serie_gastronomia_mut_1795740799151-960w.webp',
        hd: '/optimized/images/serie_gastronomia_mut_1795740799151-1600w.webp',
        caption: 'Servicio sobre hormigón visto y acero cepillado en mercado urbano.',
        aspect: 0.75,
        role: 'hero',
      },
      {
        src: '/optimized/images/foto_producto_minimalista_1795717557235-960w.webp',
        hd: '/optimized/images/foto_producto_minimalista_1795717557235-1600w.webp',
        caption: 'Puesta minimalista de producto con control especular en barra.',
        aspect: 1.0,
        role: 'detail',
      },
    ],
  },

  'santiago-vertical': {
    client: 'CCU / Kem & Archivo Urbano',
    year: '2025',
    creativeDirection: 'Renato Follert — Dirección & Talento',
    production: 'Producción Comercial / Santiago',
    location: 'Santiago, Chile',
    camera: 'Formato Vertical 9:16',
    galleryLayout: 'vertical-strip',
    execution: byVideoId['04']?.execution || 'Lectura vertical de escala urbana y ritmo comercial.',
    videoUrl: byVideoId['04']?.videoUrl || '',
    media: [
      {
        src: '/optimized/images/reel_santiago_vertical_1795717212040-960w.webp',
        hd: '/optimized/images/reel_santiago_vertical_1795717212040-1600w.webp',
        caption: 'Encuadre vertical 9:16 trabajando geometría urbana y presencia escénica.',
        aspect: 0.68,
        role: 'hero',
      },
      {
        src: '/optimized/images/serie_retrato_calle_santiago_1795740798081-960w.webp',
        hd: '/optimized/images/serie_retrato_calle_santiago_1795740798081-1600w.webp',
        caption: 'Lectura arquitectónica y escala humana en vía pública.',
        aspect: 0.75,
        role: 'detail',
      },
    ],
  },

  'titanes-arte': {
    client: 'Taller Alerce / Carpintería de Autor',
    year: '2024',
    creativeDirection: 'Renato Follert — Diseño Espacial & Registro',
    production: 'FOLLERTVISIONS®',
    location: 'Santiago, Chile',
    camera: 'Óptica normal · Luz natural',
    galleryLayout: 'architectural',
    execution: 'Estudio espacial donde ritmo de madera, sombra proyectada y carpintería definen el plano visual.',
    videoUrl: '',
    media: [
      {
        src: '/optimized/images/proyecto_celosia_roble_1795716647285-960w.webp',
        hd: '/optimized/images/proyecto_celosia_roble_1795716647285-1600w.webp',
        caption: 'Celosía en roble — módulo repetitivo y geometría en tensión.',
        aspect: 1.25,
        role: 'hero',
      },
      {
        src: '/optimized/images/proyecto_libreria_alerce_1795716649890-960w.webp',
        hd: '/optimized/images/proyecto_libreria_alerce_1795716649890-1600w.webp',
        caption: 'Librería en alerce — estudio de densidad lineal y oficio.',
        aspect: 0.85,
        role: 'detail',
      },
      {
        src: '/optimized/images/proyecto_mesa_nogal_1795716649022-960w.webp',
        hd: '/optimized/images/proyecto_mesa_nogal_1795716649022-1600w.webp',
        caption: 'Mesa en nogal americano bajo luz natural de tarde.',
        aspect: 1.25,
        role: 'wide',
      },
    ],
  },

  lente: {
    client: 'FOLLERTVISIONS® / Estudio',
    year: '2025',
    creativeDirection: 'Renato Follert — Estudio Óptico',
    production: 'FOLLERTVISIONS®',
    location: 'Santiago, Chile',
    camera: 'Macro 90mm · Profundidad mínima',
    galleryLayout: 'atelier',
    execution: 'Exploración de refracción, superficie mineral y detalle óptico en estudio.',
    videoUrl: '',
    media: [
      {
        src: '/optimized/images/foto_producto_lente_1795717214582-960w.webp',
        hd: '/optimized/images/foto_producto_lente_1795717214582-1600w.webp',
        caption: 'Estudio óptico y superficie limpia trabajando refracción directa.',
        aspect: 1.33,
        role: 'hero',
      },
      {
        src: '/optimized/images/foto_editorial_santiago_1795717213462-960w.webp',
        hd: '/optimized/images/foto_editorial_santiago_1795717213462-1600w.webp',
        caption: 'Composición botánica en luz difundida sobre base mineral.',
        aspect: 0.75,
        role: 'detail',
      },
    ],
  },

  'litoral-pintura': {
    client: 'Archivo Personal',
    year: '2026',
    creativeDirection: 'Renato Follert — Fotografía Editorial',
    production: 'FOLLERTVISIONS®',
    location: 'El Quisco — Algarrobo, Chile',
    camera: 'Formato Medio 6x7 · 90mm',
    galleryLayout: 'horizon',
    execution: 'Cantiles de granito frente al Pacífico sur con luz dura oblicua de última hora y atmósfera salina.',
    videoUrl: '',
    media: [
      {
        src: '/optimized/images/serie_litoral_rocas_mar_1795740797908-960w.webp',
        hd: '/optimized/images/serie_litoral_rocas_mar_1795740797908-1600w.webp',
        caption: 'Cantil de granito costero frente a la rompiente fría del Pacífico.',
        aspect: 1.33,
        role: 'hero',
      },
      {
        src: '/optimized/images/reel_elquisco_vertical_1795717213334-960w.webp',
        hd: '/optimized/images/reel_elquisco_vertical_1795717213334-1600w.webp',
        caption: 'Silueta y horizonte limpio entre El Quisco y Algarrobo.',
        aspect: 0.8,
        role: 'detail',
      },
      {
        src: '/optimized/images/cover_titanes_mar_1795716797957-960w.webp',
        hd: '/optimized/images/cover_titanes_mar_1795716797957-1600w.webp',
        caption: 'Roca costera y marejada de tarde en el Litoral Central.',
        aspect: 1.33,
        role: 'wide',
      },
    ],
  },

  'retrato-pintura': {
    client: 'Editorial / Archivo Personal',
    year: '2026',
    creativeDirection: 'Renato Follert — Retrato & Dirección',
    production: 'FOLLERTVISIONS®',
    location: 'Santiago Centro, Chile',
    camera: '85mm · f/2.8',
    galleryLayout: 'vertical-strip',
    execution: 'Cuerpo entero y plano cerrado frente a hormigón brutalista en luz dura de tarde.',
    videoUrl: '',
    media: [
      {
        src: '/optimized/images/serie_retrato_calle_santiago_1795740798081-960w.webp',
        hd: '/optimized/images/serie_retrato_calle_santiago_1795740798081-1600w.webp',
        caption: 'Cuerpo entero frente a arquitectura brutalista de hormigón claro.',
        aspect: 0.75,
        role: 'hero',
      },
      {
        src: '/optimized/images/foto_retrato_estudio_1795717215359-960w.webp',
        hd: '/optimized/images/foto_retrato_estudio_1795717215359-1600w.webp',
        caption: 'Plano cerrado de mirada firme con contraste lateral controlado.',
        aspect: 0.8,
        role: 'detail',
      },
      {
        src: '/optimized/images/perfil_renato_follert_7611-960w.webp',
        hd: '/optimized/images/perfil_renato_follert_7611-1600w.webp',
        caption: 'Estudio monocromático de carácter y escala arquitectónica.',
        aspect: 0.8,
        role: 'strip',
      },
    ],
  },

  'casa-rengo-foto': {
    client: byVideoId['01']?.client || 'Zona Boulder',
    year: byVideoId['01']?.year || '2026',
    creativeDirection: 'Renato Follert — Fotografía Documental',
    production: 'Zona Boulder / FOLLERTVISIONS®',
    location: byVideoId['01']?.location || 'Ñuñoa, Santiago',
    camera: 'Canon 35mm · f/2.0',
    galleryLayout: 'kinetic',
    execution: 'Tres registros documentales de escalada indoor capturando tensión física, magnesio en suspensión y geometría.',
    videoUrl: '',
    media: (byVideoId['01']?.gallery || []).map((f, idx) => ({
      src: toOptimizedPath(f.src, false),
      hd: toOptimizedPath(f.src, true),
      caption: f.caption,
      aspect: f.orientation === '16:9' ? 1.5 : f.orientation === '3:4' ? 0.75 : 1.33,
      role: idx === 0 ? 'hero' : idx === 1 ? 'detail' : 'wide',
    })),
  },

  'litoral-central': {
    client: bySeriesProjectId['litoral-central']?.client || bySeriesCode['07']?.client || 'Archivo Personal',
    year: bySeriesProjectId['litoral-central']?.year || bySeriesCode['07']?.year || '2026',
    creativeDirection: 'Renato Follert — Fotografía Editorial',
    production: 'FOLLERTVISIONS®',
    location: bySeriesProjectId['litoral-central']?.location || bySeriesCode['07']?.location || 'El Quisco — Algarrobo',
    camera: bySeriesProjectId['litoral-central']?.camera || bySeriesCode['07']?.camera || 'Formato Medio 6x7 · 90mm',
    galleryLayout: 'horizon',
    execution: 'Serie en formato medio 6x7 trabajando la relación silenciosa entre cuerpo, granito y océano Pacífico.',
    videoUrl: '',
    media: (bySeriesProjectId['litoral-central']?.frames || bySeriesCode['07']?.frames || []).map((f, idx) => ({
      src: toOptimizedPath(f.src, false),
      hd: toOptimizedPath(f.src, true),
      caption: f.caption,
      aspect: f.orientation === '4:3' ? 1.33 : 0.8,
      role: idx === 0 ? 'hero' : 'wide',
    })),
  },

  'retrato-urbano': {
    client: bySeriesProjectId['retrato-urbano']?.client || bySeriesCode['08']?.client || 'Archivo Personal',
    year: bySeriesProjectId['retrato-urbano']?.year || bySeriesCode['08']?.year || '2026',
    creativeDirection: 'Renato Follert — Retrato & Dirección',
    production: 'FOLLERTVISIONS®',
    location: bySeriesProjectId['retrato-urbano']?.location || bySeriesCode['08']?.location || 'Santiago Centro',
    camera: bySeriesProjectId['retrato-urbano']?.camera || bySeriesCode['08']?.camera || '85mm · f/2.8',
    galleryLayout: 'vertical-strip',
    execution: 'Luz direccional y encuadre cerrado priorizando actitud, textura y presencia frente a cámara.',
    videoUrl: '',
    media: (bySeriesProjectId['retrato-urbano']?.frames || bySeriesCode['08']?.frames || []).map((f, idx) => ({
      src: toOptimizedPath(f.src, false),
      hd: toOptimizedPath(f.src, true),
      caption: f.caption,
      aspect: f.orientation === '3:4' ? 0.75 : 0.8,
      role: idx === 0 ? 'hero' : 'detail',
    })),
  },

  'la-pata-mut': {
    client: bySeriesProjectId['la-pata-mut']?.client || bySeriesCode['09']?.client || 'Editorial Urbano / MUT',
    year: bySeriesProjectId['la-pata-mut']?.year || bySeriesCode['09']?.year || '2026',
    creativeDirection: 'Renato Follert — Fotografía Comercial & Producto',
    production: 'La Pata (MUT) / FOLLERTVISIONS®',
    location: bySeriesProjectId['la-pata-mut']?.location || bySeriesCode['09']?.location || 'Providencia, Santiago',
    camera: bySeriesProjectId['la-pata-mut']?.camera || bySeriesCode['09']?.camera || '50mm · Luz Direccional',
    galleryLayout: 'atelier',
    execution: 'Control especular en barra destacando textura gastronómica sobre hormigón y acero cepillado.',
    videoUrl: '',
    media: (bySeriesProjectId['la-pata-mut']?.frames || bySeriesCode['09']?.frames || []).map((f, idx) => ({
      src: toOptimizedPath(f.src, false),
      hd: toOptimizedPath(f.src, true),
      caption: f.caption,
      aspect: f.orientation === '1:1' ? 1.0 : 0.75,
      role: idx === 0 ? 'hero' : 'detail',
    })),
  },

  'titanes-foto': {
    client: byVideoId['01']?.client || 'Zona Boulder',
    year: byVideoId['01']?.year || '2026',
    creativeDirection: 'Renato Follert — Fotografía Deportiva',
    production: 'Zona Boulder',
    location: byVideoId['01']?.location || 'Ñuñoa, Santiago',
    camera: 'Leica 35mm · f/2.0',
    galleryLayout: 'kinetic',
    execution: 'Detalle mineral de textura, volumen geométrico y agarre en muro de hormigón.',
    videoUrl: '',
    media: [
      {
        src: '/optimized/images/serie_boulder_chalk_grip_1795740797542-960w.webp',
        hd: '/optimized/images/serie_boulder_chalk_grip_1795740797542-1600w.webp',
        caption: 'Plano detalle de agarre sobre volumen geométrico de hormigón.',
        aspect: 0.75,
        role: 'hero',
      },
      {
        src: '/optimized/images/foto_deporte_boulder_1795717214767-960w.webp',
        hd: '/optimized/images/foto_deporte_boulder_1795717214767-1600w.webp',
        caption: 'Lectura de ruta bajo luz cenital y polvo de magnesio en suspensión.',
        aspect: 1.33,
        role: 'wide',
      },
      {
        src: '/optimized/images/cover_zona_boulder_1795716797906-960w.webp',
        hd: '/optimized/images/cover_zona_boulder_1795716797906-1600w.webp',
        caption: 'Escala espacial de la nave principal durante sesión inaugural.',
        aspect: 1.5,
        role: 'strip',
      },
    ],
  },

  'planta-mundo': {
    client: bySeriesProjectId['planta-mundo']?.client || bySeriesCode['10']?.client || 'Serie Editorial',
    year: bySeriesProjectId['planta-mundo']?.year || bySeriesCode['10']?.year || '2025',
    creativeDirection: 'Renato Follert — Dirección de Arte & Producto',
    production: 'Planta Mundo / FOLLERTVISIONS®',
    location: bySeriesProjectId['planta-mundo']?.location || bySeriesCode['10']?.location || 'Santiago, CL',
    camera: bySeriesProjectId['planta-mundo']?.camera || bySeriesCode['10']?.camera || 'Macro 90mm · Difusión Natural',
    galleryLayout: 'atelier',
    execution: 'Fotografía botánica con difusión natural controlada sobre base mineral y óptica macro.',
    videoUrl: '',
    media: (bySeriesProjectId['planta-mundo']?.frames || bySeriesCode['10']?.frames || []).map((f, idx) => ({
      src: toOptimizedPath(f.src, false),
      hd: toOptimizedPath(f.src, true),
      caption: f.caption,
      aspect: f.orientation === '4:3' ? 1.33 : 0.75,
      role: idx === 0 ? 'hero' : 'detail',
    })),
  },

  'zona-boulder': {
    client: byVideoId['01'].client,
    year: byVideoId['01'].year,
    creativeDirection: `Renato Follert — ${byVideoId['01'].role}`,
    production: 'Zona Boulder / FOLLERTVISIONS®',
    location: 'Ñuñoa, Santiago',
    camera: byVideoId['01'].format,
    galleryLayout: 'kinetic',
    execution: byVideoId['01'].execution,
    videoUrl: byVideoId['01'].videoUrl,
    media: [
      {
        src: '/optimized/images/cover_zona_boulder_1795716797906-960w.webp',
        hd: '/optimized/images/cover_zona_boulder_1795716797906-1600w.webp',
        caption: 'Cuadro principal de arquitectura del muro y luz natural en Ñuñoa.',
        aspect: 1.5,
        role: 'hero',
      },
      {
        src: '/optimized/images/foto_deporte_boulder_1795717214767-960w.webp',
        hd: '/optimized/images/foto_deporte_boulder_1795717214767-1600w.webp',
        caption: 'Lectura de bloque bajo luz cenital en jornada inaugural.',
        aspect: 1.33,
        role: 'wide',
      },
      {
        src: '/optimized/images/serie_boulder_chalk_grip_1795740797542-960w.webp',
        hd: '/optimized/images/serie_boulder_chalk_grip_1795740797542-1600w.webp',
        caption: 'Detalle de textura y tensión en presa sobre volumen geométrico.',
        aspect: 0.75,
        role: 'detail',
      },
    ],
  },

  'escudo-remake': {
    client: byVideoId['02'].client,
    year: byVideoId['02'].year,
    creativeDirection: `Renato Follert — ${byVideoId['02'].role}`,
    production: 'FOLLERTVISIONS® / Estudio Publicitario',
    location: 'Santiago, Chile',
    camera: byVideoId['02'].format,
    galleryLayout: 'horizon',
    execution: byVideoId['02'].execution,
    videoUrl: byVideoId['02'].videoUrl,
    media: [
      {
        src: '/optimized/images/hero_cinema_reel_1795716796890-960w.webp',
        hd: '/optimized/images/hero_cinema_reel_1795716796890-1600w.webp',
        caption: 'Cuadro principal de set y reconstrucción de encuadre publicitario.',
        aspect: 1.5,
        role: 'hero',
      },
      {
        src: '/optimized/images/hero_minimal_aura_1795717556132-960w.webp',
        hd: '/optimized/images/hero_minimal_aura_1795717556132-1600w.webp',
        caption: 'Prueba de iluminación cálida y textura cinematográfica en estudio.',
        aspect: 0.8,
        role: 'detail',
      },
      {
        src: '/media/hero-poster.webp',
        hd: '/media/hero-poster-1600w.webp',
        caption: 'Registro monocromático de cámara y continuidad en rodaje.',
        aspect: 1.77,
        role: 'wide',
      },
    ],
  },

  'titanes-video': {
    client: byVideoId['03'].client,
    year: byVideoId['03'].year,
    creativeDirection: `Renato Follert — ${byVideoId['03'].role}`,
    production: 'Zona Boulder / FOLLERTVISIONS®',
    location: 'Litoral Central, Chile',
    camera: byVideoId['03'].format,
    galleryLayout: 'horizon',
    execution: byVideoId['03'].execution,
    videoUrl: byVideoId['03'].videoUrl,
    media: [
      {
        src: '/optimized/images/cover_titanes_mar_1795716797957-960w.webp',
        hd: '/optimized/images/cover_titanes_mar_1795716797957-1600w.webp',
        caption: 'Escalada en bloque exterior frente a la rompiente del Pacífico.',
        aspect: 1.33,
        role: 'hero',
      },
      {
        src: '/optimized/images/serie_litoral_rocas_mar_1795740797908-960w.webp',
        hd: '/optimized/images/serie_litoral_rocas_mar_1795740797908-1600w.webp',
        caption: 'Textura de granito costero en el borde del Litoral Central.',
        aspect: 1.33,
        role: 'wide',
      },
      {
        src: '/optimized/images/reel_elquisco_vertical_1795717213334-960w.webp',
        hd: '/optimized/images/reel_elquisco_vertical_1795717213334-1600w.webp',
        caption: 'Registro de horizonte y última hora de luz en costa central.',
        aspect: 0.8,
        role: 'detail',
      },
    ],
  },

  brotherhood: {
    client: byVideoId['05'].client,
    year: byVideoId['05'].year,
    creativeDirection: `Renato Follert — ${byVideoId['05'].role}`,
    production: 'Brotherhood Fight Center / FOLLERTVISIONS®',
    location: 'Barrio Italia, Santiago',
    camera: byVideoId['05'].format,
    galleryLayout: 'kinetic',
    execution: byVideoId['05'].execution,
    videoUrl: byVideoId['05'].videoUrl,
    media: [
      {
        src: '/optimized/images/cover_brotherhood_fight_1795716798496-960w.webp',
        hd: '/optimized/images/cover_brotherhood_fight_1795716798496-1600w.webp',
        caption: 'Atmósfera de cuadrilátero con luz dura direccional en Barrio Italia.',
        aspect: 1.5,
        role: 'hero',
      },
      {
        src: '/optimized/images/foto_retrato_estudio_1795717215359-960w.webp',
        hd: '/optimized/images/foto_retrato_estudio_1795717215359-1600w.webp',
        caption: 'Estudio de carácter y presencia previo a sesión de sparring.',
        aspect: 0.8,
        role: 'detail',
      },
    ],
  },

  'kem-spot': {
    client: 'Taller Alerce & Registro Material',
    year: '2024',
    creativeDirection: 'Renato Follert — Diseño & Registro Visual',
    production: 'FOLLERTVISIONS®',
    location: 'Santiago, Chile',
    camera: 'Óptica cine · Luz natural de tarde',
    galleryLayout: 'architectural',
    execution: 'Registro visual en nogal americano y maderas nobles bajo luz rasante de tarde.',
    videoUrl: '',
    media: [
      {
        src: '/optimized/images/proyecto_mesa_nogal_1795716649022-960w.webp',
        hd: '/optimized/images/proyecto_mesa_nogal_1795716649022-1600w.webp',
        caption: 'Mesa en nogal americano: lectura de veta, reflejo y escala espacial.',
        aspect: 1.25,
        role: 'hero',
      },
      {
        src: '/optimized/images/proyecto_cocina_castano_1795716648851-960w.webp',
        hd: '/optimized/images/proyecto_cocina_castano_1795716648851-1600w.webp',
        caption: 'Continuidad material en serie de carpintería interior.',
        aspect: 1.25,
        role: 'wide',
      },
      {
        src: '/optimized/images/hero_taller_alerce_1795716647860-960w.webp',
        hd: '/optimized/images/hero_taller_alerce_1795716647860-1600w.webp',
        caption: 'Espacio de taller y ensamblaje de mobiliario arquitectónico.',
        aspect: 1.25,
        role: 'detail',
      },
    ],
  },
};

const PLACEHOLDER_VIDEO_IDS = new Set(['jNQXAC9IVRw']);

/**
 * Safely turn YouTube / Vimeo / direct MP4/WebM into embed/playback metadata
 * @param {string} rawInput
 */
export function resolveDetailVideo(rawInput) {
  const value = (rawInput || '').trim();
  if (!value) return null;

  if (/\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(value)) {
    return { kind: 'video', src: value, platform: 'VIDEO' };
  }
  const driveMatch = value.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/i);
  if (driveMatch) {
    return {
      kind: 'iframe',
      src: `https://drive.google.com/file/d/${driveMatch[1]}/preview`,
      platform: 'DRIVE',
    };
  }
  const vimeoMatch = value.match(/(?:vimeo\.com\/|player\.vimeo\.com\/video\/)(\d+)/i);
  if (vimeoMatch) {
    return {
      kind: 'iframe',
      src: `https://player.vimeo.com/video/${vimeoMatch[1]}?title=0&byline=0&portrait=0`,
      platform: 'VIMEO',
    };
  }
  const ytMatch =
    value.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i) ||
    value.match(/^([A-Za-z0-9_-]{11})$/);
  if (ytMatch) {
    const ytId = ytMatch[1];
    if (PLACEHOLDER_VIDEO_IDS.has(ytId)) return null;
    return {
      kind: 'iframe',
      src: `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1&showinfo=0&controls=1`,
      platform: 'YOUTUBE',
    };
  }
  return null;
}

/**
 * @typedef {Object} HomeArteWork
 * @property {string} slug
 * @property {string} code
 * @property {string} title
 * @property {string} discipline
 * @property {string} year
 * @property {string} location
 * @property {string} desc
 * @property {string} src
 * @property {string} hd
 * @property {number} aspect
 */

/**
 * Piezas curadas para el Portal 3D ligero de Inicio (09 · Follert Creations / También soy arte),
 * sincronizadas con las obras reales del archivo canónico /arte.
 * @type {HomeArteWork[]}
 */
export const HOME_ARTE_WORKS = [
  {
    slug: 'arte-grafica',
    code: 'A1',
    title: 'Mi universo de bolsillo',
    discipline: 'ARTE / PIEZA VISUAL',
    year: '2026',
    location: 'Santiago, Chile',
    desc: 'Pieza gráfica de autor.',
    src: 'https://lh3.googleusercontent.com/d/1rTII-xt_94DGURodWHEeACzR4QMYOtje=w960',
    hd: 'https://lh3.googleusercontent.com/d/1rTII-xt_94DGURodWHEeACzR4QMYOtje=w1600',
    aspect: 0.8,
  },
  {
    slug: 'arte-hcopia-11',
    code: 'A2',
    title: 'HCopia 11',
    discipline: 'ARTE / PIEZA VISUAL',
    year: '2026',
    location: 'Santiago, Chile',
    desc: 'Exploración visual experimental.',
    src: 'https://lh3.googleusercontent.com/d/18enYymAAn_bvUwKXv8xSIRgvyBvWG-Hz=w960',
    hd: 'https://lh3.googleusercontent.com/d/18enYymAAn_bvUwKXv8xSIRgvyBvWG-Hz=w1600',
    aspect: 0.8,
  },
  {
    slug: 'arte-edicion-camisa',
    code: 'A3',
    title: 'Edición Camisa',
    discipline: 'ARTE / COSTURA & INTERVENCIÓN',
    year: '2026',
    location: 'Santiago, Chile',
    desc: 'Edición visual y textil sobre prenda.',
    src: 'https://lh3.googleusercontent.com/d/1E_mR9TNZa6pXw46RLWw6qiGruZxuxeDO=w960',
    hd: 'https://lh3.googleusercontent.com/d/1E_mR9TNZa6pXw46RLWw6qiGruZxuxeDO=w1600',
    aspect: 0.8,
  },
  {
    slug: 'arte-cuadro',
    code: 'A4',
    title: 'Cuadro',
    discipline: 'ARTE / RELIEVE & MATERIA',
    year: '2026',
    location: 'Santiago, Chile',
    desc: 'Composición visual de autor.',
    src: 'https://lh3.googleusercontent.com/d/10tjQ7UKHNNvDpYitZESZpcVdQHjAM1YE=w960',
    hd: 'https://lh3.googleusercontent.com/d/10tjQ7UKHNNvDpYitZESZpcVdQHjAM1YE=w1600',
    aspect: 0.8,
  },
  {
    slug: 'arte-tabela',
    code: 'A5',
    title: 'Tabela',
    discipline: 'ARTE / EXPERIMENTACIÓN',
    year: '2026',
    location: 'Santiago, Chile',
    desc: 'Pieza gráfica experimental.',
    src: 'https://lh3.googleusercontent.com/d/1UWd67ur1DsSH471GX5WTbEmgnQQY5rAn=w960',
    hd: 'https://lh3.googleusercontent.com/d/1UWd67ur1DsSH471GX5WTbEmgnQQY5rAn=w1600',
    aspect: 0.8,
  },
  {
    slug: 'arte-entradas',
    code: 'A6',
    title: 'Entradas',
    discipline: 'ARTE / DISEÑO GRÁFICO',
    year: '2026',
    location: 'Santiago, Chile',
    desc: 'Diseño gráfico de entradas.',
    src: 'https://lh3.googleusercontent.com/d/1pViMhdn4G05cMi-aUYbZWz2LpS9tA2Rf=w960',
    hd: 'https://lh3.googleusercontent.com/d/1pViMhdn4G05cMi-aUYbZWz2LpS9tA2Rf=w1600',
    aspect: 0.8,
  },
  {
    slug: 'arte-edicion-botella-vino',
    code: 'A7',
    title: 'Edición Botella Vino',
    discipline: 'ARTE / OBJETO INTERVENIDO',
    year: '2026',
    location: 'Santiago, Chile',
    desc: 'Edición visual de objeto y producto.',
    src: 'https://lh3.googleusercontent.com/d/1cqBQ6ZmobW5OAbh5A_3snbVjglQCE0CS=w960',
    hd: 'https://lh3.googleusercontent.com/d/1cqBQ6ZmobW5OAbh5A_3snbVjglQCE0CS=w1600',
    aspect: 0.8,
  },
  {
    slug: 'arte-subaru-impreza',
    code: 'A8',
    title: 'Subaru Impreza',
    discipline: 'ARTE / PIEZA VISUAL',
    year: '2026',
    location: 'Santiago, Chile',
    desc: 'Interpretación visual automotriz.',
    src: 'https://lh3.googleusercontent.com/d/1wfZ1keWggLzy6Q1PHs2EVcKXQPZ-66lg=w960',
    hd: 'https://lh3.googleusercontent.com/d/1wfZ1keWggLzy6Q1PHs2EVcKXQPZ-66lg=w1600',
    aspect: 0.8,
  },
  {
    slug: 'arte-renato-follert',
    code: 'A9',
    title: 'Renato Follert',
    discipline: 'ARTE / IDENTIDAD VISUAL',
    year: '2026',
    location: 'Santiago, Chile',
    desc: 'Identidad visual personal.',
    src: 'https://lh3.googleusercontent.com/d/1bBwkTuMhUGoP1PefD9OEIAY17OmFVGgq=w960',
    hd: 'https://lh3.googleusercontent.com/d/1bBwkTuMhUGoP1PefD9OEIAY17OmFVGgq=w1600',
    aspect: 0.8,
  },
  {
    slug: 'arte-f1-copia',
    code: 'A10',
    title: 'F1 Copia',
    discipline: 'ARTE / PIEZA VISUAL',
    year: '2026',
    location: 'Santiago, Chile',
    desc: 'Interpretación visual automotriz.',
    src: 'https://lh3.googleusercontent.com/d/1QC88w3_fF8HSMq8uV70wvoqvth0HiB77=w960',
    hd: 'https://lh3.googleusercontent.com/d/1QC88w3_fF8HSMq8uV70wvoqvth0HiB77=w1600',
    aspect: 0.8,
  },
];

