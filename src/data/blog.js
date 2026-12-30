// @ts-check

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
 *   cover: string;
 *   coverAlt: string;
 *   readingTime: string;
 *   published: boolean;
 * }} BlogArticle
 */

/** @type {BlogArticle[]} */
export const BLOG_POSTS = [];

/**
 * Return only explicitly published articles, sorted newest first.
 * @returns {BlogArticle[]}
 */
export function getPublishedArticles() {
  /** @type {Set<string>} */
  const seen = new Set();
  return BLOG_POSTS.filter((article) => {
    if (!article.published) return false;
    const slug = (article.slug || '').trim().toLowerCase();
    if (!slug || seen.has(slug)) return false;
    seen.add(slug);
    return true;
  }).sort((a, b) => b.date.localeCompare(a.date));
}
