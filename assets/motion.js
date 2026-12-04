'use strict';

(() => {
  // Animate each visual group once, without animating both a group and its children.
  const targets = [
    '.site-header', '.subpage-header', '.portfolio-header',
    '.directory > .root', '.tree > li',
    'main > section > .index-heading',
    '.career-columns > section > .index-heading',
    '.projects-list > *', '.experience-list > *', '.education-list > *',
    '.independent-list > *', '.gallery-grid > *', '.news-feed > *',
    '.about-profile', '.live-feed', '.github-heatmap', '.github-heatmap-source',
    '.project-hero', '.site-footer',
  ].join(', ');
  const seen = new WeakSet();

  function revealNewContent() {
    let index = 0;
    document.querySelectorAll(targets).forEach((element) => {
      if (seen.has(element) || element.closest('[hidden]')) return;
      seen.add(element);
      element.style.setProperty('--motion-delay', `${Math.min(index++, 3) * 60}ms`);
      element.classList.add('page-load-item');
    });
  }

  revealNewContent();
  // Cards, photos, and initially hidden sections arrive after the deferred scripts run.
  const observer = new MutationObserver(revealNewContent);
  observer.observe(document.querySelector('main'), {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['hidden'],
  });
})();
