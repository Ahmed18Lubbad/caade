import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, textFor } from './site-shared';
import { safeHref, safeImage } from '../../lib/site-content';

export function FloatingActions({ language, data }) {
  const [portalTarget, setPortalTarget] = useState(null);
  const profile = data.profile || {};
  const phone = String(profile.phone || '').replace(/\D/g, '');
  const whatsapp =
    safeHref(profile.whatsapp) ||
    (phone ? 'https://wa.me/' + phone : '') ||
    'https://wa.me/970599807090';
  const facebook =
    safeHref(profile.facebook) ||
    'https://www.facebook.com/p/%D8%A7%D9%84%D8%AC%D9%85%D8%B9%D9%8A%D8%A9-%D8%A7%D9%84%D8%AA%D8%B9%D8%A7%D9%88%D9%86%D9%8A%D8%A9-%D9%84%D9%84%D8%AA%D9%86%D9%85%D9%8A%D8%A9-%D8%A7%D9%84%D8%B2%D8%B1%D8%A7%D8%B9%D9%8A%D8%A9-%D9%88%D8%A7%D9%84%D8%A8%D9%8A%D8%A6%D8%A9-%D8%BA%D8%B2%D8%A9-100076959926696';
  const closeMenu = (event) => {
    const disclosure = event.currentTarget.closest('details');
    if (disclosure) disclosure.open = false;
  };
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setPortalTarget(document.body);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);
  if (!portalTarget) return null;
  return createPortal((
    <aside
      className="site-floating-actions"
      aria-label={language === 'en' ? 'Quick actions' : 'إجراءات سريعة'}
    >
      <details className="floating-actions-panel">
        <summary
          className="floating-actions-toggle"
          aria-label={language === 'en' ? 'Quick actions' : 'الإجراءات السريعة'}
          title={language === 'en' ? 'Quick actions' : 'الإجراءات السريعة'}
        >
          <span className="floating-actions-open-icon" aria-hidden="true">
            +
          </span>
          <span className="floating-actions-close-icon" aria-hidden="true">
            ×
          </span>
        </summary>
        <div
          className="floating-actions-menu"
          role="group"
          aria-label={language === 'en' ? 'Quick actions' : 'إجراءات سريعة'}
        >
          <Link
            id="floatingSupportAction"
            className="floating-action floating-action--primary"
            href={'/' + language + '/support/'}
            onClick={closeMenu}
            aria-label={textFor(language, 'support')}
            title={textFor(language, 'support')}
          >
            <svg
              className="floating-actions-icon floating-actions-icon--support"
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M12 10.2c-1.1-1.3-2.2-2.4-3.8-2.4-1.8 0-3.1 1.3-3.1 3 0 2.4 3.1 4.9 6.9 7.7 3.8-2.8 6.9-5.3 6.9-7.7 0-1.7-1.3-3-3.1-3-1.6 0-2.7 1.1-3.8 2.4Z" />
              <path d="M2.8 17.1h2.4l2.1-1.2c.4-.2.8-.3 1.2-.3h2.4a1.25 1.25 0 0 1 0 2.5H9.1l1.2.8h2.5l3.4-2c.7-.4 1.5-.2 1.9.4.4.6.2 1.4-.4 1.8l-4 2.3c-.4.2-.8.3-1.2.3H9.4c-.4 0-.8-.1-1.2-.3l-3.4-1.8H2.8" />
            </svg>
          </Link>
            <button
              id="floatingWhatsAppAction"
              className="floating-action"
              style={{
                display: 'flex',
                width: 46,
                height: 46,
                minHeight: 46,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '50%',
                backgroundColor: '#168f4e',
                color: '#fff',
                visibility: 'visible',
                opacity: 1,
              }}
              onClick={(event) => {
                closeMenu(event);
                window.open(whatsapp, '_blank', 'noopener,noreferrer');
              }}
              title="WhatsApp"
              aria-label={language === 'en' ? 'WhatsApp' : 'واتساب'}
            >

              <svg
                className="floating-actions-icon floating-actions-icon--whatsapp"
                viewBox="0 0 24 24"
                aria-hidden="true"
                focusable="false"
              >
                <path d="M12.04 2C6.58 2 2.14 6.44 2.14 11.9c0 1.75.46 3.39 1.27 4.81L2 22l5.43-1.42a9.86 9.86 0 0 0 4.61 1.14c5.46 0 9.9-4.44 9.9-9.9S17.5 2 12.04 2m0 18.02c-1.45 0-2.87-.39-4.1-1.12l-.29-.17-3.22.84.86-3.14-.19-.32a8.09 8.09 0 0 1-1.24-4.31c0-4.48 3.65-8.13 8.13-8.13 2.17 0 4.21.85 5.75 2.38a8.08 8.08 0 0 1 2.38 5.75c0 4.48-3.65 8.13-8.13 8.13m4.47-6.08c-.24-.12-1.42-.7-1.64-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06-.24-.12-1.02-.38-1.95-1.2-.72-.64-1.21-1.43-1.35-1.67-.14-.24-.01-.37.11-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.2-.47-.39-.4-.54-.41-.14-.01-.3-.01-.46-.01s-.42.06-.64.3c-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.69 2.58 4.1 3.62.57.25 1.02.4 1.37.51.58.18 1.11.16 1.53.1.47-.07 1.42-.58 1.62-1.14.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28Z" />
              </svg>
            </button>
            <button
              id="floatingFacebookAction"
              className="floating-action"
              type="button"
              style={{
                display: 'flex',
                width: 46,
                height: 46,
                minHeight: 46,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '50%',
                backgroundColor: '#1763bd',
                color: '#fff',
                visibility: 'visible',
                opacity: 1,
              }}
              onClick={(event) => {
                closeMenu(event);
                window.open(facebook, '_blank', 'noopener,noreferrer');
              }}
              aria-label={language === 'en' ? 'Facebook' : 'فيسبوك'}
            >
              <svg
                className="floating-actions-icon floating-actions-icon--facebook"
                viewBox="0 0 24 24"
                aria-hidden="true"
                focusable="false"
              >
                <path d="M13.2 21v-8h2.7l.4-3.1h-3.1V8c0-.9.3-1.5 1.6-1.5h1.7V3.7c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2H7v3.1h2.8v8h3.4z" />
              </svg>
            </button>
          <button
            className="floating-action floating-action--top"
            type="button"
            aria-label={textFor(language, 'backToTop')}
            onClick={(event) => {
              closeMenu(event);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <svg
              className="floating-actions-icon floating-actions-icon--top"
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M12 19V5m-6 6 6-6 6 6" />
            </svg>
            <span aria-hidden="true">↑</span>
            <span>{textFor(language, 'backToTop')}</span>
          </button>
        </div>
      </details>
    </aside>
  ), portalTarget);
}

export function GalleryLightbox({ items, index, setIndex, onClose, language }) {
  useEffect(() => {
    if (index >= items.length) setIndex(Math.max(0, items.length - 1));
  }, [index, items.length, setIndex]);
  if (!items.length) return null;
  const item = items[index] || items[0];
  const title = getText(item, 'title', language) || item.alt || '';
  return (
    <dialog
      className="gallery-lightbox"
      open
      aria-modal="true"
      aria-label={title}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
        if (event.key === 'ArrowRight') setIndex((index + 1) % items.length);
        if (event.key === 'ArrowLeft') setIndex((index - 1 + items.length) % items.length);
      }}
    >
      <button
        className="gallery-lightbox-close"
        type="button"
        aria-label={textFor(language, 'close')}
        onClick={onClose}
      >
        ×
      </button>
      <button
        className="gallery-lightbox-previous"
        type="button"
        aria-label={textFor(language, 'previous')}
        onClick={() => setIndex((index - 1 + items.length) % items.length)}
      >
        ‹
      </button>
      <img className="gallery-lightbox-image" src={safeImage(item.image)} alt={title} />
      <p className="gallery-lightbox-caption">{title}</p>
      <button
        className="gallery-lightbox-next"
        type="button"
        aria-label={textFor(language, 'next')}
        onClick={() => setIndex((index + 1) % items.length)}
      >
        ›
      </button>
    </dialog>
  );
}
