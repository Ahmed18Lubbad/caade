'use client';

import { useState } from 'react';

const COPY = {
  ar: {
    heading: 'أرسل رسالة',
    name: 'الاسم',
    namePlaceholder: 'الاسم الكامل',
    email: 'البريد الإلكتروني',
    emailPlaceholder: 'name@example.com',
    subject: 'الموضوع',
    subjectPlaceholder: 'مثال: طلب دعم أو تعاون',
    message: 'الرسالة',
    messagePlaceholder: 'اكتب رسالتك هنا…',
    submit: 'إرسال',
    sending: 'جارٍ الإرسال…',
    success: 'وصلت رسالتك، شكراً لتواصلك معنا.',
    error: 'تعذر إرسال الرسالة الآن. حاول مرة أخرى بعد قليل.',
    unavailable: 'خدمة التواصل غير متاحة حالياً.',
  },
  en: {
    heading: 'Send a message',
    name: 'Name',
    namePlaceholder: 'Full name',
    email: 'Email address',
    emailPlaceholder: 'name@example.com',
    subject: 'Subject',
    subjectPlaceholder: 'e.g. support or partnership',
    message: 'Message',
    messagePlaceholder: 'Write your message here…',
    submit: 'Send',
    sending: 'Sending…',
    success: 'Your message was received. Thank you for contacting us.',
    error: 'We could not send your message. Please try again shortly.',
    unavailable: 'The contact service is currently unavailable.',
  },
};

export default function ContactForm({ language = 'ar' }) {
  const t = COPY[language === 'en' ? 'en' : 'ar'];
  const isArabic = language !== 'en';
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  async function submit(event) {
    event.preventDefault();
    if (pending) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    const clientModule = await import('../../lib/supabase/browser-client');
    const client = clientModule.getSupabaseBrowserClient();
    if (!client) {
      setStatus({ type: 'error', text: t.unavailable });
      return;
    }

    setPending(true);
    setStatus({ type: '', text: '' });
    try {
      const { error } = await client.functions.invoke('send-contact', {
        body: {
          name: String(formData.get('name') || '').trim(),
          email: String(formData.get('email') || '').trim(),
          subject: String(formData.get('subject') || '').trim(),
          message: String(formData.get('message') || '').trim(),
          website: String(formData.get('website') || '').trim(),
        },
      });

      if (error) {
        setStatus({ type: 'error', text: t.error });
        return;
      }

      form.reset();
      setStatus({ type: 'success', text: t.success });
    } catch {
      setStatus({ type: 'error', text: t.error });
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      className="contact-message-form"
      aria-label={t.heading}
      onSubmit={submit}
      dir={isArabic ? 'rtl' : 'ltr'}
      lang={isArabic ? 'ar' : 'en'}
    >
      <div className="contact-form-fields">
        <label className="contact-form-field">
          <span>{t.name}</span>
          <input
            autoComplete="name"
            maxLength={120}
            minLength={2}
            name="name"
            placeholder={t.namePlaceholder}
            required
          />
        </label>
        <label className="contact-form-field">
          <span>{t.email}</span>
          <input
            autoComplete="email"
            dir="ltr"
            maxLength={254}
            name="email"
            placeholder={t.emailPlaceholder}
            required
            type="email"
          />
        </label>
        <label className="contact-form-field contact-form-field--subject">
          <span>{t.subject}</span>
          <input maxLength={160} name="subject" placeholder={t.subjectPlaceholder} />
        </label>
        <label className="contact-form-field contact-form-field--message">
          <span>{t.message}</span>
          <textarea
            maxLength={5000}
            minLength={1}
            name="message"
            placeholder={t.messagePlaceholder}
            required
            rows={5}
          />
        </label>
        <label className="contact-form-honeypot" aria-hidden="true" tabIndex={-1}>
          Website
          <input autoComplete="off" name="website" tabIndex={-1} />
        </label>
      </div>
      <button className="contact-form-submit" disabled={pending} type="submit">
        {pending ? t.sending : t.submit}
      </button>
      <p
        aria-live="polite"
        className={'contact-form-status' + (status.type ? ` is-${status.type}` : '')}
        role={status.type === 'error' ? 'alert' : 'status'}
      >
        {status.text}
      </p>
    </form>
  );
}
