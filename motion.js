(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let progressFrame = 0;
  const updatePageProgress = () => {
    progressFrame = 0;
    const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollableHeight > 0 ? Math.min(100, Math.max(0, window.scrollY / scrollableHeight * 100)) : 0;
    document.documentElement.style.setProperty('--page-progress', `${progress}%`);
  };
  const schedulePageProgress = () => {
    if (!progressFrame) progressFrame = window.requestAnimationFrame(updatePageProgress);
  };
  window.addEventListener('scroll', schedulePageProgress, { passive: true });
  window.addEventListener('resize', schedulePageProgress, { passive: true });
  updatePageProgress();

  const journeySteps = [...document.querySelectorAll('.journey-step')];
  if (journeySteps.length && 'IntersectionObserver' in window) {
    const journeyObserver = new IntersectionObserver((entries) => {
      const visibleSteps = entries.filter((entry) => entry.isIntersecting);
      if (!visibleSteps.length) return;
      const currentStep = visibleSteps.sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0].target;
      const journeyScene = document.querySelector('[data-journey-scene]');
      if (journeyScene) journeyScene.dataset.stage = currentStep.dataset.stage;
      journeySteps.forEach((step) => {
        const active = step === currentStep;
        step.classList.toggle('is-current', active);
        if (active) step.setAttribute('aria-current', 'step');
        else step.removeAttribute('aria-current');
      });
    }, { threshold: [0.2, 0.45, 0.7], rootMargin: '-30% 0px -38% 0px' });
    journeySteps.forEach((step) => journeyObserver.observe(step));
  }

  const cargoScene = document.querySelector('[data-cargo-scene]');
  const heroSection = cargoScene?.closest('.hero');

  if (cargoScene && heroSection && !reduceMotion.matches) {
    let frame = 0;
    const updateCargoScene = () => {
      frame = 0;
      const progress = Math.min(1, Math.max(0, -heroSection.getBoundingClientRect().top / (heroSection.offsetHeight * .72)));
      const yaw = -11 + progress * 18;
      const pitch = 5 - progress * 8;
      const lift = progress * -22;
      cargoScene.style.transform = `perspective(1100px) translate3d(0, ${lift}px, 0) rotateX(${pitch}deg) rotateY(${yaw}deg)`;
    };
    const requestCargoUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(updateCargoScene);
    };
    window.addEventListener('scroll', requestCargoUpdate, { passive: true });
    window.addEventListener('resize', requestCargoUpdate, { passive: true });
    updateCargoScene();
  }

  if (reduceMotion.matches || !('IntersectionObserver' in window)) return;

  const revealTargets = document.querySelectorAll([
    '.hero-copy', '.hero-art', '.intro-grid > *', '.audiences-heading', '.audience-card',
    '.journey-heading', '.journey-step', '.section-heading', '.service-card',
    '.showcase-heading', '.showcase-card', '.case-heading', '.case-card',
    '.knowledge-heading', '.knowledge-card', '.trust-heading', '.trust-card',
    '.process-copy', '.steps .step', '.assistant-intro', '.assistant-card',
    '.faq-intro', '.faq-list details', '.followup-heading', '.followup-steps article',
    '.quote-copy', '.quote-form', '.privacy-heading', '.privacy-content > article',
    '.projects-hero .container > *', '.projects-heading', '.project-entry',
    '.record-examples > *', '.projects-cta', '.insights-hero .container > *',
    '.insight-article', '.insights-bottom', '.service-detail-hero > *',
    '.service-detail-content > *', '.service-detail-note', '.not-found-copy > *'
  ].join(','));

  if (!revealTargets.length) return;

  document.documentElement.classList.add('motion-enabled');
  revealTargets.forEach((element) => {
    const siblings = element.parentElement ? [...element.parentElement.children] : [];
    const position = siblings.indexOf(element);
    element.classList.add(`motion-delay-${Math.min(Math.max(position, 0), 4)}`);
    element.classList.add('motion-reveal');
  });

  const observer = new IntersectionObserver((entries, activeObserver) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      activeObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });

  revealTargets.forEach((element) => observer.observe(element));
})();
