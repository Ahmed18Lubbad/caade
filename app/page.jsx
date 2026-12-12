import LegacyPage from '../src/components/LegacyPage';
import { readTemplate } from '../src/lib/templates';

export const metadata = {
  title: 'الجمعية التعاونية للتنمية الزراعية والبيئة – غزة (CAADE)',
  description: 'الجمعية التعاونية للتنمية الزراعية والبيئة في غزة: دعم المزارعين والأمن الغذائي وسبل العيش والزراعة المستدامة.',
  alternates: { canonical: '/ar/', languages: { ar: '/ar/', en: '/en/' } },
};

export default async function RootPage() {
  const html = await readTemplate('ar', 'home');
  return <LegacyPage html={html} language="ar" kind="home" />;
}
