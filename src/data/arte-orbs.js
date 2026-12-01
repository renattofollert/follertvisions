// @ts-check
import { ARTE_PROJECT_META } from './arte-projects.js';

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
 * }} ArteOrbDefinition
 */

/** @type {ArteOrbDefinition[]} */
export const ARTE_ORBS = [
  {
    slug: 'arte-grafica',
    title: 'Mi universo de bolsillo',
    category: 'arte',
    collection: 'Arte & diseño',
    discipline: 'ARTE / PIEZA VISUAL',
    code: 'A1 · Pieza visual',
    location: 'Santiago · 2026',
    coords: '33.4489° S / 70.6693° O',
    desc: 'Pieza gráfica de autor.',
    aspect: 0.8,
    image: 'https://lh3.googleusercontent.com/d/1rTII-xt_94DGURodWHEeACzR4QMYOtje=w960',
    imageHd: 'https://lh3.googleusercontent.com/d/1rTII-xt_94DGURodWHEeACzR4QMYOtje=w1600',
  },
  {
    slug: 'arte-hcopia-11',
    title: 'HCopia 11',
    category: 'arte',
    collection: 'Arte & diseño',
    discipline: 'ARTE / PIEZA VISUAL',
    code: 'A2 · Pieza visual',
    location: 'Santiago · 2026',
    coords: '33.4489° S / 70.6693° O',
    desc: 'Exploración visual experimental.',
    aspect: 0.8,
    image: 'https://lh3.googleusercontent.com/d/18enYymAAn_bvUwKXv8xSIRgvyBvWG-Hz=w960',
    imageHd: 'https://lh3.googleusercontent.com/d/18enYymAAn_bvUwKXv8xSIRgvyBvWG-Hz=w1600',
  },
  {
    slug: 'arte-edicion-camisa',
    title: 'Edición Camisa',
    category: 'arte',
    collection: 'Arte & diseño',
    discipline: 'ARTE / EDICIÓN VISUAL',
    code: 'A3 · Edición visual',
    location: 'Santiago · 2026',
    coords: '33.4489° S / 70.6693° O',
    desc: 'Edición visual sobre prenda.',
    aspect: 0.8,
    image: 'https://lh3.googleusercontent.com/d/1E_mR9TNZa6pXw46RLWw6qiGruZxuxeDO=w960',
    imageHd: 'https://lh3.googleusercontent.com/d/1E_mR9TNZa6pXw46RLWw6qiGruZxuxeDO=w1600',
  },
  {
    slug: 'arte-subaru-impreza',
    title: 'Subaru Impreza',
    category: 'arte',
    collection: 'Arte & diseño',
    discipline: 'ARTE / PIEZA VISUAL',
    code: 'A4 · Pieza visual',
    location: 'Santiago · 2026',
    coords: '33.4489° S / 70.6693° O',
    desc: 'Interpretación visual automotriz.',
    aspect: 0.8,
    image: 'https://lh3.googleusercontent.com/d/1wfZ1keWggLzy6Q1PHs2EVcKXQPZ-66lg=w960',
    imageHd: 'https://lh3.googleusercontent.com/d/1wfZ1keWggLzy6Q1PHs2EVcKXQPZ-66lg=w1600',
  },
  {
    slug: 'arte-renato-follert-foto',
    title: 'Renato Follert Foto',
    category: 'arte',
    collection: 'Arte & diseño',
    discipline: 'ARTE / PIEZA VISUAL',
    code: 'A5 · Pieza visual',
    location: 'Santiago · 2026',
    coords: '33.4489° S / 70.6693° O',
    desc: 'Retrato y exploración visual.',
    aspect: 0.8,
    image: 'https://lh3.googleusercontent.com/d/1wPvlqFuw8EHWfBX0c2-u0Y9VkWVFGHDR=w960',
    imageHd: 'https://lh3.googleusercontent.com/d/1wPvlqFuw8EHWfBX0c2-u0Y9VkWVFGHDR=w1600',
  },
  {
    slug: 'arte-whatsapp-video',
    title: 'WhatsApp Video',
    category: 'arte',
    collection: 'Arte & diseño',
    discipline: 'ARTE / VIDEO EXPERIMENTAL',
    code: 'A6 · Video experimental',
    location: 'Santiago · 2026',
    coords: '33.4489° S / 70.6693° O',
    desc: 'Pieza audiovisual experimental.',
    aspect: 0.5625,
    image: 'https://lh3.googleusercontent.com/d/10Xty7dOWeXbjgis9MNdyBRCBHCZpsPB1=w960',
    imageHd: 'https://lh3.googleusercontent.com/d/10Xty7dOWeXbjgis9MNdyBRCBHCZpsPB1=w1600',
  },
  {
    slug: 'arte-gemini-generated-image',
    title: 'Gemini Generated Image',
    category: 'arte',
    collection: 'Arte & diseño',
    discipline: 'ARTE / PIEZA GENERATIVA',
    code: 'A7 · Pieza generativa',
    location: 'Santiago · 2026',
    coords: '33.4489° S / 70.6693° O',
    desc: 'Exploración visual generativa.',
    aspect: 0.8,
    image: 'https://lh3.googleusercontent.com/d/1RD36NbnBRq1MFzt0vxpYrs2clMxg9_qB=w960',
    imageHd: 'https://lh3.googleusercontent.com/d/1RD36NbnBRq1MFzt0vxpYrs2clMxg9_qB=w1600',
  },
  {
    slug: 'arte-cuadro',
    title: 'Cuadro',
    category: 'arte',
    collection: 'Arte & diseño',
    discipline: 'ARTE / PIEZA VISUAL',
    code: 'A8 · Pieza visual',
    location: 'Santiago · 2026',
    coords: '33.4489° S / 70.6693° O',
    desc: 'Composición visual de autor.',
    aspect: 0.8,
    image: 'https://lh3.googleusercontent.com/d/10tjQ7UKHNNvDpYitZESZpcVdQHjAM1YE=w960',
    imageHd: 'https://lh3.googleusercontent.com/d/10tjQ7UKHNNvDpYitZESZpcVdQHjAM1YE=w1600',
  },
  {
    slug: 'arte-tabela',
    title: 'Tabela',
    category: 'arte',
    collection: 'Arte & diseño',
    discipline: 'ARTE / PIEZA VISUAL',
    code: 'A9 · Pieza visual',
    location: 'Santiago · 2026',
    coords: '33.4489° S / 70.6693° O',
    desc: 'Pieza gráfica experimental.',
    aspect: 0.8,
    image: 'https://lh3.googleusercontent.com/d/1UWd67ur1DsSH471GX5WTbEmgnQQY5rAn=w960',
    imageHd: 'https://lh3.googleusercontent.com/d/1UWd67ur1DsSH471GX5WTbEmgnQQY5rAn=w1600',
  },
  {
    slug: 'arte-entradas',
    title: 'Entradas',
    category: 'arte',
    collection: 'Arte & diseño',
    discipline: 'ARTE / DISEÑO GRÁFICO',
    code: 'A10 · Diseño gráfico',
    location: 'Santiago · 2026',
    coords: '33.4489° S / 70.6693° O',
    desc: 'Diseño gráfico de entradas.',
    aspect: 0.8,
    image: 'https://lh3.googleusercontent.com/d/1pViMhdn4G05cMi-aUYbZWz2LpS9tA2Rf=w960',
    imageHd: 'https://lh3.googleusercontent.com/d/1pViMhdn4G05cMi-aUYbZWz2LpS9tA2Rf=w1600',
  },
  {
    slug: 'arte-renato-follert',
    title: 'Renato Follert',
    category: 'arte',
    collection: 'Arte & diseño',
    discipline: 'ARTE / IDENTIDAD VISUAL',
    code: 'A11 · Identidad visual',
    location: 'Santiago · 2026',
    coords: '33.4489° S / 70.6693° O',
    desc: 'Identidad visual personal.',
    aspect: 0.8,
    image: 'https://lh3.googleusercontent.com/d/1bBwkTuMhUGoP1PefD9OEIAY17OmFVGgq=w960',
    imageHd: 'https://lh3.googleusercontent.com/d/1bBwkTuMhUGoP1PefD9OEIAY17OmFVGgq=w1600',
  },
  {
    slug: 'arte-rfollert-3',
    title: 'RFollert 3',
    category: 'arte',
    collection: 'Arte & diseño',
    discipline: 'ARTE / PIEZA VISUAL',
    code: 'A12 · Pieza visual',
    location: 'Santiago · 2026',
    coords: '33.4489° S / 70.6693° O',
    desc: 'Exploración visual personal.',
    aspect: 0.8,
    image: 'https://lh3.googleusercontent.com/d/1eOs3I96HsBqtwRsUw_JtfsXkm0imOZLk=w960',
    imageHd: 'https://lh3.googleusercontent.com/d/1eOs3I96HsBqtwRsUw_JtfsXkm0imOZLk=w1600',
  },
  {
    slug: 'arte-f1-copia',
    title: 'F1 Copia',
    category: 'arte',
    collection: 'Arte & diseño',
    discipline: 'ARTE / PIEZA VISUAL',
    code: 'A13 · Pieza visual',
    location: 'Santiago · 2026',
    coords: '33.4489° S / 70.6693° O',
    desc: 'Interpretación visual automotriz.',
    aspect: 0.8,
    image: 'https://lh3.googleusercontent.com/d/1QC88w3_fF8HSMq8uV70wvoqvth0HiB77=w960',
    imageHd: 'https://lh3.googleusercontent.com/d/1QC88w3_fF8HSMq8uV70wvoqvth0HiB77=w1600',
  },
  {
    slug: 'arte-edicion-botella-vino',
    title: 'Edición Botella Vino',
    category: 'arte',
    collection: 'Arte & diseño',
    discipline: 'ARTE / EDICIÓN VISUAL',
    code: 'A14 · Edición visual',
    location: 'Santiago · 2026',
    coords: '33.4489° S / 70.6693° O',
    desc: 'Edición visual de producto.',
    aspect: 0.8,
    image: 'https://lh3.googleusercontent.com/d/1cqBQ6ZmobW5OAbh5A_3snbVjglQCE0CS=w960',
    imageHd: 'https://lh3.googleusercontent.com/d/1cqBQ6ZmobW5OAbh5A_3snbVjglQCE0CS=w1600',
  },
];

/**
 * Enrich each artwork orb with extended metadata from `ARTE_PROJECT_META`.
 */
export function getPortalOrbs() {
  const metaMap = /** @type {Record<string, any>} */ (ARTE_PROJECT_META);
  return ARTE_ORBS.map((orb, idx) => {
    const meta = metaMap[orb.slug] || null;
    return {
      ...orb,
      index: idx,
      year: meta?.year || '2026',
      client: meta?.client || orb.collection,
      execution: meta?.execution || orb.desc,
    };
  });
}
