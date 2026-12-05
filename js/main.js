(() => {
  'use strict';
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];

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

  const filters = { mood: 'all', room: 'all' };
  const moodCopy = {
    all: { title: 'Visual Grounding & Breath', medium: 'Ink on archival paper · 30 × 30 cm', reflection: 'A steady center can make room for everything that moves around it.', result: 'Take your time. Begin anywhere.' },
    grounded: { title: 'Grounded & Earthy', medium: 'Earth pigments & ink · 24 × 30 cm', reflection: 'Find a little steadiness in the warmth of the earth and the forms that grow from it.', result: 'A few works for Grounded & Earthy. Follow the one that holds your attention.' },
    restorative: { title: 'Restorative & Alive', medium: 'Watercolor on archival paper · A5', reflection: 'A small reminder that life keeps opening, often in its own unhurried time.', result: 'A few works for Restorative & Alive. Follow the one that holds your attention.' },
    contemplative: { title: 'Contemplative & Deep', medium: 'Fine ink study · 30 × 30 cm', reflection: 'Let the quiet repetition of a line invite you a little further inward.', result: 'A few works for Contemplative & Deep. Follow the one that holds your attention.' },
    playful: { title: 'Playful & Spontaneous', medium: 'Ink & color study · 21 × 29 cm', reflection: 'There is room here for the unexpected mark, and for delight in what follows.', result: 'A few works for Playful & Spontaneous. Follow the one that holds your attention.' }
  };
  function updateFilters() {
    let visible = 0;
    all('.room').forEach((room) => {
      const roomCards = all('.art-card', room);
      let matchingIndex = 0;
      roomCards.forEach((card) => {
        const moods = (card.dataset.mood || '').split(/\s+/);
        const matchesMood = filters.mood === 'all' || moods.includes(filters.mood);
        const matchesRoom = filters.room === 'all' || room.dataset.room === filters.room;
        const inInitialSet = matchingIndex < 4;
        if (matchesMood && matchesRoom) matchingIndex += 1;
        const showMore = room.classList.contains('is-expanded');
        const show = matchesMood && matchesRoom && (inInitialSet || showMore);
        card.hidden = !show;
        if (show) visible += 1;
      });
      const hasVisible = roomCards.some((card) => !card.hidden);
      room.hidden = !hasVisible;
      const toggle = one('.room-toggle', room);
      if (toggle) {
        const matchingCount = roomCards.filter((card) => filters.mood === 'all' || (card.dataset.mood || '').split(/\s+/).includes(filters.mood)).length;
        toggle.hidden = matchingCount <= 4 || (filters.room !== 'all' && filters.room !== room.dataset.room);
      }
    });
    const empty = one('[data-empty-state]');
    if (empty) empty.hidden = visible > 0;
    const result = one('.oracle-result');
    if (result) result.textContent = moodCopy[filters.mood]?.result || moodCopy.all.result;
    const focus = moodCopy[filters.mood] || moodCopy.all;
    const focusTitle = one('#focus-title');
    const focusMedium = one('.focus-medium');
    const focusReflection = one('.focus-reflection');
    if (focusTitle) focusTitle.textContent = focus.title;
    if (focusMedium) focusMedium.textContent = focus.medium;
    if (focusReflection) focusReflection.textContent = focus.reflection;
  }
  all('[data-filter-group]').forEach((group) => {
    group.addEventListener('click', (event) => {
      const button = event.target.closest('[data-filter-value]');
      if (!button) return;
      const kind = group.dataset.filterGroup;
      if (!(kind in filters)) return;
      filters[kind] = button.dataset.filterValue;
      all('[data-filter-value]', group).forEach((item) => {
        const active = item === button;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      all('.room').forEach((room) => room.classList.remove('is-expanded'));
      all('.room-toggle').forEach((toggle) => toggle.setAttribute('aria-expanded', 'false'));
      updateFilters();
    });
  });
  all('.room-toggle').forEach((button) => {
    button.addEventListener('click', () => {
      const room = button.closest('.room');
      const expanded = !room.classList.contains('is-expanded');
      room.classList.toggle('is-expanded', expanded);
      button.setAttribute('aria-expanded', String(expanded));
      button.textContent = expanded ? 'Show fewer works ↑' : 'View all works in this room →';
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

  const divider = one('.line-divider');
  const stroke = one('.ink-line path');
  if (divider && stroke) {
    const length = stroke.getTotalLength();
    stroke.style.strokeDasharray = `${length} ${length}`;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const drawStroke = () => {
      if (reduceMotion) {
        stroke.style.strokeDashoffset = '0';
        return;
      }
      const rect = divider.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, (window.innerHeight * 0.88 - rect.top) / (rect.height + window.innerHeight * 0.7)));
      stroke.style.strokeDashoffset = String(length * (1 - progress));
      divider.classList.toggle('is-drawn', progress > 0.96);
    };
    window.addEventListener('scroll', drawStroke, { passive: true });
    window.addEventListener('resize', drawStroke);
    drawStroke();
  }
  if (one('.room')) updateFilters();
})();
