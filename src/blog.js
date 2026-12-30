// @ts-check
import { initSharedHeader } from './components/header.js';
import { escapeHtml } from './components/ui.js';
import { initEditorialTransitions } from './transitions.js';
import { bindFooterSocial } from './config/social.js';
import { getPublishedArticles } from './data/blog.js';
import {
  lockBodyScroll,
  unlockBodyScroll,
  trapTabFocus,
  registerOverlay,
  unregisterOverlay,
  isTopOverlay,
} from './components/overlay-utils.js';

const OVERLAY_ID = 'blog-reader';
const articles = getPublishedArticles();
const gridEl = document.getElementById('blog-grid');
const emptyEl = document.getElementById('blog-empty');
const countEl = document.getElementById('blog-count');

const dialog = /** @type {HTMLDialogElement | null} */ (document.getElementById('blog-reader-dialog'));
const closeBtn = /** @type {HTMLButtonElement | null} */ (document.getElementById('blog-reader-close'));
const titleEl = document.getElementById('blog-reader-title');
const metaEl = document.getElementById('blog-reader-meta');
const coverEl = /** @type {HTMLImageElement | null} */ (document.getElementById('blog-reader-cover'));
const bodyEl = document.getElementById('blog-reader-body');

/** @type {HTMLElement | null} */
let lastTrigger = null;
let dialogLocked = false;

/** @param {import('./data/blog.js').BlogArticle} article */
function openArticle(article) {
  if (!dialog) return;
  lastTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;

  if (titleEl) titleEl.textContent = article.title;
  if (metaEl) metaEl.textContent = `${article.category} · ${article.date} · ${article.readingTime}`;

  if (coverEl) {
    if (article.cover) {
      coverEl.src = article.cover;
      coverEl.alt = article.coverAlt || article.title;
      coverEl.classList.remove('hidden');
    } else {
      coverEl.removeAttribute('src');
      coverEl.classList.add('hidden');
    }
  }

  if (bodyEl) {
    const paragraphs = article.content
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    bodyEl.replaceChildren(
      ...paragraphs.map((text) => {
        const p = document.createElement('p');
        p.textContent = text;
        return p;
      })
    );
  }

  registerOverlay(OVERLAY_ID);
  if (!dialogLocked) {
    lockBodyScroll();
    dialogLocked = true;
  }
  dialog.showModal();
  closeBtn?.focus();
}

function closeArticle() {
  dialog?.close();
}

function renderList() {
  if (countEl) {
    countEl.textContent = `${String(articles.length).padStart(2, '0')} ${articles.length === 1 ? 'publicación' : 'publicaciones'}`;
  }

  if (!articles.length) {
    if (gridEl) gridEl.innerHTML = '';
    if (emptyEl) emptyEl.hidden = false;
    return;
  }

  if (emptyEl) emptyEl.hidden = true;
  if (!gridEl) return;

  gridEl.innerHTML = articles
    .map(
      (article) => `
        <article class="flex flex-col border-b border-[color:var(--border-hairline)] pb-6">
          <button
            type="button"
            data-article-slug="${escapeHtml(article.slug)}"
            class="group text-left bg-transparent border-0 p-0 cursor-pointer flex flex-col gap-3"
          >
            ${
              article.cover
                ? `<div class="media-frame aspect-[4/3] w-full"><img src="${escapeHtml(article.cover)}" alt="${escapeHtml(article.coverAlt || article.title)}" loading="lazy" decoding="async" class="media-img" /></div>`
                : ''
            }
            <p class="fv-meta-tag fv-muted-text">${escapeHtml(article.category)} · ${escapeHtml(article.date)} · ${escapeHtml(article.readingTime)}</p>
            <h2 class="font-display font-bold text-xl md:text-2xl tracking-[-0.025em] group-hover:text-[color:var(--fv-accent)] transition-colors">
              ${escapeHtml(article.title)}
            </h2>
            <p class="text-sm leading-relaxed text-[color:var(--ink-secondary)]">${escapeHtml(article.excerpt)}</p>
          </button>
        </article>
      `
    )
    .join('');

  gridEl.querySelectorAll('[data-article-slug]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slug = btn.getAttribute('data-article-slug');
      const match = articles.find((a) => a.slug === slug);
      if (match) openArticle(match);
    });
  });
}

function bootBlog() {
  initSharedHeader({ activeRoute: 'blog' });
  initEditorialTransitions();
  bindFooterSocial();
  renderList();

  closeBtn?.addEventListener('click', closeArticle);
  dialog?.addEventListener('click', (event) => {
    if (event.target === dialog) closeArticle();
  });
  dialog?.addEventListener('keydown', (event) => {
    if (!dialog.open || !isTopOverlay(OVERLAY_ID)) return;
    if (event.key === 'Tab') {
      trapTabFocus(dialog, event);
    }
  });
  dialog?.addEventListener('close', () => {
    unregisterOverlay(OVERLAY_ID);
    if (dialogLocked) {
      unlockBodyScroll();
      dialogLocked = false;
    }
    if (coverEl) coverEl.removeAttribute('src');
    lastTrigger?.focus?.();
    lastTrigger = null;
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootBlog, { once: true });
} else {
  bootBlog();
}
