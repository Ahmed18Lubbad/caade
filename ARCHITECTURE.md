# معمارية CAADE Gaza

## نظرة عامة

المشروع موقع Next.js 16 يستخدم App Router و`output: 'export'`. تُنشأ صفحات العربية والإنجليزية وبياناتها في وقت البناء، ثم تُنشر ملفات `out/` كملفات ثابتة. يتصل المتصفح بـ Supabase اختياريًا لقراءة أحدث محتوى منشور، بينما تحفظ لوحة الإدارة التغييرات هناك.

## مخطط المعمارية

```mermaid
flowchart LR
  subgraph CONTENT[مصادر المحتوى والبناء]
    JSON["public/data<br/>العربية والإنجليزية ومعرض الصور"] --> READER["src/lib/content.js"]
    READER --> PAGE_DATA["src/lib/page-data.js"]
    PAGE_DATA --> ROUTES["app/[lang]<br/>الصفحة الرئيسية والأقسام والتفاصيل"]
  end

  subgraph SITE[واجهة الزوار]
    ROUTES --> PUBLIC[src/components/site/PublicSite.jsx]
    PUBLIC --> HOME["home/<br/>الصفحة الرئيسية ومكوناتها"]
    PUBLIC --> SECTIONS["SectionPages.jsx"]
    PUBLIC --> DETAIL["DetailPage.jsx"]
    PUBLIC --> CHROME["SiteChrome.jsx<br/>الترويسة والفوتر"]
    HOME --> CARDS["ContentCards.jsx"]
    SECTIONS --> CARDS
    PUBLIC --> DOMAIN["src/lib/site-content.js<br/>تطبيع المحتوى والروابط والصور"]
    ALIASES["image-aliases.json<br/>responsive-images.json"] --> DOMAIN
  end

  subgraph ADMIN[إدارة المحتوى]
    ADMIN_ROUTE["app/admin/page.jsx"] --> PANEL["_components/AdminPanel.jsx"]
    PANEL --> FORMS["AdminAccessForms.jsx"]
    PANEL --> WORKSPACE["AdminContentWorkspace.jsx"]
    WORKSPACE --> IMAGE["ImageField.jsx"]
    PANEL --> ADMIN_LIB["_lib/<br/>admin-utils.js و content-schema.js"]
    PANEL <-->|قراءة وحفظ| DB[("Supabase<br/>site_content")]
    IMAGE --> MEDIA[("Supabase Storage<br/>site-media")]
  end

  ROUTES --> EXPORT["next build → out/"]

  classDef app fill:#e8f2ec,stroke:#376746,color:#163d27,stroke-width:1.5px
  classDef storage fill:#fff2ce,stroke:#b38a22,color:#403414,stroke-width:1.5px
  classDef output fill:#eaf0f3,stroke:#607783,color:#1d303a,stroke-width:1.5px
  class JSON,READER,PAGE_DATA,ROUTES,PUBLIC,HOME,SECTIONS,DETAIL,CHROME,CARDS,DOMAIN,ALIASES,ADMIN_ROUTE,PANEL,FORMS,WORKSPACE,IMAGE,ADMIN_LIB app
  class DB,MEDIA storage
  class EXPORT output
```

## مسارات البيانات

### الموقع العام

1. `src/lib/content.js` يقرأ `public/data/ar.json` و`public/data/en.json` و`public/data/field-gallery.json`.
2. صفحات الخادم في `app/[lang]/` تطلب البيانات عبر `src/lib/page-data.js` وتولّد صفحات ثابتة وروابط التفاصيل.
3. `PublicSite.jsx` يمرّر البيانات إلى الصفحة الرئيسية أو صفحة القسم أو التفاصيل. إذا توفرت إعدادات Supabase، يحاول المتصفح جلب المحتوى المنشور؛ وعند تعذر الاتصال تبقى بيانات JSON المضمّنة متاحة.
4. `src/lib/site-content.js` يوحّد القيم والروابط ومسارات الصور قبل عرضها.

### لوحة الإدارة

- `app/admin/page.jsx` يجهز بيانات البداية وإعدادات Supabase.
- `app/admin/_components/` يحتوي الواجهة: `AdminPanel` ينسّق الدخول والتحرير، و`AdminContentWorkspace` يعرض السجلات، و`ImageField` يتعامل مع الصور.
- `app/admin/_lib/` يحتوي تعريف الحقول والأقسام في `content-schema.js` والدوال المشتركة في `admin-utils.js`.
- تُحفظ السجلات في صف `site_content`، وتُرفع الصور إلى مخزن `site-media`.

## تنظيم الواجهة

- `src/components/site/PublicSite.jsx` ينسّق الحالة العامة والتبديل بين أنواع الصفحات.
- `src/components/site/home/` يفصل أقسام الصفحة الرئيسية إلى ملفات صغيرة، ويجمعها `HomePage.jsx`.
- `SectionPages.jsx` يعرض صفحات الأقسام ويستخدم مكونات الصفحة الرئيسية القابلة لإعادة الاستخدام.
- `DetailPage.jsx` يعرض تفاصيل الأخبار والمشاريع.
- `ContentCards.jsx` يجمع بطاقات المحتوى المشتركة.
- `SiteChrome.jsx` مسؤول عن الترويسة والفوتر، و`SiteOverlays.jsx` عن المعرض والإجراءات العائمة.
- `site-shared.jsx` يجمع النصوص المترجمة ومساعدات العرض.

## الأصول والنشر

- `public/media/` يحتوي الملفات التي تُخدم للزوار.
- `assets/source-media/` يحتفظ بالصور الأصلية، و`assets/models/` بالنموذج المحلي لأداة إخفاء الوجوه. هذه الملفات ليست جزءًا من عنوان وسائط الموقع العام.
- `tmp/` مساحة عمل محلية مستبعدة من Git.
- `npm run build` ينشئ نسخة الموقع الثابتة داخل `out/`.
- ملفات CSS العامة في `public/` وترتيب تحميلها في `app/layout.jsx` مقصود، لذلك ينبغي الحفاظ عليه عند تعديل الأنماط.

## أوامر الفحص

```bash
npm run check
npm run lint
npm run build
```

لا يوجد إطار اختبارات وحدات مستقل حاليًا. يفحص `npm run check` البيانات والمسارات والسكربتات، ثم يكشف البناء أخطاء المسارات والتصدير الثابت.

## إعداد قاعدة البيانات

- `supabase/schema.sql` يمثل إعداد CMS/content (site_content, site-media) فقط.
- إعداد contact endpoint (migrations, rate-limit RPC, `RATE_LIMIT_PEPPER`) موثق في `supabase/CONTACT.md`; remote migration history unknown.

## قواعد صيانة

- اترك `legacy/` للأرشفة ولا تستورد منه إلى المسارات الحالية.
- ضع مسؤولية المسار وبيانات SEO في `app/`، ومكونات العرض في `src/components/site/`، والمنطق المشترك في `src/lib/`.
- استخدم مجلدات `_components/` و`_lib/` داخل `app/admin/` لتجميع ملفات الإدارة دون إنشاء مسارات إضافية.
- حافظ على تطابق معرّفات المحتوى العربية والإنجليزية وعلى مسارات الصور المعتمدة.
