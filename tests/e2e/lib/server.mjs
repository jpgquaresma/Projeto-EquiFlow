import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, execFileSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
export const DEFAULT_DIST_DIR = path.join(REPO_ROOT, 'dist');
export const DEFAULT_SEED_FILE = path.join(REPO_ROOT, 'data', 'registrations.json');
export const DEFAULT_ADMIN_PIN = process.env.ADMIN_PIN || '1304';

export function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case '.html':
      return 'text/html; charset=utf-8';
    case '.js':
    case '.mjs':
      return 'application/javascript; charset=utf-8';
    case '.css':
      return 'text/css; charset=utf-8';
    case '.json':
      return 'application/json; charset=utf-8';
    case '.png':
      return 'image/png';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.svg':
      return 'image/svg+xml';
    case '.ico':
      return 'image/x-icon';
    case '.webp':
      return 'image/webp';
    case '.mp4':
      return 'video/mp4';
    case '.woff':
      return 'font/woff';
    case '.woff2':
      return 'font/woff2';
    default:
      return 'application/octet-stream';
  }
}

export function sortRegistrationsNewestFirst(users) {
  if (!Array.isArray(users)) return [];
  return [...users].sort((a, b) => {
    const parsedA = a?.createdAtIso ? Date.parse(a.createdAtIso) : 0;
    const parsedB = b?.createdAtIso ? Date.parse(b.createdAtIso) : 0;
    const ta = Number.isFinite(parsedA) ? parsedA : 0;
    const tb = Number.isFinite(parsedB) ? parsedB : 0;
    if (tb !== ta) {
      return tb - ta;
    }
    return 0;
  });
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, max-age=0',
    Pragma: 'no-cache',
    ...extraHeaders,
  });
  res.end(body);
}

export function createIsolatedRequestHandler(options = {}) {
  const distDir = options.distDir || DEFAULT_DIST_DIR;
  const dataFile = options.dataFile;
  const adminPin = String(options.adminPin || DEFAULT_ADMIN_PIN);

  if (!dataFile) {
    throw new Error('createIsolatedRequestHandler requires options.dataFile');
  }

  const readStore = () => {
    if (!fs.existsSync(dataFile)) return [];
    const content = fs.readFileSync(dataFile, 'utf8');
    const parsed = JSON.parse(content);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.users)) return parsed.users;
    return [];
  };

  const writeStore = (users) => {
    fs.mkdirSync(path.dirname(dataFile), { recursive: true });
    fs.writeFileSync(dataFile, JSON.stringify(users, null, 2), 'utf8');
  };

  const checkAdminPin = (req) => {
    const rawHeader = req.headers?.['x-admin-pin'] ?? req.headers?.['X-Admin-Pin'];
    const pin = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
    return String(pin || '').trim() === adminPin;
  };

  return async function handleRequest(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-pin');

    if (req.method === 'OPTIONS') {
      res.writeHead(204, { 'Cache-Control': 'no-store, max-age=0' });
      res.end();
      return;
    }

    const hostHeader = req.headers?.host || '127.0.0.1';
    const parsedUrl = new URL(req.url || '/', `http://${hostHeader}`);
    const pathname = parsedUrl.pathname;

    if (pathname === '/api/registrations' || pathname === '/api/registrations/status') {
      if (req.method === 'GET' && pathname === '/api/registrations') {
        try {
          const users = sortRegistrationsNewestFirst(readStore());
          sendJson(res, 200, users);
        } catch (err) {
          sendJson(res, 500, { error: err?.message || 'Storage read error' });
        }
        return;
      }

      if (req.method === 'POST' && pathname === '/api/registrations') {
        try {
          const body = await readJsonBody(req);
          const id = typeof body?.id === 'string' ? body.id.trim() : '';
          const name = typeof body?.name === 'string' ? body.name.trim() : '';
          if (!id || !name) {
            sendJson(res, 400, { error: 'Campos obrigatórios em falta: id e name' });
            return;
          }

          const newEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
          const userRecord = {
            ...body,
            id,
            name,
            createdAtIso: body.createdAtIso || new Date().toISOString(),
          };

          const current = readStore();
          const existed = current.some((u) => u.id === id);
          const filtered = current.filter((u) => {
            if (u.id === id) return false;
            const existingEmail = typeof u.email === 'string' ? u.email.trim().toLowerCase() : '';
            if (newEmail && existingEmail && existingEmail === newEmail) return false;
            return true;
          });

          const updated = [userRecord, ...filtered];
          writeStore(updated);
          sendJson(res, existed ? 200 : 201, {
            success: true,
            count: updated.length,
            user: userRecord,
          });
        } catch (err) {
          const status = err?.message === 'Invalid JSON body' ? 400 : 500;
          sendJson(res, status, { error: err?.message || 'Failed to persist registration' });
        }
        return;
      }

      if (req.method === 'PUT') {
        if (!checkAdminPin(req)) {
          sendJson(res, 401, { error: 'PIN de administrador inválido ou em falta.' });
          return;
        }
        try {
          const body = await readJsonBody(req);
          const current = readStore();
          const updatedRecords = [];

          if (Array.isArray(body?.userIds)) {
            const targetSet = new Set(body.userIds.map(String));
            const nextList = current.map((u) => {
              if (!targetSet.has(u.id)) return u;
              const nextUser = {
                ...u,
                ...(body.accessStatus !== undefined ? { accessStatus: body.accessStatus } : {}),
                ...(body.identityVerified !== undefined ? { identityVerified: body.identityVerified } : {}),
                ...(body.experienceVerified !== undefined ? { experienceVerified: body.experienceVerified } : {}),
                ...(body.isVip !== undefined ? { isVip: body.isVip } : {}),
              };
              updatedRecords.push(nextUser);
              return nextUser;
            });
            writeStore(nextList);
            sendJson(res, 200, {
              success: true,
              count: nextList.length,
              updated: updatedRecords,
            });
            return;
          }

          const targetId = typeof body?.userId === 'string' ? body.userId.trim() : '';
          if (!targetId) {
            sendJson(res, 400, { error: 'userId ou userIds obrigatório.' });
            return;
          }

          const { userId: _ignored, id: _ignoredId, ...restFields } = body;
          const nextList = current.map((u) => {
            if (u.id !== targetId) return u;
            const nextUser = { ...u, ...restFields };
            updatedRecords.push(nextUser);
            return nextUser;
          });

          if (updatedRecords.length === 0) {
            sendJson(res, 404, { error: `Utilizador ${targetId} não encontrado.` });
            return;
          }

          writeStore(nextList);
          sendJson(res, 200, {
            success: true,
            count: nextList.length,
            updated: updatedRecords,
          });
        } catch (err) {
          const status = err?.message === 'Invalid JSON body' ? 400 : 500;
          sendJson(res, status, { error: err?.message || 'Failed to update registration' });
        }
        return;
      }

      if (req.method === 'DELETE' && pathname === '/api/registrations') {
        if (!checkAdminPin(req)) {
          sendJson(res, 401, { error: 'PIN de administrador inválido ou em falta.' });
          return;
        }
        const targetId = parsedUrl.searchParams.get('id')?.trim();
        if (!targetId) {
          sendJson(res, 400, { error: 'Parâmetro id obrigatório.' });
          return;
        }
        try {
          const current = readStore();
          const nextList = current.filter((u) => u.id !== targetId);
          if (nextList.length === current.length) {
            sendJson(res, 404, { error: `Utilizador ${targetId} não encontrado.` });
            return;
          }
          writeStore(nextList);
          sendJson(res, 200, { success: true, id: targetId });
        } catch (err) {
          sendJson(res, 500, { error: err?.message || 'Failed to delete registration' });
        }
        return;
      }

      sendJson(res, 405, { error: 'Method not allowed' });
      return;
    }

    // Static file serving from dist/ with SPA fallback
    const rawPathname = String(req.url || '/').split('?')[0];
    let decodedRaw = rawPathname;
    try {
      decodedRaw = decodeURIComponent(rawPathname);
    } catch {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bad Request');
      return;
    }
    if (decodedRaw.split('/').includes('..') || decodedRaw.includes('\\')) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }

    let relativePath = '/';
    try {
      relativePath = decodeURIComponent(pathname);
    } catch {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bad Request');
      return;
    }
    if (relativePath === '/') relativePath = '/index.html';

    const resolvedDist = path.resolve(distDir);
    const filePath = path.resolve(resolvedDist, `.${relativePath}`);
    if (filePath !== resolvedDist && !filePath.startsWith(`${resolvedDist}${path.sep}`)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }

    let serveTarget = filePath;
    if (!fs.existsSync(serveTarget) || !fs.statSync(serveTarget).isFile()) {
      serveTarget = path.join(resolvedDist, 'index.html');
    }

    if (!fs.existsSync(serveTarget)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('dist/index.html not found — run npm run build first.');
      return;
    }

    const mime = getMimeType(serveTarget);
    const content = fs.readFileSync(serveTarget);
    res.writeHead(200, {
      'Content-Type': mime,
      ...(path.basename(serveTarget) === 'sw.js' ? { 'Cache-Control': 'no-cache' } : {}),
    });
    res.end(content);
  };
}

export async function cleanupTestUsers(
  baseUrl,
  userIds = [],
  adminPin = DEFAULT_ADMIN_PIN,
  testEmails = []
) {
  const results = [];
  const deletedIds = new Set();

  for (const id of userIds) {
    if (!id || deletedIds.has(id)) continue;
    deletedIds.add(id);
    try {
      const target = new URL(`/api/registrations?id=${encodeURIComponent(id)}`, baseUrl).toString();
      const res = await fetch(target, {
        method: 'DELETE',
        headers: { 'x-admin-pin': adminPin },
      });
      results.push({ id, status: res.status, ok: res.ok });
    } catch (err) {
      results.push({ id, status: 0, ok: false, error: err?.message });
    }
  }

  // Sweep any leaked test-domain (@equiflow-test.pt) or tracked-email records
  // created before trackUserId() was reached in a failing test.
  try {
    const emailSet = new Set(
      (testEmails || []).map((e) => String(e || '').trim().toLowerCase()).filter(Boolean)
    );
    const listRes = await fetch(new URL('/api/registrations', baseUrl).toString());
    if (listRes.ok) {
      const list = await listRes.json();
      if (Array.isArray(list)) {
        for (const u of list) {
          if (!u?.id || deletedIds.has(u.id)) continue;
          const email = String(u.email || '').trim().toLowerCase();
          if (email.endsWith('@equiflow-test.pt') || (email && emailSet.has(email))) {
            deletedIds.add(u.id);
            try {
              const target = new URL(
                `/api/registrations?id=${encodeURIComponent(u.id)}`,
                baseUrl
              ).toString();
              const delRes = await fetch(target, {
                method: 'DELETE',
                headers: { 'x-admin-pin': adminPin },
              });
              results.push({ id: u.id, status: delRes.status, ok: delRes.ok });
            } catch (err) {
              results.push({ id: u.id, status: 0, ok: false, error: err?.message });
            }
          }
        }
      }
    }
  } catch {
    // Ignore sweep errors during teardown
  }

  return results;
}

async function waitForHttpReady(url, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Retry until ready
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for server at ${url}`);
}

export async function startE2EServer(options = {}) {
  const externalUrl = options.baseUrl ?? process.env.E2E_BASE_URL;
  if (externalUrl && String(externalUrl).trim()) {
    const normalized = String(externalUrl).trim().replace(/\/+$/, '');
    return {
      baseUrl: normalized,
      mode: 'external',
      close: async () => {},
      cleanupUsers: (ids, emails) => cleanupTestUsers(normalized, ids, options.adminPin, emails),
    };
  }

  const serverMode = options.serverMode ?? process.env.E2E_SERVER_MODE ?? 'isolated';

  if (serverMode === 'server-mjs') {
    const backup = fs.existsSync(DEFAULT_SEED_FILE)
      ? fs.readFileSync(DEFAULT_SEED_FILE, 'utf8')
      : null;

    const child = spawn(process.execPath, [path.join(REPO_ROOT, 'server.mjs')], {
      cwd: REPO_ROOT,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
      env: { ...process.env, DISABLE_NTFY: '1' },
    });

    const baseUrl = 'http://127.0.0.1:5173';
    const close = async () => {
      try {
        if (child.pid) {
          if (process.platform === 'win32') {
            execFileSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], {
              stdio: 'ignore',
            });
          } else {
            child.kill('SIGKILL');
          }
        }
      } catch {}
      if (backup !== null) {
        fs.writeFileSync(DEFAULT_SEED_FILE, backup, 'utf8');
      }
    };

    try {
      await waitForHttpReady(`${baseUrl}/api/registrations`, 12000);
      return {
        baseUrl,
        mode: 'server-mjs',
        close,
        cleanupUsers: (ids, emails) => cleanupTestUsers(baseUrl, ids, options.adminPin, emails),
      };
    } catch (err) {
      await close();
      throw err;
    }
  }

  // Default: isolated ephemeral 127.0.0.1:0 server with temp JSON file
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'equiflow-e2e-srv-'));
  const tempDataFile = path.join(tempDir, 'registrations.json');
  if (fs.existsSync(DEFAULT_SEED_FILE)) {
    fs.copyFileSync(DEFAULT_SEED_FILE, tempDataFile);
  } else {
    fs.writeFileSync(tempDataFile, '[]', 'utf8');
  }

  const handler = createIsolatedRequestHandler({
    distDir: options.distDir || DEFAULT_DIST_DIR,
    dataFile: tempDataFile,
    adminPin: options.adminPin || DEFAULT_ADMIN_PIN,
  });

  const server = http.createServer(handler);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      resolve();
    });
  });

  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  const baseUrl = `http://127.0.0.1:${port}`;

  return {
    baseUrl,
    mode: 'isolated',
    dataFile: tempDataFile,
    close: async () => {
      await new Promise((resolve) => server.close(() => resolve()));
      try {
        fs.rmSync(tempDir, { recursive: true, force: true });
      } catch {}
    },
    cleanupUsers: (ids, emails) => cleanupTestUsers(baseUrl, ids, options.adminPin, emails),
  };
}
