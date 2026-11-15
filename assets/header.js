'use strict';

(() => {
  const header = document.querySelector('.site-header');
  const identity = header?.querySelector('.profile-identity');
  const name = identity?.querySelector('h1');
  const intro = header?.querySelector('.intro');
  if (!name || !intro) return;

  const text = intro.firstChild;
  const range = document.createRange();
  const context = document.createElement('canvas').getContext('2d');

  function fitIdentity() {
    // Measure complete words on the rendered first line, excluding trailing space.
    range.setStart(text, 0);
    let end = 0;
    for (const word of text.textContent.matchAll(/\S+/g)) {
      range.setEnd(text, word.index + word[0].length);
      if (range.getClientRects().length > 1) break;
      end = word.index + word[0].length;
    }
    if (!end) return;
    range.setEnd(text, end);
    const width = range.getBoundingClientRect().width;
    if (!width) return;

    // Fit the visible name glyphs without stretching the font or its spacing.
    const style = getComputedStyle(name);
    context.font = `${style.fontWeight} 100px ${style.fontFamily}`;
    const ink = context.measureText(name.textContent);
    const spacing = (parseFloat(style.letterSpacing) || 0) * (name.textContent.length - 1);
    const fontSize = (width - spacing) * 100 / (ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight);
    header.style.setProperty('--profile-fitted-name-size', `${fontSize}px`);
    identity.style.setProperty('--profile-identity-width', `${width}px`);

    identity.classList.add('is-fitted');
  }

  // Font loading and wrapping can both change the first line's width.
  document.fonts.ready.then(() => {
    fitIdentity();
    new ResizeObserver(fitIdentity).observe(intro);
  });
  window.addEventListener('resize', fitIdentity);
})();
