// @ts-check

/**
 * ============================================================================
 * [02] PORTAFOLIO DE FOTOGRAFÍA — FOLLERTVISIONS®
 * Sin datos técnicos de equipo: solo título, categoría, cliente/serie y año.
 * Categorías: "EDITORIAL" | "DEPORTE" | "PRODUCTO" | "RETRATO"
 * ============================================================================
 * @typedef {Object} PhotoEntry
 * @property {string} code
 * @property {string} titulo
 * @property {"EDITORIAL" | "DEPORTE" | "PRODUCTO" | "RETRATO"} categoria
 * @property {string} serie
 * @property {string} anio
 * @property {string} spanClass
 * @property {string} aspectClass
 * @property {string} src
 */

/** @type {PhotoEntry[]} */
export const PHOTO_PROJECTS = [
  {
    code: '01',
    titulo: 'ARQUITECTURA EN TRÁNSITO',
    categoria: 'EDITORIAL',
    serie: 'Editorial Santiago Centro',
    anio: '2025',
    spanClass: 'md:col-span-5',
    aspectClass: 'aspect-[3/4]',
    src: '/src/assets/images/foto_editorial_santiago_1795717213462.jpg',
  },
  {
    code: '02',
    titulo: 'TENSIÓN EN SUSPENSIÓN',
    categoria: 'DEPORTE',
    serie: 'Zona Boulder Casa Rengo',
    anio: '2024',
    spanClass: 'md:col-span-7',
    aspectClass: 'aspect-[4/3]',
    src: '/src/assets/images/foto_deporte_boulder_1795717214767.jpg',
  },
  {
    code: '03',
    titulo: 'MATERIA OSCURA',
    categoria: 'PRODUCTO',
    serie: 'Estudio Still Life',
    anio: '2025',
    spanClass: 'md:col-span-4',
    aspectClass: 'aspect-square',
    src: '/src/assets/images/foto_producto_minimalista_1795717557235.jpg',
  },
  {
    code: '04',
    titulo: 'SILENCIO ANTES DEL ASALTO',
    categoria: 'RETRATO',
    serie: 'Brotherhood Portraits',
    anio: '2024',
    spanClass: 'md:col-span-4',
    aspectClass: 'aspect-[3/4]',
    src: '/src/assets/images/foto_retrato_estudio_1795717215359.jpg',
  },
  {
    code: '05',
    titulo: 'PRIMER CONTACTO CON EL PACÍFICO',
    categoria: 'DEPORTE',
    serie: 'Titanes del Mar',
    anio: '2024',
    spanClass: 'md:col-span-4',
    aspectClass: 'aspect-[4/3]',
    src: '/src/assets/images/cover_titanes_mar_1795716797957.jpg',
  },
  {
    code: '06',
    titulo: 'EL RITUAL DEL VENDAJE',
    categoria: 'EDITORIAL',
    serie: 'Brotherhood Fight Center',
    anio: '2023',
    spanClass: 'md:col-span-12',
    aspectClass: 'aspect-[16/9]',
    src: '/src/assets/images/cover_brotherhood_fight_1795716798496.jpg',
  },
];
