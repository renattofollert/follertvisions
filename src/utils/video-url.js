// @ts-check

const PLACEHOLDER_VIDEO_IDS = new Set(['jNQXAC9IVRw']);

/**
 * Safely turn YouTube / Vimeo / Google Drive / direct MP4/WebM into embed/playback metadata.
 * Extracted from arte-projects.js so Home and Archive never download the 3D Arte data chunk.
 * @param {string} rawInput
 * @returns {{ kind: 'video' | 'iframe'; src: string; platform: string } | null}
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
