// @ts-check
import { PHOTO_WORKS } from './photos.js';
import { VIDEO_WORKS } from './videos.js';

/**
 * ============================================================================
 * ÍNDICE UNIFICADO DE OBRAS — FOLLERTVISIONS®
 * Combina VIDEO_WORKS y PHOTO_WORKS automáticamente.
 * Para añadir nuevas piezas, edita src/data/videos.js o src/data/photos.js,
 * o agrega objetos directamente a este arreglo.
 * ============================================================================
 * @typedef {import('./videos.js').WorkItem} WorkItem
 */

/** @type {WorkItem[]} */
export const WORKS = [...VIDEO_WORKS, ...PHOTO_WORKS];
