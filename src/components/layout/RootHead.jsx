import { organizationSchema } from '../../lib/layout-shared';

export default function RootHead() {
  return (
    <>
      <meta name="theme-color" content="#174b31" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;500;600;700&display=swap"
      />
      <link rel="stylesheet" href="/site.css?v=scroll-motion-v1-20261224" />
      <link rel="stylesheet" href="/board.css?v=board-carousel-restored-20261220" />
      <link rel="stylesheet" href="/header-shared.css?v=utility-location-single-line-20261224" />
      <link rel="stylesheet" href="/palette.css?v=impact-circles-refined-v1-20261220" />
      <link rel="stylesheet" href="/subpage.css?v=contact-form-v2-20261224" />
      <link rel="stylesheet" href="/accessibility.css?v=utility-mobile-single-row-v1-20261224" />
    </>
  );
}
