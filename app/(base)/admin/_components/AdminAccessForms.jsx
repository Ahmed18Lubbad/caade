import styles from './admin.module.css';

export default function AdminAccessForms({
  isConfigured,
  loading,
  token,
  recoveryAccessToken,
  updateRecoveryPassword,
  newPin,
  setNewPin,
  loginError,
  busy,
  requestPasswordReset,
  recoverySent,
  setShowRecoveryRequest,
  setLoginError,
  clearNotice,
  pin,
  login,
}) {
  return (
    <>
      {!isConfigured && !loading && (
        <div className={styles.notice}>
          <strong>يلزم إعداد مخزن المحتوى مرة واحدة.</strong>
          <ol className={styles.setupList}>
            <li>
               أنشئ مشروع Supabase وشغّل ملف <code>supabase/schema.sql</code> (CMS/content setup only) بعد وضع بريد حساب
               الإدارة مكان القيمة التوضيحية.
            </li>
            <li>أضف متغيرات Supabase وبريد الإدارة في إعدادات Vercel، ثم أعد النشر مرة واحدة.</li>
            <li>
              أنشئ مستخدم الإدارة في Supabase Auth واجعل كلمة مروره رمز PIN طويلاً لا يقل عن 8 خانات.
            </li>
          </ol>
          <p>بعد الإعداد، الضغط على شعار الفوتر يفتح تسجيل الدخول وإدارة المحتوى.</p>
        </div>
      )}

      {loading && (
        <p role="status" className={styles.sectionIntro}>
          جارٍ تحميل المحتوى…
        </p>
      )}

      {isConfigured && !loading && !token && recoveryAccessToken && (
        <form className="admin-login-form" onSubmit={updateRecoveryPassword}>
          <h1 className={styles.sectionHeading}>تعيين PIN جديد</h1>
          <p className="admin-login-intro">أدخل رمزاً جديداً لا يقل عن 8 خانات.</p>
          <label>
            رمز PIN الجديد
            <input
              type="password"
              value={newPin}
              onChange={(event) => setNewPin(event.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
              autoFocus
            />
          </label>
          {loginError && (
            <p className={styles.loginError} role="alert">
              {loginError}
            </p>
          )}
          <button className="button button-gold" type="submit" disabled={busy}>
            {busy ? 'جارٍ تحديث الرمز…' : 'حفظ PIN الجديد'}
          </button>
        </form>
      )}

      {isConfigured && !loading && !token && showRecoveryRequest && !recoveryAccessToken && (
        <form className="admin-login-form" onSubmit={requestPasswordReset}>
          <h1 className={styles.sectionHeading}>استعادة PIN</h1>
          <p className="admin-login-intro">
            سنرسل رابط الاستعادة إلى بريد حساب الإدارة المسجل في إعدادات الموقع.
          </p>
          {loginError && (
            <p className={styles.loginError} role="alert">
              {loginError}
            </p>
          )}
          <button className="button button-gold" type="submit" disabled={busy}>
            {busy ? 'جارٍ إرسال الرابط…' : recoverySent ? 'إرسال رابط جديد' : 'إرسال رابط الاستعادة'}
          </button>
          <button
            className="button admin-cancel"
            type="button"
            onClick={() => {
              setShowRecoveryRequest(false);
              setLoginError('');
              clearNotice();
            }}
          >
            العودة لتسجيل الدخول
          </button>
        </form>
      )}

      {isConfigured && !loading && !token && !recoveryAccessToken && !showRecoveryRequest && (
        <form className="admin-login-form" onSubmit={login}>
          <h1 className={styles.sectionHeading}>تسجيل الدخول</h1>
          <p className="admin-login-intro">أدخل رمز PIN المخصص لإدارة الموقع.</p>
          <label>
            رمز الدخول
            <input
              type="password"
              value={pin}
              onChange={(event) => setPin(event.target.value)}
              autoComplete="current-password"
              required
              autoFocus
            />
          </label>
          {loginError && (
            <p className={styles.loginError} role="alert">
              {loginError}
            </p>
          )}
          <button className="button button-gold" type="submit" disabled={busy}>
            {busy ? 'جارٍ التحقق…' : 'دخول'}
          </button>
          <button
            className="button admin-cancel"
            type="button"
            onClick={() => {
              setShowRecoveryRequest(true);
              setLoginError('');
              clearNotice();
            }}
          >
            نسيت رمز PIN؟
          </button>
        </form>
      )}
    </>
  );
}
