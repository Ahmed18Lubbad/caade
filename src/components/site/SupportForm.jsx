'use client';

import { useState } from 'react';
import { getSupabaseBrowserClient } from '../../lib/supabase/browser-client';

const TEXT = {
  ar: {
    title: 'أو أرسل رسالة مباشرة',
    intro: 'الرسالة بتوصل مباشرة لإدارة المنصة، وبنرد عليك في أقرب وقت.',
    name: 'الاسم',
    email: 'البريد الإلكتروني',
    message: 'رسالتك',
    placeholder: 'اكتب رسالتك هنا…',
    submit: 'إرسال الرسالة',
    sending: 'جارٍ الإرسال…',
    success: 'وصلت رسالتك، شكرًا لتواصلك معنا.',
    error: 'تعذر إرسال الرسالة الآن. حاول مرة أخرى بعد قليل.',
  },
  en: {
    title: 'Or send a direct message',
    intro: 'Your message goes straight to the platform team. We will reply soon.',
    name: 'Name',
    email: 'Email address',
    message: 'Your message',
    placeholder: 'Write your message here…',
    submit: 'Send message',
    sending: 'Sending…',
    success: 'Your message was received. Thank you.',
    error: 'We could not send your message. Please try again shortly.',
  },
};

export default function SupportForm({ language = 'ar' }) {
  const t = TEXT[language === 'en' ? 'en' : 'ar'];
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  async function submit(event) {
    event.preventDefault();
    if (pending) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const value = (key) => String(data.get(key) || '').trim();

    setPending(true);
    setStatus({ type: '', text: '' });

    try {
      const client = getSupabaseBrowserClient();
      if (!client) throw new Error('No client');

      const { error } = await client.functions.invoke('send-contact', {
        body: {
          name: value('name'),
          email: value('email'),
          subject: '',
          message: value('message'),
          website: value('website'),
        },
      });
      if (error) throw error;

      form.reset();
      setStatus({ type: 'success', text: t.success });
    } catch {
      setStatus({ type: 'error', text: t.error });
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="cu-form" onSubmit={submit}>
      <h3>{t.title}</h3>
      <p className="cu-intro">{t.intro}</p>

      <div className="cu-row">
        <label>
          {t.name}
          <input name="name" autoComplete="name" placeholder={t.name}
            minLength={2} maxLength={120} required />
        </label>
        <label>
          {t.email}
          <input name="email" type="email" dir="ltr" autoComplete="email"
            placeholder="name@example.com" maxLength={254} required />
        </label>
      </div>

      <label>
        {t.message}
        <textarea name="message" placeholder={t.placeholder} maxLength={5000} required />
      </label>

      {/* spam trap */}
      <input className="cu-trap" name="website" tabIndex={-1}
        autoComplete="off" aria-hidden="true" />

      <button type="submit" disabled={pending}>
        {pending ? t.sending : t.submit}
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M4 4h16v12H9l-5 4V4zM8 8h8M8 12h5" />
        </svg>
      </button>

      <p className={`cu-status ${status.type}`} role="status">{status.text}</p>
    </form>
  );
}