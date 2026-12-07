'use strict';

function renderFeatureSpotlight(projects, experience = []) {
  const projectFeatures = projects.map((project) => ({
    ...project,
    title: project.displayName || project.name,
    category: 'Project',
    description: project.summary || project.description,
    href: `#${project.id}`,
    linkLabel: 'Explore project',
  }));
  const experienceFeatures = [...experience]
    .sort((a, b) => (b.endDate || b.startDate || '').localeCompare(a.endDate || a.startDate || ''))
    .map((entry) => ({
    id: `experience-${entry.id}`,
    title: entry.title,
    category: 'Professional experience',
    description: entry.summary || `${entry.organization}. ${typeof entry.highlights[0] === 'string' ? entry.highlights[0] : entry.highlights[0]?.text || ''}`,
    period: entry.startDate && entry.endDate ? { start: entry.startDate, end: entry.endDate } : null,
    technologies: entry.technologies,
    metrics: entry.metrics,
    href: `experience.html#experience-${entry.id}`,
    linkLabel: 'View experience',
  }));
  const independentFeatures = [...document.querySelectorAll('.independent-list article')].map((article) => ({
    id: article.id,
    title: article.querySelector('h3').textContent,
    category: 'Independent work',
    description: article.querySelector('p').textContent,
    href: `#${article.id}`,
    linkLabel: 'Read more',
  }));
  // Lead with the newest role, alternating roles and projects in their existing order.
  const features = [];
  for (let index = 0; index < Math.max(experienceFeatures.length, projectFeatures.length); index += 1) {
    if (experienceFeatures[index]) features.push(experienceFeatures[index]);
    if (projectFeatures[index]) features.push(projectFeatures[index]);
  }
  features.push(...independentFeatures);
  const hero = document.getElementById('project-hero');
  if (!hero || !features.length) return;

  const track = hero.querySelector('.hero-track');
  const announcement = hero.querySelector('.hero-announcement');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let activeIndex = 0;
  let scrollFrame;

  const panels = features.map((feature, index) => {
    const title = feature.title;
    const trigger = el('button', {
      type: 'button', className: 'hero-trigger',
      id: `hero-trigger-${feature.id}`,
      'aria-label': `Show ${title}`,
      'aria-expanded': 'false',
      'aria-controls': `hero-content-${feature.id}`,
    }, [
      el('span', { className: 'hero-category', textContent: feature.category, 'aria-hidden': 'true' }),
      el('span', { className: 'hero-panel-label', textContent: title, 'aria-hidden': 'true' }),
    ]);
    const link = el('a', {
      className: 'hero-project-link', href: feature.href,
      'aria-label': `Explore ${title}`,
    }, [document.createTextNode(feature.linkLabel), el('span', { textContent: '\u2197', 'aria-hidden': 'true' })]);
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const card = document.getElementById(feature.href.slice(1));
      if (!card?.classList.contains('flip-card')) return;
      event.preventDefault();
      if (!card.classList.contains('is-flipped')) card.querySelector('.flip-open').click();
      else card.querySelector('.flip-close').focus({ preventScroll: true });
      card.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'center' });
    });
    const metric = feature.metrics?.[0];
    const content = el('div', {
      className: 'hero-panel-content', id: `hero-content-${feature.id}`,
      role: 'region', 'aria-labelledby': `hero-trigger-${feature.id}`, 'aria-hidden': 'true',
    }, [
      buildProjectImage(feature.image, 'hero-visual'),
      el('h3', { textContent: title }),
      feature.period ? el('p', { className: 'hero-period' }, [
        el('time', { datetime: feature.period.start, textContent: formatMonthYear(feature.period.start) }),
        document.createTextNode(' \u2013 '),
        el('time', { datetime: feature.period.end, textContent: formatMonthYear(feature.period.end) }),
      ]) : null,
      feature.technologies?.length ? el('div', { className: 'technologies technology-row', role: 'group', 'aria-label': 'Technologies used' }, feature.technologies.map(buildTechnologyIcon)) : null,
      el('p', { className: 'hero-description', textContent: feature.description }),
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
      'aria-label': `${index + 1} of ${features.length}: ${title}`,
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
    if (announce) announcement.textContent = `Feature ${activeIndex + 1} of ${panels.length}: ${features[activeIndex].title}`;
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
