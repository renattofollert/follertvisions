// @ts-check
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(ScrollTrigger);

const scene = document.getElementById('litoral');
const story = document.getElementById('contenido');

if (scene && story) {
  const sky = scene.querySelector('.bruma');
  const sun = scene.querySelector('.astro');
  const birds = scene.querySelector('#layer-bg');
  const water = scene.querySelector('.agua');
  const reflection = scene.querySelector('.estela');
  const middle = scene.querySelector('#layer-mid');
  const waves = scene.querySelector('.ondas');
  const point = scene.querySelector('.punta');
  const rocks = scene.querySelector('#layer-fg');
  const rockArt = scene.querySelector('.roquerio');

  if (sky && sun && birds && water && reflection && middle && waves && point && rocks && rockArt) {
    const media = gsap.matchMedia();

    media.add('(prefers-reduced-motion: no-preference)', () => {
      const w = () => scene.clientWidth;
      const h = () => Math.max(1, scene.clientHeight);
      const altitude = () => w() <= 720 ? .15 : .225;
      // Native touch scroll stays intact; smooth wheel scroll shares GSAP's clock.
      const lenis = new Lenis({
        autoRaf: false,
        smoothWheel: true,
        syncTouch: false,
        lerp: .12,
        anchors: { offset: 0 },
        prevent: node => !!node.closest('[aria-modal="true"], [data-lenis-prevent], .fv-mobile-overlay, video, iframe'),
      });
      const update = () => ScrollTrigger.update();
      const tick = (/** @type {number} */ time) => lenis.raf(time * 1000);
      lenis.on('scroll', update);
      gsap.ticker.add(tick);

      // One reversible, scroll-scrubbed take. The sticky backdrop consumes no
      // additional scroll distance; real sections are the narrative track.
      gsap.set([sun, reflection], { xPercent: -50 });
      gsap.set(sun, { yPercent: -50 });
      const timeline = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          id: 'litoral-home',
          trigger: story,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          invalidateOnRefresh: true,
        },
      });

      timeline
        // First light: reveal the sky while retaining the photographic hero.
        .fromTo(sky, { opacity: 0 }, { opacity: 1, duration: .2, ease: 'sine.inOut' }, 0)
        .fromTo(sun, { x: () => w() * .77, y: () => h() * altitude(), opacity: .87 }, {
          x: () => w() * .22, y: () => h() * ((altitude() + .77) / 2), opacity: .30,
          duration: .52, ease: 'sine.inOut',
        }, 0)
        .to(sun, { x: () => w() * .58, y: () => h() * .81, duration: .48, ease: 'sine.inOut' }, .52)
        .to(sun, { opacity: 1, duration: .2, ease: 'sine.inOut' }, .8)
        .fromTo(reflection, { x: () => w() * .77 }, { x: () => w() * .22, duration: .52, ease: 'sine.inOut' }, 0)
        .to(reflection, { x: () => w() * .58, duration: .48, ease: 'sine.inOut' }, .52)
        // Different depths travel at different rates; preserve edge overscan.
        .fromTo(birds, { x: () => w() * .18, y: () => -h() * .07 }, {
          x: () => -w() * .18, y: () => h() * .07, duration: 1,
        }, 0)
        .fromTo(middle, { x: () => -w() * .03 }, { x: () => w() * .03, duration: 1 }, 0)
        .fromTo(point, { opacity: .12 }, { opacity: .19, duration: .8 }, 0)
        .fromTo(rocks, { x: () => w() * .05 }, { x: () => -w() * .05, duration: 1 }, 0)
        .fromTo(rockArt, { opacity: .18 }, { opacity: .23, duration: .8 }, 0)
        .fromTo(water, { opacity: .15 }, { opacity: .22, duration: .8 }, 0)
        .fromTo(waves, { opacity: .075 }, { opacity: .11, duration: .8 }, 0)
        // The final horizon becomes visible below the dark contact controls.
        .to([point, rockArt, water], { opacity: 1, duration: .2, ease: 'sine.inOut' }, .8)
        .to(waves, { opacity: .5, duration: .2, ease: 'sine.inOut' }, .8);

      let pending = 0;
      const refresh = () => {
        cancelAnimationFrame(pending);
        pending = requestAnimationFrame(() => {
          lenis.resize();
          ScrollTrigger.refresh();
        });
      };
      // The index/reel toggle and lazy-loaded media can change story height.
      let previousHeight = story.offsetHeight;
      const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
        if (story.offsetHeight === previousHeight) return;
        previousHeight = story.offsetHeight;
        refresh();
      });
      observer?.observe(story);
      window.addEventListener('pageshow', refresh);

      return () => {
        observer?.disconnect();
        cancelAnimationFrame(pending);
        window.removeEventListener('pageshow', refresh);
        gsap.ticker.remove(tick);
        lenis.off('scroll', update);
        lenis.destroy();
        // matchMedia reverts the timeline and all transforms automatically.
      };
    });
  }
}
