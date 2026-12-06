(() => {
  'use strict';

  const initializeFamilyDrawing = () => {
    const path = document.querySelector('[data-family-line]');
    if (!path) return;

    fetch('assets/onelinedrawing/family.svg')
      .then(response => {
        if (!response.ok) throw new Error('The family drawing could not be loaded.');
        return response.text();
      })
      .then(source => {
        const sourceDocument = new DOMParser().parseFromString(source, 'image/svg+xml');
        const sourcePath = sourceDocument.querySelector('path');
        if (!sourcePath) throw new Error('The family drawing path is missing.');

        // The source path is inserted into the page's inline SVG so it can be drawn directly.
        path.setAttribute('d', sourcePath.getAttribute('d'));
        const length = path.getTotalLength();
        path.style.strokeDasharray = `${length}`;
        path.style.strokeDashoffset = `${length}`;

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          path.style.strokeDashoffset = '0';
          return;
        }

        path.animate(
          [{ strokeDashoffset: length }, { strokeDashoffset: 0 }],
          { duration: 5000, easing: 'ease-in-out', fill: 'forwards' }
        );
      })
      .catch(error => {
        console.error(error);
        path.style.strokeDasharray = 'none';
        path.style.strokeDashoffset = '0';
      });
  };

  const initializeArchive = () => {
    const grid = document.querySelector('[data-study-grid]');
    if (!grid) return;

    const categories = ['faces', 'botanicals', 'objects', 'faces', 'objects', 'botanicals', 'faces', 'objects', 'botanicals', 'faces'];
    for (let index = 1; index <= 100; index += 1) {
      const number = String(index).padStart(3, '0');
      const category = index === 1 ? 'faces' : categories[(index - 2) % categories.length];
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'study-card';
      card.dataset.study = String(index);
      card.dataset.category = category;
      card.dataset.featured = index === 1 ? 'true' : 'false';
      card.setAttribute('aria-label', `Study ${number}, ${category}`);
      card.innerHTML = `<span class="study-card-number">${number}</span><span class="study-card-title">${index === 1 ? 'Three faces, one line' : 'A study held for later'}</span><span class="study-card-category">${category}</span>`;
      grid.append(card);
    }

    const filters = [...document.querySelectorAll('[data-study-filter]')];
    filters.forEach(button => button.addEventListener('click', () => {
      const filter = button.dataset.studyFilter;
      filters.forEach(item => {
        const active = item === button;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      grid.querySelectorAll('.study-card').forEach(card => {
        const visible = filter === 'all' || (filter === 'featured' ? card.dataset.featured === 'true' : card.dataset.category === filter);
        card.hidden = !visible;
      });
    }));

    const lightbox = document.querySelector('[data-study-lightbox]');
    const closeButton = lightbox?.querySelector('[data-lightbox-close]');
    const close = () => { if (lightbox) lightbox.hidden = true; };
    grid.addEventListener('click', event => {
      const card = event.target.closest('.study-card');
      if (!card || !lightbox) return;
      const number = card.dataset.study.padStart(3, '0');
      lightbox.querySelector('[data-lightbox-number]').textContent = `Study ${number}`;
      lightbox.querySelector('[data-lightbox-title]').textContent = number === '001' ? 'Three faces, one line' : 'A study held for later';
      lightbox.querySelector('[data-lightbox-copy]').textContent = number === '001' ? 'A continuous-line study of three faces.' : 'This page is held open for a future drawing.';
      lightbox.hidden = false;
      closeButton?.focus();
    });
    closeButton?.addEventListener('click', close);
    lightbox?.addEventListener('click', event => { if (event.target === lightbox) close(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && lightbox && !lightbox.hidden) close(); });
  };

  const initializeNavigation = () => {
    const button = document.querySelector('.menu-toggle');
    const nav = document.querySelector('.site-nav');
    if (!button || !nav) return;
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(open));
      button.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
      nav.classList.toggle('is-open', open);
    });
    nav.addEventListener('click', event => {
      if (!event.target.closest('a')) return;
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-label', 'Open navigation');
      nav.classList.remove('is-open');
    });
  };

  document.addEventListener('DOMContentLoaded', () => {
    initializeFamilyDrawing();
    initializeArchive();
    initializeNavigation();
  });
})();
