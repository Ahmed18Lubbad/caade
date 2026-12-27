import { useState, type Dispatch, type FormEvent, type SetStateAction } from 'react';
import { normalizeBaseUrl } from '../../_lib/admin-utils';
import { SESSION_KEY } from '../../_lib/content-schema';

export interface AdminConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  adminEmail: string;
  siteUrl?: string;
}

export interface Notice {
  type: 'success' | 'error';
  text: string;
}

export interface SessionTokens {
  access_token: string;
  refresh_token: string;
  expires_at?: number;
  expires_in?: number;
}

export interface SessionStorageSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
}

export interface ErrorBody {
  msg?: string;
  message?: string;
}

export interface UseAdminAuthResult {
  token: string | null;
  setToken: Dispatch<SetStateAction<string | null>>;
  pin: string;
  setPin: Dispatch<SetStateAction<string>>;
  showRecoveryRequest: boolean;
  setShowRecoveryRequest: Dispatch<SetStateAction<boolean>>;
  recoverySent: boolean;
  setRecoverySent: Dispatch<SetStateAction<boolean>>;
  recoveryAccessToken: string;
  setRecoveryAccessToken: Dispatch<SetStateAction<string>>;
  newPin: string;
  setNewPin: Dispatch<SetStateAction<string>>;
  busy: boolean;
  setBusy: Dispatch<SetStateAction<boolean>>;
  loginError: string;
  setLoginError: Dispatch<SetStateAction<string>>;
  clearNotice: () => void;
  refreshSession: (refreshToken: string) => Promise<string>;
  validAccessToken: () => Promise<string>;
  signInWithPassword: (password: string) => Promise<void>;
  login: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  requestPasswordReset: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  updateRecoveryPassword: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  logout: () => void;
}

export function useAdminAuth(
  config: AdminConfig,
  setNotice: Dispatch<SetStateAction<Notice | null>>,
): UseAdminAuthResult {
  const [token, setToken] = useState<string | null>(null);
  const [pin, setPin] = useState('');
  const [showRecoveryRequest, setShowRecoveryRequest] = useState(false);
  const [recoverySent, setRecoverySent] = useState(false);
  const [recoveryAccessToken, setRecoveryAccessToken] = useState('');
  const [newPin, setNewPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [loginError, setLoginError] = useState('');

  function clearNotice() {
    setNotice(null);
  }

  async function refreshSession(refreshToken: string): Promise<string> {
    const response = await fetch(
      `${normalizeBaseUrl(config.supabaseUrl)}/auth/v1/token?grant_type=refresh_token`,
      {
        method: 'POST',
        headers: { apikey: config.supabaseAnonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken }),
      },
    );
    if (!response.ok) throw new Error('انتهت جلسة الدخول. سجّل الدخول مرة أخرى.');
    const data = (await response.json()) as SessionTokens;
    const session: SessionStorageSession = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: data.expires_at || (Date.now() / 1000 + (data.expires_in as number)),
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    setToken(session.access_token);
    return session.access_token;
  }

  async function validAccessToken(): Promise<string> {
    const savedSession = sessionStorage.getItem(SESSION_KEY);
    if (!savedSession) throw new Error('سجّل الدخول لحفظ التعديلات.');
    const session = JSON.parse(savedSession) as SessionStorageSession;
    if (session.expires_at > Date.now() / 1000 + 45) return session.access_token;
    return refreshSession(session.refresh_token);
  }

  async function signInWithPassword(password: string): Promise<void> {
    const response = await fetch(
      `${normalizeBaseUrl(config.supabaseUrl)}/auth/v1/token?grant_type=password`,
      {
        method: 'POST',
        headers: { apikey: config.supabaseAnonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: config.adminEmail, password }),
      },
    );
    const result = (await response.json()) as SessionTokens;
    if (!response.ok) throw new Error('رمز الدخول غير صحيح أو حساب الإدارة غير مفعّل.');
    const session: SessionStorageSession = {
      access_token: result.access_token,
      refresh_token: result.refresh_token,
      expires_at: result.expires_at || (Date.now() / 1000 + (result.expires_in as number)),
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    setToken(session.access_token);
    setPin('');
  }

  async function login(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    clearNotice();
    setLoginError('');
    if (!config.adminEmail) {
      setLoginError('إعداد البريد المخصص لحساب الإدارة غير مكتمل في متغيرات Vercel.');
      return;
    }
    setBusy(true);
    try {
      await signInWithPassword(pin);
    } catch (error) {
      setLoginError((error as Error).message || 'تعذر تسجيل الدخول.');
    } finally {
      setBusy(false);
    }
  }

  async function requestPasswordReset(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    clearNotice();
    setLoginError('');
    setBusy(true);
    try {
      const configuredSiteUrl = normalizeBaseUrl(config.siteUrl || '');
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
      const result = ((await response.json().catch(() => ({}))) as ErrorBody) || {};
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
      setLoginError((error as Error).message || 'تعذر إرسال رابط الاستعادة.');
    } finally {
      setBusy(false);
    }
  }

  async function updateRecoveryPassword(event: FormEvent<HTMLFormElement>): Promise<void> {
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
      const result = ((await response.json().catch(() => ({}))) as ErrorBody) || {};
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
      setLoginError((error as Error).message || 'تعذر تحديث رمز PIN.');
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    sessionStorage.removeItem(SESSION_KEY);
    setToken(null);
    setNotice(null);
  }

  return {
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
    refreshSession,
    validAccessToken,
    signInWithPassword,
    login,
    requestPasswordReset,
    updateRecoveryPassword,
    logout,
  };
}