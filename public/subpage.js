// منطق الصفحات التعريفية الفرعية، مع تحميل بيانات الصفحة وعرضها.
const routeSections = location.pathname.split('/').filter(Boolean);
const pageKey = new URLSearchParams(location.search).get('page') || (routeSections[1] && routeSections[1] !== 'subpage' ? routeSections[1] : 'about');
document.body.classList.toggle('subpage-projects-page', pageKey === 'projects');
document.body.classList.toggle('subpage-programs-page', pageKey === 'programs');
document.body.classList.toggle('subpage-news-page', pageKey === 'news');
let language = location.pathname.startsWith('/en/') ? 'en' : 'ar';

// Render the selected content collection inside the shared subpage shell.
let data;
const PROJECT_GALLERY_IMAGES = Object.freeze({
  'caade-project-03': [
    '/media/projects/agricultural-freezing-unit/freezing-unit-equipment.jpg',
    '/media/projects/agricultural-freezing-unit/cold-storage-chamber.jpg',
    '/media/projects/agricultural-freezing-unit/packaged-produce.jpg',
    '/media/projects/agricultural-freezing-unit/fresh-produce-display.jpg',
  ],
  'caade-project-04': ['/media/projects/association-activities/activity-06.jpg', '/media/projects/association-activities/activity-07.jpg', '/media/projects/association-activities/activity-08.jpg', '/media/projects/association-activities/activity-09.jpg'],
  'caade-project-06': ['/media/projects/association-activities/activity-16.jpg', '/media/projects/association-activities/activity-17.jpg', '/media/projects/association-activities/activity-18.jpg', '/media/projects/association-activities/activity-19.jpg'],
  'caade-project-07': [
    '/media/projects/table-thyme-production/drying-racks.jpg',
    '/media/projects/table-thyme-production/thyme-sieving.jpg',
    '/media/projects/table-thyme-production/thyme-processing.jpg',
    '/media/projects/table-thyme-production/processing-facility.jpeg',
  ],
  'caade-project-08': ['/media/projects/association-activities/activity-35.jpg', '/media/projects/association-activities/activity-36.jpg', '/media/projects/association-activities/activity-37.jpg'],
  'caade-project-09': ['/media/projects/food-assistance/food-01.jpg', '/media/projects/food-assistance/food-02.jpg', '/media/projects/food-assistance/food-03.jpg'],
  'caade-project-10': ['/media/projects/food-assistance/food-04.jpg', '/media/projects/food-assistance/food-05.jpg', '/media/projects/food-assistance/food-06.jpg', '/media/projects/food-assistance/food-07.jpg'],
  'caade-project-11': ['/media/projects/arab-fund-relief/relief-distribution-main.jpg', '/media/projects/arab-fund-relief/relief-distribution-wide.jpg', '/media/projects/arab-fund-relief/relief-food-packs.jpg', '/media/projects/arab-fund-relief/relief-family-meal.jpg'],
});
const FEATURED_GALLERY_IMAGES = [
  {image:'/media/projects/arab-fund-relief/relief-distribution-main.jpg',title:'توزيع مساعدات للأسر في غزة',titleEn:'Aid distribution to families in Gaza'},
  {image:'/media/projects/arab-fund-relief/relief-distribution-wide.jpg',title:'مشاهد من مشروع الإغاثة',titleEn:'Scenes from the relief project'},
  {image:'/media/projects/arab-fund-relief/relief-food-packs.jpg',title:'طرود غذائية للأسر المتضررة',titleEn:'Food parcels for affected families'},
  {image:'/media/projects/arab-fund-relief/relief-family-meal.jpg',title:'دعم غذائي للأسر النازحة',titleEn:'Food support for displaced families'},
  {image:'/media/projects/association-activities/activity-35.jpg',title:'وحدة التجفيف وإنتاج الزعتر',titleEn:'Drying unit and zaatar production'},
  {image:'/media/projects/association-activities/activity-36.jpg',title:'من أنشطة التصنيع الزراعي',titleEn:'Agricultural processing activities'},
  {image:'/media/projects/association-activities/activity-37.jpg',title:'معدات ومخرجات المشروع الزراعي',titleEn:'Agricultural project equipment and outputs'},
];
// Lead with the largest, clearest field photographs in the decorative gallery layout.
const GALLERY_QUALITY_PRIORITY = new Map([
  '/media/field-2026/photo-001.jpg',
  '/media/field-2026/photo-005.jpg',
  '/media/field-2026/photo-004.jpg',
  '/media/field-2026/photo-002.jpg',
  '/media/field-2026/photo-003.jpg',
  '/media/field-2026/photo-016.jpg',
  '/media/field-2026/photo-090.jpeg',
  '/media/field-2026/photo-013.jpg',
  '/media/field-2026/photo-014.jpg',
  '/media/field-2026/photo-015.jpg',
  '/media/field-2026/photo-008.jpg',
].map((image, index) => [image, index]));
const $ = (selector, root=document) => root.querySelector(selector);
function node(tag, className, value) { const el=document.createElement(tag); if(className) el.className=className; if(value!=null) el.textContent=value; return el; }
function text(ar,en) { return language==='en' ? en : ar; }
function get(item,key) { return language==='en' ? item?.[`${key}En`] || item?.[key] || '' : item?.[key] || item?.[`${key}En`] || ''; }
function uniquePrograms(items) {
  const seenIds = new Set();
  const seenTitles = new Set();
  return (Array.isArray(items) ? items : []).filter(item => {
    if (!item || typeof item !== 'object') return false;
    const id = String(item.id || '').trim().toLowerCase();
    const titles = [item.title, item.titleEn].map(value => String(value || '').trim().toLocaleLowerCase()).filter(Boolean);
    if ((id && seenIds.has(id)) || titles.some(title => seenTitles.has(title))) return false;
    if (id) seenIds.add(id);
    titles.forEach(title => seenTitles.add(title));
    return true;
  });
}
let galleryDialog;
let galleryItems = [];
let galleryIndex = 0;
function showGalleryItem(index) {
  if (!galleryDialog || !galleryItems.length) return;
  galleryIndex = (index + galleryItems.length) % galleryItems.length;
  const item = galleryItems[galleryIndex];
  const image=$('.gallery-lightbox-image',galleryDialog),caption=$('.gallery-lightbox-caption',galleryDialog);
  image.src=item.image;image.alt=item.alt;caption.textContent=item.alt;
}
function openGalleryImage(source, alt, items = []) {
  if (!galleryDialog) {
    galleryDialog=node('dialog','gallery-lightbox');
    const close=node('button','gallery-lightbox-close','×');
    close.type='button';close.setAttribute('aria-label',text('إغلاق الصورة','Close image'));
    const image=node('img','gallery-lightbox-image');
    const caption=node('p','gallery-lightbox-caption');
    close.addEventListener('click',()=>galleryDialog.close());
    galleryDialog.addEventListener('click',event=>{if(event.target===galleryDialog)galleryDialog.close();});
    galleryDialog.addEventListener('keydown', event => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        showGalleryItem(galleryIndex + (event.key === 'ArrowRight' ? 1 : -1));
      }
    });
    galleryDialog.append(close,image,caption);document.body.append(galleryDialog);
  }
  galleryItems = items.length ? items : [{ image: source, alt }];
  galleryIndex = Math.max(0, galleryItems.findIndex(item => item.image === source));
  showGalleryItem(galleryIndex);
  if(!galleryDialog.open)galleryDialog.showModal();
}
function getSdgGoals(item = []) {
  if (Array.isArray(item.sdgs) && item.sdgs.length) return item.sdgs;
  return [];
}

function sdgIconUrl(goal) {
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

function renderSdgBlock(item) {
  const goals = getSdgGoals(item);
  if (!goals.length) return null;
  const block = node('div', 'subpage-sdg-icons');
  const list = node('ul', 'sdg-list');
  goals.forEach(goal => {
    const itemNode = node('li', 'sdg-badge');
    const code = (goal.code || goal.id || '').trim();
    const label = language === 'en' ? (goal.nameEn || goal.name || code) : (goal.name || goal.nameEn || code);
    // Use the homepage SDG icon class so the image stays inside its circular badge.
    const icon = node('img', 'sdg-badge-icon');
    const iconSrc = sdgIconUrl(goal);
    icon.src = iconSrc || 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
    icon.alt = label || code || 'SDG';
    icon.loading = 'lazy';
    icon.decoding = 'async';
    if (!iconSrc) icon.style.display = 'none';
    else {
      icon.onerror = () => { icon.style.display = 'none'; hideSdgHoverPreview(); };
      bindSdgHoverPreview(icon);
    }
    icon.title = label || code || 'SDG';
    itemNode.append(icon);
    list.append(itemNode);
  });
  block.append(list);
  return block;
}

function section(title) { const el=node('section','subpage-section'); if(title) el.append(node('h2','',title)); $('#pageContent').append(el); return el; }
function renderAbout() {
  const p=data.profile||{};
  const aboutText=get(p,'about');
  const originText=get(p,'origin');
  const profileSection=section(text('معلومات الجمعية','Association profile'));
  const grid=node('div','feature-story-grid subpage-feature-story-grid'); profileSection.append(grid);
  const cards=[
    [text('من نحن','About us'),aboutText,'↗'],
    [text('النشأة والتأسيس','Establishment and origins'),originText,'✳'],
    [text('رسالتنا','Our mission'),get(p,'mission'),'✦'],
    [text('قيمنا','Our values'),get(p,'values'),'⌖'],
    [text('الرؤيا','Our vision'),get(p,'vision'),'↗'],
  ];
  cards.forEach(([title,copy],index)=>{
    const card=node('article','feature-story-card subpage-feature-story-card');
    card.dataset.index=String(index+1).padStart(2,'0');
    const number=node('span','feature-story-index',String(index+1).padStart(2,'0')); number.setAttribute('aria-hidden','true');
    const body=node('div','feature-story-copy'); body.append(node('h3','',title));
    String(copy||'').split(/\n+/).map(value=>value.trim()).filter(Boolean).forEach(value=>body.append(node('p','',value)));
    card.append(number,body); grid.append(card);
  });
  renderBoard();
}
function boardInitials(name) {
  const words=String(name||'').trim().split(/\s+/).filter(Boolean);
  if(language==='en') while(/^(?:mr|mrs|ms|miss|eng|dr|prof)\.?$/i.test(words[0]||'')) words.shift();
  const firstName=(words[0]||'').replace(/[^\p{L}\p{N}]/gu,'');
  return language==='en'?firstName.slice(0,2).toUpperCase():firstName.slice(0,2);
}
function boardInitialsNode(name) {
  const initials=node('div','board-profile-image board-profile-initials',boardInitials(name));
  initials.setAttribute('aria-hidden','true');
  return initials;
}
function renderBoard() {
  const s=section(text('مجلس الإدارة','Board of Directors')); s.id='board'; s.classList.add('leadership-section','leadership-board-section');
  const grid=node('div','board-grid board-profile-grid');s.append(grid);
  const members=data.board||[];
  const finalRowStart=Math.max(4,members.length-3);
  const finalRow=node('div','board-grid board-profile-grid board-profile-grid--final');
  members.forEach((member,index)=>{
    const name=get(member,'name'), role=get(member,'role');
    const card=node('article','board-card board-profile-card');
    const source=get(member,'image');
    let image=null;
    if(source){
      image=node('img','board-profile-image');
      image.alt=''; image.loading='lazy'; image.decoding='async'; image.fetchPriority='low';
      image.src=source;
      image.addEventListener('error',()=>image.replaceWith(boardInitialsNode(name)),{once:true});
      card.append(image);
    }else card.append(boardInitialsNode(name));
    const caption=node('div','board-profile-caption');
    if(name) caption.append(node('h3','',name));
    if(role) caption.append(node('p','',role));
    card.append(caption); (index>=finalRowStart?finalRow:grid).append(card);
  });
  if(finalRow.childElementCount)s.append(finalRow);
  const os=section(text('لجنة الرقابة','Supervisory Committee'));os.classList.add('leadership-section','oversight-section');const og=node('div','board-grid board-profile-grid oversight-profile-grid');os.append(og);
  (data.oversightCommittee||[]).forEach(member=>{
    const name=get(member,'name'), role=get(member,'role');
    const card=node('article','board-card board-profile-card');
    const source=get(member,'image');
    if(source){
      const image=node('img','board-profile-image');
      image.alt=''; image.loading='lazy'; image.decoding='async'; image.fetchPriority='low';
      image.src=source;
      image.addEventListener('error',()=>image.replaceWith(boardInitialsNode(name)),{once:true});
      card.append(image);
    }else card.append(boardInitialsNode(name));
    const caption=node('div','board-profile-caption');
    if(name) caption.append(node('h3','',name));
    if(role) caption.append(node('p','',role));
    card.append(caption); og.append(card);
  });
}
function renderPrograms() {
  const s=section(text('البرامج الاستراتيجية','Strategic programmes'));
  s.classList.add('program-section','subpage-program-section');
  s.id='programs';
  const grid=node('div','program-grid');
  grid.id='programGrid';
  const track=node('div','program-track');
  uniquePrograms(data.programs).forEach((program,i)=>{
    // Reuse the homepage card component exactly so typography, spacing, and SDG badges stay in sync.
    const card=node('article','program-card');
    if(program.id) card.id=program.id;
    const content=node('div','program-content');
    content.append(node('h3','',get(program,'title')),node('p','',get(program,'description')));
    const sdgBlock=renderSdgBlock(program);
    if(sdgBlock){
      const list=sdgBlock.querySelector('.sdg-list');
      if(list) content.append(list);
    }
    card.append(content);
    const leaf=node('span','program-tree-leaf');
    leaf.setAttribute('aria-hidden','true');
    card.append(leaf);
    track.append(card);
  });
  grid.append(track);
  s.append(grid);
}
function renderProjects() {
  const s=section(text('المشاريع والتدخلات','Projects and interventions'));
  s.classList.add('projects-section');
  const grid=node('div','project-placeholder-grid subpage-home-project-grid');
  // Reuse the homepage project grid layout so the stack and card widths stay identical.
  grid.id='projectGrid';
  const stack=node('div','project-stack');
  const projectSequenceNumber = (id, fallback = Number.MAX_SAFE_INTEGER) => {
    const suffix = String(id || '').match(/(\d+)$/)?.[1];
    return suffix ? Number(suffix) : fallback;
  };
  const projects=[...(data.projects||[])].sort((a,b)=>
    projectSequenceNumber(a.id)-projectSequenceNumber(b.id)||String(a.date||'').localeCompare(String(b.date||''))
  );
  projects.forEach((project,index)=>{
    const card=node('article','project-card project-featured-card');
    const projectNumber=projectSequenceNumber(project.id,index+1);
    card.dataset.index=String(projectNumber);
    // Keep every subpage card in the same sticky stack motion as the homepage cards.
    card.classList.add('is-stacked-project');
    card.style.setProperty('--stack-top',`${98+index*12}px`);
    card.style.zIndex=String(index+1);
    const number=node('span','project-card-number',String(projectNumber).padStart(2,'0'));
    number.setAttribute('aria-hidden','true');
    card.append(number);

    const imageSource=String(project.image||'').trim();
    const artwork=node('div',`project-card-art${imageSource?'':' project-card-art--placeholder'}`);
    if(imageSource){
      const image=node('img','');image.src=imageSource;image.alt=get(project,'title');image.loading='lazy';image.decoding='async';artwork.append(image);
    }else{
      const logo=node('img','project-card-logo');logo.src=String(data.profile?.logo||'/media/caade-logo.png');logo.alt='';logo.loading='lazy';logo.decoding='async';artwork.append(logo);
    }
    card.append(artwork);

    const copy=node('div','project-card-copy');
    copy.dir=language==='en'?'ltr':'rtl';
    copy.append(node('span','project-card-category',get(project,'category')||text('مشروع','Project')));
    copy.append(node('h3','project-card-title',get(project,'title')));
    if(project.date){const time=node('time','project-card-date',String(project.date).slice(0,4));time.dateTime=project.date;copy.append(time);}
    const sdgBlock=renderSdgBlock(project);
    if(sdgBlock){const sdgList=sdgBlock.querySelector('.sdg-list');if(sdgList)copy.append(sdgList);}
    if(get(project,'description')) copy.append(node('p','project-card-description',get(project,'description')));
    const links=node('div','project-card-links');
    const detail=node('a','detail-link',text('تفاصيل المشروع ←','Project details →'));detail.href=window.caadeDetailHref(language,'projects',project.id);links.append(detail);
    const external=String(project.url||'').trim();
    if(/^https?:\/\//i.test(external)){const link=node('a','external-link',text('رابط خارجي ↗','External link ↗'));link.href=external;link.target='_blank';link.rel='noopener noreferrer';links.append(link);}
    copy.append(links);card.append(copy);
    stack.append(card);
  });
  grid.append(stack);
  s.append(grid);
}
function renderPartners() {
  const s=section(text('الجهات الواردة في سجل المشاريع','Organizations named in the project portfolio'));s.classList.add('partners-section');
  s.append(node('p','partners-lead',text('تضم القائمة الجهات الممولة والمنفذة والشريكة المذكورة في بيانات المشاريع المنشورة، ولا تعني وحدها وجود اتفاقية شراكة حالية.','This list includes funders, implementers, and partners named in the published project records. Inclusion does not by itself imply a current partnership agreement.')));
  const organizations=language==='en' ? [
    ['ANERA','Funder and project partner'],['Al-Mustaqbal Foundation for Development','Project partner'],['Swedish International Development Cooperation Agency (Sida)','Funder'],['Gaza Culture Group','Implementing partner'],['Islamic Relief','Funder and implementing partner'],['GIZ','Funder'],['Oxfam','Project and implementation partner'],['Palestinian Center for Economic and Social Development','Implementing partner'],['Spanish Agency for International Development Cooperation (AECID)','Funder'],['European Union','Funder'],['Rural Women’s Development Society','Implementing partner'],['Taawon (Welfare Association)','Funder'],['Women’s Affairs Center','Project partner'],['Arab Fund for Economic and Social Development – Kuwait','Funder']
  ] : [
    ['أنيرا (ANERA)','جهة ممولة وشريك في المشاريع'],['هيئة المستقبل للتنمية','شريك في تنفيذ مشروع'],['الوكالة السويدية للتعاون الإنمائي الدولي (Sida)','جهة ممولة'],['مجموعة غزة للثقافة','جهة منفذة'],['الإغاثة الإسلامية','جهة ممولة وشريك تنفيذي'],['الوكالة الألمانية للتعاون الدولي (GIZ)','جهة ممولة'],['أوكسفام','شريك وجهة منفذة'],['المركز الفلسطيني للتنمية الاقتصادية والاجتماعية','جهة منفذة'],['الوكالة الإسبانية للتعاون الإنمائي (AECID)','جهة ممولة'],['الاتحاد الأوروبي','جهة ممولة'],['جمعية تنمية المرأة الريفية','جهة منفذة'],['مؤسسة التعاون (Taawon)','جهة ممولة'],['مركز شؤون المرأة','شريك في مشروع'],['الصندوق العربي للإنماء الاقتصادي والاجتماعي – الكويت','جهة ممولة']
  ];
  const grid=node('div','subpage-cards');s.append(grid);
  const officialPartners=data.partners||[];
  const partnerLogos=[
    '/media/partners/anera.jpg',
    '/media/partners/future-development-commission.png',
    '/media/partners/sida.png',
    '/media/partners/gaza-culture-development-group.jpg',
    '/media/partners/islamic-relief.png',
    '/media/partners/giz-official.svg',
    '/media/partners/oxfam.png',
    '/media/partners/esdc.jpg',
    '/media/partners/aecid.png',
    '/media/partners/european-union.png',
    '/media/partners/rural-womens-development-society.png',
    '/media/partners/taawon.png?v=taawon-official-20261207',
    '/media/partners/womens-affairs-center.png',
    '/media/partners/arab-fund.png'
  ];
  const partners=organizations.map(([name,role],index)=>{
    const arabicLogoIndexes={0:'anera',6:'giz',7:'oxfam',12:'taawon'};
    const official=language==='en'
      ? officialPartners.find(partner=>name.toLowerCase().includes(String(partner.name||'').toLowerCase())||String(partner.name||'').toLowerCase().includes(name.toLowerCase()))
      : officialPartners.find(partner=>partner.id===arabicLogoIndexes[index]);
    return {name,role,logo:partnerLogos[index],...(official||{})};
  });
  partners.forEach(item=>{
    const card=node('article',`subpage-card partner-logo partner-subpage-card partner-subpage-${item.id||''}`);
    const logoSrc=String(item.logo||'').trim();
    if(logoSrc){
      const image=node('img','partner-subpage-logo');
      image.src=logoSrc;image.alt=get(item,'name')||item.name||'';image.loading='lazy';image.decoding='async';card.append(image);
    }
    const partnerRole=language==='en'?'Partner and supporting organization':'\u062c\u0647\u0629 \u0634\u0631\u064a\u0643\u0629 \u0648\u062f\u0627\u0639\u0645\u0629';
    card.append(node('h2','',get(item,'name')||item.name||''),node('p','',item.role||partnerRole));
    grid.append(card);
  });
}
function galleryCategory(item) {
  const source = `${item.category || ''} ${item.title || ''} ${item.description || ''}`.toLowerCase();
  if (/farm|farmer|مزارع|مزارعين/.test(source)) return 'farmers';
  if (/relief|aid|food|إغاث|غذاء|مساعدات/.test(source)) return 'relief';
  if (/environment|soil|water|بيئ|تربة|مياه/.test(source)) return 'environment';
  return 'projects';
}
function galleryQualityRank(item) { return GALLERY_QUALITY_PRIORITY.get(item.image) ?? GALLERY_QUALITY_PRIORITY.size; }
function galleryYear(item) {
  return String(item.year || item.date || item.image?.match(/\/gallery\/(\d{4})\//)?.[1] || item.id?.match(/20\d{2}/)?.[0] || '');
}
function galleryYearRank(item) { return Number(galleryYear(item)) || 0; }

function enhanceGallery(items, section, grid) {
  if (!items.length) return;
  const years = [...new Set(items.map(galleryYear).filter(Boolean))].sort((a, b) => Number(b) - Number(a));
  const filters = [['all', text('كل الصور', 'All photos')], ...years.map(year => [year, year])];
  const toolbar = node('div', 'gallery-filters');
  toolbar.setAttribute('role', 'toolbar');
  filters.forEach(([value, label], index) => {
    const button = node('button', `gallery-filter${index === 0 ? ' is-active' : ''}`, label);
    button.type = 'button'; button.dataset.filter = value; button.setAttribute('aria-pressed', String(index === 0));
    toolbar.append(button);
  });

  const stage = node('article', 'gallery-stage');
  const open = node('button', 'gallery-stage-open'); open.type = 'button';
  const image = node('img', 'gallery-stage-image');
  const meta = node('div', 'gallery-stage-meta');
  const title = node('h3', 'gallery-stage-title');
  const description = node('p', 'gallery-stage-description');
  const location = node('p', 'gallery-stage-location');
  const date = node('time', 'gallery-stage-date');
  meta.append(title, description, location, date); open.append(image); stage.append(open, meta);

  const thumbnails = node('div', 'gallery-thumbnails');
  const setStage = (item) => {
    image.src = item.image; image.alt = get(item, 'title'); title.textContent = get(item, 'title');
    description.textContent = get(item, 'description') || get(item, 'excerpt') || text('مشهد من أنشطة الجمعية ومشاريعها الميدانية.', 'A field moment from the Association’s projects and activities.');
    const place = item.location || item.area || item.community || item.beneficiaries;
    location.textContent = place ? `⌖ ${place}` : '';
    location.hidden = !place;
    const year = galleryYear(item);
    date.textContent = year; date.dateTime = year;
    open.setAttribute('aria-label', text(`تكبير الصورة: ${get(item, 'title')}`, `Enlarge image: ${get(item, 'title')}`));
    open.onclick = () => openGalleryImage(item.image, get(item, 'title'), items.map(candidate => ({ image: candidate.image, alt: get(candidate, 'title') })));
  };
  setStage(items[0]);
  items.forEach((item, index) => {
    const thumb = node('button', `gallery-thumbnail${index === 0 ? ' is-active' : ''}`); thumb.type = 'button';
    thumb.dataset.year = galleryYear(item); thumb.setAttribute('aria-label', get(item, 'title'));
    const thumbImage = node('img', ''); thumbImage.src = item.image; thumbImage.alt = ''; thumbImage.loading = 'lazy'; thumbImage.decoding = 'async';
    thumb.append(thumbImage); thumb.onclick = () => { setStage(item); thumbnails.querySelectorAll('button').forEach(button => button.classList.remove('is-active')); thumb.classList.add('is-active'); };
    thumbnails.append(thumb);
  });

  grid.querySelectorAll('.subpage-gallery-item').forEach((figure, index) => { figure.dataset.year = galleryYear(items[index]); });
  toolbar.querySelectorAll('button').forEach(button => button.onclick = () => {
    const filter = button.dataset.filter;
    toolbar.querySelectorAll('button').forEach(item => { item.classList.toggle('is-active', item === button); item.setAttribute('aria-pressed', String(item === button)); });
    grid.querySelectorAll('.subpage-gallery-item').forEach(figure => { figure.hidden = filter !== 'all' && figure.dataset.year !== filter; });
    thumbnails.querySelectorAll('.gallery-thumbnail').forEach(thumb => { thumb.hidden = filter !== 'all' && thumb.dataset.year !== filter; });
  });
  section.insertBefore(toolbar, grid); section.insertBefore(stage, grid); section.insertBefore(thumbnails, grid);
}

function formatNewsDateLabel(value) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'ar', {
      year: 'numeric', month: 'long', day: 'numeric',
    }).format(date);
}

function renderCollection(collection, kind) {
  const titles={news:text('آخر الأخبار والأنشطة','Latest news and activities'),stories:text('حكايات من الميدان','Stories from the field'),gallery:text('صور توثق أنشطة الجمعية ومشاريعها','Photos documenting the Association’s work')};
  const s=section(kind==='news'?'':titles[kind]);s.classList.add(`${kind}-section`);
  const rawItems=kind==='gallery'?[...(data[collection]||[]),...FEATURED_GALLERY_IMAGES]:data[collection]||[];
  const items=kind==='gallery'?rawItems.filter((item,index,all)=>item.image&&all.findIndex(candidate=>candidate.image===item.image)===index).sort((a,b)=>galleryYearRank(b)-galleryYearRank(a)||galleryQualityRank(a)-galleryQualityRank(b)):rawItems.filter((item,index,all)=>!item.image||all.findIndex(candidate=>candidate.image===item.image)===index);
  if(kind==='news'){
    const grid=node('div','news-card-grid');grid.id='newsGrid';
    items.forEach((item,index)=>{
      const card=node('article','news-card');
      const art=node('div','news-card-art');
      if(item.image){
        const image=node('img','');image.src=item.image;image.alt=get(item,'title');image.loading=index===0?'eager':'lazy';image.decoding='async';
        if(index===0)image.fetchPriority='high';
        art.append(image);
      }else art.append(node('span','news-card-placeholder'));
      const copy=node('div','news-card-copy');copy.dir=language==='en'?'ltr':'rtl';
      const meta=node('div','news-card-meta');
      meta.append(node('span','news-card-category',get(item,'category')||text('أخبار الجمعية','Association news')));
      if(item.date){const time=node('time','news-card-date',formatNewsDateLabel(item.date));time.dateTime=item.date;meta.append(time);}
      copy.append(meta,node('h3','news-card-title',get(item,'title')));
      const excerpt=get(item,'excerpt')||get(item,'description');if(excerpt)copy.append(node('p','news-card-excerpt',excerpt));
      const actions=node('div','news-card-actions');
      const detail=node('a','news-card-link',text('اقرأ المزيد','Read more'));
      detail.href=window.caadeDetailHref(language,'news',item.id||index+1);actions.append(detail);
      const external=String(item.url||'').trim();
      if(/^https?:\/\//i.test(external)){const link=node('a','news-card-external',text('المصدر الخارجي','External source'));link.href=external;link.target='_blank';link.rel='noopener noreferrer';actions.append(link);}
      copy.append(actions);card.append(art,copy);grid.append(card);
    });
    if(!items.length)grid.append(node('p','empty-page',text('لا يوجد محتوى منشور في هذا القسم حالياً.','There is no published content in this section yet.')));
    s.append(grid);return;
  }
  const grid=node('div',kind==='gallery'?'subpage-gallery subpage-home-gallery':`subpage-cards subpage-home-${kind}`);s.append(grid);
  (kind==='gallery'?items:items.slice(0,4)).forEach((item,index)=>{
    if(kind==='gallery'){
      const figure=node('figure','subpage-gallery-item gallery-tile'),open=node('button','subpage-gallery-open'),image=node('img','');
      open.type='button';open.setAttribute('aria-label',text(`فتح الصورة: ${get(item,'title')}`,`Open image: ${get(item,'title')}`));
      image.src=item.image;image.alt=get(item,'title');image.loading='lazy';image.decoding='async';
      open.append(image);open.addEventListener('click',()=>openGalleryImage(item.image,get(item,'title'),items.map(candidate=>({image:candidate.image,alt:get(candidate,'title')}))));
      const year = galleryYear(item); figure.dataset.year = year;
      figure.append(open,node('figcaption','',year ? `${get(item,'title')} · ${year}` : get(item,'title')));grid.append(figure);return;
    }
    const card=node('article',kind==='stories'?'subpage-card subpage-story story-card':'subpage-card subpage-news-card editorial-card');
    if(item.image){const image=node('img','subpage-card-image');image.src=item.image;image.alt=get(item,'title');image.loading='lazy';image.decoding='async';card.append(image);}
    if(item.date){const time=node('time','subpage-pill',item.date);time.dateTime=item.date;card.append(time);}
    card.append(node('h2','',get(item,'title')));
    const copy=kind==='stories'?get(item,'quote'):get(item,'excerpt');if(copy)card.append(node('p','',copy));
    if(kind==='stories'&&item.attribution)card.append(node('span','subpage-attribution',get(item,'attribution')));
    if(kind==='news'){const link=node('a','detail-link',text('التفاصيل ←','Read more →'));link.href=`/news/${encodeURIComponent(item.id||index+1)}`;card.append(link);}
    grid.append(card);
  });
  if(!items.length)grid.append(node('p','empty-page',text('لا يوجد محتوى منشور في هذا القسم حاليًا.','There is no published content in this section yet.')));
  if(kind==='gallery') enhanceGallery(items, s, grid);
}
function renderSupport(){
  const s=section(text('طرق دعم الجمعية','Ways to support the Association'));s.classList.add('support-section');const grid=node('div','subpage-cards support-grid');s.append(grid);
  const options=language==='en'?[['Financial support','Support seeds, supplies, irrigation, and essential agricultural equipment.'],['Strategic partnership','Work with local and international organizations to expand project impact.'],['In-kind support','Contribute equipment, agricultural materials, or environmental project support.']]:[['الدعم المالي','المساهمة في تمويل البذور والإمدادات والري والتجهيزات الأساسية للمشاريع الزراعية.'],['الشراكة الاستراتيجية','التعاون مع المؤسسات المحلية والدولية لتوسيع نطاق المشاريع وتعزيز أثرها.'],['الدعم العيني','المساهمة بالمعدات والمواد الزراعية ودعم مشاريع البيئة والتربة.']];
  options.forEach(([title,copy])=>{const card=node('article','subpage-card support-card');card.append(node('h2','',title),node('p','',copy));grid.append(card);});
  const link=node('a','detail-link',text('تواصل معنا بشأن الدعم ←','Contact us about support →'));link.href='/contact';s.append(link);
}
// Builds the contact page cards and adds the direct WhatsApp call-to-action.
function renderContact(){
  const whatsappButton = node('a', 'contact-whatsapp-button', text('تواصل عبر واتساب ↗', 'Contact via WhatsApp ↗'));
  whatsappButton.href = (data.profile || {}).whatsapp || 'https://wa.me/970599807090';
  whatsappButton.target = '_blank';
  whatsappButton.rel = 'noopener noreferrer';
  const s=section(text('بيانات التواصل','Contact information')),p=data.profile||{},grid=node('div','subpage-cards');s.append(grid);
  s.append(whatsappButton);
  const fields=[[text('الهاتف','Phone'),p.phone],[text('البريد الإلكتروني','Email'),p.email],[text('العنوان','Address'),get(p,'address')],[text('ساعات العمل','Office hours'),get(p,'officeHours')]];
  fields.filter(([,value])=>value).forEach(([label,value])=>{const card=node('article','subpage-card');card.append(node('span','program-number',label),node('p','',value));grid.append(card);});
  const social=[[text('فيسبوك','Facebook'),p.facebook],[text('إنستغرام','Instagram'),p.instagram],[text('واتساب','WhatsApp'),p.whatsapp]];
  social.filter(([,url])=>url).slice(0,Math.max(0,4-grid.children.length)).forEach(([label,url])=>{const link=node('a','detail-link',`${label} ↗`);link.href=url;link.target='_blank';link.rel='noopener noreferrer';grid.append(link);});
  if(p.mapUrl&&grid.children.length<4){const map=node('a','detail-link',text('افتح الموقع على الخريطة ↗','Open map ↗'));map.href=p.mapUrl;map.target='_blank';map.rel='noopener noreferrer';s.append(map);}
}
const pages={
  about:{title:['من نحن','About CAADE'],intro:['تعرف على الجمعية ورسالتها وقيمها وهيئاتها المنتخبة.','Learn about the Association, its mission, values, and elected bodies.'],render:renderAbout},
  programs:{title:['البرامج الاستراتيجية','Strategic Programmes'],intro:['خمسة برامج مترابطة لدعم التنمية الزراعية والبيئية والصمود المجتمعي.','Five connected programmes support agricultural and environmental development and community resilience.'],render:renderPrograms},
  projects:{title:['المشاريع والتدخلات','Projects and Interventions'],intro:['نماذج من المشاريع المنفذة والشراكات التي دعمت الأسر والمزارعين في غزة.','Selected completed projects and partnerships supporting households and farmers in Gaza.'],render:renderProjects},
  partners:{title:['الشركاء والجهات الداعمة','Partners and Supporting Organizations'],intro:['الجهات الممولة والمنفذة والشريكة الواردة في سجل مشاريع الجمعية.','Funders, implementers, and partners named in the Association’s project portfolio.'],render:renderPartners},
  news:{title:['الأخبار والأنشطة','News and Activities'],intro:['آخر أخبار الجمعية وأنشطتها ومبادراتها.','Updates on the Association’s activities and initiatives.'],render:()=>renderCollection('news','news')},
  stories:{title:['قصص الأثر','Impact Stories'],intro:['قصص وتجارب من أصحابها توثق أثر العمل المجتمعي.','Firsthand stories documenting the impact of community work.'],render:()=>renderCollection('stories','stories')},
  gallery:{title:['معرض الصور','Photo Gallery'],intro:['صور من المشاريع والأنشطة الميدانية للجمعية.','Photos from the Association’s projects and field activities.'],render:()=>renderCollection('gallery','gallery')},
  support:{title:['ادعم الجمعية','Support the Association'],intro:['ساهم في دعم التنمية الزراعية والبيئية وخدمة المجتمع.','Help support agricultural and environmental development and community services.'],render:renderSupport},
  contact:{title:['تواصل معنا','Contact Us'],intro:['نرحب باستفساراتكم ومقترحاتكم وطلبات التعاون.','We welcome your questions, suggestions, and partnership inquiries.'],render:renderContact}
};
function render() {
  const page=pages[pageKey]||pages.about, p=data.profile||{};
  const logoValue=String(p.logo||'').trim();
  const logoFallback=document.querySelector('.site-header')?.classList.contains('is-compact')?'/media/caade-logo-light.png':'/media/caade-logo-dark.png';
  const logoSrc=logoValue.startsWith('/media/')||/^https:\/\//i.test(logoValue)?logoValue:logoFallback;
  document.querySelectorAll('.brand-mark img').forEach(image=>{image.src=logoSrc;});
  const favicon=$('#siteFavicon');if(favicon){favicon.href=logoSrc;if(logoValue)favicon.removeAttribute('type');}
  document.documentElement.lang=language;document.documentElement.dir=language==='en'?'ltr':'rtl';
  if (language === 'en') {
    const skip = document.querySelector('.skip-link'); if (skip) skip.textContent = 'Skip to content';
    const utility = document.querySelectorAll('.header-utility-links a');
    if (utility[0]) { utility[0].textContent = 'News'; utility[0].href = '/en/#news'; }
    if (utility[1]) { utility[1].textContent = 'Contact us'; utility[1].href = '/en/#contact'; }
    const brand = document.querySelector('.subpage-header .brand'); if (brand) brand.setAttribute('aria-label', 'Homepage');
    const nav = document.querySelector('#mainNav'); if (nav) nav.setAttribute('aria-label', 'Main navigation');
    const menu = document.querySelector('.site-header .menu-toggle'); if (menu) menu.setAttribute('aria-label', 'Open menu');
  }
  // Keep the document title in the active interface language.
  document.title=`${page.title[language==='en'?1:0]} – ${language==='en'?(get(p,'nameEn')||data.name):data.name}`;
  document.title=`${page.title[language==='en'?1:0]} – ${get(p,'nameEn')||data.name}`;
  $('#pageTitle').textContent=page.title[language==='en'?1:0];$('#pageIntro').textContent=page.intro[language==='en'?1:0];
  document.querySelectorAll('[data-name]').forEach(el=>el.textContent=language==='en'?(p.nameEn||data.name):data.name);
  if(language==='en'){
    const footerLabels=['Home','About us','Programmes','Projects','News','Impact stories','Photo gallery','Partners','Support us','Contact us'];
    document.querySelectorAll('.footer-sitemap nav a').forEach((el,index)=>{if(footerLabels[index])el.textContent=footerLabels[index];});
    const footerTagline=$('#footerTagline');if(footerTagline)footerTagline.textContent=language==='en'?'Through Cooperation, We Produce | Through Solidarity, We Grow | Through Sustainability, We Thrive':'بالتعاون ننتج | بالتكافل ننمو | بالاستدامة نرتقي';
    const backToTop=document.querySelector('.footer-bottom a');if(backToTop)backToTop.textContent='Back to top ↑';
  }
  const labels={home:text('الرئيسية','Home'),about:text('من نحن','About us'),programs:text('البرامج','Programmes'),projects:text('المشاريع','Projects'),partners:text('الشركاء','Partners'),news:text('الأخبار','News'),stories:text('قصص الأثر','Impact stories'),gallery:text('معرض الصور','Photo gallery'),support:text('ادعمنا','Support us'),contact:text('تواصل معنا','Contact us')};
  document.querySelectorAll('[data-nav]').forEach(el=>{const k=el.dataset.nav;el.textContent=labels[k];if(k===pageKey)el.setAttribute('aria-current','page');});
  $('#languageToggle').textContent=language==='en'?'العربية':'English';$('#languageToggle').setAttribute('aria-label',language==='en'?'Switch to Arabic':'Switch to English');
  const pageContent=$('#pageContent');
  pageContent.classList.toggle('english-layout', language === 'en');
  pageContent.replaceChildren();page.render();pageContent.setAttribute('aria-busy','false');
  const sectionsToCheck = ['programs', 'news', 'stories', 'gallery', 'projects', 'partners'];
  sectionsToCheck.forEach(key => {
    const items = (data[key] || []).filter(item => {
      if (!item) return false;
      if (typeof item === 'object') return Object.values(item).some(val => val && String(val).trim().length > 0);
      return String(item).trim().length > 0;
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
  document.querySelectorAll('.subpage-nav-dropdown').forEach(dropdown => {
    const childLinks = [...dropdown.querySelectorAll('div a')];
    const visibleLinks = childLinks.filter(l => !l.hidden && l.style.display !== 'none');
    if (childLinks.length > 0 && visibleLinks.length === 0) {
      dropdown.hidden = true;
      dropdown.style.display = 'none';
      dropdown.setAttribute('hidden', '');
    } else {
      dropdown.hidden = false;
      dropdown.style.removeProperty('display');
      dropdown.removeAttribute('hidden');
    }
  });
  populateSubpageNavMenus();

  initSectionReveal();
  document.title=`${page.title[language==='en'?1:0]} – ${language==='en'?(get(p,'nameEn')||data.name):data.name}`;
}
function populateSubpageNavMenus(){
  const groups={
    programs:(data.programs||[]).map(item=>({href:`/${language}/programs/#${encodeURIComponent(item.id||'')}`,label:get(item,'title')})),
    projects:(data.projects||[]).map(item=>({href:window.caadeDetailHref(language,'projects',item.id),label:get(item,'title')})),
  };
  Object.entries(groups).forEach(([key,items])=>document.querySelectorAll(`#mainNav [data-menu-items="${key}"]`).forEach(panel=>{
    panel.querySelectorAll('.generated-menu-link').forEach(link=>link.remove());
    items.forEach(item=>{const link=node('a','generated-menu-link',item.label);link.href=item.href;panel.append(link);});
  }));
}
function initSectionReveal(){
  const sections=document.querySelectorAll('#pageContent>.subpage-section');
  if(!('IntersectionObserver' in window)||window.matchMedia('(prefers-reduced-motion: reduce)').matches){return;}
  document.documentElement.classList.add('has-section-reveal');
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}
  }),{threshold:.12});
  sections.forEach(section=>{section.classList.add('will-reveal-section');observer.observe(section);});
}
$('#languageToggle').addEventListener('click',()=>{const target=language==='ar'?'en':'ar';location.href=`/${target}/${pageKey}/`+location.hash;});
loadSiteContent().then(result=>{data=result;render();document.querySelectorAll('a[href^="/"]').forEach(link=>{const href=link.getAttribute('href');if(href.startsWith('/#'))link.href=`/${language}/${href.slice(1)}`;else if(href==='/'||href==='/index.html')link.href=`/${language}/`;else if(/^\/(about|programs|projects|partners|news|stories|gallery|support|contact)#(.+)$/.test(href)){const [,page,anchor]=href.match(/^\/(about|programs|projects|partners|news|stories|gallery|support|contact)#(.+)$/);link.href=`/${language}/${page}/#${anchor}`;}else if(/^\/(about|programs|projects|partners|news|stories|gallery|support|contact)\/?$/.test(href)){const page=href.replaceAll('/','');link.href=page==='stories'?`/${language}/news/`:`/${language}/${page}/`;}else if(/^\/(news|projects)\/[A-Za-z0-9_-]+$/.test(href)){const [,collection,id]=href.split('/');link.href=window.caadeDetailHref(language,collection,id);}});}).catch(()=>{const pageContent=$('#pageContent');pageContent.setAttribute('aria-busy','false');const error=node('p','empty-page',text('تعذر تحميل محتوى الصفحة. حاول تحديثها.','Page content could not be loaded. Please refresh.'));error.setAttribute('role','alert');pageContent.replaceChildren(error);});

const subpageMenuToggle=document.querySelector('.site-header .menu-toggle');
const subpageNav=document.querySelector('#mainNav');
document.querySelectorAll('.subpage-nav-dropdown').forEach(dropdown=>{
  dropdown.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'&&matchMedia('(hover: hover) and (pointer: fine)').matches)dropdown.open=true;});
  dropdown.addEventListener('pointerleave',()=>{if(!dropdown.contains(document.activeElement))dropdown.open=false;});
  dropdown.addEventListener('focusin',()=>{dropdown.open=true;});
  dropdown.addEventListener('focusout',event=>{if(!dropdown.contains(event.relatedTarget))dropdown.open=false;});
});
if(subpageMenuToggle&&subpageNav){
  const closeSubpageMenu=()=>{subpageNav.classList.remove('is-open');subpageMenuToggle.setAttribute('aria-expanded','false');subpageMenuToggle.setAttribute('aria-label',language==='en'?'Open menu':'فتح القائمة');};
  subpageMenuToggle.addEventListener('click',()=>{const open=subpageMenuToggle.getAttribute('aria-expanded')!=='true';subpageMenuToggle.setAttribute('aria-expanded',String(open));subpageNav.classList.toggle('is-open',open);subpageMenuToggle.setAttribute('aria-label',open?(language==='en'?'Close menu':'إغلاق القائمة'):(language==='en'?'Open menu':'فتح القائمة'));});
  subpageNav.querySelectorAll('a').forEach(link=>link.addEventListener('click',closeSubpageMenu));
  document.addEventListener('click',event=>{if(!subpageNav.contains(event.target)&&!subpageMenuToggle.contains(event.target))closeSubpageMenu();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape')closeSubpageMenu();});
  document.querySelector('#languageToggle')?.addEventListener('click',closeSubpageMenu);
}
document.querySelectorAll('[data-year]').forEach(el=>el.textContent=new Date().getFullYear());
