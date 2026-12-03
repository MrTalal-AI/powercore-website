// Motion layer for the comparison page. Same principles as the reference:
// headings uncovered by a clip-path mask, sections that rise in sequence,
// a scroll-progress rule, one sticky panel and a light parallax.
// Nothing is touched when scripts or motion are unavailable.
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches) return;

  const root = document.documentElement;
  root.classList.add('cmp-motion');

  /* ---------- scroll progress ---------- */
  const bar = document.querySelector('[data-progress]');
  let frame = 0;
  const paint = () => {
    frame = 0;
    const scrollable = root.scrollHeight - window.innerHeight;
    const p = scrollable > 0 ? Math.min(100, Math.max(0, window.scrollY / scrollable * 100)) : 0;
    if (bar) bar.style.width = `${p}%`;
    parallax(p);
  };
  const schedule = () => {
    if (!frame) frame = window.requestAnimationFrame(paint);
  };

  /* ---------- light parallax on the two big blocks ---------- */
  // Only elements that are never part of a rise transition, so the parallax
  // transform never competes with the reveal transform.
  const parallaxTargets = [
    { el: document.querySelector('.hero-route svg'), factor: -0.05 },
    { el: document.querySelector('.quote-band blockquote'), factor: 0.05 }
  ].filter((item) => item.el);

  function parallax() {
    const y = window.scrollY;
    parallaxTargets.forEach(({ el, factor }) => {
      el.style.transform = `translate3d(0, ${(y * factor).toFixed(1)}px, 0)`;
    });
  }

  /* ---------- headings uncovered by a mask ---------- */
  const headings = [...document.querySelectorAll('main h1, main h2')];
  headings.forEach((heading) => heading.classList.add('cmp-mask'));

  // Position checks rather than IntersectionObserver: Chrome counts an
  // element's own clip-path as clipped, so the observer never fires.
  function revealHeadings() {
    const limit = window.innerHeight * 0.9;
    headings.forEach((heading) => {
      if (!heading.classList.contains('in') && heading.getBoundingClientRect().top < limit) {
        heading.classList.add('in');
      }
    });
  }

  /* ---------- sequenced reveals ---------- */
  const groups = [
    '.hero-lead', '.hero-actions', '.hero-facts', '.hero-route',
    '.statement .wrap > *', '.section-head', '.service-list li',
    '.steps li', '.track-panel', '.pillar-grid article',
    '.quote-band .placeholder-tag', '.quote-band .quote-meta',
    '.reading-grid article', '.reading > .wrap > .text-link',
    '.faq-list details', '.cta .wrap > *'
  ];

  const targets = [];
  groups.forEach((selector) => {
    [...document.querySelectorAll(selector)].forEach((el, index) => {
      el.style.setProperty('--d', `${Math.min(index * 70, 280)}ms`);
      el.classList.add('cmp-rise');
      targets.push(el);
    });
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries, self) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        self.unobserve(entry.target);
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });
    targets.forEach((el) => observer.observe(el));
  } else {
    targets.forEach((el) => el.classList.add('in'));
  }

  /* ---------- wire up ---------- */
  window.addEventListener('scroll', () => { schedule(); revealHeadings(); }, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });

  // Anything already on screen (or scrolled past) is shown before first paint
  // of the next frame, so an anchor jump can never leave a heading hidden.
  revealHeadings();
  document.querySelectorAll('.hero-lead, .hero-actions, .hero-facts, .hero-route')
    .forEach((el) => el.classList.add('in'));
  schedule();
})();
