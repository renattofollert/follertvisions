(() => {
  const loader = document.getElementById('fv-home-loader');
  if (!loader) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false;
  try {
    seen = sessionStorage.getItem('fv_loader_home') === '1';
  } catch {}

  if (reduced || seen) {
    loader.remove();
    document.documentElement.classList.add('fv-loader-skip');
    return;
  }

  const CSS = `
    .fv-home-loader{position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;justify-content:space-between;background:#080808;color:#F2F2EE;padding:24px;overflow:hidden}
    .fv-home-loader::before{content:"";position:absolute;inset:0;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='.035'/%3E%3C/svg%3E");pointer-events:none}
    .fv-preloader-top,.fv-preloader-bottom{position:relative;display:flex;justify-content:space-between;gap:16px;font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:rgba(242,242,238,.68)}
    .fv-preloader-center{position:relative;flex:1;display:flex;flex-direction:column;justify-content:center;gap:28px;max-width:1400px;width:100%;margin:0 auto}
    .fv-preloader-mark{margin:0;font-family:var(--font-display,Switzer,Inter,sans-serif);font-weight:800;font-size:clamp(2.6rem,9vw,8rem);line-height:.88;letter-spacing:-.05em;text-transform:uppercase;color:#F2F2EE;overflow:hidden}
    .fv-preloader-mark span{display:inline-block;transform:translateY(110%);animation:fvPreMark 900ms cubic-bezier(.22,1,.36,1) forwards}
    @keyframes fvPreMark{to{transform:translateY(0)}}
    .fv-preloader-meta{display:flex;justify-content:space-between;align-items:flex-end;gap:20px}
    .fv-preloader-status{font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:rgba(242,242,238,.62)}
    .fv-preloader-count{font-family:var(--font-display,Switzer,Inter,sans-serif);font-weight:700;font-size:clamp(1.6rem,4vw,3rem);line-height:1;letter-spacing:-.03em;color:#F2F2EE}
    .fv-preloader-track{position:relative;height:1px;background:rgba(242,242,238,.18);overflow:hidden}
    .fv-preloader-fill{position:absolute;inset:0;background:#FF6A1A;transform-origin:left center;transform:scaleX(0)}
    .fv-preloader-exit{position:fixed;inset:0;z-index:99999;background:#080808;transform:translateX(0);transition:transform 620ms cubic-bezier(.76,0,.24,1)}
    .fv-preloader-exit.is-leaving{transform:translateX(100%)}
    @media(max-width:767px){.fv-home-loader{padding:18px}.fv-preloader-center{gap:20px}.fv-preloader-bottom{flex-direction:column;align-items:flex-start;gap:10px}}
    @media(prefers-reduced-motion:reduce){.fv-preloader-mark span{animation:none;transform:none}.fv-preloader-exit{transition:none}}
  `;

  const style = document.createElement('style');
  style.id = 'fv-preloader-styles';
  style.textContent = CSS;
  document.head.appendChild(style);

  loader.innerHTML = `
    <div class="fv-preloader-top">
      <span>[ FOLLERTVISIONS® ]</span>
      <span>[ SANTIAGO / ALGARROBO ]</span>
    </div>
    <div class="fv-preloader-center">
      <h1 class="fv-preloader-mark"><span>FOLLERTVISIONS®</span></h1>
      <div class="fv-preloader-track"><div class="fv-preloader-fill"></div></div>
    </div>
    <div class="fv-preloader-bottom">
      <span class="fv-preloader-status" id="fv-preloader-status">[ CARGANDO REEL ]</span>
      <span class="fv-preloader-count" id="fv-preloader-count">00</span>
    </div>
  `;

  const fill = loader.querySelector('.fv-preloader-fill');
  const count = document.getElementById('fv-preloader-count');
  const status = document.getElementById('fv-preloader-status');
  const statuses = ['[ CARGANDO REEL ]', '[ PREPARANDO ARCHIVO ]', '[ SINCRONIZANDO TIPOGRAFÍA ]', '[ LISTO ]'];
  const start = performance.now();
  const maxDuration = 2200;
  let done = false;

  const finish = () => {
    if (done) return;
    done = true;
    if (fill) fill.style.transform = 'scaleX(1)';
    if (count) count.textContent = '100';
    if (status) status.textContent = statuses[statuses.length - 1];
    try {
      sessionStorage.setItem('fv_loader_home', '1');
    } catch {}
    const curtain = document.createElement('div');
    curtain.className = 'fv-preloader-exit';
    document.body.appendChild(curtain);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        curtain.classList.add('is-leaving');
        loader.style.opacity = '0';
        loader.style.transition = 'opacity 240ms ease';
      });
    });
    window.setTimeout(() => {
      loader.remove();
      curtain.remove();
      document.documentElement.classList.add('fv-loader-skip');
    }, 700);
  };

  const tick = () => {
    if (done) return;
    const elapsed = performance.now() - start;
    const ratio = Math.min(1, elapsed / maxDuration);
    const eased = 1 - Math.pow(1 - ratio, 3);
    const value = Math.round(eased * 100);
    if (fill) fill.style.transform = `scaleX(${eased.toFixed(4)})`;
    if (count) count.textContent = String(value).padStart(2, '0');
    const idx = Math.min(statuses.length - 1, Math.floor(ratio * statuses.length));
    if (status) status.textContent = statuses[idx];
    if (ratio >= 1) {
      finish();
      return;
    }
    requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);
  window.setTimeout(finish, maxDuration + 120);
})();
