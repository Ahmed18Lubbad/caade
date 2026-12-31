import { useEffect } from 'react';

export function usePageLocale(language, pageKind, section) {
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'en' ? 'ltr' : 'rtl';
    document.body.classList.toggle('english-layout', language === 'en');
    document.body.classList.toggle('subpage-body', pageKind === 'section');
    document.body.classList.toggle('detail-body', pageKind.indexOf('detail') === 0);
    document.body.classList.toggle('subpage-projects-page', section === 'projects');
    document.body.classList.toggle('subpage-programs-page', section === 'programs');
    document.body.classList.toggle('subpage-weather-page', section === 'weather');
    document.body.classList.toggle('subpage-news-page', section === 'news');
    return () => {
      document.body.classList.remove(
        'subpage-body',
        'detail-body',
        'english-layout',
        'subpage-projects-page',
        'subpage-programs-page',
        'subpage-weather-page',
        'subpage-news-page',
      );
    };
  }, [language, pageKind, section]);
}
