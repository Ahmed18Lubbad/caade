# موقع CAADE Gaza

راجع [مخطط المعمارية وتدفق البيانات](./docs/ARCHITECTURE.md#مخطط-المعمارية) لفهم ارتباط أجزاء المشروع.

موقع الجمعية التعاونية للتنمية الزراعية والبيئة – غزة. يستخدم المشروع Next.js 16 وReact 19، ويُصدّر صفحات ثابتة للنشر على Vercel أو أي استضافة ملفات ثابتة.

## مخطط مختصر

```mermaid
flowchart LR
  DATA["public/data/*.json"] --> ROUTES["app/[lang]/<br/>صفحات الخادم"]
  ROUTES --> SITE["PublicSite.jsx"]
  SITE --> HOME["home/<br/>الصفحة الرئيسية"]
  SITE --> SECTIONS["الأقسام والتفاصيل"]
  SITE <-->|أحدث محتوى اختياري| CMS[(Supabase)]
  ADMIN["app/admin/<br/>لوحة الإدارة"] --> CMS
  ADMIN --> MEDIA[("Storage: site-media")]
  ROUTES --> EXPORT["next build → out/"]
```

راجع [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) للمخطط التفصيلي وشرح تدفق البيانات.

## التشغيل

يتطلب Node.js 22.0 أو أحدث وnpm.

```bash
npm install
npm run dev
```

افتح `http://localhost:3000/` أو `/ar/` أو `/en/`. لبناء نسخة النشر الثابتة شغّل:

```bash
npm run build
```

يكتب Next.js الملفات المنشورة في `out/`. لا يستخدم هذا المشروع `npm start` لتشغيل الإنتاج.

## وضع محتوى CMS والتخزين المؤقت

يستخدم الموقع افتراضياً المحتوى المضمّن أثناء البناء ولا يطلب محتوى Supabase في كل زيارة عامة. لتفعيل جلب المحتوى المنشور مباشرة من Supabase، اضبط:

```text
NEXT_PUBLIC_PUBLIC_CMS_MODE=live
```

يخزّن الوضع المباشر المحتوى في المتصفح لمدة خمس دقائق مع الاستمرار في عرض المحتوى المضمّن عند تعذر الاتصال. راجع `docs/HOSTING-CACHE-HEADERS.md` لإعداد رؤوس التخزين المؤقت على خادم الاستضافة الذي يخدم مجلد `out/`.

## الأوامر

| الأمر                     | الاستخدام                                                    |
| ------------------------- | ------------------------------------------------------------ |
| `npm run dev`             | تشغيل بيئة التطوير                                           |
| `npm run check`           | التحقق من تطابق المحتوى ومسارات الصور ثم تشغيل فحص السكربتات |
| `npm run lint`            | فحص قواعد سكربتات المشروع                                    |
| `npm run build`           | إنشاء التصدير الثابت وفحص الصفحات أثناء التوليد              |
| `npm run format`          | تنسيق JavaScript وJSX وملفات السكربت باستخدام Prettier       |
| `npm run optimize:images` | إنشاء نسخ صور محسنة ومتجاوبة                                 |

## بنية المجلدات

```text
app/                         مسارات Next.js وصفحات الخادم
app/admin/_components/       واجهة إدارة المحتوى
app/admin/_lib/              مخطط المحتوى ومساعدات الإدارة
src/features/site/components/ واجهة الموقع المشتركة وصفحات الأقسام والتفاصيل
src/features/site/components/home/ مكونات الصفحة الرئيسية حسب القسم
src/features/site/data/       بيانات البناء، تجهيز الصفحات، SEO، وتطبيع المحتوى
src/lib/supabase/             عميل Supabase للمتصفح
public/data/                 بيانات العربية والإنجليزية ومعرض الصور
public/media/                الوسائط التي يستخدمها الموقع المنشور
assets/source-media/         أصول الصور الأصلية المحفوظة خارج حزمة الموقع
assets/models/               نماذج أدوات معالجة الصور المحلية
scripts/                     فحوصات المحتوى وأدوات الصور
supabase/                    مخطط قاعدة المحتوى وتعليمات إعدادها
archive/legacy/              أرشيف الواجهة السابقة
docs/                        وثائق المعمارية والنشر
tmp/                         ملفات عمل محلية؛ مستبعدة من Git
```

راجع [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) للعلاقات بين هذه الطبقات وتدفق المحتوى.

## المحتوى ولوحة الإدارة

تُقرأ بيانات البناء من `public/data/ar.json` و`public/data/en.json` و`public/data/field-gallery.json`. حافظ على تطابق معرّفات العناصر العربية والإنجليزية عند تعديل المحتوى مباشرة.

توجد لوحة الإدارة في `/admin/`. تستخدم Supabase Auth وجدول `site_content` ومخزن الصور `site-media`. المتغيرات المطلوبة في بيئة النشر أو `.env.local`:

| المتغير                         | الاستخدام                           |
| ------------------------------- | ----------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | عنوان مشروع Supabase                |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | المفتاح العام للمشروع               |
| `NEXT_PUBLIC_CMS_ADMIN_EMAIL`   | بريد حساب إدارة المحتوى             |
| `NEXT_PUBLIC_SITE_URL`          | عنوان الموقع للنشر وروابط الاستعادة |

إعداد قاعدة البيانات وسياسات الوصول موضحة في `supabase/SETUP.md` و`supabase/schema.sql`. لا تضف مفتاح `service_role` إلى متغيرات `NEXT_PUBLIC_`.

عند تعذّر اتصال الموقع بـ Supabase، يعرض الموقع بيانات JSON المحلية. تغييرات لوحة الإدارة تظهر فور تحميل المحتوى المنشور، بينما تغييرات ملفات JSON تدخل في التصدير الثابت التالي.
