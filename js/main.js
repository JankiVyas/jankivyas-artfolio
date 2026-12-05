(() => {
  'use strict';
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];

  // Load shared restored components first, then page-specific editorial refinements.
  const addStylesheet = (href, marker) => {
    if (one(`link[data-${marker}]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet'; link.href = href; link.dataset[marker] = '';
    document.head.append(link);
  };
  addStylesheet('css/restore.css', 'restoredStyles');
  addStylesheet('css/editorial.css', 'editorialStyles');

  // Shared site navigation and mobile menu.
  const nav = one('.site-nav');
  const menuButton = one('.menu-toggle');
  if (nav && menuButton) {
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
    nav.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) { closeMenu(); menuButton.focus(); }
    });
  }

  // Keep the first notebook archive consistent with the circular mandala studies.
  const notebookOne = one('#notebook-01');
  if (notebookOne && !one('.mandala-grid', notebookOne)) {
    const oldGrid = one('.mat-triptych', notebookOne);
    if (oldGrid) {
      const grid = document.createElement('div'); grid.className = 'mandala-grid';
      grid.setAttribute('aria-label', 'Thirty-two mandala study thumbnails coming soon');
      for (let index = 0; index < 32; index += 1) {
        const mat = document.createElement('div'); mat.className = 'archive-mat square';
        mat.setAttribute('aria-label', `Mandala study ${String(index + 1).padStart(2, '0')} coming soon`);
        mat.innerHTML = '<span>Coming Soon</span>'; grid.append(mat);
      }
      oldGrid.replaceWith(grid);
    }
  }

  // Missing image assets remain graceful placeholders rather than broken-image icons.
  all('img').forEach(image => {
    const markMissing = () => {
      image.classList.add('is-missing');
      image.closest('.art-image-frame,.portrait-frame,.art-mat')?.classList.add('is-missing');
    };
    if (image.complete && image.naturalWidth === 0) markMissing();
    image.addEventListener('error', markMissing, { once: true });
  });

  // FLIP collection filtering: measure, apply visibility, then animate layout changes.
  const grid = one('[data-collection-grid]');
  const filterGroup = one('[data-collection-filters]');
  if (grid && filterGroup) {
    const cards = all('.collection-card', grid);
    const status = one('.filter-status');
    filterGroup.addEventListener('click', event => {
      const button = event.target.closest('[data-theme-filter]');
      if (!button) return;
      const theme = button.dataset.themeFilter;
      const first = new Map(cards.map(card => [card, card.getBoundingClientRect()]));
      cards.forEach(card => { card.hidden = theme !== 'all' && card.dataset.theme !== theme; });
      all('[data-theme-filter]', filterGroup).forEach(candidate => {
        const active = candidate === button;
        candidate.classList.toggle('is-active', active);
        candidate.setAttribute('aria-pressed', String(active));
      });
      cards.forEach(card => {
        if (card.hidden) return;
        const before = first.get(card); const after = card.getBoundingClientRect();
        const dx = before.left - after.left; const dy = before.top - after.top;
        if (dx || dy) {
          card.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }], {
            duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 420,
            easing: 'cubic-bezier(.2,.72,.24,1)'
          });
        }
      });
      const label = button.textContent.trim();
      if (status) status.textContent = theme === 'all' ? 'Showing all works.' : `Showing ${label} works.`;
    });
  }

  // A small CSS-background loupe follows pointer movement on hero works (one RAF per frame).
  const loupeSupported = matchMedia('(hover: hover) and (pointer: fine)').matches;
  all('[data-loupe] .art-mat').forEach(mat => {
    const img = one('img', mat);
    if (!img) return;
    const lens = document.createElement('span'); lens.className = 'loupe-lens'; lens.setAttribute('aria-hidden', 'true'); mat.append(lens);
    let frame = 0; let point = null;
    const paint = () => {
      frame = 0; if (!point) return;
      const rect = mat.getBoundingClientRect();
      const x = point.clientX - rect.left; const y = point.clientY - rect.top;
      lens.style.left = `${x}px`; lens.style.top = `${y}px`;
      lens.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
      lens.style.backgroundSize = `${rect.width * 2.5}px auto`;
      lens.style.backgroundPosition = `${-x * 1.5}px ${-y * 1.5}px`;
    };
    mat.addEventListener('pointerenter', event => {
      if (!loupeSupported || event.pointerType !== 'mouse') return;
      point = event; mat.closest('[data-loupe]')?.classList.add('is-loupe-active');
    });
    mat.addEventListener('pointermove', event => {
      if (!loupeSupported || event.pointerType !== 'mouse') return;
      point = event; if (!frame) frame = requestAnimationFrame(paint);
    });
    mat.addEventListener('pointerleave', () => {
      point = null; mat.closest('[data-loupe]')?.classList.remove('is-loupe-active');
    });
    if (!loupeSupported) {
      const toggle = document.createElement('button'); toggle.type = 'button'; toggle.className = 'loupe-toggle'; toggle.textContent = 'Inspect detail';
      toggle.setAttribute('aria-pressed', 'false'); mat.append(toggle);
      toggle.addEventListener('click', () => {
        const active = toggle.getAttribute('aria-pressed') !== 'true';
        toggle.setAttribute('aria-pressed', String(active));
        mat.closest('[data-loupe]')?.classList.toggle('is-loupe-active', active);
        if (active) { const rect = mat.getBoundingClientRect(); point = { clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 }; paint(); }
      });
    }
  });

  // Story Portal modal with keyboard dismissal, focus return and physical-scale wall preview.
  const artworkTriggers = all('.artwork-open');
  if (artworkTriggers.length) {
    const modal = document.createElement('div'); modal.className = 'story-modal';
    modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-label', 'Artwork story');
    modal.innerHTML = '<div class="story-dialog"><button class="story-close" type="button" aria-label="Close artwork details">×</button><div class="story-image-wrap"><div class="art-mat"><img class="story-image" alt=""><span class="art-placeholder"></span></div></div><div class="story-copy"><p class="eyebrow">A closer look</p><h2></h2><p class="story-medium"></p><p class="story-note"></p><button class="story-wall-toggle" type="button" aria-pressed="false">See on a Studio Wall</button><div class="wall-scene" aria-label="Artwork displayed on a warm studio wall"><div class="wall-art"><img class="wall-image" alt=""><span class="art-placeholder"></span></div><span class="wall-scale"></span></div></div></div>';
    document.body.append(modal);
    const closeButton = one('.story-close', modal); let returnFocus = null;
    const closeModal = () => {
      modal.classList.remove('is-open'); document.body.classList.remove('body-locked');
      one('.wall-scene', modal).classList.remove('is-visible');
      one('.story-wall-toggle', modal).setAttribute('aria-pressed', 'false');
      returnFocus?.focus();
    };
    artworkTriggers.forEach(trigger => trigger.addEventListener('click', () => {
      const card = trigger.closest('.artwork-card'); if (!card) return;
      const source = card.dataset.image || one('img', trigger)?.getAttribute('src') || '';
      const image = one('.story-image', modal); const wallImage = one('.wall-image', modal);
      image.src = source; wallImage.src = source;
      image.alt = one('img', trigger)?.alt || card.dataset.title || 'Artwork preview'; wallImage.alt = image.alt;
      one('.story-image-wrap .art-placeholder', modal).textContent = one('.art-placeholder', trigger)?.textContent || 'Artwork image will appear here';
      one('.wall-art .art-placeholder', modal).textContent = one('.art-placeholder', trigger)?.textContent || 'Artwork preview';
      one('.story-copy h2', modal).textContent = card.dataset.title || 'A study from the collection';
      one('.story-medium', modal).textContent = card.dataset.medium || 'Original artwork';
      one('.story-note', modal).textContent = card.dataset.story || 'A small note from the studio.';
      one('.wall-scale', modal).textContent = `${card.dataset.size || 'Original'} · shown at approximate proportional scale`;
      returnFocus = trigger; modal.classList.add('is-open'); document.body.classList.add('body-locked'); closeButton.focus();
    }));
    one('.story-wall-toggle', modal).addEventListener('click', event => {
      const button = event.currentTarget; const active = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', String(active));
      one('.wall-scene', modal).classList.toggle('is-visible', active);
      button.textContent = active ? 'Return to the artwork' : 'See on a Studio Wall';
    });
    closeButton.addEventListener('click', closeModal);
    modal.addEventListener('click', event => { if (event.target === modal) closeModal(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && modal.classList.contains('is-open')) closeModal(); });
  }

  // Keep the simple breathing prompt usable on any retained page that includes it.
  const breathe = one('.breathe-toggle'); const focus = one('.focus-chamber');
  if (breathe && focus) breathe.addEventListener('click', () => {
    const active = breathe.getAttribute('aria-pressed') !== 'true'; breathe.setAttribute('aria-pressed', String(active));
    breathe.textContent = active ? 'Return to the gallery' : 'Pause & Breathe With This Piece';
    focus.classList.toggle('is-breathing', active);
  });
})();
