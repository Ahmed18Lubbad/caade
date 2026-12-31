export type FieldType = 'text' | 'textarea' | 'image' | 'sdgs' | 'date' | 'tel' | 'email' | 'url' | 'program';

export interface Field {
  key: string;
  label: string;
  enLabel?: string;
  type?: FieldType;
  localized?: boolean;
  shared?: boolean;
  specialEnKey?: string;
}

export interface Section {
  key: string;
  label: string;
  kind?: string;
  gallery?: boolean;
  fields: Field[];
}

export const BUCKET = 'site-media';
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const SESSION_KEY = 'caade-admin-session';

export const sections: Section[] = [
  {
    key: 'profile',
    label: 'بيانات الجمعية',
    kind: 'profile',
    fields: [
      { key: 'name', label: 'اسم الجمعية', enLabel: 'Association name', localized: true },
      { key: 'logo', label: 'شعار الجمعية', type: 'image', shared: true },
      {
        key: 'about',
        label: 'نبذة عن الجمعية',
        enLabel: 'About the Association',
        type: 'textarea',
        localized: true,
      },
      {
        key: 'origin',
        label: 'تاريخ التأسيس',
        enLabel: 'History',
        type: 'textarea',
        localized: true,
      },
      { key: 'vision', label: 'الرؤية', enLabel: 'Vision', type: 'textarea', localized: true },
      { key: 'mission', label: 'الرسالة', enLabel: 'Mission', type: 'textarea', localized: true },
      { key: 'values', label: 'القيم', enLabel: 'Values', type: 'textarea', localized: true },
      {
        key: 'heroIntro',
        label: 'مقدمة الصفحة الرئيسية',
        enLabel: 'Homepage introduction',
        type: 'textarea',
        localized: true,
      },
      { key: 'statYears', label: 'سنوات العمل', type: 'text', shared: true },
      { key: 'statProjects', label: 'عدد المشاريع والمبادرات', type: 'text', shared: true },
      { key: 'statBeneficiaries', label: 'عدد المستفيدين', type: 'text', shared: true },
      { key: 'phone', label: 'رقم الهاتف', type: 'tel', shared: true },
      { key: 'email', label: 'البريد الإلكتروني', type: 'email', shared: true },
      { key: 'address', label: 'العنوان', enLabel: 'Address', localized: true },
      { key: 'mapUrl', label: 'رابط الموقع على الخريطة', type: 'url', shared: true },
      { key: 'officeHours', label: 'ساعات العمل', enLabel: 'Office hours', localized: true },
      { key: 'facebook', label: 'رابط فيسبوك', type: 'url', shared: true },
      { key: 'instagram', label: 'رابط إنستغرام', type: 'url', shared: true },
      { key: 'whatsapp', label: 'رابط واتساب', type: 'url', shared: true },
    ],
  },
  {
    key: 'programs',
    label: 'البرامج',
    fields: [
      { key: 'title', label: 'اسم البرنامج', enLabel: 'Program name', localized: true },
      {
        key: 'description',
        label: 'نبذة البرنامج',
        enLabel: 'Program summary',
        type: 'textarea',
        localized: true,
      },
      { key: 'icon', label: 'رمز مختصر', type: 'text', shared: true },
      { key: 'sdgs', label: 'أهداف التنمية المستدامة', type: 'sdgs', shared: true },
    ],
  },
  {
    key: 'news',
    label: 'الأخبار',
    fields: [
      { key: 'title', label: 'عنوان الخبر', enLabel: 'News title', localized: true },
      {
        key: 'excerpt',
        label: 'ملخص الخبر',
        enLabel: 'News summary',
        type: 'textarea',
        localized: true,
      },
      {
        key: 'description',
        label: 'نص الخبر الكامل',
        enLabel: 'Full news story',
        type: 'textarea',
        localized: true,
      },
      { key: 'category', label: 'التصنيف', enLabel: 'Category', localized: true },
      { key: 'date', label: 'التاريخ', type: 'date', shared: true },
      { key: 'image', label: 'الصورة', type: 'image', shared: true },
    ],
  },
  {
    key: 'projects',
    label: 'المشاريع',
    fields: [
      {
        key: 'title',
        label: 'عنوان المشروع أو النشاط',
        enLabel: 'Project or activity title',
        localized: true,
      },
      { key: 'category', label: 'التصنيف', enLabel: 'Category', localized: true },
      { key: 'description', label: 'نبذة', enLabel: 'Summary', type: 'textarea', localized: true },
      { key: 'programId', label: 'البرنامج المرتبط', type: 'program', shared: true },
      { key: 'date', label: 'التاريخ', type: 'date', shared: true },
      { key: 'image', label: 'الصورة الرئيسية', type: 'image', shared: true },
      {
        key: 'gallery',
        label: 'روابط الصور الإضافية، رابط في كل سطر',
        type: 'textarea',
        shared: true,
      },
      { key: 'url', label: 'رابط التفاصيل', enLabel: 'Details link', type: 'url', shared: true },
      { key: 'sdgs', label: 'أهداف التنمية المستدامة', type: 'sdgs', shared: true },
    ],
  },
  {
    key: 'stories',
    label: 'قصص الأثر',
    fields: [
      { key: 'title', label: 'عنوان القصة', enLabel: 'Story title', localized: true },
      {
        key: 'quote',
        label: 'نص القصة أو الشهادة',
        enLabel: 'Story or testimonial',
        type: 'textarea',
        localized: true,
      },
      { key: 'attribution', label: 'اسم صاحب القصة', enLabel: 'Author', localized: true },
      { key: 'image', label: 'صورة الغلاف', type: 'image', shared: true },
      { key: 'date', label: 'التاريخ', type: 'date', shared: true },
    ],
  },
  {
    key: 'gallery',
    label: 'معرض الصور',
    gallery: true,
    fields: [
      { key: 'title', label: 'وصف الصورة بالعربية', localized: true, specialEnKey: 'titleEn' },
      { key: 'image', label: 'الصورة', type: 'image', shared: true },
      { key: 'year', label: 'السنة', type: 'text', shared: true },
    ],
  },
  {
    key: 'partners',
    label: 'الشركاء',
    fields: [
      { key: 'name', label: 'اسم الشريك', enLabel: 'Partner name', localized: true },
      { key: 'role', label: 'الدور', enLabel: 'Role', localized: true },
      { key: 'logo', label: 'الشعار', type: 'image', shared: true },
      { key: 'url', label: 'رابط الموقع', type: 'url', shared: true },
    ],
  },
  {
    key: 'heroImages',
    label: 'شرائح الواجهة',
    fields: [
      { key: 'title', label: 'وصف الصورة', enLabel: 'Image description', localized: true },
      { key: 'headline', label: 'العنوان الرئيسي', enLabel: 'Headline', localized: true },
      {
        key: 'description',
        label: 'النص التعريفي',
        enLabel: 'Description',
        type: 'textarea',
        localized: true,
      },
      { key: 'image', label: 'الصورة', type: 'image', shared: true },
    ],
  },
  {
    key: 'board',
    label: 'مجلس الإدارة',
    fields: [
      { key: 'name', label: 'الاسم', enLabel: 'Name', localized: true },
      { key: 'role', label: 'المسمى', enLabel: 'Role', localized: true },
      { key: 'image', label: 'الصورة', type: 'image', shared: true },
    ],
  },
  {
    key: 'oversightCommittee',
    label: 'لجنة الرقابة',
    fields: [
      { key: 'name', label: 'الاسم', enLabel: 'Name', localized: true },
      { key: 'role', label: 'المسمى', enLabel: 'Role', localized: true },
    ],
  },
  {
    key: 'institutionFacts',
    label: 'حقائق الجمعية',
    fields: [
      { key: 'label', label: 'العنوان', enLabel: 'Label', localized: true },
      { key: 'value', label: 'القيمة', enLabel: 'Value', localized: true },
    ],
  },
];
