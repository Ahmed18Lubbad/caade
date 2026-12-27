export function sectionTitle(section, t) {
  return (
    {
      about: t('about'),
      programs: t('strategicProgrammes'),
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
