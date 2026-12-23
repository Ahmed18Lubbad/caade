import { createClient } from 'npm:@supabase/supabase-js@2.112.3';

const SITE_ORIGIN = 'https://caade.vercel.app';
const MAX_BODY_BYTES = 16_384;
const ALLOWED_HEADERS =
  'authorization, x-client-info, apikey, content-type, x-retry-count, traceparent, tracestate, baggage';

type ContactPayload = {
  name?: unknown;
  email?: unknown;
  subject?: unknown;
  message?: unknown;
  website?: unknown;
};

function responseHeaders(origin: string) {
  return new Headers({
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': ALLOWED_HEADERS,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
    'Content-Type': 'application/json; charset=utf-8',
    Vary: 'Origin',
  });
}

function jsonResponse(status: number, body: Record<string, unknown>, origin: string) {
  return new Response(JSON.stringify(body), { status, headers: responseHeaders(origin) });
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/gu, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[character];
  });
}

function readServiceKey() {
  const legacyKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (legacyKey) return legacyKey;

  const rawKeys = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (!rawKeys) return '';
  try {
    const secretKeys = JSON.parse(rawKeys) as Record<string, unknown>;
    const defaultKey = secretKeys.default;
    if (typeof defaultKey === 'string') return defaultKey;
    if (defaultKey && typeof defaultKey === 'object') {
      const keyRecord = defaultKey as Record<string, unknown>;
      if (typeof keyRecord.key === 'string') return keyRecord.key;
      if (typeof keyRecord.api_key === 'string') return keyRecord.api_key;
    }
  } catch {
    return '';
  }
  return '';
}

function validatePayload(payload: ContactPayload) {
  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const email = typeof payload.email === 'string' ? payload.email.trim() : '';
  const subject = typeof payload.subject === 'string' ? payload.subject.trim() : '';
  const message = typeof payload.message === 'string' ? payload.message.trim() : '';
  const website = typeof payload.website === 'string' ? payload.website.trim() : '';

  if (name.length < 2 || name.length > 120) return { error: 'Invalid name.' };
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email)) {
    return { error: 'Invalid email.' };
  }
  if (subject.length > 160) return { error: 'Invalid subject.' };
  if (message.length < 1 || message.length > 5000) return { error: 'Invalid message.' };
  if (
    /[\u0000-\u001F\u007F]/u.test(name) ||
    /[\u0000-\u001F\u007F]/u.test(subject) ||
    /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u.test(message)
  ) {
    return { error: 'Invalid characters.' };
  }
  if (message.length + (subject ? subject.length + 12 : 0) > 5000) {
    return { error: 'Message is too long.' };
  }
  return { name, email, subject, message, website };
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get('Origin');
  if (origin !== SITE_ORIGIN) {
    return new Response('Origin not allowed', {
      status: 403,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', Vary: 'Origin' },
    });
  }

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: responseHeaders(origin) });
  }
  if (request.method !== 'POST') return jsonResponse(405, { error: 'Method not allowed.' }, origin);
  if (!(request.headers.get('content-type') || '').toLowerCase().includes('application/json')) {
    return jsonResponse(415, { error: 'JSON is required.' }, origin);
  }

  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
    return jsonResponse(413, { error: 'Request is too large.' }, origin);
  }

  let payload: ContactPayload;
  try {
    payload = JSON.parse(rawBody) as ContactPayload;
  } catch {
    return jsonResponse(400, { error: 'Invalid request.' }, origin);
  }

  const valid = validatePayload(payload);
  if ('error' in valid) return jsonResponse(400, { error: valid.error }, origin);
  if (valid.website) return jsonResponse(202, { success: true }, origin);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = readServiceKey();
  const resendApiKey = Deno.env.get('RESEND_API_KEY');
  const contactTo = Deno.env.get('CONTACT_TO');
  const contactFrom = Deno.env.get('CONTACT_FROM');
  if (!supabaseUrl || !serviceKey || !resendApiKey || !contactTo || !contactFrom) {
    console.error('Contact function configuration is incomplete.');
    return jsonResponse(500, { error: 'Contact service is not configured.' }, origin);
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  let insertError: { code?: string } | null = null;
  try {
    const result = await supabase.from('messages').insert({
      name: valid.name,
      email: valid.email,
      message: valid.subject ? `Subject: ${valid.subject}\n\n${valid.message}` : valid.message,
    });
    insertError = result.error;
  } catch {
    return jsonResponse(500, { error: 'Message could not be saved.' }, origin);
  }
  if (insertError) {
    console.error('Contact message could not be saved.', insertError.code || 'database error');
    return jsonResponse(500, { error: 'Message could not be saved.' }, origin);
  }

  const escapedName = escapeHtml(valid.name);
  const escapedEmail = escapeHtml(valid.email);
  const escapedMessage = escapeHtml(valid.message);
  let emailResponse: Response;
  try {
    emailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: contactFrom,
        to: [contactTo],
        reply_to: valid.email,
        subject: valid.subject
          ? `Contact form: ${valid.subject}`
          : `Contact form message from ${valid.name}`,
        text: `Name: ${valid.name}\nEmail: ${valid.email}${valid.subject ? `\nSubject: ${valid.subject}` : ''}\n\n${valid.message}`,
        html: `<h2>New contact message</h2><p><strong>Name:</strong> ${escapedName}</p><p><strong>Email:</strong> ${escapedEmail}</p>${valid.subject ? `<p><strong>Subject:</strong> ${escapeHtml(valid.subject)}</p>` : ''}<p>${escapedMessage.replace(/\n/gu, '<br>')}</p>`,
      }),
    });
  } catch {
    return jsonResponse(502, { error: 'Notification email could not be sent.' }, origin);
  }

  if (!emailResponse.ok) {
    console.error('Resend rejected a contact notification.', emailResponse.status);
    return jsonResponse(502, { error: 'Notification email could not be sent.' }, origin);
  }

  return jsonResponse(200, { success: true }, origin);
});
