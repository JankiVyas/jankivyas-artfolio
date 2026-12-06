(() => {
  'use strict';

  const animateFamilyDrawing = () => {
    const path = document.querySelector('[data-family-line]');
    if (!path) return;

    fetch('assets/onelinedrawing/family.svg')
      .then(response => {
        if (!response.ok) throw new Error('The family drawing could not be loaded.');
        return response.text();
      })
      .then(source => {
        const sourceSvg = new DOMParser().parseFromString(source, 'image/svg+xml');
        const sourcePath = sourceSvg.querySelector('path');
        if (!sourcePath) throw new Error('The family drawing path is missing.');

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

  document.addEventListener('DOMContentLoaded', animateFamilyDrawing);
})();
