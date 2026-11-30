(() => {
  const STYLE = `
.fv-statement-refined{z-index:20;background:#F2F2EE;color:#080808;border-top:1px solid rgba(8,8,8,.15);padding:96px 0 88px;overflow:hidden}
@media(min-width:768px){.fv-statement-refined{display:flex;flex-direction:column;justify-content:center}}
.fv-statement-refined::before{content:"";position:absolute;inset:0;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)' opacity='.035'/%3E%3C/svg%3E");pointer-events:none}
.fv-statement-inner{position:relative;width:100%;max-width:1400px;margin:0 auto;padding:0 20px}
@media(min-width:768px){.fv-statement-inner{padding:0 40px}}
.fv-statement-top{display:flex;align-items:center;justify-content:space-between;gap:20px;padding-bottom:18px;margin-bottom:42px;border-bottom:1px solid rgba(8,8,8,.16)}
.fv-statement-kicker,.fv-statement-index{margin:0;font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:rgba(8,8,8,.62)}
.fv-statement-title{margin:0;font-family:var(--font-display,Switzer,Inter,sans-serif);font-weight:600;font-size:clamp(1.85rem,7vw,6rem);line-height:.96;letter-spacing:-.045em;text-transform:uppercase;max-width:100%;overflow-wrap:break-word}
.fv-statement-accent{color:#B91010}
.fv-statement-bottom{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:26px;margin-top:48px;padding-top:22px;border-top:1px solid rgba(8,8,8,.16)}
.fv-statement-copy{max-width:52ch;margin:0;color:rgba(8,8,8,.68);font-size:.98rem;line-height:1.55}
.fv-statement-link{display:inline-flex;align-items:center;gap:8px;min-height:44px;font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#080808;text-decoration:none;white-space:nowrap}
.fv-statement-link span{color:#B91010;transition:transform .3s cubic-bezier(.22,1,.36,1)}
.fv-statement-link:hover span,.fv-statement-link:focus-visible span{transform:translate(4px,-4px)}
@media(max-width:767px){.fv-statement-refined{padding:72px 0 80px}.fv-statement-top{margin-bottom:28px}.fv-statement-bottom{margin-top:32px}}
@media(prefers-reduced-motion:reduce){.fv-statement-link span{transition:none}}
`;

  const statement = document.getElementById('statement');
  if (!statement) return;

  statement.className = 'fv-statement-refined fv-curtain-sheet section-border-sweep';
  statement.setAttribute('data-header-theme', 'light');
  statement.setAttribute('aria-label', 'Manifiesto FOLLERTVISIONS');

  statement.innerHTML = `
  <div class="fv-statement-inner">
    <div class="fv-statement-top">
      <p class="fv-statement-kicker" data-reveal>[ Manifiesto ]</p>
      <p class="fv-statement-index" data-reveal>[ 00 ]</p>
    </div>
    <h2 class="fv-statement-title" data-split-lines>
      Ver lo invisible.<br />
      Construir el <span class="fv-statement-accent">presente</span>.
    </h2>
    <div class="fv-statement-bottom">
      <p class="fv-statement-copy" data-reveal>Piezas audiovisuales, campañas y archivo documental desarrollados desde el cruce entre estrategia publicitaria y realización en terreno. Santiago — Litoral Central.</p>
      <a class="fv-statement-link" href="#audiovisual" data-reveal>
        Ver trabajo <span aria-hidden="true">↗</span>
      </a>
    </div>
  </div>
`;

  const style = document.createElement('style');
  style.textContent = STYLE;
  document.head.appendChild(style);
})();
