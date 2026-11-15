'use strict';

function renderProjectHero(projects) {
  const hero = document.getElementById('project-hero');
  if (!hero || !projects.length) return;

  const track = hero.querySelector('.hero-track');
  const position = hero.querySelector('.hero-position');
  const announcement = hero.querySelector('.hero-announcement');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let activeIndex = 0;
  let scrollFrame;

  const panels = projects.map((project, index) => {
    const title = project.displayName || project.name;
    const trigger = el('button', {
      type: 'button', className: 'hero-trigger',
      id: `hero-trigger-${project.id}`,
      'aria-label': `Show ${title}`,
      'aria-expanded': 'false',
      'aria-controls': `hero-content-${project.id}`,
    }, [
      el('span', { className: 'hero-number', textContent: String(index + 1).padStart(2, '0'), 'aria-hidden': 'true' }),
      el('span', { className: 'hero-category', textContent: project.tags?.[0] || 'Selected project', 'aria-hidden': 'true' }),
      el('span', { className: 'hero-panel-label', textContent: title, 'aria-hidden': 'true' }),
    ]);
    const link = el('a', {
      className: 'hero-project-link', href: `#${project.id}`,
      'aria-label': `Explore ${title}`,
    }, [document.createTextNode('Explore project'), el('span', { textContent: '\u2197', 'aria-hidden': 'true' })]);
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const card = document.getElementById(project.id);
      if (!card) return;
      event.preventDefault();
      if (!card.classList.contains('is-flipped')) card.querySelector('.flip-open').click();
      else card.querySelector('.flip-close').focus({ preventScroll: true });
      card.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'center' });
    });
    const metric = project.metrics?.[0];
    const content = el('div', {
      className: 'hero-panel-content', id: `hero-content-${project.id}`,
      role: 'region', 'aria-labelledby': `hero-trigger-${project.id}`, 'aria-hidden': 'true',
    }, [
      el('h3', { textContent: title }),
      el('p', { className: 'hero-description', textContent: project.summary || project.description }),
      el('div', { className: 'hero-bottom' }, [
        link,
        metric ? el('dl', { className: 'hero-fact' }, [
          el('dt', { textContent: metric.label }), el('dd', { textContent: metric.value }),
        ]) : null,
      ]),
    ]);
    content.inert = true;
    const panel = el('article', {
      className: 'hero-panel', 'aria-roledescription': 'slide',
      'aria-label': `${index + 1} of ${projects.length}: ${title}`,
    }, [trigger, content]);
    trigger.addEventListener('click', () => select(index));
    trigger.addEventListener('keydown', (event) => {
      const destinations = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: panels.length - 1 };
      if (!(event.key in destinations)) return;
      event.preventDefault();
      select(destinations[event.key], true);
    });
    panel.addEventListener('transitionend', (event) => {
      if (event.target === panel && event.propertyName === 'flex-basis' && index === activeIndex) centerActivePanel();
    });
    return panel;
  });

  function centerActivePanel() {
    cancelAnimationFrame(scrollFrame);
    scrollFrame = requestAnimationFrame(() => {
      const panel = panels[activeIndex];
      // Move only the horizontal rail, preserving the page's vertical position.
      const panelLeft = panel.getBoundingClientRect().left - track.getBoundingClientRect().left + track.scrollLeft;
      track.scrollTo({
        left: panelLeft - (track.clientWidth - panel.clientWidth) / 2,
        behavior: reducedMotion.matches ? 'instant' : 'smooth',
      });
    });
  }

  function select(index, moveFocus = false, announce = true) {
    activeIndex = (index + panels.length) % panels.length;
    panels.forEach((panel, i) => {
      const active = i === activeIndex;
      const trigger = panel.querySelector('.hero-trigger');
      const content = panel.querySelector('.hero-panel-content');
      if (!active && content.contains(document.activeElement)) {
        panels[activeIndex].querySelector('.hero-trigger').focus({ preventScroll: true });
      }
      panel.classList.toggle('is-active', active);
      trigger.setAttribute('aria-expanded', String(active));
      content.inert = !active;
      content.setAttribute('aria-hidden', String(!active));
    });
    position.textContent = `${String(activeIndex + 1).padStart(2, '0')} / ${String(panels.length).padStart(2, '0')}`;
    if (announce) announcement.textContent = `Project ${activeIndex + 1} of ${panels.length}: ${projects[activeIndex].displayName || projects[activeIndex].name}`;
    if (moveFocus) panels[activeIndex].querySelector('.hero-trigger').focus({ preventScroll: true });
    centerActivePanel();
  }

  track.style.setProperty('--hero-siblings', String(Math.max(0, panels.length - 1)));
  track.replaceChildren(...panels);
  hero.querySelector('.hero-previous').addEventListener('click', () => select(activeIndex - 1));
  hero.querySelector('.hero-next').addEventListener('click', () => select(activeIndex + 1));
  hero.querySelectorAll('.hero-controls button').forEach((button) => { button.disabled = panels.length < 2; });
  hero.hidden = false;
  select(0, false, false);
  let previousWidth = track.clientWidth;
  new ResizeObserver(([entry]) => {
    if (entry.contentRect.width === previousWidth) return;
    previousWidth = entry.contentRect.width;
    centerActivePanel();
  }).observe(track);
}
