import gsap from 'gsap';
import * as THREE from 'three';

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
    .fv-preloader-canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
    .fv-preloader-ui{position:relative;z-index:2;display:flex;flex-direction:column;justify-content:space-between;height:100%}
    .fv-preloader-top,.fv-preloader-bottom{display:flex;justify-content:space-between;gap:16px;font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:rgba(242,242,238,.68)}
    .fv-preloader-center{flex:1;display:flex;flex-direction:column;justify-content:center;gap:32px;max-width:1400px;width:100%;margin:0 auto}
    .fv-preloader-mark{margin:0;font-family:var(--font-display,Switzer,Inter,sans-serif);font-weight:800;font-size:clamp(2.8rem,10vw,9rem);line-height:.86;letter-spacing:-.05em;text-transform:uppercase;color:#F2F2EE;overflow:hidden}
    .fv-preloader-mark span{display:inline-block;transform:translateY(115%)}
    .fv-preloader-status{font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:rgba(242,242,238,.62)}
    .fv-preloader-count{font-family:var(--font-display,Switzer,Inter,sans-serif);font-weight:700;font-size:clamp(2rem,6vw,4.5rem);line-height:1;letter-spacing:-.04em;color:#F2F2EE}
    .fv-preloader-track{position:relative;height:1px;background:rgba(242,242,238,.18);overflow:hidden}
    .fv-preloader-fill{position:absolute;inset:0;background:#FF6A1A;transform-origin:left center;transform:scaleX(0)}
    .fv-preloader-exit{position:fixed;inset:-10%;z-index:99999;background:#080808;transform:translate3d(0,0,0);transition:transform 760ms cubic-bezier(.76,0,.24,1)}
    .fv-preloader-exit.is-leaving{transform:translate3d(12%,-8%,0) rotate(-2deg)}
    @media(max-width:767px){.fv-home-loader{padding:18px}.fv-preloader-center{gap:22px}.fv-preloader-bottom{flex-direction:column;align-items:flex-start;gap:10px}}
    @media(prefers-reduced-motion:reduce){.fv-preloader-mark span{transform:none}.fv-preloader-exit{transition:none}}
  `;

  const style = document.createElement('style');
  style.id = 'fv-preloader-styles';
  style.textContent = CSS;
  document.head.appendChild(style);

  loader.innerHTML = `
    <canvas class="fv-preloader-canvas" aria-hidden="true"></canvas>
    <div class="fv-preloader-ui">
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
    </div>
  `;

  const canvas = loader.querySelector('.fv-preloader-canvas');
  const fill = loader.querySelector('.fv-preloader-fill');
  const mark = loader.querySelector('.fv-preloader-mark span');
  const count = document.getElementById('fv-preloader-count');
  const status = document.getElementById('fv-preloader-status');
  const statuses = ['[ CARGANDO REEL ]', '[ PREPARANDO ARCHIVO ]', '[ SINCRONIZANDO TIPOGRAFÍA ]', '[ LISTO ]'];

  let renderer;
  let scene;
  let camera;
  let material;
  let raf = 0;
  let disposed = false;

  const initWebGL = () => {
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      scene = new THREE.Scene();
      camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      material = new THREE.ShaderMaterial({
        transparent: true,
        uniforms: { uTime: { value: 0 }, uProgress: { value: 0 }, uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }`,
        fragmentShader: `
          precision highp float;
          varying vec2 vUv;
          uniform float uTime;
          uniform float uProgress;
          uniform vec2 uResolution;
          float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
          float noise(vec2 p){ vec2 i=floor(p); vec2 f=fract(p); vec2 u=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y); }
          void main(){
            vec2 uv=vUv;
            float grain=noise(uv*vec2(720.,720.)+uTime*8.)*.08;
            float field=noise(uv*3.5+vec2(uTime*.08,uTime*.05));
            float particles=smoothstep(.72,.99,noise(uv*18.+vec2(uTime*.35,uTime*.22)))*.16;
            float vignette=smoothstep(1.05,.35,length(uv-.5));
            vec3 base=vec3(.031,.031,.031);
            vec3 accent=vec3(1.,.415,.102);
            float sweep=smoothstep(uProgress-.08,uProgress+.02,uv.x);
            vec3 color=base+vec3(field*.015)+vec3(grain);
            color+=accent*particles*vignette;
            color=mix(color,accent*.14,1.-sweep);
            gl_FragColor=vec4(color,1.);
          }
        `,
      });
      scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
      return true;
    } catch {
      return false;
    }
  };

  const hasWebGL = initWebGL();
  if (!hasWebGL) canvas.style.display = 'none';

  const render = (time) => {
    if (disposed || !material) return;
    material.uniforms.uTime.value = time * 0.001;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(render);
  };
  if (hasWebGL) raf = requestAnimationFrame(render);

  const resize = () => {
    if (!renderer) return;
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    if (material) material.uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
  };
  window.addEventListener('resize', resize);

  const state = { progress: 0, count: 0 };
  const timeline = gsap.timeline();
  timeline.to(mark, { y: 0, duration: 1.05, ease: 'expo.out' }, 0.15);
  timeline.to(state, {
    progress: 1,
    duration: 2.2,
    ease: 'power2.out',
    onUpdate: () => {
      const value = Math.round(state.progress * 100);
      if (fill) fill.style.transform = `scaleX(${state.progress.toFixed(4)})`;
      if (count) count.textContent = String(value).padStart(2, '0');
      if (material) material.uniforms.uProgress.value = state.progress;
      const idx = Math.min(statuses.length - 1, Math.floor(state.progress * statuses.length));
      if (status) status.textContent = statuses[idx];
    },
  }, 0.35);

  const finish = () => {
    if (disposed) return;
    disposed = true;
    try {
      sessionStorage.setItem('fv_loader_home', '1');
    } catch {}
    const curtain = document.createElement('div');
    curtain.className = 'fv-preloader-exit';
    document.body.appendChild(curtain);
    gsap.to(curtain, { xPercent: 115, yPercent: -8, rotation: -2, duration: 0.76, ease: 'power4.inOut', onComplete: () => { curtain.remove(); } });
    gsap.to(loader, { opacity: 0, duration: 0.24, delay: 0.1, onComplete: () => loader.remove() });
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    document.documentElement.classList.add('fv-loader-skip');
  };

  timeline.eventCallback('onComplete', finish);
  window.setTimeout(finish, 2600);
})();
