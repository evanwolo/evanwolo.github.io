'use strict';

(() => {
  const grid = document.querySelector('.gallery-grid');
  const count = document.getElementById('gallery-count');
  const viewer = document.querySelector('.photo-viewer');
  if (!grid || !viewer) return;

  const image = viewer.querySelector('.photo-viewer-image');
  const errorMessage = viewer.querySelector('.photo-viewer-error');
  const title = document.getElementById('photo-viewer-title');
  const caption = document.getElementById('photo-viewer-caption');
  const position = viewer.querySelector('.photo-viewer-position');
  const previous = viewer.querySelector('.photo-viewer-previous');
  const next = viewer.querySelector('.photo-viewer-next');
  let photos = [];
  let activeIndex = 0;
  let opener;

  function showPhoto(index) {
    activeIndex = (index + photos.length) % photos.length;
    const photo = photos[activeIndex];
    image.hidden = false;
    errorMessage.hidden = true;
    image.alt = photo.alt || photo.title;
    image.src = photo.src;
    title.textContent = photo.title;
    caption.textContent = photo.caption || '';
    position.textContent = `${activeIndex + 1} of ${photos.length}`;
    previous.disabled = next.disabled = photos.length < 2;
  }

  image.addEventListener('error', () => {
    image.hidden = true;
    errorMessage.hidden = false;
  });
  previous.addEventListener('click', () => showPhoto(activeIndex - 1));
  next.addEventListener('click', () => showPhoto(activeIndex + 1));
  viewer.querySelector('.photo-viewer-close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showPhoto(activeIndex + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  // Both pointer events must start outside the dialog, so dragging a photo won't close it.
  let pointerStartedOutside = false;
  function outside(event) {
    const rect = viewer.getBoundingClientRect();
    return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
  }
  viewer.addEventListener('pointerdown', (event) => { pointerStartedOutside = event.target === viewer && outside(event); });
  viewer.addEventListener('click', (event) => {
    if (pointerStartedOutside && event.target === viewer && outside(event)) viewer.close();
    pointerStartedOutside = false;
  });
  viewer.addEventListener('close', () => {
    document.body.classList.remove('gallery-open');
    image.removeAttribute('src');
    opener?.focus({ preventScroll: true });
  });

  function photoCard(photo, index) {
    const figure = document.createElement('figure');
    figure.className = 'gallery-card';
    const link = document.createElement('a');
    link.className = 'gallery-photo';
    link.href = photo.src;
    link.setAttribute('aria-label', `View photo: ${photo.title}`);
    link.setAttribute('aria-haspopup', 'dialog');
    const thumbnail = document.createElement('img');
    thumbnail.alt = photo.alt || photo.title;
    thumbnail.loading = 'lazy';
    thumbnail.decoding = 'async';
    thumbnail.width = photo.width;
    thumbnail.height = photo.height;
    thumbnail.src = photo.thumbnail || photo.src;
    thumbnail.addEventListener('error', () => {
      const message = document.createElement('span');
      message.className = 'gallery-thumbnail-error';
      message.textContent = 'Preview unavailable — open photo';
      thumbnail.replaceWith(message);
    }, { once: true });
    const expand = document.createElement('span');
    expand.className = 'gallery-expand';
    expand.setAttribute('aria-hidden', 'true');
    expand.textContent = '\u2197';
    const label = document.createElement('figcaption');
    label.textContent = photo.title;
    link.append(thumbnail, expand);
    figure.append(link, label);
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || typeof viewer.showModal !== 'function') return;
      event.preventDefault();
      opener = link;
      showPhoto(index);
      viewer.showModal();
      document.body.classList.add('gallery-open');
    });
    return figure;
  }

  function showMessage(message) {
    const paragraph = document.createElement('p');
    paragraph.className = 'gallery-message';
    paragraph.setAttribute('role', 'status');
    paragraph.textContent = message;
    grid.replaceChildren(paragraph);
  }

  async function loadGallery() {
    try {
      const response = await fetch('gallery.json');
      if (!response.ok) throw new Error('Gallery request failed.');
      const data = await response.json();
      if (!Array.isArray(data.photos)) throw new Error('Invalid gallery data.');
      photos = data.photos;
      if (!photos.length) {
        showMessage('Photos coming soon.');
        return;
      }
      grid.replaceChildren(...photos.map(photoCard));
      count.textContent = `${String(photos.length).padStart(2, '0')} ${photos.length === 1 ? 'photo' : 'photos'}`;
      count.hidden = false;
    } catch (error) {
      console.error('Unable to load the photo gallery.', error);
      showMessage('Photos are unavailable right now. Please try again later.');
    } finally {
      grid.setAttribute('aria-busy', 'false');
    }
  }

  loadGallery();
})();
