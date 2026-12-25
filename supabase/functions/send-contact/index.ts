import { createClient } from 'npm:@supabase/supabase-js@2.112.3';

const SITE_ORIGIN = 'https://caade.vercel.app';
const MAX_BODY_BYTES = 16_384;
const MIN_PEPPER_BYTES = 32;
const ALLOWED_HEADERS =
  'authorization, x-client-info, apikey, content-type, x-retry-count, traceparent, tracestate, baggage';
const IP_TRUST_MODE = 'untrusted';

type ContactPayload = {
  name?: unknown;
  email?: unknown;
  subject?: unknown;
  message?: unknown;
  website?: unknown;
};

type BodyReadResult =
  | { ok: true; body: string }
  | { ok: false; tooLarge: boolean };

type RateLimitResult =
  | { allowed: true }
  | { allowed: false; retryAfter: number }
  | { allowed: false; unavailable: true };

type RateLimitKeys = {
  ip_600_key: string | null;
  ip_3600_key: string | null;
  email_key: string;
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

function rateLimitResponse(origin: string, retryAfter: number) {
  const headers = responseHeaders(origin);
  headers.set('Retry-After', String(Math.max(1, Math.floor(retryAfter))));
  headers.set('Cache-Control', 'no-store');
  return new Response(
    JSON.stringify({ error: 'Too many requests. Please try again later.' }),
    { status: 429, headers },
  );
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

function readRateLimitPepper() {
  const pepper = Deno.env.get('RATE_LIMIT_PEPPER');
  if (typeof pepper !== 'string') return '';
  if (new TextEncoder().encode(pepper).length < MIN_PEPPER_BYTES) return '';
  if (/[\u0000-\u001F\u007F]/u.test(pepper)) return '';
  return pepper;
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

async function hmacSha256Hex(message: string, key: string) {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(key),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', keyMaterial, encoder.encode(message));
  return Array.from(new Uint8Array(signature))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

async function readBodyLimited(request: Request, maxBytes: number): Promise<BodyReadResult> {
  if (!request.body) return { ok: true, body: '' };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;

      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, tooLarge: true };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, tooLarge: false };
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return { ok: true, body: new TextDecoder().decode(bytes) };
}

function buildRateLimitKeys(emailKey: string): RateLimitKeys {
  if (IP_TRUST_MODE === 'trusted') {
    throw new Error('Trusted IP mode is not enabled.');
  }
  return {
    ip_600_key: null,
    ip_3600_key: null,
    email_key: emailKey,
  };
}

async function enforceRateLimit(
  supabase: ReturnType<typeof createClient>,
  keys: RateLimitKeys,
): Promise<RateLimitResult> {
  try {
    const { data, error } = await supabase.rpc('check_contact_rate_limit', {
      p_ip_600_key: keys.ip_600_key,
      p_ip_3600_key: keys.ip_3600_key,
      p_email_key: keys.email_key,
    });
    if (error) return { allowed: false, unavailable: true };
    if (!data || typeof data !== 'object') return { allowed: false, unavailable: true };

    const result = data as { allowed?: unknown; retry_after_seconds?: unknown };
    if (result.allowed === true) return { allowed: true };
    if (
      result.allowed === false &&
      typeof result.retry_after_seconds === 'number' &&
      Number.isFinite(result.retry_after_seconds)
    ) {
      return { allowed: false, retryAfter: Math.max(1, Math.floor(result.retry_after_seconds)) };
    }
    return { allowed: false, unavailable: true };
  } catch {
    return { allowed: false, unavailable: true };
  }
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

  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader !== null) {
    const contentLength = Number(contentLengthHeader);
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      return jsonResponse(413, { error: 'Request is too large.' }, origin);
    }
  }

  const bodyRead = await readBodyLimited(request, MAX_BODY_BYTES);
  if (!bodyRead.ok) {
    return jsonResponse(
      bodyRead.tooLarge ? 413 : 400,
      { error: bodyRead.tooLarge ? 'Request is too large.' : 'Invalid request.' },
      origin,
    );
  }

  let payload: ContactPayload;
  try {
    payload = JSON.parse(bodyRead.body) as ContactPayload;
  } catch {
    return jsonResponse(400, { error: 'Invalid request.' }, origin);
  }

  const valid = validatePayload(payload);
  if ('error' in valid) return jsonResponse(400, { error: valid.error }, origin);

  const pepper = readRateLimitPepper();
  const serviceKey = readServiceKey();
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const resendApiKey = Deno.env.get('RESEND_API_KEY');
  const contactTo = Deno.env.get('CONTACT_TO');
  const contactFrom = Deno.env.get('CONTACT_FROM');
  if (!pepper || !serviceKey || !supabaseUrl || !resendApiKey || !contactTo || !contactFrom) {
    console.error('Contact function configuration is incomplete.');
    return jsonResponse(500, { error: 'Contact service is not configured.' }, origin);
  }

  if (valid.website) {
    return jsonResponse(200, { success: true }, origin);
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  const emailKey = await hmacSha256Hex(
    `email\0${valid.email.normalize('NFKC').toLowerCase()}`,
    pepper,
  );

  let rateLimit: RateLimitResult;
  try {
    rateLimit = await enforceRateLimit(supabase, buildRateLimitKeys(emailKey));
  } catch {
    rateLimit = { allowed: false, unavailable: true };
  }

  if (!rateLimit.allowed) {
    if (rateLimit.unavailable) {
      console.error('Contact rate limiter unavailable.');
      return jsonResponse(503, { error: 'Service temporarily unavailable.' }, origin);
    }
    return rateLimitResponse(origin, rateLimit.retryAfter);
  }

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