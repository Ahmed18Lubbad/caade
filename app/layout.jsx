import { readContentPayload, serializeContent } from '../src/lib/content';
import { SITE_SOCIAL_IMAGE } from '../src/lib/page-seo';

const siteName = 'الجمعية التعاونية للتنمية الزراعية والبيئة – غزة';
const siteDescription = 'الجمعية التعاونية للتنمية الزراعية والبيئة في غزة (CAADE): جمعية فلسطينية تدعم المزارعين والأمن الغذائي وسبل العيش والزراعة المستدامة في شمال غزة.';
const siteKeywords = [
  'الجمعية التعاونية للتنمية الزراعية والبيئة',
  'جمعية تعاونية في غزة',
  'جمعية زراعية في غزة',
  'التنمية الزراعية في غزة',
  'دعم المزارعين في غزة',
  'الأمن الغذائي في غزة',
  'الزراعة المستدامة في فلسطين',
  'التعاونيات الزراعية الفلسطينية',
  'CAADE Gaza',
];

const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: siteName,
  alternateName: ['CAADE', 'الجمعية التعاونية للتنمية الزراعية والبيئة في غزة'],
  url: 'https://caade.vercel.app/',
  logo: 'https://caade.vercel.app/media/caade-logo.png',
  description: siteDescription,
  email: 'caade.coop@gmail.com',
  telephone: '+970599807090',
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'غزة',
    addressCountry: 'PS',
  },
  areaServed: ['قطاع غزة', 'شمال غزة'],
  knowsAbout: [
    'التنمية الزراعية',
    'العمل التعاوني',
    'الأمن الغذائي',
    'سبل العيش',
    'الزراعة المستدامة',
    'الإدارة البيئية',
  ],
  sameAs: [
    'https://www.facebook.com/p/%D8%A7%D9%84%D8%AC%D9%85%D8%B9%D9%8A%D8%A9-%D8%A7%D9%84%D8%AA%D8%B9%D8%A7%D9%88%D9%86%D9%8A%D8%A9-%D9%84%D9%84%D8%AA%D9%86%D9%85%D9%8A%D8%A9-%D8%A7%D9%84%D8%B2%D8%B1%D8%A7%D8%B9%D9%8A%D8%A9-%D9%88%D8%A7%D9%84%D8%A8%D9%8A%D8%A6%D8%A9-%D8%BA%D8%B2%D8%A9-100076959926696',
  ],
};

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://caade.vercel.app'),
  verification: { google: 'pRS-SKDGcrIjB7ECG2lW1Y4HmAE5-sLL5bBQUb6s32I' },
  title: { default: siteName, template: '%s' },
  description: siteDescription,
  keywords: siteKeywords,
  applicationName: siteName,
  openGraph: {
    type: 'website',
    locale: 'ar_PS',
    alternateLocale: ['en_US'],
    siteName,
    title: siteName,
    description: siteDescription,
    images: [{ url: SITE_SOCIAL_IMAGE, width: 1200, height: 630, alt: 'حقول زراعية مستدامة في غزة – CAADE' }],
  },
  twitter: { card: 'summary_large_image', title: siteName, description: siteDescription, images: [SITE_SOCIAL_IMAGE] },
  icons: { icon: [{ url: '/favicon.ico', sizes: 'any' }, { url: '/favicon.png', type: 'image/png' }], apple: '/media/caade-logo.png' },
};

export default async function RootLayout({ children }) {
  const content = await readContentPayload();
  return (
    <html lang="ar" dir="rtl">
      <head>
        <script dangerouslySetInnerHTML={{ __html: "if (/^\\/en(?:\\/|$)/.test(window.location.pathname)) { document.documentElement.lang = 'en'; document.documentElement.dir = 'ltr'; }" }} />
        <meta name="theme-color" content="#174b31" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <link rel="preload" href="/fonts/Cairo-Variable.ttf" as="font" type="font/ttf" crossOrigin="anonymous" />
        <link rel="stylesheet" href="/site.css?v=site-tree-footer-height-20261214" />
        <link rel="stylesheet" href="/subpage.css?v=subpage-loading-skeleton-20261214" />
        <link rel="stylesheet" href="/header-shared.css?v=header-parity-20261209-2" />
        <link rel="stylesheet" href="/palette.css?v=colors-6010-subpage-hero-20261214" />
      </head>
      <body>
        {/* Site content travels with the page; the legacy scripts read it from here. */}
        <script id="caade-content-data" type="application/json" dangerouslySetInnerHTML={{ __html: serializeContent(content) }} />
        {/* These are public Supabase client settings; writes are protected by database policies. */}
        <script
          id="caade-cms-config"
          type="application/json"
          dangerouslySetInnerHTML={{
            __html: serializeContent({
              supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
              supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
              adminEmail: process.env.NEXT_PUBLIC_CMS_ADMIN_EMAIL || '',
              siteUrl: process.env.NEXT_PUBLIC_SITE_URL || '',
            }),
          }}
        />
        {children}
      </body>
    </html>
  );
}

