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
    nameRequired: 'يرجى إدخال الاسم.',
    nameTooShort: 'يجب ألا يقل الاسم عن حرفين.',
    emailRequired: 'يرجى إدخال البريد الإلكتروني.',
    emailInvalid: 'يرجى إدخال بريد إلكتروني صحيح.',
    subjectTooLong: 'يجب ألا يتجاوز الموضوع 160 حرفاً.',
    messageRequired: 'يرجى كتابة الرسالة.',
    messageTooLong: 'يجب ألا تتجاوز الرسالة 5000 حرف.',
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
    nameRequired: 'Please enter your name.',
    nameTooShort: 'Name must be at least two characters.',
    emailRequired: 'Please enter your email address.',
    emailInvalid: 'Please enter a valid email address.',
    subjectTooLong: 'Subject must be 160 characters or fewer.',
    messageRequired: 'Please enter a message.',
    messageTooLong: 'Message must be 5000 characters or fewer.',
  },
};

export default function ContactForm({ language = 'ar' }) {
  const t = COPY[language === 'en' ? 'en' : 'ar'];
  const isArabic = language !== 'en';
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });
  const [errors, setErrors] = useState({});

  function clearError(field) {
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function submit(event) {
    event.preventDefault();
    if (pending) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    const values = {
      name: String(formData.get('name') || '').trim(),
      email: String(formData.get('email') || '').trim(),
      subject: String(formData.get('subject') || '').trim(),
      message: String(formData.get('message') || '').trim(),
      website: String(formData.get('website') || '').trim(),
    };
    const nextErrors = {};
    if (!values.name) nextErrors.name = t.nameRequired;
    else if (values.name.length < 2) nextErrors.name = t.nameTooShort;
    if (!values.email) nextErrors.email = t.emailRequired;
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(values.email)) {
      nextErrors.email = t.emailInvalid;
    }
    if (values.subject.length > 160) nextErrors.subject = t.subjectTooLong;
    if (!values.message) nextErrors.message = t.messageRequired;
    else if (values.message.length > 5000) nextErrors.message = t.messageTooLong;

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setStatus({ type: '', text: '' });
      return;
    }

    setPending(true);
    setStatus({ type: '', text: '' });
    try {
      const clientModule = await import('../../lib/supabase/browser-client');
      const client = clientModule.getSupabaseBrowserClient();
      if (!client) {
        setStatus({ type: 'error', text: t.unavailable });
        return;
      }

      const { error } = await client.functions.invoke('send-contact', {
        body: values,
      });

      if (error) {
        setStatus({ type: 'error', text: t.error });
        return;
      }

      form.reset();
      setErrors({});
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
      noValidate
      onSubmit={submit}
      dir={isArabic ? 'rtl' : 'ltr'}
      lang={isArabic ? 'ar' : 'en'}
    >
      <div className="contact-form-fields">
        <label className="contact-form-field">
          <span>{t.name}</span>
          <input
            autoComplete="name"
            aria-describedby={errors.name ? 'contact-name-error' : undefined}
            aria-invalid={Boolean(errors.name)}
            id="contact-name"
            maxLength={120}
            minLength={2}
            name="name"
            onChange={() => clearError('name')}
            placeholder={t.namePlaceholder}
            required
          />
          {errors.name && <span className="contact-form-field-error" id="contact-name-error">{errors.name}</span>}
        </label>
        <label className="contact-form-field">
          <span>{t.email}</span>
          <input
            autoComplete="email"
            aria-describedby={errors.email ? 'contact-email-error' : undefined}
            aria-invalid={Boolean(errors.email)}
            dir="ltr"
            id="contact-email"
            maxLength={254}
            name="email"
            onChange={() => clearError('email')}
            placeholder={t.emailPlaceholder}
            required
            type="email"
          />
          {errors.email && <span className="contact-form-field-error" id="contact-email-error">{errors.email}</span>}
        </label>
        <label className="contact-form-field contact-form-field--subject">
          <span>{t.subject}</span>
          <input
            aria-describedby={errors.subject ? 'contact-subject-error' : undefined}
            aria-invalid={Boolean(errors.subject)}
            id="contact-subject"
            maxLength={160}
            name="subject"
            onChange={() => clearError('subject')}
            placeholder={t.subjectPlaceholder}
          />
          {errors.subject && <span className="contact-form-field-error" id="contact-subject-error">{errors.subject}</span>}
        </label>
        <label className="contact-form-field contact-form-field--message">
          <span>{t.message}</span>
          <textarea
            aria-describedby={errors.message ? 'contact-message-error' : undefined}
            aria-invalid={Boolean(errors.message)}
            id="contact-message"
            maxLength={5000}
            name="message"
            onChange={() => clearError('message')}
            placeholder={t.messagePlaceholder}
            required
            rows={5}
          />
          {errors.message && <span className="contact-form-field-error" id="contact-message-error">{errors.message}</span>}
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
