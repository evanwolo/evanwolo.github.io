'use strict';

(() => {
  const header = document.querySelector('.site-header');
  const identity = header?.querySelector('.profile-identity');
  const name = identity?.querySelector('h1');
  const intro = header?.querySelector('.intro');
  if (!name || !intro) return;

  const context = document.createElement('canvas').getContext('2d');
  if (!context) return;

  function fitIdentity() {
    // Use layout width rather than justified text, whose word spacing varies.
    const mobile = window.matchMedia('(max-width: 675px)').matches;
    const width = mobile ? header.clientWidth : intro.clientWidth;
    if (!width) return;

    // Fit the visible name glyphs without stretching the font or its spacing.
    const style = getComputedStyle(name);
    context.font = `${style.fontWeight} 100px ${style.fontFamily}`;
    const ink = context.measureText(name.textContent);
    const spacing = (parseFloat(style.letterSpacing) || 0) * (name.textContent.length - 1);
    const inkWidth = ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight;
    const fontSize = Math.min((width - spacing) * 100 / inkWidth, mobile ? Infinity : 73.125);
    const identityWidth = Math.min(width, inkWidth * fontSize / 100 + spacing);
    header.style.setProperty('--profile-fitted-name-size', `${fontSize}px`);
    identity.style.setProperty('--profile-identity-width', `${identityWidth}px`);

    identity.classList.add('is-fitted');
  }

  // Font loading and wrapping can both change the first line's width.
  document.fonts.ready.then(() => {
    fitIdentity();
    new ResizeObserver(fitIdentity).observe(intro);
  });
  window.addEventListener('resize', fitIdentity);
})();
