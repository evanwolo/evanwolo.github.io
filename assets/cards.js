const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const TECHNOLOGY_URLS = {
  'Apache Airflow': 'https://airflow.apache.org/',
  Python: 'https://www.python.org/',
  'MySQL 8.0': 'https://www.mysql.com/',
  MySQL: 'https://www.mysql.com/',
  'Node.js': 'https://nodejs.org/',
  Express: 'https://expressjs.com/',
  Vite: 'https://vite.dev/',
  Java: 'https://dev.java/',
  'Spring Boot': 'https://spring.io/projects/spring-boot',
  WebAssembly: 'https://webassembly.org/',
  'scikit-learn': 'https://scikit-learn.org/',
  pandas: 'https://pandas.pydata.org/',
  NumPy: 'https://numpy.org/',
  JavaScript: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript',
  'GitHub Actions': 'https://github.com/features/actions',
  Linux: 'https://www.kernel.org/',
  'Red Hat Enterprise Linux (RHEL)': 'https://www.redhat.com/en/technologies/linux-platforms/enterprise-linux',
  Ubuntu: 'https://ubuntu.com/',
  'Azure OpenAI': 'https://learn.microsoft.com/en-us/azure/ai-services/openai/',
  'Azure AI Search': 'https://learn.microsoft.com/en-us/azure/search/',
  FastAPI: 'https://fastapi.tiangolo.com/',
  React: 'https://react.dev/',
  Ansible: 'https://www.ansible.com/',
  Zabbix: 'https://www.zabbix.com/',
  'NVIDIA CUDA': 'https://developer.nvidia.com/cuda-toolkit',
  PyTorch: 'https://pytorch.org/',
};
const GITHUB_PATH = 'M12 .7A11.5 11.5 0 0 0 8.36 23.1c.58.1.79-.25.79-.56v-2.23c-3.22.7-3.9-1.37-3.9-1.37-.52-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.71.08-.71 1.17.08 1.78 1.2 1.78 1.2 1.04 1.78 2.72 1.27 3.38.97.1-.75.4-1.27.74-1.56-2.57-.3-5.27-1.29-5.27-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.75 0c2.19-1.49 3.16-1.18 3.16-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.71 5.39-5.29 5.68.42.36.79 1.06.79 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .7Z';

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value == null) continue;
    if (key === 'className') node.className = value;
    else if (key === 'textContent') node.textContent = value;
    else node.setAttribute(key, value);
  }
  for (const child of children) {
    if (child != null) node.append(child);
  }
  return node;
}

function createGithubIcon() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', GITHUB_PATH);
  svg.append(path);
  return svg;
}

function buildTechnologyIcon(tech) {
  const icon = tech.icon ? el('img', {
    width: '20',
    height: '20',
    src: tech.icon,
    alt: tech.name,
  }) : el('span', { className: 'technology-name', textContent: tech.name });
  const href = TECHNOLOGY_URLS[tech.name];
  if (!href) return icon;
  const link = el('a', {
    href,
    target: '_blank',
    rel: 'noopener noreferrer',
    title: tech.name,
    'aria-label': `${tech.name} official website (opens in a new tab)`,
  }, [icon]);
  link.addEventListener('click', (event) => event.stopPropagation());
  return link;
}

function renderTags(tags = []) {
  return el(
    'div',
    { className: 'project-tags' },
    tags.map((tag) => el('span', { className: 'project-tag', textContent: tag }))
  );
}

function formatDate(isoDate) {
  const [year, month, day] = isoDate.split('-');
  return `${day} ${MONTHS[Number(month) - 1]} ${year}`;
}

function buildProjectImage(image, className = 'project-visual') {
  if (!image?.src) return null;
  return el('figure', { className }, [
    el('a', {
      className: 'project-preview-link', href: image.src,
      target: '_blank', rel: 'noopener noreferrer',
      'aria-label': 'View full-size project image (opens in a new tab)',
    }, [
      el('img', {
        src: image.src, alt: image.alt || '',
        width: image.width, height: image.height,
        loading: 'lazy', decoding: 'async',
      }),
      el('span', { className: 'project-preview-label', 'aria-hidden': 'true', textContent: 'View full size \u2197' }),
    ]),
  ]);
}

function buildProjectCard(project) {
  const { id, name, description } = project;
  const summaryText = project.summary || description;
  const technologies = project.technologies || [];
  const tools = project.methods || technologies.map((t) => t.name).join(' / ');
  const technicalItems = project.technicalDetails || project.highlights || [];
  const overviewItems = project.overview || [];

  const openButton = el('button', {
    type: 'button',
    className: 'project-title flip-open',
    textContent: project.displayName || name,
    'aria-label': `Read about ${name}`,
    'aria-expanded': 'false',
    'aria-controls': `${id}-details`,
  });
  const heading = el('div', { className: 'project-heading' }, [
    openButton,
    buildProjectImage(project.image),
    el(
      'span',
      { className: 'technologies' },
      technologies.map(buildTechnologyIcon)
    ),
    el('span', { className: 'project-summary', textContent: summaryText }),
    el(
      'span',
      { className: 'project-tags' },
      (project.tags || []).map((tag) => el('span', { className: 'project-tag', textContent: tag }))
    ),
  ]);

  const front = el(
    'div',
    {
      className: project.image?.src ? 'flip-front has-project-image' : 'flip-front',
    },
    [
      heading,
    ]
  );

  const sections = [
    ['Why I built it', project.problem],
    ['What I built', project.contribution],
    ['How it turned out', project.outcome],
  ]
    .filter(([, text]) => Boolean(text))
    .map(([label, text]) =>
      el('div', { className: 'case-section' }, [
        el('h4', { textContent: label }),
        el('p', { textContent: text }),
      ])
    );

  const techContext = el('p', { className: 'project-context' }, [
    el('strong', { textContent: 'Technologies & methods' }),
    el('span', { className: 'technologies technology-row', role: 'group', 'aria-label': 'Technologies used' }, technologies.map(buildTechnologyIcon)),
    document.createElement('br'),
    document.createTextNode(tools),
  ]);

  const detailsBox = el('details', { className: 'technical-details' }, [
    el('summary', { textContent: 'Technical details' }),
    el('div', {}, [
      ...overviewItems.map((paragraph) => el('p', { textContent: paragraph })),
      el(
        'ul',
        {},
        technicalItems.map((item) => el('li', { textContent: item }))
      ),
    ]),
  ]);

  const body = el(
    'div',
    {
      className: 'project-body',
      tabindex: '0',
      role: 'region',
      'aria-label': `${name} details`,
    },
    [
      el('h3', { className: 'project-full-title', textContent: name }),
      project.repository
        ? el(
            'a',
            {
              className: 'repository-link',
              href: project.repository,
              'aria-label': `View ${name} repository on GitHub`,
              title: 'View repository on GitHub',
            },
            [createGithubIcon(), el('span', { textContent: 'View repository' })]
          )
        : null,
      project.context ? el('p', { className: 'project-context', textContent: project.context }) : null,
      project.image?.src ? el('a', {
        className: 'project-image-link', href: project.image.src,
        target: '_blank', rel: 'noopener noreferrer',
        'aria-label': `View ${name} image at full size (opens in a new tab)`,
        textContent: 'View full-size project image',
      }) : null,
      ...sections,
      !sections.length ? el('p', { textContent: description }) : null,
      project.resultsNote ? el('p', { className: 'results-note', textContent: project.resultsNote }) : null,
      tools || technologies.length ? techContext : null,
      overviewItems.length || technicalItems.length ? detailsBox : null,
    ]
  );

  const close = el('button', {
    type: 'button',
    className: 'flip-close',
    textContent: '\u2190 Back to overview',
  });

  const back = el(
    'div',
    {
      className: 'flip-back',
      id: `${id}-details`,
      'aria-hidden': 'true',
    },
    [close, body]
  );
  back.inert = true;

  const card = el('article', { className: 'project flip-card', id }, [
    el('div', { className: 'flip-inner' }, [front, back]),
  ]);

  function flip(showBack) {
    if (showBack) body.scrollTop = 0;
    card.classList.toggle('is-flipped', showBack);
    openButton.setAttribute('aria-expanded', String(showBack));
    front.inert = showBack;
    back.inert = !showBack;
    front.setAttribute('aria-hidden', String(showBack));
    back.setAttribute('aria-hidden', String(!showBack));
    (showBack ? close : openButton).focus({ preventScroll: true });
  }

  front.addEventListener('click', (event) => {
    if (event.target.closest('.project-preview-link')) return;
    flip(true);
  });
  close.addEventListener('click', () => flip(false));
  back.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      flip(false);
    }
  });

  return card;
}

function renderPosts(posts) {
  const section = document.getElementById('blog-section');
  if (!section) return;

  section.hidden = posts.length === 0;
  if (section.hidden) {
    section.replaceChildren();
    return;
  }

  const sorted = [...posts].sort((a, b) => b.date.localeCompare(a.date));
  const heading = el('h2', { id: 'blog-heading', className: 'index-heading' }, [
    document.createTextNode('Blog '),
    el('span', { textContent: `Latest updates / ${String(sorted.length).padStart(2, '0')}` }),
  ]);

  const entries = sorted.map((post) =>
    el(
      'article',
      {
        className: 'feed-entry',
        id: `post-${post.id}`,
        'aria-labelledby': `post-title-${post.id}`,
      },
      [
        el('time', {
          className: 'feed-date',
          datetime: post.date,
          textContent: formatDate(post.date),
        }),
        el('div', { className: 'feed-content' }, [
          renderTags(post.tags),
          el('h3', { id: `post-title-${post.id}`, textContent: post.title }),
          post.summary ? el('p', { className: 'feed-summary', textContent: post.summary }) : null,
          el('details', { className: 'feed-details' }, [
            el('summary', { textContent: 'Read entry' }),
            el(
              'div',
              { className: 'post-body' },
              (post.paragraphs || []).map((text) => el('p', { textContent: text }))
            ),
          ]),
        ]),
      ]
    )
  );

  section.replaceChildren(heading, el('div', { className: 'news-feed' }, entries));
}

function renderExperience(experience) {
  const section = document.getElementById('experience-section');
  if (!section) return;
  const list = section.querySelector('.experience-list');
  // Order completed roles by end date, newest first.
  const sorted = [...experience].sort((a, b) => (b.endDate || b.startDate || '').localeCompare(a.endDate || a.startDate || ''));
  const entries = sorted.map((entry) => {
    const titleId = `experience-${entry.id}-title`;
    const period = entry.startDate && entry.endDate
      ? el('p', { className: 'experience-period' }, [
        el('time', { datetime: entry.startDate, textContent: formatMonthYear(entry.startDate) }),
        el('span', { className: 'experience-period-divider', textContent: '\u2014' }),
        el('time', { datetime: entry.endDate, textContent: formatMonthYear(entry.endDate) }),
      ])
      : null;
    const heading = el('header', { className: 'experience-heading' }, [
      el('h3', { id: titleId, textContent: entry.title }),
      el('div', { className: 'experience-affiliation' }, [
        el('p', { className: 'experience-organization', textContent: entry.organization }),
        entry.department ? el('p', { className: 'experience-scope', textContent: entry.department }) : null,
        entry.context ? el('p', { className: 'experience-scope', textContent: entry.context }) : null,
      ]),
    ]);
    return el('article', { id: `experience-${entry.id}`, className: 'experience-entry', 'aria-labelledby': titleId }, [
      el('div', { className: 'experience-meta' }, [
        period,
        (entry.technologies || []).length ? el('div', {
          className: 'experience-technologies',
          role: 'group',
          'aria-label': 'Technologies used',
        }, entry.technologies.map(buildTechnologyIcon)) : null,
      ]),
      el('div', { className: 'experience-record' }, [
        heading,
        (entry.highlights || []).length ? el('ul', { className: 'experience-highlights' },
          entry.highlights.map((highlight) => typeof highlight === 'string'
            ? el('li', { textContent: highlight })
            : el('li', {}, [
              el('strong', { className: 'experience-topic', textContent: `${highlight.label}. ` }),
              document.createTextNode(highlight.text),
            ]))
        ) : null,
      ]),
    ]);
  });
  list.replaceChildren(...entries);
  document.getElementById('experience-count').textContent = `${String(entries.length).padStart(2, '0')} ${entries.length === 1 ? 'position' : 'positions'}`;
  section.hidden = entries.length === 0;
}

function formatMonthYear(isoMonth) {
  const [year, month] = isoMonth.split('-');
  return `${MONTHS[Number(month) - 1]} ${year}`;
}

async function loadExperience() {
  const section = document.getElementById('experience-section');
  try {
    const response = await fetch('experience.json');
    if (!response.ok) throw new Error(`Failed to load experience.json (${response.status})`);
    const experience = await response.json();
    if (!section) return experience;
    renderExperience(experience);
    const scrollToExperience = () => {
      const id = window.location.hash.slice(1);
      const target = document.getElementById(id);
      if (target?.classList.contains('experience-entry')) {
        requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
      }
    };
    window.addEventListener('hashchange', scrollToExperience);
    scrollToExperience();
    return experience;
  } catch (error) {
    console.error(error);
    if (!section) return [];
    section.hidden = false;
    section.querySelector('.experience-list').replaceChildren(
      el('p', { className: 'project-context', textContent: 'Unable to load experience. Please try again later.' })
    );
  }
}

function updateProjectRows() {
  const list = document.querySelector('.projects-list');
  const cards = [...list.querySelectorAll('.flip-card')];
  const minimum = parseInt(getComputedStyle(list).getPropertyValue('--project-min-columns'), 10) || 1;
  const columns = Math.max(1, Math.min(minimum, cards.length));
  list.style.setProperty('--project-columns', String(columns));
  document.getElementById('project-count').textContent = `${String(cards.length).padStart(2, '0')} ${cards.length === 1 ? 'project' : 'projects'}`;
}

function alignCardRows() {
  updateProjectRows();
  const cards = [...document.querySelectorAll('.flip-card')];
  const alignedSelectors = ['.technologies'];
  cards.forEach((card) => {
    alignedSelectors.forEach((selector) => {
      card.querySelector(`.flip-front ${selector}`).style.removeProperty('min-height');
    });
  });

  const rows = new Map();
  cards.forEach((card) => {
    const top = Math.round(card.offsetTop);
    if (!rows.has(top)) rows.set(top, []);
    rows.get(top).push(card);
  });

  rows.forEach((row) => {
    if (row.length < 2) return;
    alignedSelectors.forEach((selector) => {
      const elements = row.map((card) => card.querySelector(`.flip-front ${selector}`));
      const height = Math.max(...elements.map((element) => element.offsetHeight));
      elements.forEach((element) => { element.style.minHeight = `${height}px`; });
    });
  });
}

let alignmentFrame;
function scheduleCardAlignment() {
  cancelAnimationFrame(alignmentFrame);
  alignmentFrame = requestAnimationFrame(alignCardRows);
}

async function init() {
  const projectsList = document.querySelector('.projects-list');
  if (!projectsList) return;

  let previousWidth;
  new ResizeObserver(([entry]) => {
    if (entry.contentRect.width === previousWidth) return;
    previousWidth = entry.contentRect.width;
    scheduleCardAlignment();
  }).observe(projectsList);
  window.addEventListener('resize', scheduleCardAlignment);
  window.visualViewport?.addEventListener('resize', scheduleCardAlignment);

  try {
    const [projectsRes, postsRes] = await Promise.all([
      fetch('projects.json'),
      fetch('posts.json'),
    ]);

    if (!projectsRes.ok) throw new Error(`Failed to load projects.json (${projectsRes.status})`);
    const projects = await projectsRes.json();
    projectsList.replaceChildren(...projects.map(buildProjectCard));
    if (projectsList.hasAttribute('data-portfolio-link')) {
      projectsList.append(el('article', { className: 'project all-projects-card' }, [
        el('a', { className: 'all-projects-link', href: 'portfolio.html' }, [
          el('h3', { className: 'project-title', textContent: 'All projects' }),
          el('p', { className: 'project-summary', textContent: 'Browse the full portfolio of engineering, data, and research projects.' }),
          el('span', { className: 'all-projects-action', textContent: 'View portfolio \u2192' }),
        ]),
      ]));
    }
    function openLinkedProject() {
      const card = document.getElementById(window.location.hash.slice(1));
      if (!card?.classList.contains('flip-card')) return;
      if (!card.classList.contains('is-flipped')) card.querySelector('.flip-open').click();
      card.scrollIntoView({ block: 'center' });
    }
    window.addEventListener('hashchange', openLinkedProject);
    document.querySelectorAll('[data-project-link]').forEach((link) => {
      link.addEventListener('click', () => {
        if (link.hash === window.location.hash) openLinkedProject();
      });
    });
    if (typeof renderFeatureSpotlight === 'function') {
      renderFeatureSpotlight(projects, await experienceReady);
    }
    updateProjectRows();

    if (postsRes.ok) {
      const posts = await postsRes.json();
      renderPosts(posts);
    }

    await document.fonts.ready;
    scheduleCardAlignment();
    openLinkedProject();
  } catch (error) {
    console.error(error);
    projectsList.replaceChildren(
      el('p', { className: 'project-context' }, [
        document.createTextNode('Unable to load projects. If previewing locally, serve the folder over HTTP (for example, '),
        el('code', { textContent: 'python -m http.server' }),
        document.createTextNode(') rather than opening via '),
        el('code', { textContent: 'file://' }),
        document.createTextNode('.'),
      ])
    );
  }
}

const experienceReady = loadExperience();
init();
