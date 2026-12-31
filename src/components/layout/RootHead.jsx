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
      <link rel="stylesheet" href="/site.css?v=hero-weather-soil-ticker-v42-20261231" />
      <link rel="stylesheet" href="/board.css?v=board-carousel-restored-20261220" />
      <link rel="stylesheet" href="/header-shared.css?v=utility-location-single-line-20261224" />
      <link rel="stylesheet" href="/palette.css?v=home-sections-transparent-v2-20261230" />
      <link rel="stylesheet" href="/subpage.css?v=about-spacing-v5-20261231" />
      <link rel="stylesheet" href="/accessibility.css?v=project-card-number-position-v2-20261229" />
    </>
  );
}
