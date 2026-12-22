# موقع CAADE Gaza

[![Architecture diagram of ahmed18lubbad/caade](https://gitdiagram.com/ahmed18lubbad/caade/diagram.png)](https://gitdiagram.com/ahmed18lubbad/caade?utm_source=readme&utm_medium=picture)

موقع الجمعية التعاونية للتنمية الزراعية والبيئة – غزة. يستخدم المشروع Next.js 16 وReact 19، ويُصدّر صفحات ثابتة للنشر على Vercel أو أي استضافة ملفات ثابتة.

## التشغيل

يتطلب Node.js 20.9 أو أحدث وnpm.

```bash
npm install
npm run dev
```

افتح `http://localhost:3000/` أو `/ar/` أو `/en/`. لبناء نسخة النشر الثابتة شغّل:

```bash
npm run build
```

يكتب Next.js الملفات المنشورة في `out/`. لا يستخدم هذا المشروع `npm start` لتشغيل الإنتاج.

## الأوامر

| الأمر | الاستخدام |
| --- | --- |
| `npm run dev` | تشغيل بيئة التطوير |
| `npm run check` | التحقق من تطابق المحتوى ومسارات الصور ثم تشغيل فحص السكربتات |
| `npm run lint` | فحص قواعد سكربتات المشروع |
| `npm run build` | إنشاء التصدير الثابت وفحص الصفحات أثناء التوليد |
| `npm run format` | تنسيق JavaScript وJSX وملفات السكربت باستخدام Prettier |
| `npm run optimize:images` | إنشاء نسخ صور محسنة ومتجاوبة |

## بنية المجلدات

```text
app/                         مسارات Next.js، صفحات الخادم، ولوحة الإدارة
src/components/site/         واجهة الموقع مقسمة حسب المسؤولية
src/lib/                     قراءة البيانات، إعداد الصفحة، SEO، ومعالجة الروابط والصور
public/data/                 بيانات العربية والإنجليزية ومعرض الصور بصيغة JSON
public/media/                الصور والخطوط والملفات الثابتة
scripts/                     فحوصات المحتوى وأدوات الصور
supabase/                    مخطط قاعدة المحتوى وتعليمات إعدادها
legacy/                      أرشيف الواجهة السابقة، غير مستخدم في المسارات الحالية
```

راجع [ARCHITECTURE.md](./ARCHITECTURE.md) للعلاقات بين هذه الطبقات وتدفق المحتوى.

## المحتوى ولوحة الإدارة

تُقرأ بيانات البناء من `public/data/ar.json` و`public/data/en.json` و`public/data/field-gallery.json`. حافظ على تطابق معرّفات العناصر العربية والإنجليزية عند تعديل المحتوى مباشرة.

توجد لوحة الإدارة في `/admin/`. تستخدم Supabase Auth وجدول `site_content` ومخزن الصور `site-media`. المتغيرات المطلوبة في بيئة النشر أو `.env.local`:

| المتغير | الاستخدام |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | عنوان مشروع Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | المفتاح العام للمشروع |
| `NEXT_PUBLIC_CMS_ADMIN_EMAIL` | بريد حساب إدارة المحتوى |
| `NEXT_PUBLIC_SITE_URL` | عنوان الموقع للنشر وروابط الاستعادة |

إعداد قاعدة البيانات وسياسات الوصول موضحة في `supabase/SETUP.md` و`supabase/schema.sql`. لا تضف مفتاح `service_role` إلى متغيرات `NEXT_PUBLIC_`.

عند تعذّر اتصال الموقع بـ Supabase، يعرض الموقع بيانات JSON المحلية. تغييرات لوحة الإدارة تظهر فور تحميل المحتوى المنشور، بينما تغييرات ملفات JSON تدخل في التصدير الثابت التالي.
