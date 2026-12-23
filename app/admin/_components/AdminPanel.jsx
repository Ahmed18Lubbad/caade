'use client';

import { useEffect, useMemo, useState } from 'react';
import { normalizeImagePaths } from '../../../src/lib/site-content';
import styles from './admin.module.css';
import AdminAccessForms from './AdminAccessForms';
import AdminContentWorkspace from './AdminContentWorkspace';
import { BUCKET, MAX_IMAGE_BYTES, SESSION_KEY, sections } from '../_lib/content-schema';
import {
  createId,
  currentRows,
  fieldForEnglishTitle,
  getTablePayload,
  normalizeBaseUrl,
  parseSdgGoals,
} from '../_lib/admin-utils';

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
        text:
          authError === 'otp_expired'
            ? 'انتهت صلاحية رابط البريد. اطلب رابط استعادة جديداً من هنا.'
            : authParams.get('error_description') ||
              'تعذر التحقق من رابط البريد. اطلب رابطاً جديداً.',
      });
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    } else if (authParams.get('type') === 'recovery' && accessToken) {
      setRecoveryAccessToken(accessToken);
      setNotice({
        type: 'success',
        text: 'تم التحقق من الرابط. أدخل رمز PIN جديداً لا يقل عن 8 خانات.',
      });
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
        if (session.access_token && session.expires_at > Date.now() / 1000 + 45)
          setToken(session.access_token);
      } catch {
        sessionStorage.removeItem(SESSION_KEY);
      }
    }

    if (!cmsConfig.supabaseUrl || !cmsConfig.supabaseAnonKey) {
      setLoading(false);
      return;
    }

    fetch(
      `${normalizeBaseUrl(cmsConfig.supabaseUrl)}/rest/v1/site_content?id=eq.1&select=payload`,
      {
        headers: {
          apikey: cmsConfig.supabaseAnonKey,
          Authorization: `Bearer ${cmsConfig.supabaseAnonKey}`,
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(6000),
      },
    )
      .then(async (response) => {
        if (!response.ok)
          throw new Error('تعذر الاتصال بمخزن المحتوى. تأكد من إعداد جدول Supabase.');
        const remote = getTablePayload(await response.json());
        if (remote) setPayload(normalizeImagePaths(remote));
      })
      .catch((error) => {
        setNotice({ type: 'error', text: error.message || 'تعذر قراءة المحتوى المحفوظ.' });
      })
      .finally(() => setLoading(false));
  }, [initialConfig, initialPayload]);

  const active = useMemo(
    () => sections.find((section) => section.key === activeSection) || sections[1],
    [activeSection],
  );
  const records = useMemo(() => (payload ? currentRows(payload, active) : []), [payload, active]);
  const editing = editingId !== null;

  function clearNotice() {
    setNotice(null);
  }

  async function refreshSession(refreshToken) {
    const response = await fetch(
      `${normalizeBaseUrl(config.supabaseUrl)}/auth/v1/token?grant_type=refresh_token`,
      {
        method: 'POST',
        headers: { apikey: config.supabaseAnonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken }),
      },
    );
    if (!response.ok) throw new Error('انتهت جلسة الدخول. سجّل الدخول مرة أخرى.');
    const data = await response.json();
    const session = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: data.expires_at || Date.now() / 1000 + data.expires_in,
    };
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
    const response = await fetch(
      `${normalizeBaseUrl(config.supabaseUrl)}/auth/v1/token?grant_type=password`,
      {
        method: 'POST',
        headers: { apikey: config.supabaseAnonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: config.adminEmail, password }),
      },
    );
    const result = await response.json();
    if (!response.ok) throw new Error('رمز الدخول غير صحيح أو حساب الإدارة غير مفعّل.');
    const session = {
      access_token: result.access_token,
      refresh_token: result.refresh_token,
      expires_at: result.expires_at || Date.now() / 1000 + result.expires_in,
    };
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
      const response = await fetch(
        `${normalizeBaseUrl(config.supabaseUrl)}/auth/v1/recover?redirect_to=${encodeURIComponent(redirectTo)}`,
        {
          method: 'POST',
          headers: { apikey: config.supabaseAnonKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: config.adminEmail }),
        },
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(
          result.msg ||
            result.message ||
            'تعذر إرسال رابط الاستعادة. تحقق من إعداد رابط إعادة التوجيه في Supabase.',
        );
      setRecoverySent(true);
      setNotice({
        type: 'success',
        text: `أرسلنا رابط استعادة إلى ${config.adminEmail}. افتحه خلال ساعة، ثم عيّن PIN جديداً.`,
      });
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
      if (!response.ok)
        throw new Error(
          result.msg || result.message || 'انتهت صلاحية رابط الاستعادة. اطلب رابطاً جديداً.',
        );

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
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'].includes(file.type))
      throw new Error('استخدم صورة بصيغة JPG أو PNG أو WEBP أو SVG.');
    const extension =
      file.name
        .split('.')
        .pop()
        ?.toLowerCase()
        .replace(/[^a-z0-9]/g, '') || 'img';
    const objectPath = `${new Date().getUTCFullYear()}/${createId()}.${extension}`;
    const response = await fetch(
      `${normalizeBaseUrl(config.supabaseUrl)}/storage/v1/object/${BUCKET}/${objectPath}`,
      {
        method: 'POST',
        headers: {
          apikey: config.supabaseAnonKey,
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': file.type,
          'x-upsert': 'false',
          'cache-control': '3600',
        },
        body: file,
      },
    );
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || 'تعذر رفع الصورة. تأكد من تشغيل مخزن الصور.');
    }
    return `${normalizeBaseUrl(config.supabaseUrl)}/storage/v1/object/public/${BUCKET}/${objectPath}`;
  }

  async function savePayload(nextPayload) {
    const accessToken = await validAccessToken();
    const normalizedPayload = normalizeImagePaths(nextPayload);
    const response = await fetch(
      `${normalizeBaseUrl(config.supabaseUrl)}/rest/v1/site_content?on_conflict=id`,
      {
        method: 'POST',
        headers: {
          apikey: config.supabaseAnonKey,
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify({ id: 1, payload: normalizedPayload }),
      },
    );
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || 'تعذر حفظ المحتوى. راجع سياسات صلاحيات Supabase.');
    }
    setPayload(normalizedPayload);
    setNotice({
      type: 'success',
      text: 'تم حفظ التغييرات، وستظهر للزوار عند فتح الموقع أو تحديث الصفحة.',
    });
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
            if (file instanceof File && file.size)
              value = await uploadImage(file, await validAccessToken());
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
            if (file instanceof File && file.size)
              value = await uploadImage(file, await validAccessToken());
            sharedFields[field.key] = value;
          }
        }

        if (!arabicFields.title && !arabicFields.name && !arabicFields.label) {
          throw new Error('اكتب العنوان أو الاسم بالعربية قبل الحفظ.');
        }
        if (active.gallery) {
          const old = nextPayload.fieldGallery || [];
          const saved = {
            ...(old.find((item) => item.id === id) || {}),
            ...arabicFields,
            ...sharedFields,
            id,
          };
          if (active.fields.some((field) => field.specialEnKey)) {
            const englishTitleKey = fieldForEnglishTitle(active);
            saved[englishTitleKey] = englishFields[englishTitleKey] || '';
          }
          nextPayload.fieldGallery = editingId
            ? old.map((item) => (item.id === id ? saved : item))
            : [...old, saved];
        } else {
          for (const language of ['ar', 'en']) {
            const fieldValues = language === 'ar' ? arabicFields : englishFields;
            const old = nextPayload[language][active.key] || [];
            const previous = old.find((item) => item.id === id) || {};
            const languageSharedFields = { ...sharedFields };
            if (Array.isArray(languageSharedFields.sdgs)) {
              languageSharedFields.sdgs = languageSharedFields.sdgs.map((goal) => ({
                ...goal,
                name: language === 'en' ? goal.nameEn || goal.name : goal.name,
              }));
            }
            const saved = { ...previous, ...fieldValues, ...languageSharedFields, id };
            if (active.key === 'partners') saved.nameEn = englishFields.name || '';
            nextPayload[language][active.key] = editingId
              ? old.map((item) => (item.id === id ? saved : item))
              : [...old, saved];
          }
        }
      }

      await savePayload(nextPayload);
      if (active.kind === 'profile') setProfileRevision((revision) => revision + 1);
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
      if (active.gallery)
        nextPayload.fieldGallery = nextPayload.fieldGallery.filter((item) => item.id !== id);
      else {
        nextPayload.ar[active.key] = (nextPayload.ar[active.key] || []).filter(
          (item) => item.id !== id,
        );
        nextPayload.en[active.key] = (nextPayload.en[active.key] || []).filter(
          (item) => item.id !== id,
        );
      }
      await savePayload(nextPayload);
    } catch (error) {
      setNotice({ type: 'error', text: error.message || 'تعذر حذف المحتوى.' });
    } finally {
      setBusy(false);
    }
  }
  const isConfigured = Boolean(
    config?.supabaseUrl && config?.supabaseAnonKey && config?.adminEmail,
  );

  return (
    <main className={styles.page} dir="rtl" lang="ar">
      <section className={styles.shell}>
        <header className={styles.topline}>
          <a href="/ar/" className={styles.brand}>
            <img src="/media/site/caade-logo.png" alt="" />
            <span>
              إدارة محتوى الموقع<small>الجمعية التعاونية للتنمية الزراعية والبيئة</small>
            </span>
          </a>
          {token ? (
            <div className={styles.toolbarActions}>
              <button className={styles.logout} type="button" onClick={logout}>
                تسجيل الخروج
              </button>
            </div>
          ) : (
            <a href="/ar/" className={styles.homeLink}>
              العودة إلى الموقع
            </a>
          )}
        </header>

        <div className={styles.content}>
          {notice && (
            <p
              role="status"
              className={`${styles.notice} ${notice.type === 'error' ? styles.noticeError : styles.noticeSuccess}`}
            >
              {notice.text}
            </p>
          )}

          <AdminAccessForms
            isConfigured={isConfigured}
            loading={loading}
            recoveryAccessToken={recoveryAccessToken}
            updateRecoveryPassword={updateRecoveryPassword}
            newPin={newPin}
            setNewPin={setNewPin}
            loginError={loginError}
            busy={busy}
            requestPasswordReset={requestPasswordReset}
            recoverySent={recoverySent}
            setShowRecoveryRequest={setShowRecoveryRequest}
            setLoginError={setLoginError}
            clearNotice={clearNotice}
            pin={pin}
            login={login}
          />

          {isConfigured && !loading && token && payload && (
            <AdminContentWorkspace
              active={active}
              activeSection={activeSection}
              editingId={editingId}
              profileRevision={profileRevision}
              editing={editing}
              records={records}
              payload={payload}
              busy={busy}
              beginNew={beginNew}
              setActiveSection={setActiveSection}
              clearNotice={clearNotice}
              setEditingId={setEditingId}
              saveEditor={saveEditor}
              deleteItem={deleteItem}
            />
          )}
        </div>
      </section>
    </main>
  );
}
