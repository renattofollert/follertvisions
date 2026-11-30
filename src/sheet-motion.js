import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

(async () => {
  const main = document.querySelector('main');
  if (!main) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (document.readyState !== 'complete') {
    await new Promise((resolve) => window.addEventListener('load', resolve, { once: true }));
  }
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

  const selector = '#statement,[id*="selected"],[id*="authority"],[class*="selected-work"],[class*="authority"]';
  const found = Array.from(document.querySelectorAll(selector))
    .map((el) => el.closest('.fv-curtain-sheet') || el)
    .filter((el) => el instanceof HTMLElement && main.contains(el) && !el.classList.contains('hero-section'));
  const sheets = Array.from(new Set(found));
  if (!sheets.length) return;

  sheets.forEach((sheet) => {
    sheet.classList.add('section-border-sweep');
    sheet.querySelectorAll('h1, h2, h3').forEach((h) => {
      if (!h.hasAttribute('data-split-lines') && !h.hasAttribute('data-reveal-lines')) {
        h.setAttribute('data-split-lines', '');
      }
    });
    sheet.querySelectorAll('p, a, li, figcaption, [class*="kicker"], [class*="meta"]').forEach((el) => {
      if (el.closest('[data-split-lines]')) return;
      if (!el.hasAttribute('data-reveal')) el.setAttribute('data-reveal', '');
    });
  });

  try {
    const motion = await import('./motion.js');
    motion.refreshScrollTriggers();
  } catch {
    sheets.forEach((sheet) => {
      sheet.querySelectorAll('[data-reveal], [data-split-lines]').forEach((el) => el.classList.add('is-revealed'));
    });
  }

  if (reduce) {
    sheets.forEach((sheet) => {
      sheet.classList.add('is-section-entered');
      sheet.querySelectorAll('[data-reveal], [data-split-lines]').forEach((el) => el.classList.add('is-revealed'));
    });
    return;
  }

  sheets.forEach((sheet) => {
    gsap.fromTo(
      sheet,
      { clipPath: 'inset(14% 0% 0% 0%)' },
      {
        clipPath: 'inset(0% 0% 0% 0%)',
        ease: 'none',
        scrollTrigger: {
          trigger: sheet,
          start: 'top 100%',
          end: 'top 38%',
          scrub: 0.35,
        },
        onComplete: () => {
          sheet.style.clipPath = 'none';
        },
      }
    );
  });

  ScrollTrigger.refresh();
})();
