export const SITE_URL = 'https://caade.vercel.app';

export const siteName =
  'ط§ظ„ط¬ظ…ط¹ظٹط© ط§ظ„طھط¹ط§ظˆظ†ظٹط© ظ„ظ„طھظ†ظ…ظٹط© ط§ظ„ط²ط±ط§ط¹ظٹط© ظˆط§ظ„ط¨ظٹط¦ط© â€“ ط؛ط²ط©';
export const siteDescription =
  'ط§ظ„ط¬ظ…ط¹ظٹط© ط§ظ„طھط¹ط§ظˆظ†ظٹط© ظ„ظ„طھظ†ظ…ظٹط© ط§ظ„ط²ط±ط§ط¹ظٹط© ظˆط§ظ„ط¨ظٹط¦ط© ظپظٹ ط؛ط²ط© (CAADE): ط¬ظ…ط¹ظٹط© ظپظ„ط³ط·ظٹظ†ظٹط© طھط¯ط¹ظ… ط§ظ„ظ…ط²ط§ط±ط¹ظٹظ† ظˆط§ظ„ط£ظ…ظ† ط§ظ„ط؛ط°ط§ط¦ظٹ ظˆط³ط¨ظ„ ط§ظ„ط¹ظٹط´ ظˆط§ظ„ط²ط±ط§ط¹ط© ط§ظ„ظ…ط³طھط¯ط§ظ…ط© ظپظٹ ط´ظ…ط§ظ„ ط؛ط²ط©.';

export const ORGANIZATION_ID = `${SITE_URL}#organization`;
export const WEBSITE_ID = `${SITE_URL}#website`;

export const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': ORGANIZATION_ID,
  name: siteName,
  alternateName: [
    'CAADE',
    'ط§ظ„ط¬ظ…ط¹ظٹط© ط§ظ„طھط¹ط§ظˆظ†ظٹط© ظ„ظ„طھظ†ظ…ظٹط© ط§ظ„ط²ط±ط§ط¹ظٹط© ظˆط§ظ„ط¨ظٹط¦ط© ظپظٹ ط؛ط²ط©',
  ],
  url: 'https://caade.vercel.app/',
  logo: 'https://caade.vercel.app/media/site/caade-logo.png',
  description: siteDescription,
  email: 'caade.coop@gmail.com',
  telephone: '+970599807090',
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'ط؛ط²ط©',
    addressCountry: 'PS',
  },
  areaServed: ['ظ‚ط·ط§ط¹ ط؛ط²ط©', 'ط´ظ…ط§ظ„ ط؛ط²ط©'],
  knowsAbout: [
    'ط§ظ„طھظ†ظ…ظٹط© ط§ظ„ط²ط±ط§ط¹ظٹط©',
    'ط§ظ„ط¹ظ…ظ„ ط§ظ„طھط¹ط§ظˆظ†ظٹ',
    'ط§ظ„ط£ظ…ظ† ط§ظ„ط؛ط°ط§ط¦ظٹ',
    'ط³ط¨ظ„ ط§ظ„ط¹ظٹط´',
    'ط§ظ„ط²ط±ط§ط¹ط© ط§ظ„ظ…ط³طھط¯ط§ظ…ط©',
    'ط§ظ„ط¥ط¯ط§ط±ط© ط§ظ„ط¨ظٹط¦ظٹط©',
  ],
  sameAs: [
    'https://www.facebook.com/p/%D8%A7%D9%84%D8%AC%D9%85%D8%B9%D9%8A%D8%A9-%D8%A7%D9%84%D8%AA%D8%B9%D8%A7%D9%88%D9%86%D9%8A%D8%A9-%D9%84%D9%84%D8%AA%D9%86%D9%85%D9%8A%D8%A9-%D8%A7%D9%84%D8%B2%D8%B1%D8%A7%D8%B9%D8%A9-%D9%88%D8%A7%D9%84%D8%B8%D9%8A%D8%A7%D8%B1%D8%A9-%D8%BA%D8%B2%D8%A9-100076959926696',
  ],
};

export const baseMetadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://caade.vercel.app'),
  verification: {
    google: 'pRS-SKDGcrIjB7ECG2lW1Y4HmAE5-sLL5bBQUb6s32I',
  },
  applicationName: siteName,
  icons: {
    icon: [
      { url: '/media/site/caade-logo.png', sizes: 'any' },
      { url: '/media/site/caade-logo.png', type: 'image/png' },
    ],
    apple: '/media/site/caade-logo.png',
  },
};
