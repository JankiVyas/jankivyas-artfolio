(() => {
  'use strict';

  const ART_PATH = 'assets/onelinedrawing/family_oneline_animated.svg';
  const VIEWBOX = '0 0 816 1120.64';
  const categories = [
    { key: 'faces', label: 'Faces & Figures', titles: ['A quiet profile', 'Two in conversation', 'A familiar face', 'The thoughtful gaze', 'A moment together'] },
    { key: 'botanicals', label: 'Botanicals', titles: ['A small wildflower', 'Leaves reaching', 'The garden stem', 'Petals at rest', 'A climbing vine'] },
    { key: 'objects', label: 'Everyday Objects', titles: ['A cup, slowly', 'The well-loved chair', 'A Sunday vase', 'Things on the table', 'An open window'] }
  ];
  const poems = [
    'Stay with the line. Notice where it wanders, and where it returns.',
    'A small pause for looking closely at an ordinary wonder.',
    'One continuous gesture, made slowly and with care.'
  ];
  const studies = Array.from({ length: 100 }, (_, index) => {
    const category = categories[index % categories.length];
    const number = index + 1;
    return {
      number,
      category: category.key,
      categoryLabel: category.label,
      title: category.titles[Math.floor(index / categories.length) % category.titles.length],
      featured: [1, 8, 17, 26, 40, 55, 73, 88, 100].includes(number),
      poem: poems[index % poems.length]
    };
  });

  const numberLabel = number => String(number).padStart(3, '0');
  const svgElement = (name, attributes = {}) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name);
    Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
    return node;
  };

  // Deterministic, editable placeholder drawings until the finished SVGs are uploaded.
  const placeholderPath = number => {
    const points = [];
    const seed = number * 1.61803398875;
    const count = 30;
    for (let i = 0; i <= count; i += 1) {
      const t = i / count;
      const x = 95 + t * 626 + Math.sin(t * Math.PI * (2 + number % 4) + seed) * (38 + number % 23);
      const y = 130 + t * 850 + Math.sin(t * Math.PI * (3 + number % 5) + seed * 1.7) * (48 + number % 31);
      points.push([x, y]);
    }
    let d = `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
    for (let i = 1; i < points.length - 1; i += 1) {
      const midX = (points[i][0] + points[i + 1][0]) / 2;
      const midY = (points[i][1] + points[i + 1][1]) / 2;
      d += ` Q ${points[i][0].toFixed(1)} ${points[i][1].toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`;
    }
    const last = points[points.length - 1];
    return `${d} T ${last[0].toFixed(1)} ${last[1].toFixed(1)}`;
  };

  const makePlaceholderSvg = (number, className = '') => {
    const svg = svgElement('svg', {
      viewBox: VIEWBOX,
      role: 'img',
      'aria-label': `Continuous curving-line placeholder for study ${numberLabel(number)}`
    });
    if (className) svg.setAttribute('class', className);
    const path = svgElement('path', { d: placeholderPath(number), class: 'study-line' });
    svg.append(path);
    return svg;
  };

  const prepareDrawnPath = path => {
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '2.1');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    path.classList.add('study-line');
    try {
      const length = path.getTotalLength();
      path.style.setProperty('--line-length', length);
      path.style.strokeDasharray = `${length}`;
      path.style.strokeDashoffset = `${length}`;
    } catch (_) {
      // Keep the illustration visible if a browser cannot measure the path.
    }
  };

  // Copies the pen-timing keyframes (draw/fade) out of the SVG file so the
  // line is drawn at an even speed. Returns false if they are not found.
  const injectPenKeyframes = cssText => {
    if (document.getElementById('family-pen-keyframes')) return true;
    let out = '';
    ['draw', 'fade'].forEach(name => {
      const start = cssText.indexOf(`@keyframes ${name}{`);
      if (start === -1) return;
      let depth = 0, end = -1;
      for (let i = cssText.indexOf('{', start); i < cssText.length; i++) {
        if (cssText[i] === '{') depth++;
        else if (cssText[i] === '}' && --depth === 0) { end = i + 1; break; }
      }
      if (end > -1) out += cssText.slice(start, end).replace(`@keyframes ${name}`, `@keyframes family-${name}`);
    });
    if (!out.includes('family-draw')) return false;
    const style = document.createElement('style');
    style.id = 'family-pen-keyframes';
    style.textContent = out;
    document.head.append(style);
    return true;
  };

  const loadFamilyArt = async () => {
    const target = document.querySelector('[data-family-art]');
    if (!target) return null;
    try {
      const response = await fetch(ART_PATH);
      if (!response.ok) throw new Error(`Could not load ${ART_PATH}`);
      const source = new DOMParser().parseFromString(await response.text(), 'image/svg+xml');
      const sourceRoot = source.documentElement;
      const viewBox = sourceRoot.getAttribute('viewBox') || VIEWBOX;
      target.setAttribute('viewBox', viewBox);
      target.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      const penTiming = injectPenKeyframes(source.querySelector('style')?.textContent || '');
      const paths = [...source.querySelectorAll('path[d]')];
      if (!paths.length) throw new Error('The family SVG has no drawable paths.');
      paths.forEach(sourcePath => {
        const path = svgElement('path', { d: sourcePath.getAttribute('d') });
        prepareDrawnPath(path);
        if (penTiming) {
          path.setAttribute('pathLength', '1');
          path.style.strokeDasharray = '1 2';
          path.style.strokeDashoffset = '1';
          path.style.animation = 'family-draw 20s linear infinite, family-fade 20s linear infinite';
        }
        target.append(path);
      });
      return target;
    } catch (error) {
      console.error('Family line illustration could not be loaded:', error);
      target.replaceWith(makePlaceholderSvg(1, 'family-hero-svg'));
      return document.querySelector('[data-family-art]') || document.querySelector('.family-hero-svg');
    }
  };

  const initArchive = familyArtwork => {
    const grid = document.querySelector('[data-study-grid]');
    const modal = document.querySelector('[data-study-lightbox]');
    if (!grid || !modal) return;

    const art = modal.querySelector('[data-lightbox-art]');
    const numberText = modal.querySelector('[data-lightbox-number]');
    const titleText = modal.querySelector('[data-lightbox-title]');
    const poemText = modal.querySelector('[data-lightbox-poem]');
    const closeButton = modal.querySelector('[data-lightbox-close]');
    let returnFocus = null;

    studies.forEach(study => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'study-card';
      card.dataset.category = study.category;
      card.dataset.featured = String(study.featured);
      card.setAttribute('aria-label', `Open study ${numberLabel(study.number)}: ${study.title}`);
      const thumbnail = study.number === 1 && familyArtwork
        ? familyArtwork.cloneNode(true)
        : makePlaceholderSvg(study.number);
      thumbnail.removeAttribute('data-family-art');
      thumbnail.setAttribute('aria-hidden', 'true');
      thumbnail.classList.add('study-card-art');
      const meta = document.createElement('span');
      meta.className = 'study-card-meta';
      const index = document.createElement('span');
      index.className = 'study-card-number';
      index.textContent = numberLabel(study.number);
      const featured = document.createElement('span');
      featured.className = 'study-card-featured';
      featured.textContent = study.featured ? 'Selected study' : study.categoryLabel;
      const title = document.createElement('span');
      title.className = 'study-card-title';
      title.textContent = study.title;
      meta.append(index, featured);
      card.append(thumbnail, meta, title);
      card.addEventListener('click', () => openStudy(study, card));
      grid.append(card);
    });

    const openStudy = (study, trigger) => {
      returnFocus = trigger;
      numberText.textContent = `Study ${numberLabel(study.number)} · ${study.categoryLabel}`;
      titleText.textContent = study.title;
      poemText.textContent = study.poem;
      art.replaceChildren();
      const modalArtwork = study.number === 1 && familyArtwork
        ? familyArtwork.cloneNode(true)
        : makePlaceholderSvg(study.number, 'modal-study-svg');
      modalArtwork.removeAttribute('data-family-art');
      modalArtwork.classList.add('modal-study-svg');
      modalArtwork.setAttribute('aria-label', `${study.title}, a continuous-line drawing`);
      art.append(modalArtwork);
      modal.hidden = false;
      document.body.classList.add('study-modal-open');
      closeButton.focus();
    };

    const closeModal = () => {
      if (modal.hidden) return;
      modal.hidden = true;
      document.body.classList.remove('study-modal-open');
      if (returnFocus) returnFocus.focus();
    };

    closeButton.addEventListener('click', closeModal);
    modal.addEventListener('click', event => {
      if (event.target === modal) closeModal();
    });
    document.addEventListener('keydown', event => {
      if (modal.hidden) return;
      if (event.key === 'Escape') {
        closeModal();
        return;
      }
      if (event.key === 'Tab') {
        const focusable = [...modal.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')];
        if (focusable.length && event.shiftKey && document.activeElement === focusable[0]) {
          event.preventDefault();
          focusable[focusable.length - 1].focus();
        } else if (focusable.length && !event.shiftKey && document.activeElement === focusable[focusable.length - 1]) {
          event.preventDefault();
          focusable[0].focus();
        }
      }
    });

    document.querySelectorAll('[data-study-filter]').forEach(button => {
      button.addEventListener('click', () => {
        const filter = button.dataset.studyFilter;
        document.querySelectorAll('[data-study-filter]').forEach(item => {
          const active = item === button;
          item.classList.toggle('is-active', active);
          item.setAttribute('aria-pressed', String(active));
        });
        grid.querySelectorAll('.study-card').forEach(card => {
          card.hidden = filter !== 'all' && (filter === 'featured'
            ? card.dataset.featured !== 'true'
            : card.dataset.category !== filter);
        });
      });
    });
  };

  document.addEventListener('DOMContentLoaded', async () => {
    const familyArtwork = await loadFamilyArt();
    initArchive(familyArtwork);
  });
})();
