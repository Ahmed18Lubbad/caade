import 'dotenv/config';
import crypto from 'node:crypto';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { existsSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '../src/config/env.js';
import { prisma } from '../src/database/prisma.js';
import { promptHiddenPassword } from '../src/utils/password-prompt.js';

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = env.PORT;
const baseUrl = `http://127.0.0.1:${port}`;
const origin = env.CORS_ORIGIN.split(',')[0].trim();
const serverScript = path.join(backendRoot, 'dist/src/server.js');

class TestFailure extends Error {}

function fail(step: string, message: string): never {
  throw new TestFailure(`${step}: ${message}`);
}

function portInUse(targetPort: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.connect({ host: '127.0.0.1', port: targetPort });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => resolve(false));
  });
}

async function waitForHealth(timeoutMs: number, isExited: () => boolean): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (isExited()) return false;
    try {
      const response = await fetch(`${baseUrl}/health`);
      if (response.ok) return true;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  return false;
}

async function stopServer(server: ChildProcess | null): Promise<boolean> {
  if (server && server.exitCode === null) {
    server.kill('SIGTERM');
    await new Promise<void>((resolve) => {
      const timer = setTimeout(() => server.kill('SIGKILL'), 3000);
      server.once('exit', () => {
        clearTimeout(timer);
        resolve();
      });
    });
  }

  for (let attempt = 0; attempt < 30; attempt += 1) {
    if (!(await portInUse(port))) return true;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  return false;
}

function redactSecrets(value: string): string {
  return value
    .replace(
      /\b(access[_-]?token|refresh[_-]?token|client[_-]?secret|password(?:[_-]?hash)?|passwd|secret|token(?:Hash)?|api[_-]?key|authorization|session(?:Token)?|cookie|database[_-]?url|connection[_-]?string|admin[_-]?email)\b["']?\s*[=:]\s*["']?[^"'\s;,}]+/gi,
      '$1=***',
    )
    .replace(/\bAuthorization\s*:\s*Bearer\s+[^\s]+/gi, 'Authorization: Bearer ***')
    .replace(/\bBearer\s+[^\s]+/gi, 'Bearer ***')
    .replace(/\b[0-9a-f]{64}\b/gi, '***');
}

function printLogTail(label: string, content: string, maxLines = 40): void {
  const lines = content.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length === 0) {
    console.error(`${label}: (empty)`);
    return;
  }

  console.error(`${label} last ${Math.min(maxLines, lines.length)} line(s) (redacted):`);
  for (const line of lines.slice(-maxLines)) {
    console.error(`${label}| ${redactSecrets(line)}`);
  }
}

async function startServer(): Promise<ChildProcess> {
  if (await portInUse(port)) {
    throw new TestFailure(`portCheck: port ${port} is already in use; stop the existing backend and rerun`);
  }

  const npmCliCandidates = [
    process.env.npm_execpath,
    path.join(backendRoot, 'node_modules', 'npm', 'bin', 'npm-cli.js'),
    path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js'),
    path.join(path.dirname(process.execPath), '..', 'node_modules', 'npm', 'bin', 'npm-cli.js'),
  ].filter((candidate): candidate is string => candidate !== undefined && candidate.endsWith('.js') && existsSync(candidate));
  const npmCli = npmCliCandidates[0];
  if (!npmCli) {
    throw new TestFailure('build: unable to locate npm-cli.js without shell; run the test through npm');
  }

  const build = spawnSync(process.execPath, [npmCli, 'run', 'build'], {
    cwd: backendRoot,
    stdio: 'inherit',
  });
  if (build.error) {
    throw new TestFailure(`build: ${build.error.message}`);
  }
  if (build.status !== 0) throw new TestFailure('build: backend build failed');

  const serverOutput = { stdout: '', stderr: '' };
  const maxOutputBytes = 8192;
  const appendOutput = (stream: 'stdout' | 'stderr', chunk: string): void => {
    serverOutput[stream] = `${serverOutput[stream]}${chunk}`.slice(-maxOutputBytes);
  };

  const server = spawn(process.execPath, [serverScript], {
    cwd: backendRoot,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  server.stdout.setEncoding('utf8');
  server.stderr.setEncoding('utf8');
  server.stdout.on('data', (chunk: string) => appendOutput('stdout', chunk));
  server.stderr.on('data', (chunk: string) => appendOutput('stderr', chunk));
  let exited = false;
  let exitCode: number | null = null;
  let signalCode: NodeJS.Signals | null = null;
  server.once('exit', (code, signal) => {
    exited = true;
    exitCode = code;
    signalCode = signal;
  });

  const healthy = await waitForHealth(15000, () => exited);
  if (!healthy || exited) {
    const reason = exited
      ? `exitCode=${exitCode ?? 'null'} signalCode=${signalCode ?? 'null'}`
      : 'still running after 15000ms exitCode=null signalCode=null';
    console.error(`serverExit: ${reason}`);
    printLogTail('stdout', serverOutput.stdout);
    printLogTail('stderr', serverOutput.stderr);
    if (!exited) server.kill('SIGKILL');
    throw new TestFailure(`backendStartup: backend did not become ready on port ${port} (${reason})`);
  }

  return server;
}

interface HttpOptions {
  cookie?: string;
  body?: unknown;
  origin?: boolean;
}

async function http(method: string, pathname: string, options: HttpOptions = {}): Promise<Response> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['content-type'] = 'application/json';
  if (options.cookie) headers.cookie = `session=${options.cookie}`;
  if (options.origin) {
    headers.origin = origin;
    headers.referer = `${origin}/`;
  }

  try {
    return await fetch(`${baseUrl}${pathname}`, {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new TestFailure(`${method} ${pathname}: network request failed`);
  }
}

function sessionCookie(response: Response): { value: string; raw: string } {
  const headers = response.headers as Headers & { getSetCookie?: () => string[] };
  const cookies =
    typeof headers.getSetCookie === 'function'
      ? headers.getSetCookie()
      : response.headers.get('set-cookie')
        ? [response.headers.get('set-cookie') as string]
        : [];

  const raw = cookies.find((cookie) => cookie.startsWith('session='));
  if (!raw) fail('login', 'session cookie was not set');

  const pair = raw.split(';')[0] ?? '';
  const value = pair.slice('session='.length);
  if (!value) fail('login', 'session cookie value is empty');

  return { value, raw };
}

function printCookieAttributes(raw: string): void {
  const parts = raw.split(';').map((part) => part.trim());
  const attributes = parts.slice(1).map((part) => part.toLowerCase());
  const has = (name: string) => attributes.some((attribute) => attribute === name || attribute.startsWith(`${name}=`));
  const sameSite = attributes.find((attribute) => attribute.startsWith('samesite='));

  console.log(
    `cookie: name=session httpOnly=${has('httponly')} sameSite=${sameSite ?? 'none'} secure=${has('secure')} path=${has('path=/') ? '/' : 'not-set'} maxAge=${has('max-age') ? 'set' : 'not-set'} expires=${has('expires') ? 'set' : 'not-set'}`,
  );
}

async function runAuthTest(): Promise<void> {
  const password = await promptHiddenPassword('Admin password: ');
  if (password === null) {
    console.error('Cancelled. No changes were made.');
    process.exitCode = 1;
    return;
  }

  let cookie: string | null = null;
  let loggedOut = false;

  try {
    const loginResponse = await http('POST', '/api/v1/auth/login', {
      body: { email: env.ADMIN_EMAIL, password },
      origin: true,
    });
    if (loginResponse.status !== 200) fail('login', `HTTP ${loginResponse.status}`);

    const session = sessionCookie(loginResponse);
    cookie = session.value;
    printCookieAttributes(session.raw);
    console.log('login: 200');

    const tokenHash = crypto.createHash('sha256').update(cookie).digest('hex');
    const createdSession = await prisma.adminSession.findUnique({ where: { tokenHash } });
    if (!createdSession) fail('dbVerification', 'session row was not created');
    const ttlHours = Math.round((createdSession.expiresAt.getTime() - Date.now()) / 3600000);
    console.log(`serverSideTtlHours=${ttlHours}`);

    const sessionResponse = await http('GET', '/api/v1/auth/session', { cookie });
    if (sessionResponse.status !== 200) fail('session', `HTTP ${sessionResponse.status}`);
    const sessionBody = (await sessionResponse.json()) as { email?: string };
    if (sessionBody.email !== env.ADMIN_EMAIL) fail('session', 'authenticated email mismatch');
    console.log('session: 200 authenticatedEmailMatches=true');

    const protectedResponse = await http('GET', '/api/v1/admin/audit-logs', { cookie });
    if (protectedResponse.status !== 200) fail('protectedRoute', `HTTP ${protectedResponse.status}`);
    const protectedBody = (await protectedResponse.json()) as unknown;
    if (!Array.isArray(protectedBody)) fail('protectedRoute', 'response is not an array');
    console.log('protectedRoute: 200 readOnly=true');

    const logoutResponse = await http('POST', '/api/v1/auth/logout', { cookie, origin: true });
    if (logoutResponse.status !== 200) fail('logout', `HTTP ${logoutResponse.status}`);
    loggedOut = true;
    console.log('logout: 200');

    const afterLogoutResponse = await http('GET', '/api/v1/auth/session', { cookie });
    if (afterLogoutResponse.status !== 401) fail('sessionAfterLogout', `HTTP ${afterLogoutResponse.status}`);
    console.log('sessionAfterLogout: 401 invalidated=true');

    const revokedSession = await prisma.adminSession.findUnique({ where: { tokenHash } });
    if (!revokedSession) fail('dbVerification', 'session row no longer exists');
    if (!revokedSession.revokedAt) fail('dbVerification', 'session is not revoked');
    console.log('dbVerification: found=true revokedAtSet=true');
  } catch (error) {
    if (cookie && !loggedOut) {
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          const logoutResponse = await http('POST', '/api/v1/auth/logout', { cookie, origin: true });
          if (logoutResponse.status === 200) {
            loggedOut = true;
            break;
          }
        } catch {}
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
      if (!loggedOut) {
        console.error('Warning: cleanup logout failed; the test session may remain active until expiry.');
      }
    }

    const message = error instanceof TestFailure ? error.message : 'unexpected error';
    console.error(`FAILED: ${message}`);
    process.exitCode = 1;
  }
}

async function main(): Promise<void> {
  if (process.argv.length > 2) {
    console.error('This test does not accept passwords via arguments. Run it interactively in a terminal.');
    process.exitCode = 1;
    return;
  }

  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    console.error('Interactive terminal required. Run this in Windows Terminal or PowerShell from the backend directory.');
    process.exitCode = 1;
    return;
  }

  if (!existsSync(path.join(process.cwd(), 'src/server.ts')) || !existsSync(path.join(process.cwd(), '.env'))) {
    console.error('Run this script from the backend directory: cd backend');
    process.exitCode = 1;
    return;
  }

  let server: ChildProcess | null = null;
  let portFree = true;

  try {
    server = await startServer();
    await runAuthTest();
  } catch (error) {
    const message = error instanceof TestFailure ? error.message : 'unexpected error';
    console.error(`FAILED: ${message}`);
    process.exitCode = 1;
  } finally {
    portFree = await stopServer(server);
    try {
      await prisma.$disconnect();
    } catch {}
  }

  console.log(`port${port}Free=${portFree}`);
  if (!portFree) process.exitCode = 1;
}

main().catch((error) => {
  console.error(`FAILED: ${error instanceof TestFailure ? error.message : 'unexpected error'}`);
  process.exitCode = 1;
});