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
  const useScrollScene = window.matchMedia('(min-width: 901px) and (prefers-reduced-motion: no-preference)').matches;
  if (journeySteps.length && !useScrollScene && 'IntersectionObserver' in window) {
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

  if (reduceMotion.matches || !('IntersectionObserver' in window)) return;

  const revealTargets = document.querySelectorAll([
    '.hero-copy', '.hero-art', '.intro-grid > *', '.audiences-heading', '.audience-card',
    '.journey-heading', '.section-heading', '.service-card',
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

// Section headings rise out of a clip-path mask on scroll.
// The class is applied here, never in HTML, and no text node is touched,
// so the site's language switcher keeps working.
(() => {
  if (!document.body) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Wrapped in :is() so the list only ever scopes the body, never matches it.
  const innerPages = ':is(.service-detail-page, .projects-page, .insights-page, .not-found-page)';
  const scope = document.body.classList.contains('home-page')
    ? '.home-page ' + [
      ':is(.intro-main, .audiences-heading, .journey-heading, .section-heading,',
      '.showcase-heading, .case-heading, .knowledge-heading, .trust-heading,',
      '.assistant-intro, .faq-intro, .followup-heading, .quote-copy,',
      '.privacy-heading, .process) h2'
    ].join(' ')
    :
    document.body.matches(innerPages) ? `${innerPages} h2` : '';

  if (!scope) return;

  const headings = [...document.querySelectorAll(scope)];

  if (!headings.length) return;

  headings.forEach((heading) => heading.classList.add('pc-mask'));

  // Position checks instead of IntersectionObserver: Chrome counts an
  // element's own clip-path as clipped, so an observer would never fire.
  let frame = 0;

  function reveal() {
    const limit = (window.innerHeight || 0) * 0.88;
    let pending = false;
    headings.forEach((heading) => {
      if (heading.classList.contains('pc-in')) return;
      // Also reveal anything already scrolled past, so an anchor jump or a
      // restored scroll position can never leave a heading hidden.
      if (heading.getBoundingClientRect().top < limit) heading.classList.add('pc-in');
      else pending = true;
    });
    // Nothing left to watch: drop the listeners instead of scrolling for nothing.
    if (!pending) stopWatching();
  }

  function schedule() {
    if (frame) return;
    frame = window.requestAnimationFrame(() => {
      frame = 0;
      reveal();
    });
  }

  function stopWatching() {
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  reveal();
})();
