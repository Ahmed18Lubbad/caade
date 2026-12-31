import { getText, Link, responsiveImageProps } from '../site-shared';
import { safeHref, safeImage } from '../../../lib/site-content';

export function PartnerLogo({ partner, language }) {
  const logo = safeImage(partner.logo);
  const name = getText(partner, 'name', language);
  const href = safeHref(partner.url);
  const content = logo ? (
    <img
      src={logo}
      {...responsiveImageProps(logo, '(max-width: 700px) 45vw, 180px')}
      alt={name}
      loading="lazy"
      decoding="async"
    />
  ) : (
    <span>{name}</span>
  );
  return href && /^https?:\/\//i.test(href) ? (
    <a
      className={'partner-logo partner-' + partner.id}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      key={partner.id}
    >
      {content}
    </a>
  ) : (
    <Link
      className={'partner-logo partner-' + partner.id}
      href={'/' + language + '/partners/#' + encodeURIComponent(partner.id)}
      key={partner.id}
      aria-label={name}
    >
      {content}
    </Link>
  );
}
