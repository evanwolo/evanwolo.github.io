'use strict';

function initMotion() {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const sections = [
    document.querySelector('.spotlight-row'),
    ...document.querySelectorAll('main > section:not([hidden])'),
    document.querySelector('.career-columns'),
    document.querySelector('.site-footer'),
  ].filter(Boolean);

  root.classList.add('motion-ready');
  document.querySelectorAll('.site-header > *').forEach((element, index) => {
    element.classList.add('page-load-item');
    element.style.setProperty('--motion-delay', `${index * 110}ms`);
  });
  document.querySelectorAll('.flag-list > li').forEach((element, index) => {
    element.classList.add('page-load-item');
    element.style.setProperty('--motion-delay', `${280 + index * 180}ms`);
  });
  document.querySelectorAll('.social-links').forEach((element) => {
    element.classList.add('page-load-item');
    element.style.setProperty('--motion-delay', '400ms');
  });

  sections.forEach((section) => {
    section.classList.add('motion-section');
    const children = section.querySelectorAll(
      ':scope > .index-heading, :scope > .projects-list > *, :scope > .independent-list > *, '
      + ':scope > .career-columns > section, :scope > section > .index-heading, '
      + ':scope > section > .experience-list > *, :scope > section > .education-list > *, '
      + ':scope > .live-feed, :scope > .project-hero',
    );
    [...children].slice(0, 8).forEach((element, index) => {
      element.classList.add('motion-item');
      element.style.setProperty('--motion-delay', `${Math.min(index, 5) * 100}ms`);
    });
  });

  if (reduceMotion.matches || !('IntersectionObserver' in window)) {
    sections.forEach((section) => section.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      currentObserver.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

  sections.forEach((section) => observer.observe(section));
}

initMotion();
