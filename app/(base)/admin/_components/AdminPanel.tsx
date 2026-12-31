'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { normalizeImagePaths } from '../../../../src/lib/site-content';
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
  type ContentItem,
  type SitePayload,
} from '../_lib/admin-utils';
import { useAdminAuth, type AdminConfig, type Notice } from './hooks/useAdminAuth';

type RecordMap = Record<string, unknown>;

function recordOf(value: unknown): RecordMap {
  return value && typeof value === 'object' ? (value as RecordMap) : {};
}

function rowsOf(value: unknown): ContentItem[] {
  return Array.isArray(value) ? (value as ContentItem[]) : [];
}

interface AdminPanelProps {
  initialPayload: SitePayload | null;
  initialConfig: AdminConfig;
}

export default function AdminPanel({ initialPayload, initialConfig }: AdminPanelProps) {
  const [config, setConfig] = useState<AdminConfig>(initialConfig);
  const [payload, setPayload] = useState<SitePayload | null>(initialPayload);
  const [activeSection, setActiveSection] = useState('news');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [profileRevision, setProfileRevision] = useState(0);
  const [notice, setNotice] = useState<Notice | null>(null);
  const auth = useAdminAuth(config, setNotice);
  const {
    token,
    setToken,
    pin,
    setPin,
    showRecoveryRequest,
    setShowRecoveryRequest,
    recoverySent,
    setRecoverySent,
    recoveryAccessToken,
    setRecoveryAccessToken,
    newPin,
    setNewPin,
    busy,
    setBusy,
    loginError,
    setLoginError,
    clearNotice,
    validAccessToken,
    login,
    requestPasswordReset,
    updateRecoveryPassword,
    logout: authLogout,
  } = auth;

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const authParams = new URLSearchParams(window.location.hash.slice(1));
    const authError = authParams.get('error_code');
    const accessToken = authParams.get('access_token');
    if (authError) {
      setShowRecoveryRequest(true);
      // The hash is a one-shot Supabase auth callback; state must mirror it on mount.
      // eslint-disable-next-line react-hooks/set-state-in-effect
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
        text: 'تم التحقق من الرابط. أدخل رمز PIN جديداً لا يقل عن 8 أحرف.',
      });
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    }

    const cmsConfig: AdminConfig = initialConfig;
    const fallback: SitePayload | null = initialPayload;
    setConfig(cmsConfig);
    setPayload(fallback);

    const savedSession = sessionStorage.getItem(SESSION_KEY);
    if (savedSession) {
      try {
        const session = JSON.parse(savedSession) as {
          access_token: string;
          expires_at: number;
        };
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
        if (remote) setPayload(normalizeImagePaths(remote) as SitePayload);
      })
      .catch((error: Error) => {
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

  async function uploadImage(file: File, accessToken: string) {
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
      const error = (await response.json().catch(() => ({}))) as { message?: string };
      throw new Error(error.message || 'تعذر رفع الصورة. تأكد من تشغيل مخزن الصور.');
    }
    return `${normalizeBaseUrl(config.supabaseUrl)}/storage/v1/object/public/${BUCKET}/${objectPath}`;
  }

  async function savePayload(nextPayload: SitePayload) {
    const accessToken = await validAccessToken();
    const normalizedPayload = normalizeImagePaths(nextPayload) as SitePayload;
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
      const error = (await response.json().catch(() => ({}))) as { message?: string };
      throw new Error(error.message || 'تعذر حفظ المحتوى. راجع سياسات صلاحيات Supabase.');
    }
    setPayload(normalizedPayload);
    setNotice({
      type: 'success',
      text: 'تم حفظ التغييرات، وستظهر للزوار عند فتح الموقع أو تحديث الصفحة.',
    });
  }

  async function saveEditor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearNotice();
    setBusy(true);
    try {
      const formData = new FormData(event.currentTarget);
      let nextPayload = structuredClone(payload) as SitePayload;

      if (active.kind === 'profile') {
        const arRoot = recordOf(nextPayload.ar);
        const enRoot = recordOf(nextPayload.en);
        const nextArabic: RecordMap = { ...recordOf(arRoot.profile) };
        const nextEnglish: RecordMap = { ...recordOf(enRoot.profile) };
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
        nextPayload.ar = { ...arRoot, name: nextArabic.name, profile: nextArabic };
        nextPayload.en = { ...enRoot, name: nextEnglish.name, profile: nextEnglish };
      } else {
        const id = editingId || createId();
        const arabicFields: RecordMap = {};
        const englishFields: RecordMap = {};
        const sharedFields: RecordMap = {};
        for (const field of active.fields) {
          if (field.localized) {
            arabicFields[field.key] = String(formData.get(`ar.${field.key}`) || '').trim();
            const englishKey = field.specialEnKey || field.key;
            englishFields[englishKey] = String(formData.get(`en.${field.key}`) || '').trim();
          } else if (field.type === 'sdgs') {
            sharedFields[field.key] = parseSdgGoals(formData.get(`shared.${field.key}`));
          } else if (field.type === 'program') {
            sharedFields[field.key] = String(formData.get(`shared.${field.key}`) || '').trim() || null;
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
        const arRoot = recordOf(nextPayload.ar);
        const enRoot = recordOf(nextPayload.en);
        if (active.gallery) {
          const old = rowsOf(nextPayload.fieldGallery);
          const saved = {
            ...(old.find((item) => item.id === id) || {}),
            ...arabicFields,
            ...sharedFields,
            id,
          } as ContentItem;
          if (active.fields.some((field) => field.specialEnKey)) {
            const englishTitleKey = fieldForEnglishTitle(active);
            saved[englishTitleKey] = (englishFields[englishTitleKey] as string) || '';
          }
          nextPayload.fieldGallery = editingId
            ? old.map((item) => (item.id === id ? saved : item))
            : [...old, saved];
        } else {
          for (const language of ['ar', 'en'] as const) {
            const root = language === 'ar' ? arRoot : enRoot;
            const fieldValues = language === 'ar' ? arabicFields : englishFields;
            const old = rowsOf(root[active.key]);
            const previous = old.find((item) => item.id === id) || {};
            const languageSharedFields: RecordMap = { ...sharedFields };
            if (Array.isArray(languageSharedFields.sdgs)) {
              languageSharedFields.sdgs = (languageSharedFields.sdgs as { name?: string; nameEn?: string }[]).map(
                (goal) => ({
                  ...goal,
                  name: language === 'en' ? goal.nameEn || goal.name : goal.name,
                }),
              );
            }
            const saved = { ...previous, ...fieldValues, ...languageSharedFields, id } as ContentItem;
            if (active.key === 'partners') saved.nameEn = (englishFields.name as string) || '';
            root[active.key] = editingId
              ? old.map((item) => (item.id === id ? saved : item))
              : [...old, saved];
          }
          nextPayload.ar = arRoot;
          nextPayload.en = enRoot;
        }
      }

      await savePayload(nextPayload);
      if (active.kind === 'profile') setProfileRevision((revision) => revision + 1);
      setEditingId(null);
    } catch (error) {
      setNotice({ type: 'error', text: (error as Error).message || 'تعذر حفظ التغييرات.' });
    } finally {
      setBusy(false);
    }
  }

  async function deleteItem(id: string) {
    if (!window.confirm('هل تريد حذف هذا المحتوى؟')) return;
    clearNotice();
    setBusy(true);
    try {
      const nextPayload = structuredClone(payload) as SitePayload;
      if (active.gallery)
        nextPayload.fieldGallery = rowsOf(nextPayload.fieldGallery).filter((item) => item.id !== id);
      else {
        const arRoot = recordOf(nextPayload.ar);
        const enRoot = recordOf(nextPayload.en);
        arRoot[active.key] = rowsOf(arRoot[active.key]).filter((item) => item.id !== id);
        enRoot[active.key] = rowsOf(enRoot[active.key]).filter((item) => item.id !== id);
        if (active.key === 'programs') {
          for (const root of [arRoot, enRoot]) {
            root.projects = rowsOf(root.projects).map((project) =>
              project.programId === id ? { ...project, programId: null } : project,
            );
          }
        }
        nextPayload.ar = arRoot;
        nextPayload.en = enRoot;
      }
      await savePayload(nextPayload);
    } catch (error) {
      setNotice({ type: 'error', text: (error as Error).message || 'تعذر حذف المحتوى.' });
    } finally {
      setBusy(false);
    }
  }

  const isConfigured = Boolean(
    config?.supabaseUrl && config?.supabaseAnonKey && config?.adminEmail,
  );

  function beginNew() {
    setEditingId('');
    clearNotice();
  }

  function logout() {
    authLogout();
    setEditingId(null);
  }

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
            token={token}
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
