// Adjust the fixed header background as the visitor scrolls down the page.
(() => {
  let framePending = false;
  const updateHeader = () => {
    framePending = false;
    // LegacyPage replaces the header markup during client-side navigation, so
    // always look up the active header instead of retaining a detached node.
    const header = document.querySelector('.site-header');
    const headerSurface = header?.querySelector('.header-inner');
    if (!header || !headerSurface) return;
    const isCompact = window.scrollY > 24;
    header.classList.toggle('is-compact', isCompact);
    headerSurface.style.setProperty('background-color', isCompact ? '#174b31' : '#fff', 'important');
    headerSurface.style.setProperty('background-image', 'none', 'important');
    header.querySelectorAll('.brand-mark img').forEach(image => {
      image.src = isCompact ? '/media/site/caade-logo-light.webp' : '/media/site/caade-logo-dark.webp';
    });
    // Keep the scroll state fixed; it must not become darker as the page continues scrolling.
    header.style.setProperty('--header-opacity', '0.25');
    header.style.setProperty('--header-light-opacity', '0.25');
  };
  const scheduleUpdate = () => {
    if (framePending) return;
    framePending = true;
    window.requestAnimationFrame(updateHeader);
  };

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate, { passive: true });
  updateHeader();
})();
