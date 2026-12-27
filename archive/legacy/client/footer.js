(async function renderSharedFooter() {
  const host = document.querySelector('#publicContact');
  if (!host || typeof loadSiteContent !== 'function') return;

  const language = document.documentElement.lang === 'en' || location.pathname.startsWith('/en/') ? 'en' : 'ar';
  const data = await loadSiteContent();
  const profile = data.profile || {};
  const get = key => language === 'en' ? profile[`${key}En`] || profile[key] || '' : profile[key] || profile[`${key}En`] || '';
  const label = (ar, en) => language === 'en' ? en : ar;
  const make = (tag, className, value) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (value) element.textContent = value;
    return element;
  };

  host.replaceChildren();
  const entries = [
    ['phone', label('الاتصال الهاتفي', 'Phone'), value => `tel:${value.replace(/[^+\d]/g, '')}`],
    ['email', label('البريد الإلكتروني', 'Email'), value => `mailto:${value}`],
    ['address', label('العنوان', 'Address'), () => ''],
  ];
  entries.forEach(([key, title, hrefFor]) => {
    const value = String(key === 'address' ? get('address') : profile[key] || '').trim();
    if (!value) return;
    const entry = make(hrefFor(value) ? 'a' : 'p', `contact-entry${key === 'address' ? ' contact-entry--address' : ''}`);
    if (hrefFor(value)) entry.href = hrefFor(value);
    const icon = make('span', 'contact-icon');
    icon.setAttribute('aria-hidden', 'true');
    const image = make('img', 'contact-icon-symbol');
    image.src = `/media/site/contact-icons__${key === 'address' ? 'location' : key}.png`;
    image.alt = '';
    icon.append(image);
    entry.append(icon, make('span', '', title), make('strong', '', value));
    host.append(entry);
  });

  const officeHours = get('officeHours');
  const mapUrl = get('mapUrl') || (get('address') ? `https://www.google.com/maps/search/?query=${encodeURIComponent(get('address'))}` : '');
  const locationCard = document.querySelector('#locationCard');
  if (locationCard) {
    locationCard.hidden = !officeHours && !mapUrl;
    const hours = document.querySelector('#officeHoursText');
    if (hours) hours.textContent = officeHours;
    const mapLink = document.querySelector('#mapLink');
    if (mapLink) {
      mapLink.hidden = !mapUrl;
      if (mapUrl) mapLink.href = mapUrl;
    }
  }
  document.querySelectorAll('#year').forEach(element => { element.textContent = new Date().getFullYear(); });
})().catch(() => {});
