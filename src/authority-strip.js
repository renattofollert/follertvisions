const STYLE = `
.fv-authority-strip{z-index:18;background:#0D0D0D;color:#F2F2EE;padding:96px 0 88px;border-top:1px solid rgba(242,242,238,.15);overflow:hidden}
@media(min-width:768px){.fv-authority-strip{display:flex;flex-direction:column;justify-content:center}}
.fv-authority-inner{width:100%;max-width:1400px;margin:0 auto;padding:0 20px}
@media(min-width:768px){.fv-authority-inner{padding:0 40px}}
.fv-authority-grid{display:grid;grid-template-columns:1fr;gap:28px}
@media(min-width:900px){.fv-authority-grid{grid-template-columns:1.1fr 1fr;gap:48px;align-items:start}}
.fv-authority-kicker{font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:rgba(242,242,238,.6);margin:0 0 14px}
.fv-authority-title{margin:0;font-family:var(--font-display,Switzer,Inter,sans-serif);font-weight:600;font-size:clamp(1.5rem,3.2vw,2.8rem);line-height:1.04;letter-spacing:-.03em;overflow-wrap:break-word}
.fv-authority-copy{margin:18px 0 0;max-width:52ch;color:rgba(242,242,238,.72);font-size:.95rem;line-height:1.55}
.fv-authority-cta{display:inline-flex;align-items:center;gap:8px;min-height:44px;margin-top:22px;padding:12px 22px;border:1px solid #FF6A1A;border-radius:9999px;color:#FF6A1A;font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px;letter-spacing:.14em;text-transform:uppercase;text-decoration:none;transition:background-color .25s ease,color .25s ease}
.fv-authority-cta:hover,.fv-authority-cta:focus-visible{background:#FF6A1A;color:#080808}
.fv-authority-list{display:grid;gap:0;border-top:1px solid rgba(242,242,238,.14)}
.fv-authority-row{display:flex;align-items:baseline;justify-content:space-between;gap:18px;padding:16px 0;border-bottom:1px solid rgba(242,242,238,.14)}
.fv-authority-label{font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:rgba(242,242,238,.55);min-width:104px;flex-shrink:0}
.fv-authority-value{font-size:.95rem;line-height:1.4;color:#F2F2EE;text-align:right;min-width:0}
html.theme-day .fv-authority-strip{background:#EAE8E2;color:#080808;border-top:1px solid rgba(8,8,8,.15)}
html.theme-day .fv-authority-kicker{color:rgba(8,8,8,.62)}
html.theme-day .fv-authority-copy{color:rgba(8,8,8,.74)}
html.theme-day .fv-authority-cta{border-color:#D94E14;color:#D94E14}
html.theme-day .fv-authority-cta:hover,html.theme-day .fv-authority-cta:focus-visible{background:#D94E14;color:#F2F2EE}
html.theme-day .fv-authority-list,html.theme-day .fv-authority-row{border-color:rgba(8,8,8,.15)}
html.theme-day .fv-authority-label{color:rgba(8,8,8,.6)}
html.theme-day .fv-authority-value{color:#080808}
@media(max-width:767px){.fv-authority-strip{padding:52px 0}.fv-authority-value{text-align:left}}
@media(max-width:640px){.fv-authority-row{flex-direction:column;align-items:flex-start;gap:6px;padding:14px 0}}
`;

(function() {
  const target = document.querySelector('.fv-selected-work');
  if (!target) return;

  const section = document.createElement('section');
  section.className = 'fv-authority-strip fv-curtain-sheet section-border-sweep';
  section.setAttribute('data-header-theme', 'dark');
  section.setAttribute('data-header-theme-day', 'light');
  section.setAttribute('aria-label', 'Capacidades y colaboraciones');

  section.innerHTML = `
    <div class="fv-authority-inner">
      <div class="fv-authority-grid">
        <div>
          <p class="fv-authority-kicker">[ Dirección · Estrategia · Producción ]</p>
          <h2 class="fv-authority-title">Piezas que comunican,<br />campañas que se recuerdan.</h2>
          <p class="fv-authority-copy">FOLLERTVISIONS® desarrolla dirección audiovisual, concepto publicitario, dirección de arte y archivo fotográfico para marcas, proyectos culturales y clientes que buscan una imagen con intención.</p>
          <a class="fv-authority-cta" href="/#contacto">Hablemos <span aria-hidden="true">↗</span></a>
        </div>
        <div class="fv-authority-list">
          <div class="fv-authority-row"><span class="fv-authority-label">Clientes</span><span class="fv-authority-value">Zona Boulder · Escudo · CCU / Kem · Brotherhood Fight Center</span></div>
          <div class="fv-authority-row"><span class="fv-authority-label">Capacidades</span><span class="fv-authority-value">Dirección audiovisual · Dirección de arte · Campañas · Fotografía editorial · IA & video</span></div>
          <div class="fv-authority-row"><span class="fv-authority-label">Formatos</span><span class="fv-authority-value">Reels · Spots · Documental · Campañas · Archivo fotográfico</span></div>
          <div class="fv-authority-row"><span class="fv-authority-label">Ubicación</span><span class="fv-authority-value">Santiago / Litoral Central, Chile</span></div>
        </div>
      </div>
    </div>
  `;

  target.after(section);

  const style = document.createElement('style');
  style.textContent = STYLE;
  document.head.appendChild(style);
})();
