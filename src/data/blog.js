// @ts-check
import notes from '../../contenido/notas.json' with { type: 'json' };

/**
 * Structured blog data source for FOLLERTVISIONS® (/blog).
 * No fabricated articles — populate strictly with verified editorial pieces.
 *
 * @typedef {{
 *   id: string;
 *   slug: string;
 *   title: string;
 *   excerpt: string;
 *   content: string;
 *   category: string;
 *   date: string;
 *   cover?: string;
 *   coverAlt?: string;
 *   readingTime: string;
 *   gallery?: Array<{section: string; src: string; alt: string; caption: string}>;
 *   published: boolean;
 * }} BlogArticle
 */

/** @type {BlogArticle[]} */
export const BLOG_POSTS = [...notes];

/**
 * Return only explicitly published articles, sorted newest first.
 * @returns {BlogArticle[]}
 */
export function getPublishedArticles() {
  /** @type {Set<string>} */
  const seen = new Set();
  return BLOG_POSTS.filter((article) => {
    if (article.published !== true) return false;
    if (![article.title,article.content,article.category,article.excerpt,article.readingTime].every(t=>t?.trim())) throw Error('Faltan campos en la nota ' + article.id);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(article.date) || new Date(article.date).toISOString().slice(0,10)!==article.date) throw Error('Fecha inválida en ' + article.id);
    if (article.cover && (!article.coverAlt?.trim() || !/^\/(?!\/)|^https:\/\//.test(article.cover))) throw Error('Revisa portada y descripción de ' + article.id);
    if (article.gallery?.some(f => !f.section?.trim() || !f.alt?.trim() || !f.caption?.trim() || !/^\/projects\/[a-z0-9/-]+\.webp$/.test(f.src))) throw Error('Galería inválida en ' + article.id);
    const slug = (article.slug || '').trim().toLowerCase();
    if (/^serie-\d+$/.test(slug) || slug !== article.slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || seen.has(slug)) throw Error('Slug inválido o duplicado en '+article.id);
    seen.add(slug);
    return true;
  }).sort((a, b) => b.date.localeCompare(a.date));
}
