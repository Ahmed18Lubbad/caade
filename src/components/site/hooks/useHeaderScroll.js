import { useEffect } from 'react';

export function useHeaderScroll(language, pageKind, section) {
  useEffect(() => {
    const updateHeader = () => {
      const header = document.querySelector('.site-header');
      const surface = header?.querySelector('.header-inner');
      if (!header || !surface) return;
      const compact = window.scrollY > 24;
      const detailPage = pageKind.indexOf('detail') === 0;
      header.classList.toggle('is-compact', compact);
      if (detailPage) {
        surface.style.setProperty('background-color', '#174b31', 'important');
        surface.style.setProperty(
          'background-image',
          'linear-gradient(112deg, #0b291b, #174b31 58%, #0b291b)',
          'important',
        );
      } else {
        surface.style.setProperty(
          'background-color',
          compact ? '#174b31' : 'transparent',
          'important',
        );
        surface.style.setProperty('background-image', 'none', 'important');
      }
      header.querySelectorAll('.brand-mark img').forEach((image) => {
        image.src = '/media/site/caade-logo-light.webp';
      });
      header.style.setProperty('--header-opacity', '0.25');
      header.style.setProperty('--header-light-opacity', '0.25');
    };
    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        updateHeader();
      });
    };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    updateHeader();
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [language, pageKind, section]);
}
