import { baseMetadata } from '../../src/lib/layout-shared';
import RootHead from '../../src/components/layout/RootHead';

export const metadata = baseMetadata;

export default function BaseLayout({ children }) {
  return (
    <html lang="ar" dir="rtl" data-scroll-behavior="smooth">
      <head>
        <RootHead />
      </head>
      <body>{children}</body>
    </html>
  );
}
