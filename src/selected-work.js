import { getSelectedWorks } from './data/works.js';

const STYLE = `
.fv-selected-work{z-index:15;background:var(--fv-bg-primary,#080808);color:var(--fv-ink-primary,#F2F2EE);padding:92px 0 96px;border-top:1px solid var(--fv-border-subtle,rgba(242,242,238,.14));overflow:hidden}
@media(min-width:768px){.fv-selected-work{display:flex;flex-direction:column;justify-content:center}}
.fv-selected-work-inner{position:relative;width:100%;max-width:1400px;margin:0 auto;padding:0 20px}
@media(min-width:768px){.fv-selected-work-inner{padding:0 40px}}
.fv-selected-work-head{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;padding-bottom:24px;margin-bottom:40px;border-bottom:1px solid var(--fv-border-subtle,rgba(242,242,238,.14))}
.fv-selected-work-kicker{font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--fv-ink-muted,#8E8E88)}
.fv-selected-work-title{margin:10px 0 0;font-family:var(--font-display,Switzer,Inter,sans-serif);font-weight:700;font-size:clamp(1.75rem,4.4vw,4rem);line-height:.94;letter-spacing:-.04em;text-transform:uppercase;overflow-wrap:break-word}
.fv-selected-work-link{display:inline-flex;align-items:center;gap:8px;min-height:44px;font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--fv-accent-world-a,#FF6A1A);text-decoration:none;white-space:nowrap}
.fv-selected-work-grid{display:grid;grid-template-columns:1fr;gap:36px}
@media(min-width:768px){.fv-selected-work-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:44px 32px}}
.fv-selected-work-card{position:relative;display:flex;flex-direction:column;width:100%;padding:0;border:0;font:inherit;text-align:left;cursor:pointer;background:transparent;text-decoration:none;color:inherit}
.fv-selected-work-media{position:relative;width:100%;aspect-ratio:16/9;overflow:hidden;border-radius:14px;background:#111111}
.fv-selected-work-img{display:block;width:100%;height:100%;object-fit:cover;transition:transform .75s cubic-bezier(.22,1,.36,1),opacity .35s ease}
.fv-selected-work-card:hover .fv-selected-work-img,.fv-selected-work-card:focus-visible .fv-selected-work-img{transform:scale(1.03)}
.fv-selected-work-meta{padding-top:14px;display:flex;align-items:flex-start;justify-content:space-between;gap:16px}
.fv-selected-work-meta > div{min-width:0}
.fv-selected-work-name{margin:0;font-family:var(--font-display,Switzer,Inter,sans-serif);font-weight:700;font-size:clamp(1.1rem,1.8vw,1.5rem);line-height:1.1;letter-spacing:-.025em;text-transform:uppercase;overflow-wrap:break-word;color:var(--fv-ink-primary,#F2F2EE);transition:color .22s ease}
.fv-selected-work-card:hover .fv-selected-work-name,.fv-selected-work-card:focus-visible .fv-selected-work-name{color:var(--fv-accent-world-a,#FF6A1A)}
.fv-selected-work-sub{display:block;margin-top:6px;font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--fv-ink-muted,#8E8E88)}
.fv-selected-work-arrow{flex-shrink:0;font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:16px;color:var(--fv-ink-muted,#8E8E88);transform:translate(0,0);transition:transform .3s cubic-bezier(.22,1,.36,1),color .22s ease}
.fv-selected-work-card:hover .fv-selected-work-arrow,.fv-selected-work-card:focus-visible .fv-selected-work-arrow{transform:translate(3px,-3px);color:var(--fv-accent-world-a,#FF6A1A)}
@media(max-width:767px){.fv-selected-work{padding:68px 0 76px}.fv-selected-work-head{flex-direction:column;align-items:flex-start;gap:10px;margin-bottom:24px}}
@media(prefers-reduced-motion:reduce){.fv-selected-work-img,.fv-selected-work-arrow{transition:none}}
`;

const esc = (val) => {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(val ?? '').replace(/[&<>"']/g, (c) => map[c] || c);
};

(function() {
  const hero = document.querySelector('.hero-section') || document.querySelector('.fv-curtain-sheet');
  if (!hero) return;

  const works = getSelectedWorks();
  if (!works.length) return;

  const section = document.createElement('section');
  section.className = 'fv-selected-work fv-curtain-sheet section-border-sweep';
  section.setAttribute('data-header-theme', 'dark');
  section.setAttribute('data-header-theme-day', 'light');
  section.setAttribute('aria-label', 'Trabajos destacados');

  section.innerHTML = `
    <div class="fv-selected-work-inner">
      <div class="fv-selected-work-head">
        <div>
          <p class="fv-selected-work-kicker">Selección destacada</p>
          <h2 class="fv-selected-work-title">Dirección,<br />campañas y reels</h2>
        </div>
        <a class="fv-selected-work-link" href="/archivo?tipo=video">
          Ver archivo <span aria-hidden="true">↗</span>
        </a>
      </div>
      <div class="fv-selected-work-grid">
        ${works.map(work => {
          const title = work.displayTitle || work.title;
          return `
          <button
            type="button"
            class="fv-selected-work-card"
            data-open-director="${esc(work.id)}"
            data-work-id="${esc(work.id)}"
            data-cursor="Explorar"
            aria-label="Abrir ficha audiovisual de ${esc(title)}"
          >
            <div class="fv-selected-work-media">
              <img class="fv-selected-work-img" src="${esc(work.cover)}" alt="${esc(title)}" loading="lazy" decoding="async">
            </div>
            <div class="fv-selected-work-meta">
              <div>
                <h3 class="fv-selected-work-name">${esc(title)}</h3>
                <span class="fv-selected-work-sub">${esc(work.client)} · ${esc(work.year)}</span>
              </div>
              <span class="fv-selected-work-arrow" aria-hidden="true">↗</span>
            </div>
          </button>`;
        }).join('')}
      </div>
    </div>
  `;

  hero.after(section);

  const style = document.createElement('style');
  style.textContent = STYLE;
  document.head.appendChild(style);
})();
