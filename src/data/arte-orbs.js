// @ts-check
import { CATALOG_ITEMS, resolveVerifiedImage } from './catalog.js';

/**
 * @typedef {{
 *   slug: string;
 *   title: string;
 *   category: string;
 *   collection: string;
 *   discipline: string;
 *   code: string;
 *   location: string;
 *   coords: string;
 *   desc: string;
 *   aspect: number;
 *   image: string;
 *   imageHd: string;
 *   year: string;
 *   client: string;
 *   execution: string;
 * }} ArteOrbDefinition
 */

/**
 * @typedef {{
 *   slug: string;
 *   catalogId: string;
 *   title: string;
 *   category: string;
 *   collection: string;
 *   discipline: string;
 *   code: string;
 *   location: string;
 *   coords: string;
 *   desc: string;
 *   aspect: number;
 *   base: string;
 * }} ArteOrbSpec
 *
 * Verified local artwork orbs powering both #esfera-portal (Home) and /arte.
 * Zero carpentry placeholders, zero broken external Google Drive links.
 * @type {ArteOrbSpec[]}
 */
const ORB_SPECS = [
  {
    slug: 'arte-grafica',
    catalogId: 'arte-grafica',
    title: 'Mi universo de bolsillo',
    category: 'arte',
    collection: 'Follert Creations',
    discipline: 'ARTE / UNIVERSO PERSONAL',
    code: 'A1 · Pieza central',
    location: 'Santiago · 2026',
    coords: '33.4489° S / 70.6693° O',
    desc: 'Pieza central de archivo visual y autorregistro fuera de cámara.',
    aspect: 0.72,
    base: 'perfil_renato_follert_7611',
  },
  {
    slug: 'arte-costa-pacifico',
    catalogId: 'arte-costa-pacifico',
    title: 'Marea & Granito',
    category: 'arte',
    collection: 'Taller & Litoral',
    discipline: 'ARTE / LITORAL',
    code: 'A2 · Borde costero',
    location: 'Algarrobo · 2026',
    coords: '33.3688° S / 71.6672° O',
    desc: 'Diálogo matérico entre cantiles de granito y oleaje frío.',
    aspect: 1.33,
    base: 'serie_litoral_rocas_mar_1795740797908',
  },
  {
    slug: 'arte-relieve-boulder',
    catalogId: 'arte-relieve-boulder',
    title: 'Relieve & Magnesio',
    category: 'arte',
    collection: 'Follert Creations',
    discipline: 'ARTE / TEXTURA MINERAL',
    code: 'A3 · Relieve',
    location: 'Santiago · 2026',
    coords: '33.4569° S / 70.6019° O',
    desc: 'Estudio táctil sobre volumen geométrico y trazo mineral.',
    aspect: 0.75,
    base: 'serie_boulder_chalk_grip_1795740797542',
  },
  {
    slug: 'litoral-central',
    catalogId: 'litoral-central',
    title: 'Litoral Central',
    category: 'fotografia',
    collection: 'Archivo Costero',
    discipline: 'FOTOGRAFÍA / PAISAJE',
    code: 'A4 · Formato Medio',
    location: 'El Quisco · 2026',
    coords: '33.3944° S / 71.6967° O',
    desc: 'Horizonte salino y última hora de luz oblicua en costa central.',
    aspect: 0.68,
    base: 'reel_elquisco_vertical_1795717213334',
  },
  {
    slug: 'retrato-urbano',
    catalogId: 'retrato-urbano',
    title: 'Retrato Urbano',
    category: 'fotografia',
    collection: 'Archivo Urbano',
    discipline: 'FOTOGRAFÍA / RETRATO',
    code: 'A5 · Santiago Centro',
    location: 'Santiago · 2026',
    coords: '33.4401° S / 70.6512° O',
    desc: 'Escala humana frente a hormigón brutalista en luz dura.',
    aspect: 0.75,
    base: 'serie_retrato_calle_santiago_1795740798081',
  },
  {
    slug: 'estudios-botanicos-optica',
    catalogId: 'estudios-botanicos-optica',
    title: 'Refracción & Objeto',
    category: 'arte',
    collection: 'Estudio Óptico',
    discipline: 'ARTE / MACRO & ÓPTICA',
    code: 'A6 · Refracción',
    location: 'Santiago · 2025',
    coords: '33.4489° S / 70.6693° O',
    desc: 'Estudio de vidrio, superficie mineral y difusión natural.',
    aspect: 1.0,
    base: 'foto_producto_lente_1795717214582',
  },
  {
    slug: 'la-pata-mut',
    catalogId: 'la-pata-mut',
    title: 'La Pata — MUT',
    category: 'fotografia',
    collection: 'Editorial Urbano',
    discipline: 'FOTOGRAFÍA / OBJETO',
    code: 'A7 · Acero & Hormigón',
    location: 'Providencia · 2026',
    coords: '33.4178° S / 70.6012° O',
    desc: 'Control especular en barra de hormigón y acero cepillado.',
    aspect: 1.0,
    base: 'foto_producto_minimalista_1795717557235',
  },
  {
    slug: 'titanes-video',
    catalogId: 'titanes-del-mar',
    title: 'Titanes del Mar',
    category: 'audiovisual',
    collection: 'Dirección & Terreno',
    discipline: 'AUDIOVISUAL / OUTDOOR',
    code: 'A8 · Documental',
    location: 'Litoral Central · 2026',
    coords: '33.3688° S / 71.6672° O',
    desc: 'Tensión competitiva y escalada costera frente al Pacífico.',
    aspect: 1.45,
    base: 'cover_titanes_mar_1795716797957',
  },
  {
    slug: 'zona-boulder',
    catalogId: 'zona-boulder-casa-rengo',
    title: 'Casa Rengo',
    category: 'audiovisual',
    collection: 'Dirección & Campaña',
    discipline: 'AUDIOVISUAL / LANZAMIENTO',
    code: 'A9 · Campaña',
    location: 'Ñuñoa · 2026',
    coords: '33.4569° S / 70.6019° O',
    desc: 'Arquitectura del muro y energía comunitaria en Ñuñoa.',
    aspect: 1.45,
    base: 'cover_zona_boulder_1795716797906',
  },
  {
    slug: 'brotherhood',
    catalogId: 'brotherhood-fight-center',
    title: 'Brotherhood',
    category: 'audiovisual',
    collection: 'Dirección & Atmósfera',
    discipline: 'AUDIOVISUAL / MARCA',
    code: 'A10 · Cuadrilátero',
    location: 'Barrio Italia · 2026',
    coords: '33.4461° S / 70.6251° O',
    desc: 'Disciplina física, luz dura y pulso seco de entrenamiento.',
    aspect: 1.45,
    base: 'cover_brotherhood_fight_1795716798496',
  },
  {
    slug: 'escudo-remake',
    catalogId: 'escudo-te-la-jugai',
    title: 'Escudo — ¿Te la jugai?',
    category: 'audiovisual',
    collection: 'Dirección de Arte',
    discipline: 'AUDIOVISUAL / SPOT',
    code: 'A11 · Estudio',
    location: 'Santiago · 2026',
    coords: '33.4489° S / 70.6693° O',
    desc: 'Reconstrucción plano a plano bajo rigor publicitario en set.',
    aspect: 1.45,
    base: 'hero_cinema_reel_1795716796890',
  },
  {
    slug: 'estudio-aura-minima',
    catalogId: 'estudio-aura-minima',
    title: 'Aura Mínima',
    category: 'arte',
    collection: 'Estudio Luminoso',
    discipline: 'ARTE / LUZ & TEXTURA',
    code: 'A12 · Estudio',
    location: 'Santiago · 2026',
    coords: '33.4489° S / 70.6693° O',
    desc: 'Volumen atmosférico y recorte cálido sobre superficie oscura.',
    aspect: 1.45,
    base: 'hero_minimal_aura_1795717556132',
  },
  {
    slug: 'arte-botanica-mineral',
    catalogId: 'estudios-botanicos-optica',
    title: 'Botánica Mineral',
    category: 'arte',
    collection: 'Follert Creations',
    discipline: 'ARTE / MATERIA ORGÁNICA',
    code: 'A13 · Estudio Macro',
    location: 'Santiago · 2025',
    coords: '33.4489° S / 70.6693° O',
    desc: 'Equilibrio entre materia botánica y luz natural difundida.',
    aspect: 0.75,
    base: 'foto_editorial_santiago_1795717213462',
  },
  {
    slug: 'arte-estudio-caract',
    catalogId: 'retrato-urbano',
    title: 'Estudio de Carácter',
    category: 'fotografia',
    collection: 'Archivo Personal',
    discipline: 'FOTOGRAFÍA / AUTORREGISTRO',
    code: 'A14 · Retrato',
    location: 'Santiago · 2026',
    coords: '33.4489° S / 70.6693° O',
    desc: 'Plano cerrado en luz lateral y contraste contenido.',
    aspect: 0.75,
    base: 'foto_retrato_estudio_1795717215359',
  },
];

const catalogById = new Map(CATALOG_ITEMS.map((item) => [item.id, item]));

/** @type {ArteOrbDefinition[]} */
export const ARTE_ORBS = ORB_SPECS.map((spec) => {
  const img = resolveVerifiedImage(spec.base, false);
  const catalogMatch = catalogById.get(spec.catalogId);
  return {
    slug: spec.slug,
    title: spec.title,
    category: spec.category,
    collection: spec.collection,
    discipline: spec.discipline,
    code: spec.code,
    location: spec.location,
    coords: spec.coords,
    desc: spec.desc,
    aspect: spec.aspect,
    image: img.src,
    imageHd: img.srcHd,
    year: catalogMatch?.year || '2026',
    client: catalogMatch?.client || spec.collection,
    execution: catalogMatch?.executionShort || spec.desc,
  };
});

export function getPortalOrbs() {
  return ARTE_ORBS.map((orb, idx) => ({
    ...orb,
    index: idx,
  }));
}
