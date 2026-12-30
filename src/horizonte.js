// @ts-check
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
const coast = document.querySelector('.coast');
if (coast) {
  const media = gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)', () => {
    const sunset = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: '.tide-scene',
        start: 'top 86%',
        end: 'center 4%',
        scrub: true,
        invalidateOnRefresh: true
      }
    });
    sunset.fromTo('.coast .sun', {y: -65}, {y: 232, duration: 1}, 0)
      .to('.coast .swell', {x: -48, y: -20, duration: 1}, 0)
      .to('.coast .shore', {x: 68, y: -60, duration: 1}, 0)
      .to('.coast .sun', {opacity: .25, duration: .36}, .64)
      .to('.tide-scene', {opacity: .25, duration: .28}, .72);
  });
}
