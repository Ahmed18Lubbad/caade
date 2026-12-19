'use client';

import { useEffect, useMemo, useState } from 'react';
import { normalizeImagePaths } from '../../src/lib/site-content';
import styles from './admin.module.css';

const BUCKET = 'site-media';
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const SESSION_KEY = 'caade-admin-session';

const sections = [
  {
    key: 'profile', label: 'بيانات الجمعية', kind: 'profile',
    fields: [
      { key: 'name', label: 'اسم الجمعية', enLabel: 'Association name', localized: true },
      { key: 'logo', label: 'شعار الجمعية', type: 'image', shared: true },
      { key: 'about', label: 'نبذة عن الجمعية', enLabel: 'About the Association', type: 'textarea', localized: true },
      { key: 'origin', label: 'تاريخ التأسيس', enLabel: 'History', type: 'textarea', localized: true },
      { key: 'vision', label: 'الرؤية', enLabel: 'Vision', type: 'textarea', localized: true },
      { key: 'mission', label: 'الرسالة', enLabel: 'Mission', type: 'textarea', localized: true },
      { key: 'values', label: 'القيم', enLabel: 'Values', type: 'textarea', localized: true },
      { key: 'heroIntro', label: 'مقدمة الصفحة الرئيسية', enLabel: 'Homepage introduction', type: 'textarea', localized: true },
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
  { key: 'programs', label: 'البرامج', fields: [
    { key: 'title', label: 'اسم البرنامج', enLabel: 'Program name', localized: true },
    { key: 'description', label: 'نبذة البرنامج', enLabel: 'Program summary', type: 'textarea', localized: true },
    { key: 'icon', label: 'رمز مختصر', type: 'text', shared: true },
    { key: 'sdgs', label: 'أهداف التنمية المستدامة', type: 'sdgs', shared: true },
  ] },
  { key: 'news', label: 'الأخبار', fields: [
    { key: 'title', label: 'عنوان الخبر', enLabel: 'News title', localized: true },
    { key: 'excerpt', label: 'ملخص الخبر', enLabel: 'News summary', type: 'textarea', localized: true },
    { key: 'description', label: 'نص الخبر الكامل', enLabel: 'Full news story', type: 'textarea', localized: true },
    { key: 'category', label: 'التصنيف', enLabel: 'Category', localized: true },
    { key: 'date', label: 'التاريخ', type: 'date', shared: true },
    { key: 'image', label: 'الصورة', type: 'image', shared: true },
  ] },
  { key: 'projects', label: 'المشاريع', fields: [
    { key: 'title', label: 'عنوان المشروع أو النشاط', enLabel: 'Project or activity title', localized: true },
    { key: 'category', label: 'التصنيف', enLabel: 'Category', localized: true },
    { key: 'description', label: 'نبذة', enLabel: 'Summary', type: 'textarea', localized: true },
    { key: 'date', label: 'التاريخ', type: 'date', shared: true },
    { key: 'image', label: 'الصورة الرئيسية', type: 'image', shared: true },
    { key: 'gallery', label: 'روابط الصور الإضافية، رابط في كل سطر', type: 'textarea', shared: true },
    { key: 'url', label: 'رابط التفاصيل', enLabel: 'Details link', type: 'url', shared: true },
    { key: 'sdgs', label: 'أهداف التنمية المستدامة', type: 'sdgs', shared: true },
  ] },
  { key: 'stories', label: 'قصص الأثر', fields: [
    { key: 'title', label: 'عنوان القصة', enLabel: 'Story title', localized: true },
    { key: 'quote', label: 'نص القصة أو الشهادة', enLabel: 'Story or testimonial', type: 'textarea', localized: true },
    { key: 'attribution', label: 'اسم صاحب القصة', enLabel: 'Author', localized: true },
    { key: 'image', label: 'صورة الغلاف', type: 'image', shared: true },
    { key: 'date', label: 'التاريخ', type: 'date', shared: true },
  ] },
  { key: 'gallery', label: 'معرض الصور', gallery: true, fields: [
    { key: 'title', label: 'وصف الصورة بالعربية', localized: true, specialEnKey: 'titleEn' },
    { key: 'image', label: 'الصورة', type: 'image', shared: true },
    { key: 'year', label: 'السنة', type: 'text', shared: true },
  ] },
  { key: 'partners', label: 'الشركاء', fields: [
    { key: 'name', label: 'اسم الشريك', enLabel: 'Partner name', localized: true },
    { key: 'role', label: 'الدور', enLabel: 'Role', localized: true },
    { key: 'logo', label: 'الشعار', type: 'image', shared: true },
    { key: 'url', label: 'رابط الموقع', type: 'url', shared: true },
  ] },
  { key: 'heroImages', label: 'شرائح الواجهة', fields: [
    { key: 'title', label: 'وصف الصورة', enLabel: 'Image description', localized: true },
    { key: 'headline', label: 'العنوان الرئيسي', enLabel: 'Headline', localized: true },
    { key: 'description', label: 'النص التعريفي', enLabel: 'Description', type: 'textarea', localized: true },
    { key: 'image', label: 'الصورة', type: 'image', shared: true },
  ] },
  { key: 'board', label: 'مجلس الإدارة', fields: [
    { key: 'name', label: 'الاسم', enLabel: 'Name', localized: true },
    { key: 'role', label: 'المسمى', enLabel: 'Role', localized: true },
    { key: 'image', label: 'الصورة', type: 'image', shared: true },
  ] },
  { key: 'oversightCommittee', label: 'لجنة الرقابة', fields: [
    { key: 'name', label: 'الاسم', enLabel: 'Name', localized: true },
    { key: 'role', label: 'المسمى', enLabel: 'Role', localized: true },
  ] },
  { key: 'institutionFacts', label: 'حقائق الجمعية', fields: [
    { key: 'label', label: 'العنوان', enLabel: 'Label', localized: true },
    { key: 'value', label: 'القيمة', enLabel: 'Value', localized: true },
  ] },
];

function normalizeBaseUrl(url) {
  return String(url || '').trim().replace(/\/+$/, '');
}

function currentRows(payload, section) {
  if (section.gallery) return Array.isArray(payload.fieldGallery) ? payload.fieldGallery : [];
  return Array.isArray(payload.ar?.[section.key]) ? payload.ar[section.key] : [];
}

function itemLabel(item, section) {
  const field = section.fields.find(candidate => candidate.localized);
  return String(item?.[field?.key] || item?.title || item?.name || item?.label || item?.id || 'عنصر جديد');
}

function createId() {
  return globalThis.crypto?.randomUUID?.() || `item-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function formatSdgGoals(goals) {
  return Array.isArray(goals)
    ? goals.map(goal => [goal.code, goal.name, goal.nameEn].filter(Boolean).join(' | ')).join('\n')
    : '';
}

function parseSdgGoals(value) {
  return String(value || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line => {
    const [code = '', name = '', nameEn = ''] = line.split('|').map(part => part.trim());
    return { code, name, nameEn: nameEn || name };
  });
}

function getTablePayload(row) {
  if (!Array.isArray(row) || !row[0]?.payload) return null;
  const payload = row[0].payload;
  return payload && typeof payload === 'object' && payload.ar && payload.en && Array.isArray(payload.fieldGallery) ? payload : null;
}

export default function AdminPanel({ initialPayload, initialConfig }) {
  const [config, setConfig] = useState(initialConfig || null);
  const [payload, setPayload] = useState(initialPayload || null);
  const [activeSection, setActiveSection] = useState('news');
  const [editingId, setEditingId] = useState(null);
  const [profileRevision, setProfileRevision] = useState(0);
  const [token, setToken] = useState(null);
  const [pin, setPin] = useState('');
  const [showRecoveryRequest, setShowRecoveryRequest] = useState(false);
  const [recoverySent, setRecoverySent] = useState(false);
  const [recoveryAccessToken, setRecoveryAccessToken] = useState('');
  const [newPin, setNewPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [loginError, setLoginError] = useState('');

  useEffect(() => {
    const authParams = new URLSearchParams(window.location.hash.slice(1));
    const authError = authParams.get('error_code');
    const accessToken = authParams.get('access_token');
    if (authError) {
      setShowRecoveryRequest(true);
      setNotice({
        type: 'error',
        text: authError === 'otp_expired'
          ? 'انتهت صلاحية رابط البريد. اطلب رابط استعادة جديداً من هنا.'
          : authParams.get('error_description') || 'تعذر التحقق من رابط البريد. اطلب رابطاً جديداً.',
      });
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    } else if (authParams.get('type') === 'recovery' && accessToken) {
      setRecoveryAccessToken(accessToken);
      setNotice({ type: 'success', text: 'تم التحقق من الرابط. أدخل رمز PIN جديداً لا يقل عن 8 خانات.' });
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    }

    const cmsConfig = initialConfig || {};
    const fallback = initialPayload || null;
    setConfig(cmsConfig);
    setPayload(fallback);

    const savedSession = sessionStorage.getItem(SESSION_KEY);
    if (savedSession) {
      try {
        const session = JSON.parse(savedSession);
        if (session.access_token && session.expires_at > Date.now() / 1000 + 45) setToken(session.access_token);
      } catch { sessionStorage.removeItem(SESSION_KEY); }
    }

    if (!cmsConfig.supabaseUrl || !cmsConfig.supabaseAnonKey) {
      setLoading(false);
      return;
    }

    fetch(`${normalizeBaseUrl(cmsConfig.supabaseUrl)}/rest/v1/site_content?id=eq.1&select=payload`, {
      headers: { apikey: cmsConfig.supabaseAnonKey, Authorization: `Bearer ${cmsConfig.supabaseAnonKey}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    }).then(async response => {
      if (!response.ok) throw new Error('تعذر الاتصال بمخزن المحتوى. تأكد من إعداد جدول Supabase.');
      const remote = getTablePayload(await response.json());
      if (remote) setPayload(normalizeImagePaths(remote));
    }).catch(error => {
      setNotice({ type: 'error', text: error.message || 'تعذر قراءة المحتوى المحفوظ.' });
    }).finally(() => setLoading(false));
  }, [initialConfig, initialPayload]);

  const active = useMemo(() => sections.find(section => section.key === activeSection) || sections[1], [activeSection]);
  const records = useMemo(() => payload ? currentRows(payload, active) : [], [payload, active]);
  const arabicRecord = active.kind === 'profile' ? payload?.ar?.profile || {} : active.gallery ? null : (payload?.ar?.[active.key] || []).find(item => item.id === editingId) || {};
  const englishRecord = active.kind === 'profile' ? payload?.en?.profile || {} : active.gallery ? null : (payload?.en?.[active.key] || []).find(item => item.id === editingId) || {};
  const galleryRecord = active.gallery ? records.find(item => item.id === editingId) || {} : {};
  const editing = editingId !== null;

  function clearNotice() { setNotice(null); }

  async function refreshSession(refreshToken) {
    const response = await fetch(`${normalizeBaseUrl(config.supabaseUrl)}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: { apikey: config.supabaseAnonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    if (!response.ok) throw new Error('انتهت جلسة الدخول. سجّل الدخول مرة أخرى.');
    const data = await response.json();
    const session = { access_token: data.access_token, refresh_token: data.refresh_token, expires_at: data.expires_at || Date.now() / 1000 + data.expires_in };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    setToken(session.access_token);
    return session.access_token;
  }

  async function validAccessToken() {
    const savedSession = sessionStorage.getItem(SESSION_KEY);
    if (!savedSession) throw new Error('سجّل الدخول لحفظ التعديلات.');
    const session = JSON.parse(savedSession);
    if (session.expires_at > Date.now() / 1000 + 45) return session.access_token;
    return refreshSession(session.refresh_token);
  }

  async function signInWithPassword(password) {
    const response = await fetch(`${normalizeBaseUrl(config.supabaseUrl)}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: config.supabaseAnonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: config.adminEmail, password }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error('رمز الدخول غير صحيح أو حساب الإدارة غير مفعّل.');
    const session = { access_token: result.access_token, refresh_token: result.refresh_token, expires_at: result.expires_at || Date.now() / 1000 + result.expires_in };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    setToken(session.access_token);
    setPin('');
  }

  async function login(event) {
    event.preventDefault();
    clearNotice();
    setLoginError('');
    if (!config?.adminEmail) {
      setLoginError('إعداد البريد المخصص لحساب الإدارة غير مكتمل في متغيرات Vercel.');
      return;
    }
    setBusy(true);
    try {
      await signInWithPassword(pin);
    } catch (error) {
      setLoginError(error.message || 'تعذر تسجيل الدخول.');
    } finally {
      setBusy(false);
    }
  }

  async function requestPasswordReset(event) {
    event.preventDefault();
    clearNotice();
    setLoginError('');
    setBusy(true);
    try {
      const configuredSiteUrl = normalizeBaseUrl(config.siteUrl);
      const callbackBase = configuredSiteUrl || window.location.origin;
      const redirectTo = `${callbackBase}/admin/`;
      const response = await fetch(`${normalizeBaseUrl(config.supabaseUrl)}/auth/v1/recover?redirect_to=${encodeURIComponent(redirectTo)}`, {
        method: 'POST',
        headers: { apikey: config.supabaseAnonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: config.adminEmail }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.msg || result.message || 'تعذر إرسال رابط الاستعادة. تحقق من إعداد رابط إعادة التوجيه في Supabase.');
      setRecoverySent(true);
      setNotice({ type: 'success', text: `أرسلنا رابط استعادة إلى ${config.adminEmail}. افتحه خلال ساعة، ثم عيّن PIN جديداً.` });
    } catch (error) {
      setLoginError(error.message || 'تعذر إرسال رابط الاستعادة.');
    } finally {
      setBusy(false);
    }
  }

  async function updateRecoveryPassword(event) {
    event.preventDefault();
    clearNotice();
    setLoginError('');
    if (newPin.length < 8) {
      setLoginError('اجعل رمز PIN الجديد 8 خانات على الأقل.');
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(`${normalizeBaseUrl(config.supabaseUrl)}/auth/v1/user`, {
        method: 'PUT',
        headers: {
          apikey: config.supabaseAnonKey,
          Authorization: `Bearer ${recoveryAccessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password: newPin }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.msg || result.message || 'انتهت صلاحية رابط الاستعادة. اطلب رابطاً جديداً.');

      const passwordToUse = newPin;
      setRecoveryAccessToken('');
      setNewPin('');
      setShowRecoveryRequest(false);
      setRecoverySent(false);
      try {
        await signInWithPassword(passwordToUse);
        setNotice({ type: 'success', text: 'تم تغيير PIN والدخول بنجاح.' });
      } catch {
        setPin(passwordToUse);
        setNotice({ type: 'success', text: 'تم تغيير PIN. اضغط دخول بالرمز الجديد.' });
      }
    } catch (error) {
      setLoginError(error.message || 'تعذر تحديث رمز PIN.');
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    sessionStorage.removeItem(SESSION_KEY);
    setToken(null);
    setEditingId(null);
    setNotice(null);
  }

  function beginNew() {
    setEditingId('');
    clearNotice();
  }

  async function uploadImage(file, accessToken) {
    if (file.size > MAX_IMAGE_BYTES) throw new Error('حجم الصورة يتجاوز 8 ميغابايت.');
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'].includes(file.type)) throw new Error('استخدم صورة بصيغة JPG أو PNG أو WEBP أو SVG.');
    const extension = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'img';
    const objectPath = `${new Date().getUTCFullYear()}/${createId()}.${extension}`;
    const response = await fetch(`${normalizeBaseUrl(config.supabaseUrl)}/storage/v1/object/${BUCKET}/${objectPath}`, {
      method: 'POST',
      headers: {
        apikey: config.supabaseAnonKey,
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': file.type,
        'x-upsert': 'false',
        'cache-control': '3600',
      },
      body: file,
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || 'تعذر رفع الصورة. تأكد من تشغيل مخزن الصور.');
    }
    return `${normalizeBaseUrl(config.supabaseUrl)}/storage/v1/object/public/${BUCKET}/${objectPath}`;
  }

  async function savePayload(nextPayload) {
    const accessToken = await validAccessToken();
    const normalizedPayload = normalizeImagePaths(nextPayload);
    const response = await fetch(`${normalizeBaseUrl(config.supabaseUrl)}/rest/v1/site_content?on_conflict=id`, {
      method: 'POST',
      headers: {
        apikey: config.supabaseAnonKey,
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({ id: 1, payload: normalizedPayload }),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || 'تعذر حفظ المحتوى. راجع سياسات صلاحيات Supabase.');
    }
    setPayload(normalizedPayload);
    setNotice({ type: 'success', text: 'تم حفظ التغييرات، وستظهر للزوار عند فتح الموقع أو تحديث الصفحة.' });
  }

  async function saveEditor(event) {
    event.preventDefault();
    clearNotice();
    setBusy(true);
    try {
      const formData = new FormData(event.currentTarget);
      let nextPayload = structuredClone(payload);

      if (active.kind === 'profile') {
        const nextArabic = { ...(nextPayload.ar.profile || {}) };
        const nextEnglish = { ...(nextPayload.en.profile || {}) };
        for (const field of active.fields) {
          if (field.localized) {
            nextArabic[field.key] = String(formData.get(`ar.${field.key}`) || '').trim();
            nextEnglish[field.key] = String(formData.get(`en.${field.key}`) || '').trim();
          } else {
            let value = String(formData.get(`shared.${field.key}`) || '').trim();
            const file = formData.get(`file.${field.key}`);
            if (file instanceof File && file.size) value = await uploadImage(file, await validAccessToken());
            nextArabic[field.key] = value;
            nextEnglish[field.key] = value;
          }
        }
        if (!nextArabic.name) throw new Error('اكتب اسم الجمعية بالعربية قبل الحفظ.');
        nextPayload.ar.name = nextArabic.name;
        nextPayload.en.name = nextEnglish.name;
        nextPayload.ar.profile = nextArabic;
        nextPayload.en.profile = nextEnglish;
      } else {
        const id = editingId || createId();
        const arabicFields = {};
        const englishFields = {};
        const sharedFields = {};
        for (const field of active.fields) {
          if (field.localized) {
            arabicFields[field.key] = String(formData.get(`ar.${field.key}`) || '').trim();
            const englishKey = field.specialEnKey || field.key;
            englishFields[englishKey] = String(formData.get(`en.${field.key}`) || '').trim();
          } else if (field.type === 'sdgs') {
            sharedFields[field.key] = parseSdgGoals(formData.get(`shared.${field.key}`));
          } else {
            let value = String(formData.get(`shared.${field.key}`) || '').trim();
            const file = formData.get(`file.${field.key}`);
            if (file instanceof File && file.size) value = await uploadImage(file, await validAccessToken());
            sharedFields[field.key] = value;
          }
        }

        if (!arabicFields.title && !arabicFields.name && !arabicFields.label) {
          throw new Error('اكتب العنوان أو الاسم بالعربية قبل الحفظ.');
        }
        if (active.gallery) {
          const old = nextPayload.fieldGallery || [];
          const saved = { ...(old.find(item => item.id === id) || {}), ...arabicFields, ...sharedFields, id };
          if (active.fields.some(field => field.specialEnKey)) {
            const englishTitleKey = fieldForEnglishTitle(active);
            saved[englishTitleKey] = englishFields[englishTitleKey] || '';
          }
          nextPayload.fieldGallery = editingId ? old.map(item => item.id === id ? saved : item) : [...old, saved];
        } else {
          for (const language of ['ar', 'en']) {
            const fieldValues = language === 'ar' ? arabicFields : englishFields;
            const old = nextPayload[language][active.key] || [];
            const previous = old.find(item => item.id === id) || {};
            const languageSharedFields = { ...sharedFields };
            if (Array.isArray(languageSharedFields.sdgs)) {
              languageSharedFields.sdgs = languageSharedFields.sdgs.map(goal => ({
                ...goal,
                name: language === 'en' ? goal.nameEn || goal.name : goal.name,
              }));
            }
            const saved = { ...previous, ...fieldValues, ...languageSharedFields, id };
            if (active.key === 'partners') saved.nameEn = englishFields.name || '';
            nextPayload[language][active.key] = editingId
              ? old.map(item => item.id === id ? saved : item)
              : [...old, saved];
          }
        }
      }

      await savePayload(nextPayload);
      if (active.kind === 'profile') setProfileRevision(revision => revision + 1);
      setEditingId(null);
    } catch (error) {
      setNotice({ type: 'error', text: error.message || 'تعذر حفظ التغييرات.' });
    } finally {
      setBusy(false);
    }
  }

  async function deleteItem(id) {
    if (!window.confirm('هل تريد حذف هذا المحتوى؟')) return;
    clearNotice();
    setBusy(true);
    try {
      const nextPayload = structuredClone(payload);
      if (active.gallery) nextPayload.fieldGallery = nextPayload.fieldGallery.filter(item => item.id !== id);
      else {
        nextPayload.ar[active.key] = (nextPayload.ar[active.key] || []).filter(item => item.id !== id);
        nextPayload.en[active.key] = (nextPayload.en[active.key] || []).filter(item => item.id !== id);
      }
      await savePayload(nextPayload);
    } catch (error) {
      setNotice({ type: 'error', text: error.message || 'تعذر حذف المحتوى.' });
    } finally {
      setBusy(false);
    }
  }

  function renderField(field) {
    const renderInput = (name, label, value, type = 'text') => (
      <label className={field.type === 'textarea' || field.type === 'sdgs' ? 'wide-field' : ''} key={name}>
        {label}
        {field.type === 'textarea' || field.type === 'sdgs'
          ? <textarea name={name} defaultValue={field.type === 'sdgs' ? formatSdgGoals(value) : value || ''} rows={field.type === 'sdgs' ? 6 : 4} placeholder={field.type === 'sdgs' ? 'SDG 1 | الاسم بالعربية | English name' : undefined} />
          : field.type === 'image'
            ? <ImageField name={name} fileName={`file.${field.key}`} label={label} value={value} />
            : <input name={name} type={type} defaultValue={value || ''} />}
      </label>
    );

    if (field.localized) {
      const arabicValue = active.kind === 'profile' ? arabicRecord[field.key] : (active.gallery ? galleryRecord[field.key] : arabicRecord[field.key]);
      const englishKey = field.specialEnKey || field.key;
      const englishValue = active.kind === 'profile' ? englishRecord[field.key] : (active.gallery ? galleryRecord[englishKey] : englishRecord[englishKey]);
      return <div className={`admin-fields ${styles.fullWidth}`} key={`group-${field.key}`}>
        {renderInput(`ar.${field.key}`, field.label, arabicValue, field.type || 'text')}
        {renderInput(`en.${field.key}`, field.enLabel || `${field.label} (بالإنجليزية)`, englishValue, field.type || 'text')}
      </div>;
    }

    const value = active.kind === 'profile'
      ? arabicRecord[field.key]
      : active.gallery ? galleryRecord[field.key] : arabicRecord[field.key] ?? englishRecord[field.key];
    return renderInput(`shared.${field.key}`, field.label, value, field.type === 'date' ? 'date' : field.type || 'text');
  }

  const isConfigured = Boolean(config?.supabaseUrl && config?.supabaseAnonKey && config?.adminEmail);
  const shouldShowForm = active.kind === 'profile' || editing;

  return <main className={styles.page} dir="rtl" lang="ar">
    <section className={styles.shell}>
      <header className={styles.topline}>
        <a href="/ar/" className={styles.brand}>
          <img src="/media/site/caade-logo.png" alt="" />
          <span>إدارة محتوى الموقع<small>الجمعية التعاونية للتنمية الزراعية والبيئة</small></span>
        </a>
        {token
          ? <div className={styles.toolbarActions}><button className={styles.logout} type="button" onClick={logout}>تسجيل الخروج</button></div>
          : <a href="/ar/" className={styles.homeLink}>العودة إلى الموقع</a>}
      </header>

      <div className={styles.content}>
        {notice && <p role="status" className={`${styles.notice} ${notice.type === 'error' ? styles.noticeError : styles.noticeSuccess}`}>{notice.text}</p>}

        {!isConfigured && !loading && <div className={styles.notice}>
          <strong>يلزم إعداد مخزن المحتوى مرة واحدة.</strong>
          <ol className={styles.setupList}>
            <li>أنشئ مشروع Supabase وشغّل ملف <code>supabase/schema.sql</code> بعد وضع بريد حساب الإدارة مكان القيمة التوضيحية.</li>
            <li>أضف متغيرات Supabase وبريد الإدارة في إعدادات Vercel، ثم أعد النشر مرة واحدة.</li>
            <li>أنشئ مستخدم الإدارة في Supabase Auth واجعل كلمة مروره رمز PIN طويلاً لا يقل عن 8 خانات.</li>
          </ol>
          <p>بعد الإعداد، الضغط على شعار الفوتر يفتح تسجيل الدخول وإدارة المحتوى.</p>
        </div>}

        {loading && <p role="status" className={styles.sectionIntro}>جارٍ تحميل المحتوى…</p>}

        {isConfigured && !loading && !token && recoveryAccessToken && <form className="admin-login-form" onSubmit={updateRecoveryPassword}>
          <h1 className={styles.sectionHeading}>تعيين PIN جديد</h1>
          <p className="admin-login-intro">أدخل رمزاً جديداً لا يقل عن 8 خانات.</p>
          <label>رمز PIN الجديد<input type="password" value={newPin} onChange={event => setNewPin(event.target.value)} autoComplete="new-password" minLength={8} required autoFocus /></label>
          {loginError && <p className={styles.loginError} role="alert">{loginError}</p>}
          <button className="button button-gold" type="submit" disabled={busy}>{busy ? 'جارٍ تحديث الرمز…' : 'حفظ PIN الجديد'}</button>
        </form>}

        {isConfigured && !loading && !token && showRecoveryRequest && !recoveryAccessToken && <form className="admin-login-form" onSubmit={requestPasswordReset}>
          <h1 className={styles.sectionHeading}>استعادة PIN</h1>
          <p className="admin-login-intro">سنرسل رابط الاستعادة إلى بريد حساب الإدارة المسجل في إعدادات الموقع.</p>
          {loginError && <p className={styles.loginError} role="alert">{loginError}</p>}
          <button className="button button-gold" type="submit" disabled={busy}>{busy ? 'جارٍ إرسال الرابط…' : recoverySent ? 'إرسال رابط جديد' : 'إرسال رابط الاستعادة'}</button>
          <button className="button admin-cancel" type="button" onClick={() => { setShowRecoveryRequest(false); setLoginError(''); clearNotice(); }}>العودة لتسجيل الدخول</button>
        </form>}

        {isConfigured && !loading && !token && !recoveryAccessToken && !showRecoveryRequest && <form className="admin-login-form" onSubmit={login}>
          <h1 className={styles.sectionHeading}>تسجيل الدخول</h1>
          <p className="admin-login-intro">أدخل رمز PIN المخصص لإدارة الموقع.</p>
          <label>رمز الدخول<input type="password" value={pin} onChange={event => setPin(event.target.value)} autoComplete="current-password" required autoFocus /></label>
          {loginError && <p className={styles.loginError} role="alert">{loginError}</p>}
          <button className="button button-gold" type="submit" disabled={busy}>{busy ? 'جارٍ التحقق…' : 'دخول'}</button>
          <button className="button admin-cancel" type="button" onClick={() => { setShowRecoveryRequest(true); setLoginError(''); clearNotice(); }}>نسيت رمز PIN؟</button>
        </form>}

        {isConfigured && !loading && token && payload && <>
          <div className="admin-header">
            <div><p className="eyebrow">لوحة الموقع</p><h1 className={styles.sectionHeading}>إدارة المحتوى</h1></div>
            {active.kind !== 'profile' && !editing && <button className="button button-gold" type="button" onClick={beginNew}>إضافة محتوى</button>}
          </div>

          <div className="admin-toolbar">
            <nav className="admin-tabs" aria-label="أقسام إدارة المحتوى">
              {sections.map(section => <button key={section.key} className={`admin-tab${activeSection === section.key ? ' is-active' : ''}`} type="button" onClick={() => { setActiveSection(section.key); setEditingId(null); clearNotice(); }}>{section.label}</button>)}
            </nav>
          </div>

          <p className={styles.sectionIntro}>الإضافة والتعديل والحذف هنا تُحفظ في قاعدة مشتركة وتظهر للزوار دون إعادة نشر الموقع.</p>

          {shouldShowForm && <form className="admin-form" key={`${activeSection}-${active.kind === 'profile' ? profileRevision : editingId || 'profile'}`} onSubmit={saveEditor}>
            {active.kind !== 'profile' && <h2 className={styles.formHeading}>{editing ? 'تعديل المحتوى' : 'إضافة محتوى جديد'}</h2>}
            {active.fields.map(renderField)}
            <div className={`admin-form-actions ${styles.fullWidth}`}>
              <button className="button button-gold" type="submit" disabled={busy}>{busy ? 'جارٍ الحفظ…' : active.kind === 'profile' ? 'حفظ بيانات الجمعية' : 'حفظ التغييرات'}</button>
              {active.kind !== 'profile' && editing && <button className={`button admin-cancel`} type="button" onClick={() => setEditingId(null)}>إلغاء</button>}
            </div>
          </form>}

          {active.kind !== 'profile' && !editing && <div className="admin-items">
            {records.length === 0
              ? <p className="admin-empty">لا يوجد محتوى في هذا القسم بعد. استخدم زر الإضافة لإضافة أول عنصر.</p>
              : records.map((item, index) => {
                const englishItem = active.gallery ? item : (payload.en?.[active.key] || []).find(entry => entry.id === item.id);
                return <article className="admin-item" key={item.id || index}>
                  <div className="admin-item-info"><strong>{itemLabel(item, active)}</strong><small>{active.gallery ? item.titleEn || item.id : englishItem ? itemLabel(englishItem, active) : item.id}</small></div>
                  <div className="admin-item-actions">
                    <button type="button" className="item-edit" onClick={() => { setEditingId(item.id); clearNotice(); }}>تعديل</button>
                    <button type="button" className="item-delete" disabled={busy} onClick={() => deleteItem(item.id)}>حذف</button>
                  </div>
                </article>;
              })}
          </div>}

          <p className={styles.footerNote}>روابط الصور تدعم صور الموقع الحالية. يمكنك أيضاً رفع صورة إلى مخزن الموقع من هذا النموذج.</p>
        </>}
      </div>
    </section>
  </main>;
}

function fieldForEnglishTitle(section) {
  return section.fields.find(field => field.key === 'title')?.specialEnKey || 'titleEn';
}

function ImageField({ name, fileName, label, value }) {
  const [preview, setPreview] = useState(value || '');
  useEffect(() => { setPreview(value || ''); }, [value]);

  function pickFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (preview.startsWith('blob:')) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(file));
  }

  return <span className={styles.photoField}>
    <input name={name} type="text" defaultValue={value || ''} placeholder="/media/site/... أو https://..." onChange={event => setPreview(event.target.value)} />
    {preview && <img className={styles.photoPreview} src={preview} alt={`معاينة ${label}`} />}
    <input name={fileName} type="file" accept="image/jpeg,image/png,image/webp,image/svg+xml" onChange={pickFile} />
    <small className={styles.photoHint}>اختر صورة جديدة (حتى 8 ميغابايت)، أو أدخل رابط صورة موجودة.</small>
  </span>;
}
