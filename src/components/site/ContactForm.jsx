'use client';

import { useState } from 'react';
import { getSupabaseBrowserClient } from '../../lib/supabase/browser-client';

const COPY = {
  ar: {
    directTitle:
      '\u0623\u0648 \u0623\u0631\u0633\u0644 \u0631\u0633\u0627\u0644\u0629 \u0645\u0628\u0627\u0634\u0631\u0629',
    intro:
      '\u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u0628\u062a\u0648\u0635\u0644 \u0645\u0628\u0627\u0634\u0631\u0629 \u0644\u0625\u062f\u0627\u0631\u0629 \u0627\u0644\u0645\u0646\u0635\u0629\u060c \u0648\u0628\u0646\u0631\u062f \u0639\u0644\u064a\u0643 \u0641\u064a \u0623\u0642\u0631\u0628 \u0648\u0642\u062a.',
    name: '\u0627\u0644\u0627\u0633\u0645',
    namePlaceholder: '\u0627\u0644\u0627\u0633\u0645',
    email:
      '\u0627\u0644\u0628\u0631\u064a\u062f \u0627\u0644\u0625\u0644\u0643\u062a\u0631\u0648\u0646\u064a',
    emailPlaceholder: 'name@example.com',
    message: '\u0631\u0633\u0627\u0644\u062a\u0643',
    messagePlaceholder:
      '\u0627\u0643\u062a\u0628 \u0631\u0633\u0627\u0644\u062a\u0643 \u0647\u0646\u0627\u2026',
    submit: '\u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0631\u0633\u0627\u0644\u0629',
    sending: '\u062c\u0627\u0631\u064d \u0627\u0644\u0625\u0631\u0633\u0627\u0644\u2026',
    required: '\u0647\u0630\u0627 \u0627\u0644\u062d\u0642\u0644 \u0645\u0637\u0644\u0648\u0628.',
    invalidName:
      '\u0623\u062f\u062e\u0644 \u0627\u0633\u0645\u064b\u0627 \u0635\u062d\u064a\u062d\u064b\u0627.',
    invalidEmail:
      '\u0623\u062f\u062e\u0644 \u0628\u0631\u064a\u062f\u064b\u0627 \u0625\u0644\u0643\u062a\u0631\u0648\u0646\u064a\u064b\u0627 \u0635\u062d\u064a\u062d\u064b\u0627.',
    success:
      '\u062a\u0645 \u0627\u0633\u062a\u0644\u0627\u0645 \u0631\u0633\u0627\u0644\u062a\u0643\u060c \u0634\u0643\u0631\u064b\u0627 \u0644\u062a\u0648\u0627\u0635\u0644\u0643 \u0645\u0639\u0646\u0627.',
    error:
      '\u062a\u0639\u0630\u0631 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u0627\u0644\u0622\u0646. \u062d\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649 \u0628\u0639\u062f \u0642\u0644\u064a\u0644.',
    unavailable:
      '\u062e\u062f\u0645\u0629 \u0627\u0644\u062a\u0648\u0627\u0635\u0644 \u063a\u064a\u0631 \u0645\u062a\u0627\u062d\u0629 \u062d\u0627\u0644\u064a\u064b\u0627.',
  },
  en: {
    directTitle: 'Or send us a direct message',
    intro: 'Your message goes directly to our team, and we will reply as soon as possible.',
    name: 'Name',
    namePlaceholder: 'Name',
    email: 'Email address',
    emailPlaceholder: 'name@example.com',
    message: 'Your message',
    messagePlaceholder: 'Write your message here…',
    submit: 'Send message',
    sending: 'Sending…',
    required: 'This field is required.',
    invalidName: 'Enter a valid name.',
    invalidEmail: 'Enter a valid email address.',
    success: 'Your message was received. Thank you for contacting us.',
    error: 'We could not send your message. Please try again shortly.',
    unavailable: 'The contact service is currently unavailable.',
  },
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;

function validateFields(values, copy) {
  const errors = {};
  if (values.name.length < 2) errors.name = values.name ? copy.invalidName : copy.required;
  if (!EMAIL_PATTERN.test(values.email))
    errors.email = values.email ? copy.invalidEmail : copy.required;
  if (!values.message) errors.message = copy.required;
  return errors;
}

export default function ContactForm({ language = 'ar' }) {
  const isArabic = language !== 'en';
  const copy = COPY[isArabic ? 'ar' : 'en'];
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });
  const [fieldErrors, setFieldErrors] = useState({});

  function clearFieldError(field) {
    if (!fieldErrors[field]) return;
    setFieldErrors((current) => {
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
      message: String(formData.get('message') || '').trim(),
      website: String(formData.get('website') || '').trim(),
    };
    const errors = validateFields(values, copy);
    setFieldErrors(errors);
    setStatus({ type: '', text: '' });
    if (Object.keys(errors).length > 0) return;

    const client = getSupabaseBrowserClient();
    if (!client) {
      setStatus({ type: 'error', text: copy.unavailable });
      return;
    }

    setPending(true);
    try {
      const { error } = await client.functions.invoke('send-contact', {
        body: {
          ...values,
          subject: copy.directTitle,
        },
      });

      if (error) {
        setStatus({ type: 'error', text: copy.error });
        return;
      }

      form.reset();
      setFieldErrors({});
      setStatus({ type: 'success', text: copy.success });
    } catch {
      setStatus({ type: 'error', text: copy.error });
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      className="contact-message-form"
      aria-label={copy.directTitle}
      noValidate
      onSubmit={submit}
      dir={isArabic ? 'rtl' : 'ltr'}
      lang={isArabic ? 'ar' : 'en'}
    >
      <div className="contact-form-intro">
        <h2>{copy.directTitle}</h2>
        <p>{copy.intro}</p>
      </div>
      <div className="contact-form-fields">
        <label className="contact-form-field" htmlFor="contact-name">
          <span>{copy.name}</span>
          <input
            id="contact-name"
            autoComplete="name"
            maxLength={120}
            minLength={2}
            name="name"
            placeholder={copy.namePlaceholder}
            required
            aria-invalid={fieldErrors.name ? 'true' : 'false'}
            aria-describedby={fieldErrors.name ? 'contact-name-error' : undefined}
            onChange={() => clearFieldError('name')}
          />
          {fieldErrors.name && (
            <span className="contact-form-error" id="contact-name-error">
              {fieldErrors.name}
            </span>
          )}
        </label>
        <label className="contact-form-field" htmlFor="contact-email">
          <span>{copy.email}</span>
          <input
            id="contact-email"
            autoComplete="email"
            dir="ltr"
            maxLength={254}
            name="email"
            placeholder={copy.emailPlaceholder}
            required
            type="email"
            aria-invalid={fieldErrors.email ? 'true' : 'false'}
            aria-describedby={fieldErrors.email ? 'contact-email-error' : undefined}
            onChange={() => clearFieldError('email')}
          />
          {fieldErrors.email && (
            <span className="contact-form-error" id="contact-email-error">
              {fieldErrors.email}
            </span>
          )}
        </label>
        <label className="contact-form-field contact-form-field--message" htmlFor="contact-message">
          <span>{copy.message}</span>
          <textarea
            id="contact-message"
            maxLength={5000}
            name="message"
            placeholder={copy.messagePlaceholder}
            required
            rows={6}
            aria-invalid={fieldErrors.message ? 'true' : 'false'}
            aria-describedby={fieldErrors.message ? 'contact-message-error' : undefined}
            onChange={() => clearFieldError('message')}
          />
          {fieldErrors.message && (
            <span className="contact-form-error" id="contact-message-error">
              {fieldErrors.message}
            </span>
          )}
        </label>
        <label className="contact-form-honeypot" aria-hidden="true" tabIndex={-1}>
          Website
          <input autoComplete="off" name="website" tabIndex={-1} />
        </label>
      </div>
      <div className="contact-form-actions">
        <button className="contact-form-submit" disabled={pending} type="submit">
          {pending && <span className="contact-form-spinner" aria-hidden="true" />}
          <span>{pending ? copy.sending : copy.submit}</span>
          {!pending && (
            <svg className="contact-form-submit-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4.5 5.5h15v10h-9l-4.5 3v-3h-1.5z" />
              <path d="M8 9.5h8M8 12.5h5" />
            </svg>
          )}
        </button>
        <p
          aria-live="polite"
          className={'contact-form-status' + (status.type ? ` is-${status.type}` : '')}
          role={status.type === 'error' ? 'alert' : 'status'}
        >
          {status.text}
        </p>
      </div>
    </form>
  );
}
