// @ts-check

/**
 * @typedef {'PROJECT' | 'SERIES' | 'VIDEO' | 'SINGLE_PHOTO'} MediaOpenKind
 *
 * @typedef {{
 *   kind: MediaOpenKind;
 *   id?: string;
 *   projectId?: string;
 *   slideIndex?: number;
 *   frameSrc?: string;
 *   images?: Array<{ src: string; alt: string; caption?: string }>;
 *   imageIndex?: number;
 * }} MediaOpenItem
 *
 * @typedef {{
 *   sourcePage: 'home' | 'archivo' | 'arte' | 'blog' | 'portfolio';
 *   activeFilter?: string;
 *   projectIds?: string[];
 *   index?: number;
 *   triggerEl?: HTMLElement | null;
 *   scrollY?: number;
 * }} MediaOpenContext
 */

/**
 * Unified media-opening interface with dynamic imports so Home & Archive
 * do not download viewer/inspector code during initial startup.
 * @param {MediaOpenItem} item
 * @param {MediaOpenContext} context
 */
export async function openMedia(item, context) {
  const triggerEl =
    context.triggerEl ||
    (document.activeElement instanceof HTMLElement ? document.activeElement : null);

  if (item.kind === 'SINGLE_PHOTO') {
    if (!item.images || !item.images.length) return;
    const { openImageInspector } = await import('./image-inspector.js');
    openImageInspector(item.images, item.imageIndex ?? context.index ?? 0, {
      triggerEl,
    });
    return;
  }

  // PROJECT, SERIES, and VIDEO all open in the contextual Papel editorial panel
  const targetId = item.projectId || item.id;
  if (!targetId) return;
  const { openProjectViewer } = await import('./project-viewer.js');
  openProjectViewer(targetId, {
    frameSrc: item.frameSrc,
    initialSlide: item.slideIndex ?? 0,
    projectIds: context.projectIds,
    triggerEl,
  });
}
