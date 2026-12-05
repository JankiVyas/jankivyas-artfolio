(() => {
  'use strict';
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];

  // Keep absent artwork files graceful: the CSS artwork placeholders remain visible.
  all('.art-visual img').forEach((image) => {
    image.addEventListener('error', () => image.classList.add('is-missing'), { once: true });
    if (image.complete && image.naturalWidth === 0) image.classList.add('is-missing');
  });

  const menuButton = one('.menu-toggle');
  const nav = one('.site-nav');
  if (menuButton && nav) {
    menuButton.addEventListener('click', () => {
      const open = menuButton.getAttribute('aria-expanded') !== 'true';
      menuButton.setAttribute('aria-expanded', String(open));
      menuButton.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
      nav.classList.toggle('is-open', open);
    });
    nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) {
        nav.classList.remove('is-open');
        menuButton.setAttribute('aria-expanded', 'false');
        menuButton.setAttribute('aria-label', 'Open navigation');
      }
    });
  }

  // Filter controls support independent dimensions: mood + room on the gallery,
  // and room + size in the print room.
  const filterGroups = all('[data-filter-group]');
  const filters = { mood: 'all', room: 'all', size: 'all' };
  function updateFilters() {
    const cards = all('.room-grid .art-card, .shop-grid .product-card');
    let visible = 0;
    cards.forEach((card) => {
      const roomSection = card.closest('[data-room]');
      const cardRoom = roomSection?.dataset.room || card.dataset.room || 'all';
      const cardMoods = (card.dataset.mood || '').split(/\s+/);
      const size = card.dataset.size || 'all';
      const matchesRoom = filters.room === 'all' || cardRoom === filters.room || (filters.room === 'botanical' && cardRoom === 'biophilia') || (filters.room === 'landscape' && cardRoom === 'biophilia');
      const matchesMood = filters.mood === 'all' || cardMoods.includes(filters.mood);
      const matchesSize = filters.size === 'all' || size === filters.size;
      const show = matchesRoom && matchesMood && matchesSize;
      card.hidden = !show;
      if (show) visible += 1;
    });
    all('.room-grid [data-room]').forEach((room) => {
      const hasVisible = all('.art-card', room).some((card) => !card.hidden);
      room.hidden = !hasVisible;
    });
    const empty = one('[data-empty-state]');
    if (empty) empty.hidden = visible > 0;
    const result = one('.oracle-result');
    if (result && filters.mood !== 'all') {
      const names = { grounded: 'Grounded & Earthy', restorative: 'Restorative & Alive', contemplative: 'Contemplative & Deep', playful: 'Playful & Spontaneous' };
      result.textContent = `A few works for ${names[filters.mood] || 'this moment'}. Follow the one that holds your attention.`;
    } else if (result) result.textContent = 'Take your time. Begin anywhere.';
  }
  filterGroups.forEach((group) => {
    group.addEventListener('click', (event) => {
      const button = event.target.closest('[data-filter-value]');
      if (!button) return;
      const kind = group.dataset.filterGroup;
      filters[kind] = button.dataset.filterValue;
      all('[data-filter-value]', group).forEach((item) => {
        const active = item === button;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      updateFilters();
    });
  });

  const breatheButton = one('.breathe-toggle');
  const focusChamber = one('.focus-chamber');
  if (breatheButton && focusChamber) {
    breatheButton.addEventListener('click', () => {
      const active = breatheButton.getAttribute('aria-pressed') !== 'true';
      breatheButton.setAttribute('aria-pressed', String(active));
      breatheButton.textContent = active ? 'Return to the gallery' : 'Pause & Breathe With This Piece';
      focusChamber.classList.toggle('is-breathing', active);
      const instruction = one('.breath-instruction', focusChamber);
      if (instruction) instruction.textContent = active ? 'Inhale 4 · hold 7 · exhale 8' : 'A gentle 4 · 7 · 8 breathing rhythm';
    });
  }

  // The continuous ink stroke draws in proportion to page scroll.
  const divider = one('.line-divider');
  const stroke = one('.ink-line path');
  if (divider && stroke) {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      stroke.style.strokeDashoffset = '0';
    } else {
      const drawStroke = () => {
        const rect = divider.getBoundingClientRect();
        const progress = Math.min(1, Math.max(0, (window.innerHeight * 0.82 - rect.top) / (rect.height + window.innerHeight * 0.55)));
        stroke.style.strokeDashoffset = String(1 - progress);
        divider.classList.toggle('is-drawn', progress > 0.96);
      };
      window.addEventListener('scroll', drawStroke, { passive: true });
      window.addEventListener('resize', drawStroke);
      drawStroke();
    }
  }

  all('.grain-button').forEach((button) => {
    button.addEventListener('click', () => {
      const card = button.closest('.herbarium-card');
      const active = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', String(active));
      button.textContent = active ? 'Paper grain inspected ✓' : 'Inspect Paper Grain ⊕';
      card?.classList.toggle('is-grain', active);
    });
  });

  all('.turn-button').forEach((button) => {
    button.addEventListener('click', () => {
      const card = button.closest('.product-card');
      const flipped = card?.classList.toggle('is-flipped') || false;
      all('.turn-button', card).forEach((control) => control.setAttribute('aria-pressed', String(flipped)));
    });
  });

  // Accessible artwork lightbox with Escape and backdrop dismissal.
  const lightboxTriggers = all('[data-lightbox]');
  if (lightboxTriggers.length) {
    const modal = document.createElement('div');
    modal.className = 'lightbox';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Artwork detail');
    modal.innerHTML = '<div class="lightbox-dialog"><button class="lightbox-close" type="button" aria-label="Close artwork detail">×</button><img class="lightbox-image" alt=""><div class="lightbox-copy"><p class="eyebrow"></p><h2></h2><p class="lightbox-medium"></p><p class="lightbox-story"></p></div></div>';
    document.body.append(modal);
    const closeButton = one('.lightbox-close', modal);
    const lightboxImage = one('.lightbox-image', modal);
    let previousFocus = null;
    function closeLightbox() {
      modal.classList.remove('is-open');
      document.body.classList.remove('body-locked');
      if (previousFocus) previousFocus.focus();
    }
    lightboxTriggers.forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const source = one('img', trigger);
        if (!source) return;
        previousFocus = trigger;
        lightboxImage.src = source.currentSrc || source.src;
        lightboxImage.alt = source.alt;
        one('.lightbox-copy .eyebrow', modal).textContent = trigger.dataset.medium || 'Original artwork';
        one('.lightbox-copy h2', modal).textContent = trigger.dataset.title || source.alt;
        one('.lightbox-medium', modal).textContent = trigger.dataset.medium || '';
        one('.lightbox-story', modal).textContent = trigger.dataset.story || '';
        modal.classList.add('is-open');
        document.body.classList.add('body-locked');
        closeButton.focus();
      });
    });
    closeButton.addEventListener('click', closeLightbox);
    modal.addEventListener('click', (event) => { if (event.target === modal) closeLightbox(); });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && modal.classList.contains('is-open')) closeLightbox();
    });
  }

  const letterForm = one('.letter-form');
  if (letterForm) {
    letterForm.addEventListener('submit', () => {
      const seal = one('.wax-seal', letterForm);
      if (seal) {
        seal.classList.add('is-sealing');
        const label = one('.form-note', letterForm);
        if (label) label.textContent = 'Your letter is sealed and on its way.';
      }
    });
  }
})();
