(() => {
  const menuButton = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('#site-nav');

  if (menuButton && navigation) {
    menuButton.addEventListener('click', () => {
      const expanded = menuButton.getAttribute('aria-expanded') === 'true';
      menuButton.setAttribute('aria-expanded', String(!expanded));
      navigation.classList.toggle('is-open', !expanded);
    });
  }

  document.querySelectorAll('[data-year]').forEach((element) => {
    element.textContent = new Date().getFullYear();
  });

  const filterButtons = document.querySelectorAll('[data-size-filter]');
  const products = document.querySelectorAll('.product-card[data-size]');
  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const size = button.dataset.sizeFilter;
      filterButtons.forEach((item) => {
        const selected = item === button;
        item.classList.toggle('is-active', selected);
        item.setAttribute('aria-pressed', String(selected));
      });
      products.forEach((product) => {
        product.hidden = size !== 'all' && product.dataset.size !== size;
      });
    });
  });

  const closeLightbox = () => {
    const lightbox = document.querySelector('.lightbox');
    if (!lightbox) return;
    lightbox.remove();
    document.body.style.overflow = '';
  };

  document.querySelectorAll('img[data-lightbox]').forEach((image) => {
    image.addEventListener('click', () => {
      if (!image.complete || image.naturalWidth === 0) return;
      closeLightbox();
      const lightbox = document.createElement('div');
      lightbox.className = 'lightbox';
      lightbox.setAttribute('role', 'dialog');
      lightbox.setAttribute('aria-modal', 'true');
      lightbox.setAttribute('aria-label', image.alt || 'Expanded artwork');
      const enlargedImage = document.createElement('img');
      enlargedImage.src = image.currentSrc || image.src;
      enlargedImage.alt = image.alt;
      const closeButton = document.createElement('button');
      closeButton.type = 'button';
      closeButton.setAttribute('aria-label', 'Close image');
      closeButton.textContent = '×';
      closeButton.addEventListener('click', closeLightbox);
      lightbox.addEventListener('click', (event) => {
        if (event.target === lightbox) closeLightbox();
      });
      lightbox.append(enlargedImage, closeButton);
      document.body.append(lightbox);
      document.body.style.overflow = 'hidden';
      closeButton.focus();
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeLightbox();
  });
})();
