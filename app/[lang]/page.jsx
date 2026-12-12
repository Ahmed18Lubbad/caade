import LegacyPage from '../../src/components/LegacyPage';
import { readTemplate } from '../../src/lib/templates';

const homeMetadata = {
  ar: {
    title: 'الجمعية التعاونية للتنمية الزراعية والبيئة – غزة (CAADE)',
    description: 'الجمعية التعاونية للتنمية الزراعية والبيئة في غزة: دعم المزارعين والأمن الغذائي وسبل العيش والزراعة المستدامة.',
  },
  en: {
    title: 'Agricultural and Environmental Development Cooperative Association – Gaza (CAADE)',
    description: 'CAADE supports farmers, food security, livelihoods, and sustainable agriculture in Gaza.',
  },
};

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const metadata = homeMetadata[lang] || homeMetadata.ar;
  return {
    ...metadata,
    alternates: { canonical: `/${lang}/`, languages: { ar: '/ar/', en: '/en/' } },
    openGraph: { title: metadata.title, description: metadata.description, url: `/${lang}/`, locale: lang === 'ar' ? 'ar_PS' : 'en_US' },
  };
}

export default async function HomePage({ params }) {
  const { lang } = await params;
  const html = await readTemplate(lang, 'home');
  return <LegacyPage html={html} language={lang} kind="home" />;
}
