export function sectionTitle(section, t) {
  return (
    {
      about: t('about'),
      programs: t('strategicProgrammes'),
      weather: t('weatherDashboardTitle'),
      projects: t('interventions'),
      partners: t('partnersTitle'),
      news: t('news'),
      stories: t('stories'),
      gallery: t('photoGallery'),
      support: t('support'),
      contact: t('contact'),
    }[section] || t('about')
  );
}

export function sectionIntro(section, language, t) {
  return (
    {
      about: t('aboutIntro'),
      programs:
        language === 'en'
          ? 'Programmes supporting agriculture, the environment, and community resilience.'
          : 'برامج تدعم التنمية الزراعية والبيئية والصمود المجتمعي.',
      weather:
        language === 'en'
          ? 'Current weather conditions in Gaza and the forecast for the next three days.'
          : 'حالة الطقس الحالية في غزة وتوقعات الأيام الثلاثة القادمة.',
      projects:
        language === 'en'
          ? 'Selected projects supporting households, farmers, and food security in Gaza.'
          : 'نماذج من المشاريع التي دعمت الأسر والمزارعين والأمن الغذائي في غزة.',
      partners: t('organizationsNote'),
      news: t('latestActivities'),
      stories:
        language === 'en'
          ? 'Firsthand stories documenting the impact of community work.'
          : 'قصص وتجارب من أصحابها توثق أثر العمل المجتمعي.',
      gallery: t('galleryIntro'),
      support: t('supportIntroPage'),
      contact: t('contactIntro'),
    }[section] || t('aboutIntro')
  );
}
