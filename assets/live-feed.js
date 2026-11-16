'use strict';

function feedSafeUrl(value, fallback) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : fallback;
  } catch {
    return fallback;
  }
}

function feedPlainText(value) {
  const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' };
  return String(value || '').replace(/<[^>]*>/g, '').replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|lt|gt|nbsp);/gi, (entity, code) => {
    if (code[0] !== '#') return entities[code.toLowerCase()] || entity;
    const point = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1));
    return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : '';
  }).replace(/\s+/g, ' ').trim();
}

function githubFeedItems(events) {
  if (!Array.isArray(events)) throw new Error('Invalid GitHub feed');
  const actions = {
    PushEvent: 'Updated', CreateEvent: 'Created', DeleteEvent: 'Deleted a branch in',
    PullRequestEvent: 'Pull request in', PullRequestReviewEvent: 'Reviewed a pull request in',
    IssuesEvent: 'Issue in', IssueCommentEvent: 'Commented in', ReleaseEvent: 'Released',
    ForkEvent: 'Forked', WatchEvent: 'Starred', PublicEvent: 'Published',
  };
  const eventLabels = {
    PushEvent: 'Push', CreateEvent: 'Create', DeleteEvent: 'Delete',
    PullRequestEvent: 'Pull request', PullRequestReviewEvent: 'Review',
    IssuesEvent: 'Issue', IssueCommentEvent: 'Comment', ReleaseEvent: 'Release',
    ForkEvent: 'Fork', WatchEvent: 'Star', PublicEvent: 'Public',
  };
  const eventIcons = {
    PushEvent: 'git-commit', CreateEvent: 'git-branch', DeleteEvent: 'git-branch',
    PullRequestEvent: 'git-pull-request', PullRequestReviewEvent: 'git-pull-request',
    IssuesEvent: 'issue-opened', IssueCommentEvent: 'comment', ReleaseEvent: 'tag',
    ForkEvent: 'repo-forked', WatchEvent: 'star', PublicEvent: 'repo',
  };
  const items = events.flatMap((event) => {
    const repository = event.repo?.name;
    const timestamp = Date.parse(event.created_at);
    if (event.public === false || !/^[\w.-]+\/[\w.-]+$/.test(repository || '') || !Number.isFinite(timestamp)) return [];
    const payload = event.payload || {};
    let action = actions[event.type] || 'Activity in';
    if (event.type === 'CreateEvent' && ['branch', 'tag'].includes(payload.ref_type)) action = `Created a ${payload.ref_type} in`;
    if (event.type === 'DeleteEvent') action = `Deleted a ${payload.ref_type === 'tag' ? 'tag' : 'branch'} in`;
    const fallback = `https://github.com/${repository}`;
    const target = payload.comment?.html_url || payload.pull_request?.html_url || payload.issue?.html_url || payload.release?.html_url;
    const url = feedSafeUrl(target, fallback);
    const detail = payload.pull_request?.title || payload.issue?.title || payload.release?.name
      || (event.type === 'PushEvent' ? (payload.ref || '').replace(/^refs\/heads\//, '') : payload.ref_type);
    const reference = ['PushEvent', 'CreateEvent', 'DeleteEvent'].includes(event.type)
      ? feedPlainText(payload.ref).replace(/^refs\/(heads|tags)\//, '') : '';
    return [{
      id: `github-${event.id}`, source: 'github', timestamp, repository, eventType: event.type,
      title: `${action} ${repository.split('/')[1]}`,
      detail: reference ? '' : feedPlainText(detail),
      eventLabel: eventLabels[event.type] || 'Activity',
      icon: payload.ref_type === 'tag' && ['CreateEvent', 'DeleteEvent'].includes(event.type)
        ? 'tag' : eventIcons[event.type] || 'repo',
      reference,
      referenceLabel: payload.ref_type === 'tag' || /^refs\/tags\//.test(payload.ref || '') ? 'Tag' : 'Branch',
      revision: typeof payload.head === 'string' && /^[a-f\d]{7,64}$/i.test(payload.head) ? payload.head.slice(0, 7) : '',
      url: new URL(url).origin === 'https://github.com' ? url : fallback,
    }];
  }).sort((a, b) => b.timestamp - a.timestamp);
  // Collapse only matching daily pushes; retain the newest event's time and commit.
  const groups = new Map();
  const consolidated = [];
  for (const item of items) {
    const key = item.eventType === 'PushEvent'
      ? JSON.stringify([item.repository, item.reference, new Date(item.timestamp).toISOString().slice(0, 10)]) : null;
    const existing = key && groups.get(key);
    if (existing) {
      existing.pushCount += 1;
      existing.eventLabel = `${existing.pushCount} pushes`;
      existing.detail = `${existing.pushCount} public push events on this branch on ${new Date(item.timestamp).toISOString().slice(0, 10)} (UTC). Latest commit shown when available.`;
    } else {
      const group = { ...item, pushCount: 1 };
      consolidated.push(group);
      if (key) groups.set(key, group);
    }
  }
  return consolidated.slice(0, 8);
}

function postFeedItems(posts) {
  if (!Array.isArray(posts)) throw new Error('Invalid posts feed');
  return posts.flatMap((post) => {
    const timestamp = Date.parse(post.date);
    if (!post.id || !post.title || !Number.isFinite(timestamp)) return [];
    return [{ id: `post-${post.id}`, source: 'posts', timestamp, title: post.title,
      detail: post.summary || '', url: `#post-${encodeURIComponent(post.id)}` }];
  }).sort((a, b) => b.timestamp - a.timestamp).slice(0, 8);
}

function cveFeedItems(xml) {
  const document = new DOMParser().parseFromString(xml, 'application/xml');
  if (document.querySelector('parsererror') || !document.querySelector('rss > channel')) throw new Error('Invalid CVE RSS feed');
  return [...document.querySelectorAll('rss > channel > item')].flatMap((item) => {
    const title = feedPlainText(item.querySelector('title')?.textContent);
    const cve = title.match(/\bCVE-\d{4}-\d{4,}\b/i)?.[0].toUpperCase();
    const timestamp = Date.parse(item.querySelector('pubDate')?.textContent);
    if (!cve || !Number.isFinite(timestamp)) return [];
    const fallback = `https://cvefeed.io/vuln/detail/${cve}`;
    const url = feedSafeUrl(item.querySelector('link')?.textContent?.trim(), fallback);
    const description = feedPlainText(item.querySelector('description')?.textContent);
    const detail = description.match(/Description\s*:\s*([\s\S]*?)(?=\s*Severity\s*:|$)/i)?.[1].trim() || description;
    return [{ id: `cve-${cve}`, source: 'cves', timestamp, title, detail,
      url: new URL(url).origin === 'https://cvefeed.io' ? url : fallback }];
  }).sort((a, b) => b.timestamp - a.timestamp).slice(0, 8);
}

async function feedRequest(url, headers = {}, format = 'json') {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(url, { headers, signal: controller.signal, credentials: 'omit', cache: 'no-cache' });
    if (!response.ok) {
      const error = new Error(`Feed request failed (${response.status})`);
      const retry = response.headers.get('retry-after');
      const reset = Number(response.headers.get('x-ratelimit-reset')) * 1000;
      error.retryAt = Math.max(Date.now() + 300000,
        /^\d+$/.test(retry || '') ? Date.now() + Number(retry) * 1000 : Date.parse(retry) || 0,
        response.headers.get('x-ratelimit-remaining') === '0' ? reset : 0);
      throw error;
    }
    return { data: format === 'text' ? await response.text() : await response.json(), poll: Number(response.headers.get('x-poll-interval')) * 1000 };
  } finally {
    clearTimeout(timeout);
  }
}

function initLiveFeed() {
  const feed = document.getElementById('live-feed');
  if (!feed) return;
  const content = feed.querySelector('.live-feed-content');
  const status = feed.querySelector('.live-feed-status');
  const note = feed.querySelector('.live-feed-note');
  const buttons = [...feed.querySelectorAll('[data-feed]')];
  const sources = {
    github: { label: 'GitHub', empty: 'No recent public activity.', load: async () => {
      const result = await feedRequest('https://api.github.com/users/evanwolo/events/public?per_page=30', {
        Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2026-03-10',
      });
      return { items: githubFeedItems(result.data), poll: result.poll };
    } },
    posts: { label: 'Posts', empty: 'No personal posts published yet.', load: async () => {
      const result = await feedRequest('posts.json');
      return { items: postFeedItems(result.data), posts: result.data };
    } },
    cves: { label: 'CVEs', empty: 'No recent CVEs available.', load: async () => {
      const result = await feedRequest('https://cvefeed.io/rssfeed/latest.xml', {
        Accept: 'application/rss+xml, application/xml;q=0.9, text/xml;q=0.8',
      }, 'text');
      return { items: cveFeedItems(result.data), poll: 900000 };
    } },
  };
  for (const source of Object.values(sources)) Object.assign(source, { items: [], loaded: false, loading: false, error: false, nextAt: 0 });
  let selected = 'all';
  let signature;
  const seenGithubItems = new Set();
  const clock = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' });
  const date = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

  function render() {
    const active = selected === 'all' ? Object.values(sources) : [sources[selected]];
    const loading = active.some((source) => source.loading);
    const failed = active.filter((source) => source.error);
    const items = active.flatMap((source) => source.items.slice(0, selected === 'all' ? 3 : 8))
      .sort((a, b) => b.timestamp - a.timestamp);
    status.textContent = loading ? 'Updating' : failed.length ? 'Partial feed' : 'Updated';
    content.setAttribute('aria-busy', String(loading));
    note.textContent = failed.length
      ? `${failed.map((source) => source.label).join(' / ')} temporarily unavailable.${failed.some((source) => source.items.length) ? ' Showing last loaded items.' : ''}`
      : 'Public activity, personal posts, and CVE disclosures. Refreshes automatically.';
    feed.querySelector('.live-feed-posts-link').hidden = sources.posts.items.length === 0;
    const nextSignature = JSON.stringify([selected, items, loading, failed.map((source) => source.label)]);
    if (signature === nextSignature) return;
    signature = nextSignature;
    const scrollTop = content.scrollTop;
    const focused = content.contains(document.activeElement) ? document.activeElement : null;
    const focusedHref = focused?.getAttribute('href');
    const list = el('ol', { className: 'live-feed-list' }, items.map((item, index) => {
      const github = item.source === 'github';
      const isNew = github && !seenGithubItems.has(item.id);
      if (github) seenGithubItems.add(item.id);
      const age = Math.max(0, Math.floor((Date.now() - item.timestamp) / 60000));
      const when = item.source === 'posts' || age >= 1440 ? date.format(item.timestamp)
        : age < 1 ? 'Just now' : age < 60 ? `${age}m ago` : `${Math.floor(age / 60)}h ago`;
      const external = !item.url.startsWith('#');
      const link = el('a', {
        className: 'live-feed-title', href: item.url,
        target: external ? '_blank' : null, rel: external ? 'noopener noreferrer' : null,
      }, [document.createTextNode(item.title), external ? el('span', { className: 'feed-sr-only', textContent: ' (opens in a new tab)' }) : null]);
      if (!external) link.addEventListener('click', () => {
        let post = document.getElementById(item.id);
        if (!post) {
          renderPosts(sources.posts.posts || []);
          post = document.getElementById(item.id);
        }
        const details = post?.querySelector('details');
        if (details) details.open = true;
      });
      const body = [
        el('div', { className: 'live-feed-meta' }, [
          el('span', { className: 'live-feed-source', textContent: sources[item.source].label }),
          github ? el('span', { className: 'live-feed-event', textContent: item.eventLabel }) : null,
          el('time', { datetime: new Date(item.timestamp).toISOString(), title: new Date(item.timestamp).toLocaleString(), textContent: when }),
        ]), link,
        item.detail && (!github || item.detail !== item.reference)
          ? el('p', { className: 'live-feed-detail', textContent: item.detail }) : null,
        github && (item.reference || item.revision) ? el('div', { className: 'live-feed-git-meta' }, [
          item.reference ? el('span', { className: 'live-feed-ref' }, [
            el('span', { className: 'feed-sr-only', textContent: `${item.referenceLabel}: ` }),
            el('span', { className: `live-feed-octicon live-feed-octicon-${item.referenceLabel === 'Tag' ? 'tag' : 'git-branch'}`, 'aria-hidden': 'true' }),
            el('span', { textContent: item.reference }),
          ]) : null,
          item.revision ? el('code', { className: 'live-feed-revision' }, [
            el('span', { className: 'feed-sr-only', textContent: 'Commit: ' }),
            document.createTextNode(item.revision),
          ]) : null,
        ]) : null,
      ];
      return el('li', {
        className: `live-feed-item${github ? ' live-feed-item-github' : ''}${isNew ? ' is-new' : ''}`,
        style: isNew ? `--feed-delay: ${Math.min(index, 5) * 40}ms` : null,
      }, github ? [
        el('span', { className: 'live-feed-event-icon', 'aria-hidden': 'true' }, [
          el('span', { className: `live-feed-octicon live-feed-octicon-${item.icon}` }),
        ]),
        el('div', { className: 'live-feed-item-body' }, body),
      ] : body);
    }));
    content.replaceChildren(items.length ? list : el('p', {
      className: 'live-feed-empty', textContent: loading ? 'Loading updates…' : failed.length
        ? 'Updates are temporarily unavailable. Use the source links below.'
        : selected === 'all' ? 'No recent updates.' : sources[selected].empty,
    }));
    if (focused) {
      const replacement = [...content.querySelectorAll('a')].find((link) => link.getAttribute('href') === focusedHref);
      (replacement || content).focus({ preventScroll: true });
    }
    content.scrollTop = scrollTop;
  }

  async function refresh() {
    if (document.hidden) return;
    const due = Object.values(sources).filter((source) => !source.loading && Date.now() >= source.nextAt);
    due.forEach((source) => { source.loading = true; });
    render();
    await Promise.allSettled(due.map(async (source) => {
      try {
        const result = await source.load();
        source.items = result.items;
        if (result.posts) source.posts = result.posts;
        source.loaded = true;
        source.error = false;
        source.nextAt = Date.now() + Math.max(300000, result.poll || 0);
      } catch (error) {
        source.error = true;
        source.nextAt = Math.max(Date.now() + 300000, error.retryAt || 0);
      } finally {
        source.loading = false;
        render();
      }
    }));
    const checked = Object.values(sources).some((source) => source.loaded);
    status.title = checked ? `Last checked at ${clock.format(Date.now())}. Source updates may be delayed.` : 'Waiting for feed sources';
  }

  buttons.forEach((button) => button.addEventListener('click', () => {
    selected = button.dataset.feed;
    buttons.forEach((filter) => filter.setAttribute('aria-pressed', String(filter === button)));
    content.scrollTop = 0;
    render();
  }));
  feed.querySelector('.live-feed-posts-link').addEventListener('click', () => {
    if (document.getElementById('blog-section')?.hidden) renderPosts(sources.posts.posts || []);
  });
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('online', refresh);
  setInterval(refresh, 60000);
  refresh();
}

initLiveFeed();
