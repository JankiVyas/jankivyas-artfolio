(() => {
  'use strict';
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];

  // Load the recovered component styles without requiring edits to each page head.
  if (!one('link[data-restored-styles]')) {
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = 'css/restore.css';
    stylesheet.dataset.restoredStyles = '';
    document.head.append(stylesheet);
  }

  // Keep the six-link navigation identical and mark the active page on every document.
  const nav = one('.site-nav');
  const menuButton = one('.menu-toggle');
  if (nav) {
    const activePage = location.pathname.split('/').pop() || 'index.html';
    const links = [
      ['Gallery', 'index.html'],
      ['Sketchbook', 'sketchbook.html'],
      ['Shop', 'shop.html'],
      ['About', 'about.html'],
      ['Connect', 'connect.html']
    ];
    nav.replaceChildren(...links.map(([label, href]) => {
      const link = document.createElement('a');
      link.href = href;
      link.textContent = label;
      if (href === activePage) link.setAttribute('aria-current', 'page');
      return link;
    }), Object.assign(document.createElement('a'), {
      href: 'https://jankivyas.github.io/',
      className: 'main-portfolio',
      textContent: '← Main Portfolio'
    }));
    if (menuButton) {
      const closeMenu = () => {
        nav.classList.remove('is-open');
        menuButton.setAttribute('aria-expanded', 'false');
        menuButton.setAttribute('aria-label', 'Open navigation');
      };
      menuButton.addEventListener('click', () => {
        const open = menuButton.getAttribute('aria-expanded') !== 'true';
        menuButton.setAttribute('aria-expanded', String(open));
        menuButton.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
        nav.classList.toggle('is-open', open);
      });
      nav.addEventListener('click', (event) => {
        if (event.target.closest('a')) closeMenu();
      });
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && nav.classList.contains('is-open')) {
          closeMenu();
          menuButton.focus();
        }
      });
    }
  }

  // Rebuild the first notebook's thumbnail archive while leaving notebooks 02–06 untouched.
  const notebookOne = one('#notebook-01');
  if (notebookOne) {
    const eyebrow = one('.notebook-eyebrow', notebookOne);
    if (eyebrow) eyebrow.classList.add('mandala-eyebrow');
    const oldGrid = one('.mat-triptych', notebookOne);
    if (oldGrid) {
      const grid = document.createElement('div');
      grid.className = 'mandala-grid';
      grid.setAttribute('aria-label', 'Thirty-two mandala study thumbnails coming soon');
      for (let index = 0; index < 32; index += 1) {
        const mat = document.createElement('div');
        mat.className = 'archive-mat square';
        mat.setAttribute('aria-label', `Mandala study ${String(index + 1).padStart(2, '0')} coming soon`);
        const label = document.createElement('span');
        label.textContent = 'Coming Soon';
        mat.append(label);
        grid.append(mat);
      }
      oldGrid.replaceWith(grid);
    }
  }

  // Missing image assets become archival mat frames, never browser broken-image icons.
  all('img').forEach((image) => {
    const markMissing = () => {
      image.classList.add('is-missing');
      image.closest('.art-image-frame')?.classList.add('is-missing');
      image.closest('.portrait-frame')?.classList.add('is-missing');
    };
    if (image.complete && image.naturalWidth === 0) markMissing();
    image.addEventListener('error', markMissing, { once: true });
  });

  // Gallery filters use independent mood and room dimensions; shop filters use room and size.
  const filters = { mood: 'all', room: 'all', size: 'all' };
  function updateGallery() {
    let visibleCount = 0;
    all('.room').forEach((room) => {
      let matched = 0;
      const cards = all('.art-card', room);
      cards.forEach((card) => {
        const moods = (card.dataset.mood || '').split(/\s+/);
        const moodMatch = filters.mood === 'all' || moods.includes(filters.mood);
        const roomMatch = filters.room === 'all' || room.dataset.room === filters.room;
        const withinInitial = matched < 4;
        if (moodMatch && roomMatch) matched += 1;
        const show = moodMatch && roomMatch && (withinInitial || room.classList.contains('is-expanded'));
        card.hidden = !show;
        if (show) visibleCount += 1;
      });
      room.hidden = !cards.some((card) => !card.hidden);
      const toggle = one('.room-toggle', room);
      if (toggle) {
        const possible = cards.filter((card) => filters.mood === 'all' || (card.dataset.mood || '').split(/\s+/).includes(filters.mood)).length;
        toggle.hidden = possible <= 4 || (filters.room !== 'all' && filters.room !== room.dataset.room);
      }
    });
    const empty = one('[data-empty-state]');
    if (empty) empty.hidden = visibleCount > 0;
    const copy = one('.oracle-result');
    if (copy && filters.mood !== 'all') copy.textContent = `A few works for ${filters.mood}. Follow the one that holds your attention.`;
    else if (copy) copy.textContent = 'Take your time. Begin anywhere.';
  }
  function updateShop() {
    let visible = 0;
    all('.shop-grid .product-card').forEach((card) => {
      const roomMatch = filters.room === 'all' || card.dataset.room === filters.room;
      const sizeMatch = filters.size === 'all' || card.dataset.size === filters.size;
      card.hidden = !(roomMatch && sizeMatch);
      if (!card.hidden) visible += 1;
    });
    const empty = one('.shop-grid + [data-empty-state]') || one('[data-empty-state]');
    if (empty) empty.hidden = visible > 0;
  }
  all('[data-filter-group]').forEach((group) => {
    group.addEventListener('click', (event) => {
      const button = event.target.closest('[data-filter-value]');
      if (!button) return;
      const type = group.dataset.filterGroup;
      if (!(type in filters)) return;
      filters[type] = button.dataset.filterValue;
      all('[data-filter-value]', group).forEach((candidate) => {
        const active = candidate === button;
        candidate.classList.toggle('is-active', active);
        candidate.setAttribute('aria-pressed', String(active));
      });
      all('.room').forEach((room) => room.classList.remove('is-expanded'));
      if (one('.shop-grid')) updateShop();
      else updateGallery();
    });
  });
  all('.room-toggle').forEach((button) => {
    button.addEventListener('click', () => {
      const room = button.closest('.room');
      const expanded = !room.classList.contains('is-expanded');
      room.classList.toggle('is-expanded', expanded);
      button.setAttribute('aria-expanded', String(expanded));
      button.textContent = expanded ? 'Show fewer works ↑' : 'View all works in this room →';
      updateGallery();
    });
  });
  if (one('.room')) updateGallery();
  if (one('.shop-grid')) updateShop();

  // Flip both sides of each postcard with matching pressed state.
  all('.turn-button').forEach((button) => {
    button.addEventListener('click', () => {
      const card = button.closest('.product-card');
      const flipped = card.classList.toggle('is-flipped');
      all('.turn-button', card).forEach((control) => control.setAttribute('aria-pressed', String(flipped)));
    });
  });

  const breathe = one('.breathe-toggle');
  const focus = one('.focus-chamber');
  if (breathe && focus) {
    breathe.addEventListener('click', () => {
      const active = breathe.getAttribute('aria-pressed') !== 'true';
      breathe.setAttribute('aria-pressed', String(active));
      breathe.textContent = active ? 'Return to the gallery' : 'Pause & Breathe With This Piece';
      focus.classList.toggle('is-breathing', active);
      const instruction = one('.breath-instruction', focus);
      if (instruction) instruction.textContent = active ? 'Inhale 4 · hold 7 · exhale 8' : 'A gentle 4 · 7 · 8 breathing rhythm';
    });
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

  // Scroll-drawn SVG flourish, with a reduced-motion fallback.
  const divider = one('.line-divider');
  const stroke = one('.ink-line path');
  if (divider && stroke && stroke.getTotalLength) {
    const length = stroke.getTotalLength();
    stroke.style.strokeDasharray = `${length} ${length}`;
    const draw = () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        stroke.style.strokeDashoffset = '0';
        return;
      }
      const rect = divider.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, (innerHeight * .88 - rect.top) / (rect.height + innerHeight * .7)));
      stroke.style.strokeDashoffset = String(length * (1 - progress));
      divider.classList.toggle('is-drawn', progress > .96);
    };
    addEventListener('scroll', draw, { passive: true });
    addEventListener('resize', draw);
    draw();
  }

  // Accessible artwork lightbox: gracefully ignores artwork placeholders.
  const triggers = all('[data-lightbox]');
  if (triggers.length) {
    const modal = document.createElement('div');
    modal.className = 'lightbox';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Artwork detail');
    modal.innerHTML = '<div class="lightbox-dialog"><button class="lightbox-close" type="button" aria-label="Close artwork detail">×</button><img class="lightbox-image" alt=""><div class="lightbox-copy"><p class="eyebrow"></p><h2></h2><p class="lightbox-medium"></p><p class="lightbox-story"></p></div></div>';
    document.body.append(modal);
    const close = one('.lightbox-close', modal);
    let previousFocus;
    const dismiss = () => {
      modal.classList.remove('is-open');
      document.body.classList.remove('body-locked');
      previousFocus?.focus();
    };
    triggers.forEach((trigger) => trigger.addEventListener('click', () => {
      const image = one('img', trigger);
      if (!image || image.classList.contains('is-missing') || image.naturalWidth === 0) return;
      previousFocus = trigger;
      const large = one('.lightbox-image', modal);
      large.src = image.currentSrc || image.src;
      large.alt = image.alt;
      one('.lightbox-copy .eyebrow', modal).textContent = trigger.dataset.medium || 'Original artwork';
      one('.lightbox-copy h2', modal).textContent = trigger.dataset.title || image.alt;
      one('.lightbox-medium', modal).textContent = trigger.dataset.medium || '';
      one('.lightbox-story', modal).textContent = trigger.dataset.story || '';
      modal.classList.add('is-open');
      document.body.classList.add('body-locked');
      close.focus();
    }));
    close.addEventListener('click', dismiss);
    modal.addEventListener('click', (event) => { if (event.target === modal) dismiss(); });
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && modal.classList.contains('is-open')) dismiss(); });
  }

  const letterForm = one('.letter-form');
  if (letterForm) {
    letterForm.addEventListener('submit', () => {
      one('.wax-seal', letterForm)?.classList.add('is-sealing');
      const note = one('.form-note', letterForm);
      if (note) note.textContent = 'Your letter is sealed and on its way.';
    });
  }
})();
