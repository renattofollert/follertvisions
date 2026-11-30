import { getSelectedWorks } from './data/works.js';

const STYLE = `
.fv-selected-work{z-index:15;background:#080808;color:#F2F2EE;padding:96px 0 96px;border-top:1px solid rgba(242,242,238,.15);overflow:hidden}
@media(min-width:768px){.fv-selected-work{display:flex;flex-direction:column;justify-content:center}}
.fv-selected-work::before{content:"";position:absolute;inset:0;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='.05'/%3E%3C/svg%3E");pointer-events:none}
.fv-selected-work-inner{position:relative;width:100%;max-width:1400px;margin:0 auto;padding:0 20px}
@media(min-width:768px){.fv-selected-work-inner{padding:0 40px}}
.fv-selected-work-head{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;padding-bottom:20px;margin-bottom:36px;border-bottom:1px solid rgba(242,242,238,.16)}
.fv-selected-work-kicker{font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:rgba(242,242,238,.65)}
.fv-selected-work-title{margin:10px 0 0;font-family:var(--font-display,Switzer,Inter,sans-serif);font-weight:600;font-size:clamp(1.75rem,4.6vw,4.5rem);line-height:.94;letter-spacing:-.04em;text-transform:uppercase;overflow-wrap:break-word}
.fv-selected-work-link{display:inline-flex;align-items:center;gap:8px;min-height:44px;font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#FF6A1A;text-decoration:none;white-space:nowrap}
.fv-selected-work-grid{display:grid;grid-template-columns:1fr;gap:18px}
@media(min-width:768px){.fv-selected-work-grid{grid-template-columns:repeat(12,minmax(0,1fr));gap:24px}}
.fv-selected-work-card{position:relative;display:block;overflow:hidden;border-radius:18px;background:#0B0B0A;text-decoration:none;color:inherit}
.fv-selected-work-card:nth-child(1){grid-column:span 12}
.fv-selected-work-card:nth-child(2){grid-column:span 12}
.fv-selected-work-card:nth-child(3){grid-column:span 12}
@media(min-width:768px){.fv-selected-work-card:nth-child(1){grid-column:span 7}.fv-selected-work-card:nth-child(2){grid-column:span 5}.fv-selected-work-card:nth-child(3){grid-column:span 12}}
.fv-selected-work-media{position:relative;aspect-ratio:16/9;overflow:hidden;border-radius:18px;background:#111}
.fv-selected-work-card:nth-child(2) .fv-selected-work-media{aspect-ratio:4/5}
.fv-selected-work-card:nth-child(3) .fv-selected-work-media{aspect-ratio:21/9}
.fv-selected-work-img{width:100%;height:100%;object-fit:cover;transform:scale(1.02);transition:transform .8s cubic-bezier(.22,1,.36,1),opacity .4s ease}
.fv-selected-work-card:hover .fv-selected-work-img,.fv-selected-work-card:focus-visible .fv-selected-work-img{transform:scale(1.06)}
.fv-selected-work-scrim{position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,8,8,0) 24%,rgba(8,8,8,.6) 65%,rgba(8,8,8,.92) 100%);pointer-events:none}
.fv-selected-work-meta{position:absolute;left:20px;right:20px;bottom:20px;display:flex;align-items:flex-end;justify-content:space-between;gap:16px}
.fv-selected-work-meta > div{min-width:0}
.fv-selected-work-name{margin:0;font-family:var(--font-display,Switzer,Inter,sans-serif);font-weight:600;font-size:clamp(1.15rem,2.4vw,2.1rem);line-height:1.04;letter-spacing:-.03em;overflow-wrap:break-word}
.fv-selected-work-sub{display:block;margin-top:6px;font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:rgba(242,242,238,.74)}
.fv-selected-work-arrow{flex-shrink:0;font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:18px;color:#FF6A1A;transform:translate(0,0);transition:transform .3s cubic-bezier(.22,1,.36,1)}
.fv-selected-work-card:hover .fv-selected-work-arrow,.fv-selected-work-card:focus-visible .fv-selected-work-arrow{transform:translate(4px,-4px)}
@media(max-width:767px){.fv-selected-work{padding:68px 0 76px}.fv-selected-work-head{flex-direction:column;align-items:flex-start;gap:10px;margin-bottom:24px}.fv-selected-work-card .fv-selected-work-media,.fv-selected-work-card:nth-child(2) .fv-selected-work-media,.fv-selected-work-card:nth-child(3) .fv-selected-work-media{aspect-ratio:4/3}.fv-selected-work-meta{left:14px;right:14px;bottom:14px;gap:12px}}
@media(prefers-reduced-motion:reduce){.fv-selected-work-img,.fv-selected-work-arrow{transition:none}}
`;

(function() {
  const hero = document.querySelector('.fv-curtain-sheet');
  if (!hero) return;

  const works = getSelectedWorks();
  if (!works.length) return;

  const section = document.createElement('section');
  section.className = 'fv-selected-work fv-curtain-sheet section-border-sweep';
  section.setAttribute('data-header-theme', 'dark');
  section.setAttribute('data-header-theme-day', 'dark');
  section.setAttribute('aria-label', 'Trabajos destacados');

  section.innerHTML = `
    <div class="fv-selected-work-inner">
      <div class="fv-selected-work-head">
        <div>
          <p class="fv-selected-work-kicker">[ 01 ] · Selected Work</p>
          <h2 class="fv-selected-work-title">Dirección,<br />campañas y reels</h2>
        </div>
        <a class="fv-selected-work-link" href="/archivo?tipo=video">
          Ver archivo <span aria-hidden="true">↗</span>
        </a>
      </div>
      <div class="fv-selected-work-grid">
        ${works.map(work => `
          <a class="fv-selected-work-card" href="/portafolio" aria-label="Ver ${work.displayTitle || work.title}">
            <div class="fv-selected-work-media">
              <img class="fv-selected-work-img" src="${work.cover}" alt="${work.displayTitle || work.title}" loading="lazy" decoding="async">
              <div class="fv-selected-work-scrim"></div>
              <div class="fv-selected-work-meta">
                <div>
                  <h3 class="fv-selected-work-name">${work.displayTitle || work.title}</h3>
                  <span class="fv-selected-work-sub">${work.client} · ${work.year} · ${work.role}</span>
                </div>
                <span class="fv-selected-work-arrow" aria-hidden="true">↗</span>
              </div>
            </div>
          </a>
        `).join('')}
      </div>
    </div>
  `;

  hero.after(section);

  const style = document.createElement('style');
  style.textContent = STYLE;
  document.head.appendChild(style);
})();
