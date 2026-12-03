import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const desktopMotion = '(min-width: 901px) and (prefers-reduced-motion: no-preference)';
const media = gsap.matchMedia();

const journey = document.querySelector('#journey');
const journeyScene = document.querySelector('[data-journey-scene]');
const journeySteps = [...document.querySelectorAll('.journey-step')];

function activateJourneyStep(index) {
  const activeIndex = Math.max(0, Math.min(index, journeySteps.length - 1));
  journeySteps.forEach((step, stepIndex) => {
    const active = stepIndex === activeIndex;
    step.classList.toggle('is-current', active);
    if (active) step.setAttribute('aria-current', 'step');
    else step.removeAttribute('aria-current');
  });
  if (journeyScene) journeyScene.dataset.stage = String(activeIndex + 1);
}

if (journey && journeyScene && journeySteps.length > 1) {
  media.add(desktopMotion, () => {
    gsap.set(journeySteps, { autoAlpha: 0, y: 74, scale: 0.94 });
    gsap.set(journeySteps[0], { autoAlpha: 1, y: 0, scale: 1 });
    activateJourneyStep(0);

    const timeline = gsap.timeline({
      scrollTrigger: {
        trigger: journey,
        start: 'top top',
        end: () => `+=${Math.round(window.innerHeight * 2.75)}`,
        pin: true,
        pinSpacing: true,
        scrub: 0.8,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => activateJourneyStep(Math.round(self.progress * (journeySteps.length - 1)))
      }
    });

    journeySteps.slice(1).forEach((step, index) => {
      const position = index * 0.9;
      timeline.to(journeySteps[index], {
        autoAlpha: 0.26,
        y: -38,
        scale: 0.94,
        duration: 0.72,
        ease: 'power2.inOut'
      }, position);
      timeline.fromTo(step, {
        autoAlpha: 0,
        y: 86,
        scale: 0.92
      }, {
        autoAlpha: 1,
        y: 0,
        scale: 1,
        duration: 0.84,
        ease: 'power3.out'
      }, position + 0.12);
    });

    return () => {
      journeySteps.forEach((step) => {
        gsap.set(step, { clearProps: 'opacity,visibility,transform' });
      });
      activateJourneyStep(0);
    };
  });
}

const showcase = document.querySelector('#showcase');
const viewport = document.querySelector('[data-showcase-viewport]');
const rail = document.querySelector('[data-showcase-rail]');

if (showcase && viewport && rail) {
  media.add(desktopMotion, () => {
    const getTravel = () => Math.max(0, rail.scrollWidth - viewport.clientWidth);
    gsap.to(rail, {
      x: () => -getTravel(),
      ease: 'none',
      scrollTrigger: {
        trigger: showcase,
        start: 'top top',
        end: () => `+=${Math.round(Math.max(window.innerHeight, getTravel() * 1.35 + window.innerHeight * 0.55))}`,
        pin: true,
        pinSpacing: true,
        scrub: 0.75,
        anticipatePin: 1,
        invalidateOnRefresh: true
      }
    });
  });

  showcase.querySelectorAll('.showcase-filter').forEach((button) => {
    button.addEventListener('click', () => requestAnimationFrame(() => ScrollTrigger.refresh()));
  });
}

window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
let refreshFrame = 0;
window.addEventListener('resize', () => {
  if (refreshFrame) window.cancelAnimationFrame(refreshFrame);
  refreshFrame = window.requestAnimationFrame(() => {
    refreshFrame = 0;
    ScrollTrigger.refresh();
  });
}, { passive: true });
