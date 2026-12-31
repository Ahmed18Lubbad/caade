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
        href="https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;700&display=swap"
      />
      <link rel="stylesheet" href="/site.css?v=detail-editorial-v43-20261231" />
      <link rel="stylesheet" href="/board.css?v=board-card-links-v3-20261231" />
      <link rel="stylesheet" href="/header-shared.css?v=utility-location-single-line-20261224" />
      <link rel="stylesheet" href="/palette.css?v=home-sections-transparent-v2-20261230" />
      <link rel="stylesheet" href="/subpage.css?v=english-subpage-hero-v11-20261231" />
      <link rel="stylesheet" href="/accessibility.css?v=hero-ltr-copy-wrap-v5-20261231" />
    </>
  );
}
