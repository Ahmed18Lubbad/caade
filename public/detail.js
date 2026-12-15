// تحميل تفاصيل الخبر أو المشروع المحدد وعرض محتواه.
const container = document.querySelector('#detailContent');
const params = new URLSearchParams(window.location.search);
const routeParts = location.pathname.split('/').filter(Boolean);
const collection = params.get('collection') || (routeParts[1] === 'detail' ? routeParts[2] : '');
const id = params.get('id') || (routeParts[1] === 'detail' ? routeParts[3] : '');
const PROJECT_GALLERY_IMAGES = Object.freeze({
  'caade-project-03': [
    '/media/projects/agricultural-freezing-unit/freezing-unit-equipment.jpg',
    '/media/projects/agricultural-freezing-unit/cold-storage-chamber.jpg',
    '/media/projects/agricultural-freezing-unit/packaged-produce.jpg',
    '/media/projects/agricultural-freezing-unit/fresh-produce-display.webp',
  ],
  'caade-project-04': ['/media/projects/association-activities/activity-07.jpg', '/media/projects/association-activities/activity-08.webp', '/media/projects/association-activities/activity-09.webp'],
  'caade-project-02': ['/media/projects/qurbani-2022/qurbani-2022-02.webp', '/media/projects/qurbani-2022/qurbani-2022-03.webp', '/media/projects/qurbani-2022/qurbani-2022-04.webp'],
  'caade-project-06': ['/media/projects/qurbani-2023/qurbani-2023-02.webp', '/media/projects/qurbani-2023/qurbani-2023-03.webp', '/media/projects/qurbani-2023/qurbani-2023-04.webp'],
  'caade-project-07': [
    '/media/projects/table-thyme-production/drying-racks.webp',
    '/media/projects/table-thyme-production/thyme-sieving.jpg',
    '/media/projects/table-thyme-production/thyme-processing.jpg',
    '/media/projects/table-thyme-production/processing-facility.webp',
  ],
  'caade-project-09': ['/media/projects/fresh-food-assistance/fresh-food-02.webp', '/media/projects/fresh-food-assistance/fresh-food-03.webp', '/media/projects/fresh-food-assistance/fresh-food-04.jpg'],
  'caade-project-10': ['/media/projects/al-ahba-cooperative-school/al-ahba-school-02.webp', '/media/projects/al-ahba-cooperative-school/al-ahba-school-03.webp', '/media/projects/al-ahba-cooperative-school/al-ahba-school-04.webp'],
  'caade-project-11': [
    '/media/projects/arab-fund-relief/relief-distribution-wide.webp',
    '/media/projects/arab-fund-relief/relief-food-packs.webp',
    '/media/projects/arab-fund-relief/relief-family-meal.webp',
  ],
});
const language = location.pathname.startsWith('/en/') ? 'en' : 'ar';

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function getText(item, key) {
  return language === 'en' ? item[`${key}En`] || item[key] || '' : item[key] || item[`${key}En`] || '';
}

function getSdgGoals(item = []) {
  if (Array.isArray(item.sdgs) && item.sdgs.length) return item.sdgs;
  return [];
}

function sgdIconUrl(goal) {
  const numeric = String(goal?.code || goal?.id || '').match(/\d+/)?.[0];
  const number = numeric ? Number(numeric) : null;
  if (!number || number < 1 || number > 17) return '';
  return `https://www.un.org/sustainabledevelopment/ar/wp-content/uploads/sites/2/2018/07/A_SDG-goals_icons-individual-rgb-${number}.png`;
}

function showSdgHoverPreview(icon) {
  let preview = document.getElementById('sdg-hover-preview');
  if (!preview) {
    preview = document.createElement('div');
    preview.id = 'sdg-hover-preview';
    preview.className = 'sdg-hover-preview';
    preview.setAttribute('aria-hidden', 'true');
    preview.innerHTML = '<img alt="">';
    document.body.append(preview);
  }
  const image = preview.querySelector('img');
  const bounds = icon.getBoundingClientRect();
  preview.style.left = `${bounds.left + bounds.width / 2}px`;
  preview.style.top = `${bounds.top + bounds.height / 2}px`;
  image.src = icon.currentSrc || icon.src;
  image.alt = icon.alt || '';
  preview.classList.add('is-visible');
}

function hideSdgHoverPreview() {
  document.getElementById('sdg-hover-preview')?.classList.remove('is-visible');
}

function bindSdgHoverPreview(icon) {
  if (!icon.dataset.previewBound) {
    icon.dataset.previewBound = 'true';
    icon.addEventListener('pointerenter', () => showSdgHoverPreview(icon));
    icon.addEventListener('pointerleave', hideSdgHoverPreview);
    icon.addEventListener('error', hideSdgHoverPreview);
  }
}

function renderSdgSection(item) {
  if (collection === 'news') return;
  const goals = getSdgGoals(item);
  if (!goals.length) return;
  const block = element('div', 'detail-sdg-icons');
  const list = element('div', 'detail-sdg-icon-list');
  goals.forEach(goal => {
    const chip = element('div', 'detail-sdg-icon-item');
    const code = (goal.code || goal.id || '').trim();
    const label = language === 'en' ? (goal.nameEn || goal.name || code) : (goal.name || goal.nameEn || code);
    const icon = element('img', 'detail-sdg-icon');
    const iconSrc = sgdIconUrl(goal);
    icon.src = iconSrc;
    icon.alt = label || code || 'SDG';
    icon.loading = 'lazy';
    icon.decoding = 'async';
    icon.onerror = () => { icon.style.display = 'none'; hideSdgHoverPreview(); };
    icon.title = label || code || 'SDG';
    bindSdgHoverPreview(icon);
    chip.append(icon);
    list.append(chip);
  });
  block.append(list);
  return block;
}

function renderDetail(item, profile = {}, data = {}) {
  const isNews = collection === 'news';
  const title = getText(item, 'title');
  const summary = getText(item, isNews ? 'excerpt' : 'description');
  const logoValue=String(profile.logo||'').trim();
  const logoFallback=document.querySelector('.site-header')?.classList.contains('is-compact')?'/media/caade-logo-light.webp':'/media/caade-logo-dark.webp';
  const logoSrc=logoValue.startsWith('/media/')||/^https:\/\//i.test(logoValue)?logoValue:logoFallback;
  const brandLogoSrc=window.caadeBrandLogoSrc?window.caadeBrandLogoSrc(logoValue):'/media/caade-logo-light.webp';
  document.querySelectorAll('.brand-mark img').forEach(image=>{image.src=brandLogoSrc;});
  const favicon=document.querySelector('#siteFavicon');if(favicon){favicon.href=logoSrc;if(logoValue)favicon.removeAttribute('type');}
  document.documentElement.lang = language;
  document.documentElement.dir = language === 'en' ? 'ltr' : 'rtl';
  const languageToggle = document.querySelector('#languageToggle');
  if (languageToggle) {
    languageToggle.textContent = language === 'en' ? 'العربية' : 'English';
    languageToggle.addEventListener('click', () => { const target = language === 'en' ? 'ar' : 'en'; location.href = collection && id ? window.caadeDetailHref(target, collection, id) : `/${target}/detail/${location.search}`; }, { once: true });
  }
  const headerLabels={home:language==='en'?'Home':'',about:language==='en'?'About us':'',programs:language==='en'?'Programmes':'',projects:language==='en'?'Projects':'',news:language==='en'?'News':'',gallery:language==='en'?'Photo gallery':'',partners:language==='en'?'Partners':'',support:language==='en'?'Support us':'',contact:language==='en'?'Contact us':''};
  document.querySelectorAll('.detail-header [data-nav]').forEach(link=>{const key=link.dataset.nav;if(language==='en')link.textContent=headerLabels[key]||'';if(['home','about','programs','projects','news','gallery','partners','support','contact'].includes(key))link.href=`/${language}/#${key}`;});
  if (language === 'en') {
    const utility = document.querySelectorAll('.detail-header .header-utility-links a');
    if (utility[0]) { utility[0].textContent = 'News'; utility[0].href = '/en/#news'; }
    if (utility[1]) { utility[1].textContent = 'Contact us'; utility[1].href = '/en/#contact'; }
    const detailNav = document.querySelector('.detail-header .main-nav');
    if (detailNav) detailNav.setAttribute('aria-label', 'Main navigation');
    const brandName = document.querySelector('.detail-header [data-detail-name]');
    if (brandName) brandName.textContent = 'Agricultural and Environmental Development Cooperative Association – Gaza';
    const backTop = document.querySelector('.footer-bottom a');
    if (backTop) backTop.textContent = 'Back to top ↑';
  }
  const menuButton=document.querySelector('.detail-header .menu-toggle'),mainNav=document.querySelector('#mainNav');
  const closeMenu=()=>{menuButton?.setAttribute('aria-expanded','false');menuButton?.setAttribute('aria-label',language==='en'?'Open menu':'فتح القائمة');mainNav?.classList.remove('is-open');document.body.classList.remove('menu-open');};
  menuButton?.setAttribute('aria-label',language==='en'?'Open menu':'فتح القائمة');
  menuButton?.addEventListener('click',()=>{const open=menuButton.getAttribute('aria-expanded')!=='true';menuButton.setAttribute('aria-expanded',String(open));menuButton.setAttribute('aria-label',open?(language==='en'?'Close menu':'إغلاق القائمة'):(language==='en'?'Open menu':'فتح القائمة'));mainNav?.classList.toggle('is-open',open);document.body.classList.toggle('menu-open',open);});
  mainNav?.querySelectorAll('a').forEach(link=>link.addEventListener('click',closeMenu));
  document.addEventListener('click',event=>{if(mainNav?.classList.contains('is-open')&&!event.target.closest('.detail-header'))closeMenu();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape')closeMenu();});
  const backHome = document.querySelector('#detailBackHome');
  if (backHome) {
    backHome.href = `/${language}/`;
    backHome.textContent = language === 'en' ? 'Back to website' : 'العودة إلى الموقع';
  }
  document.querySelectorAll('.brand').forEach(link => { link.href = `/${language}/#home`; });
  const footerLabels = language === 'en'
    ? ['Home', 'About', 'Programmes', 'Projects', 'News', 'Impact stories', 'Photo gallery', 'Partners', 'Support us', 'Contact us']
    : ['الرئيسية', 'من نحن', 'البرامج', 'المشاريع', 'الأخبار', 'قصص الأثر', 'معرض الصور', 'الشركاء', 'ادعمنا', 'تواصل معنا'];
  document.querySelectorAll('.footer-sitemap a').forEach((link, index) => {
    if (footerLabels[index]) link.textContent = footerLabels[index];
    const page = link.getAttribute('href');
    if (page === '/') link.href = `/${language}/`;
    else if (/^\/(about|programs|projects|partners|news|stories|gallery|support|contact)$/.test(page)) link.href = page === '/stories' ? `/${language}/news/` : `/${language}${page}/`;
  });
  document.title = `${title} – ${language === 'en' ? 'Association' : 'الجمعية التعاونية'}`;
  container.replaceChildren();
  container.append(element('a', 'detail-back', language === 'en' ? '← Back to website' : '← العودة إلى الموقع'));
  container.lastElementChild.href = `/${language}/#${isNews ? 'news' : 'projects'}`;
  const article = element('article', 'detail-article');
  const detailImages = (isNews
    ? (Array.isArray(item.images) && item.images.length ? item.images : [item.image])
    : [item.image, ...(PROJECT_GALLERY_IMAGES[id] || []), ...(item.gallery || '').split(/\r?\n/)])
    .map(source => String(source || '').trim())
    .filter((source, index, sources) => (source.startsWith('/media/') || source.startsWith('https://')) && sources.indexOf(source) === index)
    .slice(0, 12);
  if (detailImages.length > 1) {
    const gallery = element('div', 'detail-gallery');
    detailImages.forEach((source, index) => {
      const image = element('img', 'detail-image');
      image.src = source;
      image.alt = index === 0 ? [title, summary.split(/[.!?طںط›]/)[0]].filter(Boolean).join('. ').slice(0, 180) : '';
      image.loading = index < 2 ? 'eager' : 'lazy';
      image.decoding = 'async';
      if (index === 0) image.fetchPriority = 'high';
      gallery.append(image);
    });
    article.append(gallery);
  }
  if (detailImages.length === 1) {
    const image = element('img', 'detail-image');
    image.src = detailImages[0];
    image.alt = [title, summary.split(/[.!?؟؛]/)[0]].filter(Boolean).join('. ').slice(0, 180);
    image.loading = 'eager';
    image.decoding = 'async';
    image.fetchPriority = 'high';
    article.append(image);
  }
  const category = getText(item, 'category');
  if (category) article.append(element('span', 'content-tag', category));
  article.append(element('h1', '', title));
  if (item.date) {
    const date = element('time', 'content-date', item.date);
    date.dateTime = item.date;
    article.append(date);
  }
  if (summary) article.append(element('p', 'detail-summary', summary));
  const body = isNews ? getText(item, 'body') : getText(item, 'description');
  if (body && body !== summary) {
    const copy = element('div', 'detail-copy');
    body.split(/\r?\n/).filter(Boolean).forEach(paragraph => copy.append(element('p', '', paragraph)));
    article.append(copy);
  }
  const sdgSection = renderSdgSection(item);
  if (sdgSection) article.append(sdgSection);
  if (item.url && /^https?:\/\//i.test(item.url)) {
    const source = element('a', 'btn button button-outline detail-source', language === 'en' ? 'Visit the external source ↗' : 'زيارة الرابط الخارجي ↗');
    source.href = item.url;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    article.append(source);
  }
  container.append(article);
  document.querySelectorAll('[data-detail-name]').forEach(el=>el.textContent=language==='en'?'Cooperative Association for Agricultural Development and Environment – Gaza':'الجمعية التعاونية للتنمية الزراعية والبيئة – غزة');
  const footerTagline=document.querySelector('#detailFooterTagline');if(footerTagline)footerTagline.textContent=language==='en'?'Through Cooperation, We Produce | Through Solidarity, We Grow | Through Sustainability, We Thrive':'بالتعاون ننتج | بالتكافل ننمو | بالاستدامة نرتقي';
  const sectionsToCheck = ['programs', 'news', 'stories', 'gallery', 'projects', 'partners'];
  sectionsToCheck.forEach(key => {
    const items = (data[key] || []).filter(entry => {
      if (!entry) return false;
      if (typeof entry === 'object') return Object.values(entry).some(val => val && String(val).trim().length > 0);
      return String(entry).trim().length > 0;
    });
    const hasData = items.length > 0;
    document.querySelectorAll(`[data-nav="${key}"], a[href*="page=${key}"], a[href="/${key}"], a[href="/${key}/"], a[href="/en/${key}"], a[href="/en/${key}/"]`).forEach(el => {
      el.hidden = !hasData;
      if (!hasData) {
        el.setAttribute('hidden', '');
        el.style.display = 'none';
      } else {
        el.removeAttribute('hidden');
        el.style.removeProperty('display');
      }
    });
  });
}

async function loadDetail() {
  if (!['news', 'projects'].includes(collection) || !id || !/^[A-Za-z0-9_-]{1,80}$/.test(id)) {
    throw new Error(language === 'en' ? 'This content could not be found.' : 'تعذر العثور على المحتوى المطلوب.');
  }
  const data = await loadSiteContent();
  const item = (data[collection] || []).find(entry => entry.id === id);
  if (!item) throw new Error(language === 'en' ? 'This content could not be found.' : 'تعذر العثور على المحتوى المطلوب.');
  renderDetail(item, data.profile, data);
}

loadDetail().catch(error => {
  container.replaceChildren(element('p', 'empty-content', error.message));
  const back = element('a', 'btn button button-outline detail-back-button', language === 'en' ? 'Back to website' : 'العودة إلى الموقع');
  back.href = `/${language}/`;
  container.append(back);
});

document.querySelectorAll('#year').forEach(el=>el.textContent=new Date().getFullYear());
