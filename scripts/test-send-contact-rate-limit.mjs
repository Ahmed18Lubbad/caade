import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = process.cwd();
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'step32-3-'));
const ts = require(path.join(root, 'node_modules/typescript/lib/typescript.js'));

const source = fs.readFileSync(
  path.join(root, 'supabase/functions/send-contact/index.ts'),
  'utf8',
);
const migrated = fs.readFileSync(
  path.join(root, 'supabase/migrations/20261225162000_contact_rate_limit_atomic.sql'),
  'utf8',
);
const original = fs.readFileSync(
  path.join(root, 'supabase/migrations/20261225153500_create_contact_rate_limits.sql'),
  'utf8',
);
const subjectMigration = fs.readFileSync(
  path.join(root, 'supabase/migrations/20261231120000_add_contact_message_subject.sql'),
  'utf8',
);

const transpiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  reportDiagnostics: true,
}).outputText;

const TEST_PEPPER = `test-pepper-${'x'.repeat(48)}`;
const ORIGIN = 'https://caade.vercel.app';
const IP = '203.0.113.10';

const RULES = {
  ip_600: { windowSeconds: 600, maxHits: 5 },
  ip_3600: { windowSeconds: 3600, maxHits: 20 },
  email_3600: { windowSeconds: 3600, maxHits: 3 },
};

const mock = {
  buckets: new Map(),
  calls: [],
  inserts: [],
  failRpc: false,
  lock: Promise.resolve(),
  lastEvaluationOrder: [],
  reset() {
    this.buckets.clear();
    this.calls.length = 0;
    this.inserts.length = 0;
    this.failRpc = false;
    this.lock = Promise.resolve();
    this.lastEvaluationOrder = [];
  },
  setHits(bucket, key, hits) {
    const rule = RULES[bucket];
    const windowStart = Math.floor(Date.now() / 1000 / rule.windowSeconds) * rule.windowSeconds;
    this.buckets.set(`${bucket}\0${key}\0${windowStart}`, hits);
  },
  getHits(bucket, key) {
    const rule = RULES[bucket];
    const windowStart = Math.floor(Date.now() / 1000 / rule.windowSeconds) * rule.windowSeconds;
    return this.buckets.get(`${bucket}\0${key}\0${windowStart}`) || 0;
  },
  evaluate(args) {
    const entries = [
      ['ip_600', args.p_ip_600_key, 600, 5],
      ['ip_3600', args.p_ip_3600_key, 3600, 20],
      ['email_3600', args.p_email_key, 3600, 3],
    ].filter(([, key]) => typeof key === 'string' && key.length > 0);

    if (entries.length === 0) throw new Error('empty rate limit request');
    for (const [bucket, key] of entries) {
      if (!/^[0-9a-f]{64}$/.test(key)) throw new Error(`invalid key for ${bucket}`);
    }

    const now = Math.floor(Date.now() / 1000);
    const states = entries.map(([bucket, key, windowSeconds, maxHits]) => {
      const windowStart = Math.floor(now / windowSeconds) * windowSeconds;
      return {
        bucket,
        key,
        windowSeconds,
        maxHits,
        windowStart,
        storageKey: `${bucket}\0${key}\0${windowStart}`,
        hits: this.buckets.get(`${bucket}\0${key}\0${windowStart}`) || 0,
      };
    });
    this.lastEvaluationOrder = states.map((state) => state.bucket);

    let rejection = null;
    for (const state of states) {
      if (state.hits >= state.maxHits) {
        const retryAfter = state.windowStart + state.windowSeconds - now;
        if (!rejection || retryAfter > rejection.retryAfter) {
          rejection = { retryAfter };
        }
      }
    }

    if (rejection) {
      return {
        data: { allowed: false, retry_after_seconds: Math.max(1, rejection.retryAfter) },
        error: null,
      };
    }

    for (const state of states) {
      this.buckets.set(state.storageKey, state.hits + 1);
    }

    return { data: { allowed: true, retry_after_seconds: 0 }, error: null };
  },
  async rpc(name, args) {
    if (name !== 'check_contact_rate_limit') throw new Error(`unexpected rpc ${name}`);
    if (this.failRpc) throw new Error('rpc failure');
    this.calls.push({ name, args });

    const run = this.lock.then(() => this.evaluate(args));
    this.lock = run.then(() => undefined, () => undefined);
    return run;
  },
  from(table) {
    if (table !== 'messages') throw new Error(`unexpected table ${table}`);
    return {
      insert: async (payload) => {
        this.inserts.push(payload);
        return { error: null };
      },
    };
  },
};

function createClient() {
  return {
    rpc: (...args) => mock.rpc(...args),
    from: (table) => mock.from(table),
  };
}

const stubSource = `
module.exports = {
  createClient: () => ({
    rpc: (...args) => globalThis.__mock.rpc(...args),
    from: (table) => globalThis.__mock.from(table),
  }),
  getMock: () => globalThis.__mock,
};
`;

fs.writeFileSync(path.join(work, 'supabase-stub.cjs'), stubSource);

const stubbed = transpiled.replace(
  /require\((["'])npm:@supabase\/supabase-js@2\.112\.3\1\)/,
  'require("./supabase-stub.cjs")',
);
if (!stubbed.includes('require("./supabase-stub.cjs")')) {
  throw new Error('import replacement failed');
}
fs.writeFileSync(path.join(work, 'index.cjs'), stubbed);

global.__env = {
  SUPABASE_URL: 'https://test.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'service-test-key',
  RATE_LIMIT_PEPPER: TEST_PEPPER,
};

global.Deno = {
  env: { get: (key) => global.__env[key] ?? null },
  serve: (handler) => {
    const server = http.createServer((req, res) => {
      const entries = Object.entries(req.headers).map(([key, value]) => [
        key,
        Array.isArray(value) ? value.join(', ') : String(value),
      ]);
      const headers = {
        get: (name) => {
          const found = entries.find(([key]) => key.toLowerCase() === name.toLowerCase());
          return found ? found[1] : null;
        },
      };
      const body =
        req.method === 'GET' || req.method === 'HEAD' ? undefined : Readable.toWeb(req);
      const request = { method: req.method, headers, body };
      handler(request)
        .then(async (response) => {
          const buffer = Buffer.from(await response.arrayBuffer());
          const responseHeaders = {};
          for (const [key, value] of response.headers) responseHeaders[key] = value;
          res.writeHead(response.status, responseHeaders);
          res.end(buffer);
        })
        .catch((error) => {
          res.writeHead(500, { 'Content-Type': 'text/plain' });
          res.end(String(error && error.stack ? error.stack : error));
        });
    });
    server.listen(0, '127.0.0.1', () => {
      global.__port = server.address().port;
    });
    global.__server = server;
    return server;
  },
};

globalThis.__mock = mock;

require(path.join(work, 'index.cjs'));

function emailKey(email, pepper = TEST_PEPPER) {
  return crypto
    .createHmac('sha256', pepper)
    .update(`email\0${email.normalize('NFKC').toLowerCase()}`)
    .digest('hex');
}

function ipKey(ip, pepper = TEST_PEPPER) {
  return crypto.createHmac('sha256', pepper).update(`ip\0${ip}`).digest('hex');
}

function fakeKey(label) {
  return crypto.createHash('sha256').update(label).digest('hex');
}

async function post(body, options = {}) {
  const {
    ip = IP,
    origin = ORIGIN,
    method = 'POST',
    contentType = 'application/json',
    forwardedFor = null,
    ...headers
  } = options;
  const init = {
    method,
    headers: { Origin: origin, 'Content-Type': contentType, ...headers },
  };
  if (ip !== null) init.headers['cf-connecting-ip'] = ip;
  if (forwardedFor) init.headers['x-forwarded-for'] = forwardedFor;
  const response = await fetch(`http://127.0.0.1:${global.__port}/`, {
    ...init,
    body: method === 'GET' || method === 'HEAD' ? undefined : body,
  });
  const text = await response.text();
  return { status: response.status, headers: Object.fromEntries(response.headers), body: text };
}

function payload(overrides = {}) {
  return JSON.stringify({
    name: 'Test User',
    email: 'valid@example.com',
    subject: 'Hello',
    message: 'Hello message',
    ...overrides,
  });
}

function postChunked(chunks) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        host: '127.0.0.1',
        port: global.__port,
        path: '/',
        method: 'POST',
        headers: { Origin: ORIGIN, 'Content-Type': 'application/json' },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
      },
    );
    req.on('error', reject);
    for (const chunk of chunks) req.write(chunk);
    req.end();
  });
}

const results = [];
async function test(name, fn) {
  mock.reset();
  global.__env.RATE_LIMIT_PEPPER = TEST_PEPPER;
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`PASS ${name}`);
  } catch (error) {
    results.push({ name, ok: false, error });
    console.log(`FAIL ${name} - ${error.message}`);
  }
}

async function main() {
  for (let i = 0; i < 100 && !global.__port; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  if (!global.__port) throw new Error('server did not start');

  await test('CORS accepts the production and both local development origins', async () => {
    for (const origin of [
      ORIGIN,
      'http://localhost:3000',
      'http://127.0.0.1:3000',
    ]) {
      const response = await post('{}', { method: 'OPTIONS', origin });
      assert.strictEqual(response.status, 204);
      assert.strictEqual(response.headers['access-control-allow-origin'], origin);
    }
  });

  await test('valid request rate-limits by email and saves each field to messages', async () => {
    const response = await post(payload({ email: 'valid@example.com' }));
    assert.strictEqual(response.status, 200);
    assert.strictEqual(mock.calls.length, 1);
    assert.strictEqual(mock.calls[0].name, 'check_contact_rate_limit');
    assert.strictEqual(mock.calls[0].args.p_ip_600_key, null);
    assert.strictEqual(mock.calls[0].args.p_ip_3600_key, null);
    assert.match(mock.calls[0].args.p_email_key, /^[0-9a-f]{64}$/);
    assert.strictEqual(mock.inserts.length, 1);
    assert.deepStrictEqual(mock.inserts[0], {
      name: 'Test User',
      email: 'valid@example.com',
      subject: 'Hello',
      message: 'Hello message',
    });
  });

  await test('email limit allows three and rejects the fourth without consuming more quota', async () => {
    const email = 'same@example.com';
    const statuses = [];
    for (let i = 0; i < 4; i += 1) {
      const response = await post(payload({ email }));
      statuses.push(response.status);
      if (response.status === 429) {
        assert.ok(Number(response.headers['retry-after']) > 0);
        assert.strictEqual(response.headers['cache-control'], 'no-store');
        assert.strictEqual(response.headers['access-control-allow-origin'], ORIGIN);
        assert.ok(!response.body.includes(email));
      }
    }
    assert.deepStrictEqual(statuses, [200, 200, 200, 429]);
    assert.strictEqual(mock.getHits('email_3600', emailKey(email)), 3);
    assert.strictEqual(mock.inserts.length, 3);
  });

  await test('honeypot returns generic success without quota RPC or database insert', async () => {
    const email = 'honeypot@example.com';
    mock.setHits('email_3600', emailKey(email), 3);
    const response = await post(payload({ email, website: 'spam' }));
    assert.strictEqual(response.status, 200);
    assert.strictEqual(response.body, JSON.stringify({ success: true }));
    assert.strictEqual(mock.calls.length, 0);
    assert.strictEqual(mock.inserts.length, 0);
    assert.strictEqual(mock.getHits('email_3600', emailKey(email)), 3);
  });

  await test('honeypot returns generic success without rate-limit secret configuration', async () => {
    global.__env.RATE_LIMIT_PEPPER = '';
    const response = await post(payload({ email: 'no-pepper-honeypot@example.com', website: 'spam' }));
    assert.strictEqual(response.status, 200);
    assert.strictEqual(response.body, JSON.stringify({ success: true }));
    assert.strictEqual(mock.calls.length, 0);
    assert.strictEqual(mock.inserts.length, 0);
  });

  await test('untrusted IP mode skips IP buckets and ignores IP headers', async () => {
    const ip = ipKey(IP);
    mock.setHits('ip_600', ip, 5);
    mock.setHits('ip_3600', ip, 20);
    const response = await post(payload({ email: 'no-ip-limit@example.com' }), {
      ip: '198.51.100.200',
      forwardedFor: '192.0.2.1',
    });
    assert.strictEqual(response.status, 200);
    assert.strictEqual(mock.calls.length, 1);
    assert.strictEqual(mock.calls[0].args.p_ip_600_key, null);
    assert.strictEqual(mock.calls[0].args.p_ip_3600_key, null);
    assert.strictEqual(mock.getHits('ip_600', ip), 5);
    assert.strictEqual(mock.getHits('ip_3600', ip), 20);
  });

  await test('missing pepper fails closed without RPC or insert', async () => {
    global.__env.RATE_LIMIT_PEPPER = '';
    const response = await post(payload({ email: 'no-pepper@example.com' }));
    assert.strictEqual(response.status, 500);
    assert.strictEqual(mock.calls.length, 0);
    assert.strictEqual(mock.inserts.length, 0);
  });

  await test('short pepper fails closed without RPC or insert', async () => {
    global.__env.RATE_LIMIT_PEPPER = 'short';
    const response = await post(payload({ email: 'short-pepper@example.com' }));
    assert.strictEqual(response.status, 500);
    assert.strictEqual(mock.calls.length, 0);
    assert.strictEqual(mock.inserts.length, 0);
  });

  await test('RPC failure returns 503 without insert', async () => {
    mock.failRpc = true;
    const response = await post(payload({ email: 'rpc-failure@example.com' }));
    assert.strictEqual(response.status, 503);
    assert.strictEqual(mock.inserts.length, 0);
  });

  await test('existing validation and response compatibility', async () => {
    let response = await post('{bad');
    assert.strictEqual(response.status, 400);

    response = await post(payload({ email: 'invalid' }), { origin: 'https://evil.example' });
    assert.strictEqual(response.status, 403);

    response = await post(payload(), { method: 'GET' });
    assert.strictEqual(response.status, 405);

    response = await post(payload(), { contentType: 'text/plain' });
    assert.strictEqual(response.status, 415);

    response = await post('x'.repeat(20_000));
    assert.strictEqual(response.status, 413);

    response = await post(payload({ email: 'invalid@example.com' }));
    assert.strictEqual(response.status, 200);

    response = await post(payload({ email: 'not-an-email' }));
    assert.strictEqual(response.status, 400);

    response = await postChunked(['a'.repeat(10_000), 'a'.repeat(10_000), 'a'.repeat(10_000)]);
    assert.strictEqual(response.status, 413);
  });

  await test('concurrent same-email requests allow three and reject seven', async () => {
    const email = 'concurrent@example.com';
    const responses = await Promise.all(
      Array.from({ length: 10 }, () => post(payload({ email }))),
    );
    const statuses = responses.map((response) => response.status);
    assert.strictEqual(statuses.filter((status) => status === 200).length, 3);
    assert.strictEqual(statuses.filter((status) => status === 429).length, 7);
    assert.strictEqual(mock.getHits('email_3600', emailKey(email)), 3);
    assert.strictEqual(mock.inserts.length, 3);
  });

  await test('RPC model allows multiple buckets atomically', async () => {
    const ip = fakeKey('ip');
    const email = fakeKey('email');
    const result = await mock.rpc('check_contact_rate_limit', {
      p_ip_600_key: ip,
      p_ip_3600_key: null,
      p_email_key: email,
    });
    assert.strictEqual(result.data.allowed, true);
    assert.strictEqual(mock.getHits('ip_600', ip), 1);
    assert.strictEqual(mock.getHits('email_3600', email), 1);
  });

  await test('RPC model rejects without partial quota consumption', async () => {
    const ip = fakeKey('ip-over');
    const email = fakeKey('email-under');
    mock.setHits('ip_600', ip, 5);
    const result = await mock.rpc('check_contact_rate_limit', {
      p_ip_600_key: ip,
      p_ip_3600_key: null,
      p_email_key: email,
    });
    assert.strictEqual(result.data.allowed, false);
    assert.ok(result.data.retry_after_seconds > 0);
    assert.strictEqual(mock.getHits('ip_600', ip), 5);
    assert.strictEqual(mock.getHits('email_3600', email), 0);
  });

  await test('RPC model returns the maximum retry across rejecting buckets', async () => {
    const ip = fakeKey('ip-max');
    const email = fakeKey('email-max');
    mock.setHits('ip_600', ip, 5);
    mock.setHits('email_3600', email, 3);
    const result = await mock.rpc('check_contact_rate_limit', {
      p_ip_600_key: ip,
      p_ip_3600_key: null,
      p_email_key: email,
    });
    assert.strictEqual(result.data.allowed, false);
    const now = Math.floor(Date.now() / 1000);
    const ipWindow = Math.floor(now / 600) * 600;
    const emailWindow = Math.floor(now / 3600) * 3600;
    const expected = Math.max(ipWindow + 600 - now, emailWindow + 3600 - now);
    assert.ok(Math.abs(result.data.retry_after_seconds - expected) <= 2);
    assert.strictEqual(mock.getHits('ip_600', ip), 5);
    assert.strictEqual(mock.getHits('email_3600', email), 3);
  });

  await test('RPC model uses deterministic bucket order and serializes concurrency', async () => {
    const ip = fakeKey('ip-order');
    const email = fakeKey('email-order');
    await mock.rpc('check_contact_rate_limit', {
      p_ip_600_key: ip,
      p_ip_3600_key: null,
      p_email_key: email,
    });
    assert.deepStrictEqual(mock.lastEvaluationOrder, ['ip_600', 'email_3600']);

    mock.reset();
    const email2 = fakeKey('email-concurrent');
    const responses = await Promise.all(
      Array.from({ length: 10 }, () =>
        mock.rpc('check_contact_rate_limit', {
          p_ip_600_key: null,
          p_ip_3600_key: null,
          p_email_key: email2,
        }),
      ),
    );
    assert.strictEqual(responses.filter((result) => result.data.allowed).length, 3);
    assert.strictEqual(mock.getHits('email_3600', email2), 3);
  });

  await test('migration keeps the prior migration intact and adds one atomic RPC', async () => {
    assert.match(migrated, /check_contact_rate_limit/);
    assert.match(migrated, /security definer/);
    assert.match(migrated, /search_path = pg_catalog/);
    assert.match(migrated, /revoke all on table public\.contact_rate_limits\s+from public, anon, authenticated, service_role/);
    assert.match(migrated, /grant execute on function public\.check_contact_rate_limit\(text, text, text\)\s+to service_role/);
    assert.doesNotMatch(migrated, /global_3600/);
    assert.doesNotMatch(migrated, /\b300\b/);
    assert.match(original, /increment_contact_rate_limit/);
    assert.match(original, /revoke all on table public\.contact_rate_limits\s+from public, anon, authenticated/);
    assert.doesNotMatch(migrated, /global_3600/);
    assert.doesNotMatch(migrated, /\b300\b/);
    assert.match(migrated, /'ip_600'/);
    assert.match(migrated, /'ip_3600'/);
    assert.match(migrated, /'email_3600'/);
  });

  await test('messages subject migration adds a separate optional subject column', async () => {
    assert.match(subjectMigration, /alter table public\.messages/i);
    assert.match(subjectMigration, /add column if not exists subject text not null default ''/i);
    assert.match(subjectMigration, /char_length\(btrim\(subject\)\) <= 160/i);
  });

  await test('function source has no IP header trust, global limit, or service-key pepper fallback', async () => {
    const fn = source;
    assert.doesNotMatch(fn, /cf-connecting-ip|x-forwarded-for|getClientIp/);
    assert.doesNotMatch(fn, /global_3600|increment_contact_rate_limit/);
    assert.doesNotMatch(fn, /RATE_LIMIT_PEPPER'\) \|\|\s*serviceKey/);
    assert.doesNotMatch(fn, /RESEND_API_KEY|CONTACT_TO|CONTACT_FROM|api\.resend\.com/i);
    assert.match(fn, /const pepper = readRateLimitPepper\(\);/);
    assert.match(fn, /function readRateLimitPepper/);
    const honeypotAt = fn.indexOf('if (valid.website)');
  const rpcAt = fn.indexOf('enforceRateLimit(supabase, buildRateLimitKeys(emailKey))');
  assert.ok(honeypotAt > 0, 'honeypot check not found');
  assert.ok(rpcAt > honeypotAt, 'honeypot check must precede the rate-limit RPC');
  });

  const failed = results.filter((result) => !result.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  if (failed.length > 0) process.exitCode = 1;
  global.__server?.closeAllConnections?.();
  global.__server?.close();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
