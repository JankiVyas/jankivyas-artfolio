(() => {
  const menuButton = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('#site-nav');

  if (menuButton && navigation) {
    const closeMenu = () => {
      navigation.classList.remove('is-open');
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', 'Open navigation');
    };
    menuButton.addEventListener('click', () => {
      const expanded = menuButton.getAttribute('aria-expanded') === 'true';
      menuButton.setAttribute('aria-expanded', String(!expanded));
      menuButton.setAttribute('aria-label', expanded ? 'Open navigation' : 'Close navigation');
      navigation.classList.toggle('is-open', !expanded);
    });
    navigation.addEventListener('click', (event) => {
      if (event.target.closest('a') && window.matchMedia('(max-width: 980px)').matches) closeMenu();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && navigation.classList.contains('is-open')) {
        closeMenu();
        menuButton.focus();
      }
    });
  }

  // Handle any number of independent filter groups, including the shop's paired filters.
  const filterGroups = document.querySelectorAll('[data-filter-group]');
  const filterableCards = document.querySelectorAll('[data-collection], [data-size][data-collection]');
  const filters = new Map();
  filterGroups.forEach((group) => {
    filters.set(group.dataset.filterGroup, 'all');
    group.querySelectorAll('[data-filter-value]').forEach((button) => {
      button.addEventListener('click', () => {
        filters.set(group.dataset.filterGroup, button.dataset.filterValue);
        group.querySelectorAll('[data-filter-value]').forEach((item) => {
          const selected = item === button;
          item.classList.toggle('is-active', selected);
          item.setAttribute('aria-pressed', String(selected));
        });
        updateFilteredCards();
      });
    });
  });

  function updateFilteredCards() {
    let visibleCount = 0;
    filterableCards.forEach((card) => {
      const collection = filters.get('collection') || 'all';
      const size = filters.get('size') || 'all';
      const matchesCollection = collection === 'all' || card.dataset.collection === collection;
      const matchesSize = size === 'all' || card.dataset.size === size;
      card.hidden = !(matchesCollection && matchesSize);
      if (!card.hidden) visibleCount += 1;
    });
    document.querySelectorAll('[data-empty-state]').forEach((message) => {
      message.hidden = visibleCount !== 0;
    });
  }

  // Missing image assets retain their mat-board frame and show a quiet placeholder.
  document.querySelectorAll('.art-image-frame img').forEach((image) => {
    const markMissing = () => image.closest('.art-image-frame')?.classList.add('is-missing');
    if (image.complete && image.naturalWidth === 0) markMissing();
    image.addEventListener('error', markMissing, { once: true });
  });

  let previousFocus = null;
  const closeLightbox = () => {
    const lightbox = document.querySelector('.lightbox');
    if (!lightbox) return;
    lightbox.remove();
    document.body.style.overflow = '';
    previousFocus?.focus();
    previousFocus = null;
  };

  document.querySelectorAll('[data-lightbox]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const sourceImage = trigger.querySelector('img');
      if (!sourceImage || !sourceImage.complete || sourceImage.naturalWidth === 0) return;
      closeLightbox();
      previousFocus = trigger;
      const lightbox = document.createElement('section');
      lightbox.className = 'lightbox';
      lightbox.setAttribute('role', 'dialog');
      lightbox.setAttribute('aria-modal', 'true');
      lightbox.setAttribute('aria-labelledby', 'lightbox-title');
      const imageWrap = document.createElement('div');
      imageWrap.className = 'lightbox-image-wrap';
      const enlargedImage = document.createElement('img');
      enlargedImage.src = trigger.dataset.full || sourceImage.currentSrc || sourceImage.src;
      enlargedImage.alt = sourceImage.alt;
      imageWrap.append(enlargedImage);
      const copy = document.createElement('div');
      copy.className = 'lightbox-copy';
      const eyebrow = document.createElement('p');
      eyebrow.className = 'eyebrow';
      eyebrow.textContent = 'A closer look';
      const heading = document.createElement('h2');
      heading.id = 'lightbox-title';
      heading.textContent = trigger.dataset.title || sourceImage.alt || 'Artwork';
      const dimensions = document.createElement('p');
      dimensions.className = 'dimensions';
      dimensions.textContent = trigger.dataset.medium || trigger.dataset.dimensions || '';
      const story = document.createElement('p');
      story.className = 'story';
      story.textContent = trigger.dataset.story || '';
      copy.append(eyebrow, heading, dimensions, story);
      const closeButton = document.createElement('button');
      closeButton.type = 'button';
      closeButton.className = 'lightbox-close';
      closeButton.setAttribute('aria-label', 'Close image');
      closeButton.textContent = '×';
      closeButton.addEventListener('click', closeLightbox);
      lightbox.addEventListener('click', (event) => {
        if (event.target === lightbox) closeLightbox();
      });
      lightbox.append(imageWrap, copy, closeButton);
      document.body.append(lightbox);
      document.body.style.overflow = 'hidden';
      closeButton.focus();
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeLightbox();
  });
})();
