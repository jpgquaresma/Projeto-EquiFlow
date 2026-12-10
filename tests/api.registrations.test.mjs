import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PassThrough } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { createRegistrationsHandler } from '../api/registrations.js';
import statusHandler, { createRegistrationsHandler as createStatusHandler } from '../api/registrations/status.js';
import { createServerHandler } from '../server.mjs';
import {
  batchUpdateRegistrationStatusInCloud,
  deleteRegistrationInCloud,
  fetchRegistrationsFromCloud,
  flushPendingSyncQueue,
  saveRegistrationToCloud,
  updateRegistrationStatusInCloud,
} from '../src/services/cloudRegistrations.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function invokeHandler(handler, { method = 'GET', url = '/api/registrations', headers = {}, body, query } = {}) {
  return new Promise((resolve) => {
    const responseHeaders = {};
    const chunks = [];
    const req = {
      method,
      url,
      headers: Object.fromEntries(
        Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])
      ),
      body,
      query,
      async *[Symbol.asyncIterator]() {
        if (body !== undefined && typeof body === 'string') {
          yield Buffer.from(body);
        }
      },
    };
    const res = new PassThrough();
    res.statusCode = 200;
    res.setHeader = (k, v) => {
      responseHeaders[k.toLowerCase()] = String(v);
    };
    res.getHeader = (k) => responseHeaders[k.toLowerCase()];
    res.on('data', (chunk) => {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    });
    res.on('finish', () => {
      const text = Buffer.concat(chunks).toString('utf-8');
      let json = null;
      try {
        json = text ? JSON.parse(text) : null;
      } catch {
        json = null;
      }
      resolve({
        status: res.statusCode,
        headers: responseHeaders,
        text,
        json,
      });
    });

    Promise.resolve(handler(req, res)).catch((err) => {
      resolve({ status: 500, headers: responseHeaders, text: String(err), json: null });
    });
  });
}

function invokeRawServer(serverHandler, { method = 'GET', url = '/', headers = {}, body } = {}) {
  return invokeHandler(serverHandler, {
    method,
    url,
    headers: { host: 'localhost:5173', ...headers },
    body: body !== undefined && typeof body !== 'string' ? JSON.stringify(body) : body,
  });
}

function createMockUpstashFetch({ failMode = false, delayMs = 0 } = {}) {
  const hashes = new Map();
  const strings = new Map();
  const sets = new Map();
  const ntfyCalls = [];

  function getHash(key) {
    if (!hashes.has(key)) hashes.set(key, new Map());
    return hashes.get(key);
  }

  function getSet(key) {
    if (!sets.has(key)) sets.set(key, new Set());
    return sets.get(key);
  }

  const fetchImpl = async (url, init = {}) => {
    if (String(url).startsWith('https://ntfy.sh/')) {
      ntfyCalls.push({ url, init });
      // Validate ByteString HTTP headers like real fetch() does
      new Headers(init.headers || {});
      return new Response('ok', { status: 200 });
    }

    if (delayMs > 0) {
      await new Promise((r) => setTimeout(r, delayMs));
    }

    if (failMode) {
      return new Response('Upstream Redis failure', { status: 500 });
    }

    assert.equal(init.method, 'POST');
    assert.equal(init.headers.Authorization, 'Bearer test-kv-token');
    const commands = JSON.parse(init.body);
    const results = commands.map(([cmd, ...args]) => {
      if (cmd === 'HVALS') {
        return { result: Array.from(getHash(args[0]).values()) };
      }
      if (cmd === 'HGET') {
        const [key, field] = args;
        return { result: getHash(key).get(field) ?? null };
      }
      if (cmd === 'HMGET') {
        const [key, ...fields] = args;
        const hash = getHash(key);
        return { result: fields.map((f) => hash.get(f) ?? null) };
      }
      if (cmd === 'HSET') {
        const [key, field, value] = args;
        getHash(key).set(field, value);
        return { result: 1 };
      }
      if (cmd === 'HSETNX') {
        const [key, field, value] = args;
        const hash = getHash(key);
        if (hash.has(field)) return { result: 0 };
        hash.set(field, value);
        return { result: 1 };
      }
      if (cmd === 'HDEL') {
        const [key, field] = args;
        return { result: getHash(key).delete(field) ? 1 : 0 };
      }
      if (cmd === 'GET') {
        return { result: strings.get(args[0]) ?? null };
      }
      if (cmd === 'SET') {
        strings.set(args[0], args[1]);
        return { result: 'OK' };
      }
      if (cmd === 'SMEMBERS') {
        return { result: Array.from(getSet(args[0])) };
      }
      if (cmd === 'SADD') {
        getSet(args[0]).add(args[1]);
        return { result: 1 };
      }
      if (cmd === 'SREM') {
        return { result: getSet(args[0]).delete(args[1]) ? 1 : 0 };
      }
      return { error: `Unsupported command ${cmd}` };
    });

    return new Response(JSON.stringify(results), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  return {
    fetchImpl,
    ntfyCalls,
    get hash() {
      return getHash('equiflow:registrations:v1');
    },
    get deletedIds() {
      return getSet('equiflow:registrations:deleted_ids');
    },
  };
}

test('api/registrations/status.js re-exports the shared handler', () => {
  assert.equal(typeof statusHandler, 'function');
  assert.equal(typeof createStatusHandler, 'function');
});

test('unconfigured storage returns HTTP 500 STORAGE_NOT_CONFIGURED with no-store headers', async () => {
  const handler = createRegistrationsHandler({ env: {} });
  const res = await invokeHandler(handler, { method: 'GET' });

  assert.equal(res.status, 500);
  assert.equal(res.json.code, 'STORAGE_NOT_CONFIGURED');
  assert.match(res.headers['cache-control'], /no-store/);
  assert.equal(res.headers['x-equiflow-storage-backend'], 'unconfigured');
  assert.equal(res.headers['x-equiflow-store-initialized'], 'false');
});

test('Upstash Redis adapter handles full GET/POST/PUT/batch PUT/DELETE lifecycle and edge cases', async () => {
  const { fetchImpl, ntfyCalls } = createMockUpstashFetch();
  const handler = createRegistrationsHandler({
    env: {
      KV_REST_API_URL: 'https://example.upstash.io',
      KV_REST_API_TOKEN: 'test-kv-token',
      ADMIN_PIN: '1304',
    },
    fetchImpl,
  });

  // 1. Initial GET is uninitialized []
  const g0 = await invokeHandler(handler, { method: 'GET' });
  assert.equal(g0.status, 200);
  assert.deepEqual(g0.json, []);
  assert.equal(g0.headers['x-equiflow-store-initialized'], 'false');
  assert.equal(g0.headers['x-equiflow-storage-backend'], 'upstash-redis');
  assert.match(g0.headers['cache-control'], /no-store/);

  // 2. Validation errors
  const badJson = await invokeHandler(handler, { method: 'POST', body: '{invalid' });
  assert.equal(badJson.status, 400);

  const missingName = await invokeHandler(handler, {
    method: 'POST',
    body: { id: 'usr-bad-1', name: '   ' },
  });
  assert.equal(missingName.status, 400);

  // 3. POST two empty-email users must NOT overwrite each other
  const pEmpty1 = await invokeHandler(handler, {
    method: 'POST',
    body: {
      id: 'usr-noemail-1',
      name: 'Sem Email Um',
      email: '',
      createdAtIso: '2026-11-20T10:00:00.000Z',
    },
  });
  assert.equal(pEmpty1.status, 201);
  assert.equal(ntfyCalls.length, 1);

  const pEmpty2 = await invokeHandler(handler, {
    method: 'POST',
    body: {
      id: 'usr-noemail-2',
      name: 'Sem Email Dois',
      email: '   ',
      createdAtIso: '2026-11-21T10:00:00.000Z',
    },
  });
  assert.equal(pEmpty2.status, 201);

  // 4. POST with email + case-insensitive email dedup
  const pEmail1 = await invokeHandler(handler, {
    method: 'POST',
    body: {
      id: 'usr-email-1',
      name: 'Joana Silva',
      email: 'Joana@EquiFlow.pt',
      createdAtIso: '2026-11-22T10:00:00.000Z',
    },
  });
  assert.equal(pEmail1.status, 201);

  const pEmailDup = await invokeHandler(handler, {
    method: 'POST',
    body: {
      id: 'usr-email-2',
      name: 'Joana Silva Atualizada',
      email: 'joana@equiflow.pt',
      createdAtIso: '2026-11-23T10:00:00.000Z',
    },
  });
  assert.equal(pEmailDup.status, 200);

  // 5. GET sorts newest-first and preserves both empty-email users
  const g1 = await invokeHandler(handler, { method: 'GET' });
  assert.equal(g1.status, 200);
  assert.equal(g1.headers['x-equiflow-store-initialized'], 'true');
  assert.deepEqual(
    g1.json.map((u) => u.id),
    ['usr-email-2', 'usr-noemail-2', 'usr-noemail-1']
  );

  // 6. PUT requires valid x-admin-pin
  const putNoPin = await invokeHandler(handler, {
    method: 'PUT',
    body: { userId: 'usr-email-2', accessStatus: 'aprovado' },
  });
  assert.equal(putNoPin.status, 401);

  const putBadPin = await invokeHandler(handler, {
    method: 'PUT',
    headers: { 'x-admin-pin': '9999' },
    body: { userId: 'usr-email-2', accessStatus: 'aprovado' },
  });
  assert.equal(putBadPin.status, 401);

  // 7. Single PUT with PIN + whitelisted fields + 404 for unknown user
  const putSingle = await invokeHandler(handler, {
    method: 'PUT',
    headers: { 'x-admin-pin': '1304' },
    body: {
      userId: 'usr-email-2',
      accessStatus: 'aprovado',
      identityVerified: true,
      isVip: true,
    },
  });
  assert.equal(putSingle.status, 200);
  assert.equal(putSingle.json.success, true);
  assert.equal(putSingle.json.updated.length, 1);
  assert.equal(putSingle.json.updated[0].accessStatus, 'aprovado');
  assert.equal(putSingle.json.updated[0].identityVerified, true);
  assert.equal(putSingle.json.updated[0].isVip, true);

  const putMissing = await invokeHandler(handler, {
    method: 'PUT',
    headers: { 'x-admin-pin': '1304' },
    body: { userId: 'does-not-exist', accessStatus: 'aprovado' },
  });
  assert.equal(putMissing.status, 404);

  // 8. Batch PUT via /api/registrations/status wrapper
  const statusApi = createStatusHandler({
    env: {
      UPSTASH_REDIS_REST_URL: 'https://example.upstash.io',
      UPSTASH_REDIS_REST_TOKEN: 'test-kv-token',
    },
    fetchImpl,
  });
  const putBatch = await invokeHandler(statusApi, {
    method: 'PUT',
    url: '/api/registrations/status',
    headers: { 'x-admin-pin': '1304' },
    body: { userIds: ['usr-noemail-1', 'usr-noemail-2'], accessStatus: 'aprovado' },
  });
  assert.equal(putBatch.status, 200);
  assert.equal(putBatch.json.updated.length, 2);
  assert.ok(putBatch.json.updated.every((u) => u.accessStatus === 'aprovado'));

  // 9. DELETE requires PIN, requires id, and keeps store initialized when empty
  const delNoPin = await invokeHandler(handler, {
    method: 'DELETE',
    url: '/api/registrations?id=usr-email-2',
  });
  assert.equal(delNoPin.status, 401);

  const delMissingId = await invokeHandler(handler, {
    method: 'DELETE',
    url: '/api/registrations',
    headers: { 'x-admin-pin': '1304' },
  });
  assert.equal(delMissingId.status, 400);

  for (const id of ['usr-email-2', 'usr-noemail-1', 'usr-noemail-2']) {
    const delOk = await invokeHandler(handler, {
      method: 'DELETE',
      url: `/api/registrations?id=${id}`,
      headers: { 'x-admin-pin': '1304' },
    });
    assert.equal(delOk.status, 200);
    assert.deepEqual(delOk.json, { success: true, id });
  }

  const gAfterDeleteAll = await invokeHandler(handler, { method: 'GET' });
  assert.equal(gAfterDeleteAll.status, 200);
  assert.deepEqual(gAfterDeleteAll.json, []);
  assert.equal(gAfterDeleteAll.headers['x-equiflow-store-initialized'], 'true');

  // 10. Unsupported method -> 405
  const patchRes = await invokeHandler(handler, { method: 'PATCH' });
  assert.equal(patchRes.status, 405);
});

test('upstream storage 500 propagates HTTP 500 instead of fake 200 []', async () => {
  const { fetchImpl } = createMockUpstashFetch({ failMode: true });
  const handler = createRegistrationsHandler({
    env: {
      KV_REST_API_URL: 'https://example.upstash.io',
      KV_REST_API_TOKEN: 'test-kv-token',
    },
    fetchImpl,
  });

  const res = await invokeHandler(handler, { method: 'GET' });
  assert.equal(res.status, 500);
  assert.equal(res.json.code, 'STORAGE_ERROR');
});

function createMockBlobFetch({ delayMs = 0, initialBlobs = {} } = {}) {
  const blobs = new Map(Object.entries(initialBlobs));
  const seenPutHeaders = [];

  const fetchImpl = async (url, init = {}) => {
    if (delayMs > 0) {
      await new Promise((r) => setTimeout(r, delayMs));
    }
    const u = String(url);
    if (u.startsWith('https://blob.vercel-storage.com?')) {
      assert.equal(init.headers['x-api-version'], '7');
      const parsed = new URL(u);
      const prefix = parsed.searchParams.get('prefix') || '';
      const matched = [];
      for (const pathname of blobs.keys()) {
        if (pathname.startsWith(prefix)) {
          matched.push({
            pathname,
            url: `https://blob.vercel-storage.com/${pathname}`,
            downloadUrl: `https://blob.vercel-storage.com/download/${pathname}`,
          });
        }
      }
      return new Response(JSON.stringify({ blobs: matched, hasMore: false }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (u.startsWith('https://blob.vercel-storage.com/download/')) {
      const parsed = new URL(u);
      const pathname = parsed.pathname.replace(/^\/download\//, '');
      if (!blobs.has(pathname)) {
        return new Response('Not Found', { status: 404 });
      }
      return new Response(blobs.get(pathname), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (u === 'https://blob.vercel-storage.com/delete' && init.method === 'POST') {
      assert.equal(init.headers['x-api-version'], '7');
      const body = JSON.parse(init.body);
      for (const targetUrl of body.urls || []) {
        const parsed = new URL(targetUrl);
        const pathname = parsed.pathname.replace(/^\/(download\/)?/, '');
        blobs.delete(pathname);
      }
      return new Response(JSON.stringify({ deleted: body.urls || [] }), { status: 200 });
    }
    if (u.startsWith('https://blob.vercel-storage.com/') && init.method === 'PUT') {
      const parsed = new URL(u);
      const pathname = parsed.pathname.replace(/^\//, '');
      seenPutHeaders.push(init.headers);
      blobs.set(pathname, init.body);
      return new Response(JSON.stringify({ url: u, pathname }), { status: 200 });
    }
    throw new Error(`Unexpected Blob URL: ${init.method || 'GET'} ${u}`);
  };

  return { fetchImpl, blobs, seenPutHeaders };
}

test('Vercel Blob adapter sends v7 no-cache overwrite headers, supports per-user CRUD, /delete, and legacy migration', async () => {
  const { fetchImpl, seenPutHeaders, blobs } = createMockBlobFetch({
    initialBlobs: {
      'equiflow/registrations.json': JSON.stringify({
        initialized: true,
        deletedIds: ['usr-old-deleted'],
        users: [
          {
            id: 'usr-legacy-blob',
            name: 'Legacy Blob',
            email: 'legacy@blob.pt',
            accessStatus: 'pendente',
            createdAtIso: '2026-11-10T10:00:00.000Z',
          },
        ],
      }),
    },
  });

  const handler = createRegistrationsHandler({
    env: { BLOB_READ_WRITE_TOKEN: 'blob-token-123', DISABLE_NTFY: '1' },
    fetchImpl,
  });

  // Legacy read works prior to first write
  const gLegacy = await invokeHandler(handler, { method: 'GET' });
  assert.equal(gLegacy.status, 200);
  assert.deepEqual(
    gLegacy.json.map((u) => u.id),
    ['usr-legacy-blob']
  );

  // POST creates per-user blob + migrates legacy blob and deletes equiflow/registrations.json
  const postRes = await invokeHandler(handler, {
    method: 'POST',
    body: {
      id: 'usr-blob-1',
      name: 'Beatriz Blob',
      email: 'beatriz@blob.pt',
      createdAtIso: '2026-11-20T10:00:00.000Z',
    },
  });
  assert.equal(postRes.status, 201);
  assert.ok(seenPutHeaders.length >= 1);
  assert.equal(seenPutHeaders[0]['x-api-version'], '7');
  assert.equal(seenPutHeaders[0]['x-add-random-suffix'], '0');
  assert.equal(seenPutHeaders[0]['x-allow-overwrite'], '1');
  assert.equal(seenPutHeaders[0]['x-cache-control-max-age'], '0');
  assert.equal(blobs.has('equiflow/registrations.json'), false);
  assert.equal(blobs.has('equiflow/registrations/users/usr-blob-1.json'), true);
  assert.equal(blobs.has('equiflow/registrations/users/usr-legacy-blob.json'), true);

  const getRes = await invokeHandler(handler, { method: 'GET' });
  assert.equal(getRes.status, 200);
  assert.equal(getRes.headers['x-equiflow-storage-backend'], 'vercel-blob');
  assert.deepEqual(
    getRes.json.map((u) => u.id),
    ['usr-blob-1', 'usr-legacy-blob']
  );

  // DELETE removes per-user blob and keeps tombstone
  const delRes = await invokeHandler(handler, {
    method: 'DELETE',
    url: '/api/registrations?id=usr-legacy-blob',
    headers: { 'x-admin-pin': '1304' },
  });
  assert.equal(delRes.status, 200);
  assert.equal(blobs.has('equiflow/registrations/users/usr-legacy-blob.json'), false);
  assert.equal(blobs.has('equiflow/registrations/deleted/usr-legacy-blob.json'), true);
});

test('Vercel Blob adapter preserves all records under concurrent empty-email POSTs and concurrent PUT + POST', async () => {
  const { fetchImpl } = createMockBlobFetch({ delayMs: 12 });
  const handler = createRegistrationsHandler({
    env: { BLOB_READ_WRITE_TOKEN: 'blob-token-123', DISABLE_NTFY: '1' },
    fetchImpl,
  });

  // Concurrent empty/whitespace/missing email POSTs must all persist (3/3)
  const [p1, p2, p3] = await Promise.all([
    invokeHandler(handler, {
      method: 'POST',
      body: { id: 'c-1', name: 'Concorrente Um', email: '', createdAtIso: '2026-11-28T10:00:01.000Z' },
    }),
    invokeHandler(handler, {
      method: 'POST',
      body: { id: 'c-2', name: 'Concorrente Dois', email: '   ', createdAtIso: '2026-11-28T10:00:02.000Z' },
    }),
    invokeHandler(handler, {
      method: 'POST',
      body: { id: 'c-3', name: 'Concorrente Tres', createdAtIso: '2026-11-28T10:00:03.000Z' },
    }),
  ]);
  assert.equal(p1.status, 201);
  assert.equal(p2.status, 201);
  assert.equal(p3.status, 201);

  const gAfterPost = await invokeHandler(handler, { method: 'GET' });
  assert.deepEqual(
    gAfterPost.json.map((u) => u.id),
    ['c-3', 'c-2', 'c-1']
  );

  // Concurrent PUT (approve c-1) + POST (new c-4) must both persist without lost update
  const [putRes, postRes] = await Promise.all([
    invokeHandler(handler, {
      method: 'PUT',
      headers: { 'x-admin-pin': '1304' },
      body: { userId: 'c-1', accessStatus: 'aprovado' },
    }),
    invokeHandler(handler, {
      method: 'POST',
      body: { id: 'c-4', name: 'Concorrente Quatro', email: 'c4@test.pt', createdAtIso: '2026-11-28T10:00:04.000Z' },
    }),
  ]);
  assert.equal(putRes.status, 200);
  assert.equal(postRes.status, 201);

  const gAfterRace = await invokeHandler(handler, { method: 'GET' });
  assert.equal(gAfterRace.json.length, 4);
  assert.equal(gAfterRace.json.find((u) => u.id === 'c-1')?.accessStatus, 'aprovado');
  assert.equal(gAfterRace.json.find((u) => u.id === 'c-4')?.accessStatus, 'pendente');
});

function createMockSupabaseFetch({ delayMs = 0 } = {}) {
  const rows = new Map();
  const appState = new Map();

  const fetchImpl = async (url, init = {}) => {
    if (delayMs > 0) {
      await new Promise((r) => setTimeout(r, delayMs));
    }
    const u = new URL(String(url));
    assert.equal(init.headers.apikey, 'sb-service-role-secret');
    assert.equal(init.headers.Authorization, 'Bearer sb-service-role-secret');

    if (u.pathname === '/rest/v1/registrations') {
      if (!init.method || init.method === 'GET') {
        const idFilter = u.searchParams.get('id');
        const emailFilter = u.searchParams.get('email');
        let list = Array.from(rows.values());
        if (idFilter?.startsWith('eq.')) {
          const targetId = decodeURIComponent(idFilter.slice(3));
          list = list.filter((r) => r.id === targetId);
        } else if (idFilter?.startsWith('in.(')) {
          const ids = idFilter
            .slice(4, -1)
            .split(',')
            .map((x) => decodeURIComponent(x.replace(/^"|"$/g, '')));
          list = list.filter((r) => ids.includes(r.id));
        } else if (emailFilter?.startsWith('ilike.')) {
          const targetEmail = decodeURIComponent(emailFilter.slice(6)).toLowerCase();
          list = list.filter((r) => r.email.toLowerCase() === targetEmail);
        }
        return new Response(JSON.stringify(list), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (init.method === 'POST') {
        const body = JSON.parse(init.body);
        const items = Array.isArray(body) ? body : [body];
        // Enforce uniq_registrations_email_lower constraint
        for (const item of items) {
          const emailLower = (item.email || '').trim().toLowerCase();
          if (emailLower) {
            for (const existingRow of rows.values()) {
              if (
                existingRow.id !== item.id &&
                (existingRow.email || '').trim().toLowerCase() === emailLower
              ) {
                return new Response(
                  JSON.stringify({ message: 'duplicate key value violates unique constraint uniq_registrations_email_lower' }),
                  { status: 409, headers: { 'Content-Type': 'application/json' } }
                );
              }
            }
          }
        }
        for (const item of items) {
          rows.set(item.id, item);
        }
        return new Response(JSON.stringify(items), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (init.method === 'DELETE') {
        const idFilter = u.searchParams.get('id') || '';
        const targetId = decodeURIComponent(idFilter.replace(/^eq\./, ''));
        const deleted = rows.has(targetId) ? [rows.get(targetId)] : [];
        rows.delete(targetId);
        return new Response(JSON.stringify(deleted), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    if (u.pathname === '/rest/v1/app_state') {
      if (!init.method || init.method === 'GET') {
        return new Response(JSON.stringify(Array.from(appState.values())), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (init.method === 'POST') {
        const items = JSON.parse(init.body);
        for (const item of items) {
          appState.set(item.key, item);
        }
        return new Response(JSON.stringify(items), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    throw new Error(`Unexpected Supabase request: ${init.method || 'GET'} ${u.pathname}${u.search}`);
  };

  return { fetchImpl, rows, appState };
}

test('Supabase PostgREST adapter reads/writes registrations and app_state with service role key', async () => {
  const { fetchImpl } = createMockSupabaseFetch();

  const handler = createRegistrationsHandler({
    env: {
      SUPABASE_URL: 'https://demo.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'sb-service-role-secret',
      DISABLE_NTFY: '1',
    },
    fetchImpl,
  });

  const postRes = await invokeHandler(handler, {
    method: 'POST',
    body: { id: 'usr-sb-1', name: 'Carlos Supabase', email: 'carlos@sb.pt' },
  });
  assert.equal(postRes.status, 201);

  const putRes = await invokeHandler(handler, {
    method: 'PUT',
    headers: { 'x-admin-pin': '1304' },
    body: { userIds: ['usr-sb-1'], accessStatus: 'aprovado' },
  });
  assert.equal(putRes.status, 200);
  assert.equal(putRes.json.updated[0].accessStatus, 'aprovado');

  const delRes = await invokeHandler(handler, {
    method: 'DELETE',
    url: '/api/registrations?id=usr-sb-1',
    headers: { 'x-admin-pin': '1304' },
  });
  assert.equal(delRes.status, 200);

  const getRes = await invokeHandler(handler, { method: 'GET' });
  assert.equal(getRes.status, 200);
  assert.equal(getRes.headers['x-equiflow-storage-backend'], 'supabase');
  assert.equal(getRes.headers['x-equiflow-store-initialized'], 'true');
  assert.deepEqual(getRes.json, []);
});

test('server.mjs parity: /api/registrations, /api/registrations/status, legacy array migration, /sw.js headers, and 404 JSON', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'equiflow-server-test-'));
  const tmpDataFile = path.join(tmpDir, 'registrations.json');

  // Seed legacy top-level array file without createdAtIso
  fs.writeFileSync(
    tmpDataFile,
    JSON.stringify([
      {
        id: 'usr-legacy-1',
        name: 'Legacy User',
        role: 'Cavaleiro',
        email: 'legacy@equiflow.pt',
        accessStatus: 'pendente',
      },
    ]),
    'utf-8'
  );

  const serverHandler = createServerHandler({
    dataFile: tmpDataFile,
    distDir: path.join(ROOT_DIR, 'dist'),
    env: { ADMIN_PIN: '1304', DISABLE_NTFY: '1' },
    notify: false,
  });

  try {
    // 1. GET legacy array normalized
    const g1 = await invokeRawServer(serverHandler, { method: 'GET', url: '/api/registrations' });
    assert.equal(g1.status, 200);
    assert.match(g1.headers['cache-control'] || '', /no-store/);
    assert.equal(g1.headers['x-equiflow-store-initialized'], 'true');
    assert.equal(g1.json.length, 1);
    assert.equal(g1.json[0].id, 'usr-legacy-1');

    // 2. Two-session flow: Context A submits mobile registration -> Context B (Admin PIN 1304) sees it first and approves it
    const p1 = await invokeRawServer(serverHandler, {
      method: 'POST',
      url: '/api/registrations',
      headers: { 'content-type': 'application/json' },
      body: {
        id: 'usr-mobile-1',
        name: 'Mobile Rider',
        role: 'Cavaleiro',
        email: 'mobile@equiflow.pt',
      },
    });
    assert.equal(p1.status, 201);
    assert.equal(p1.json.success, true);
    assert.ok(p1.json.user.createdAtIso);

    // Context B reads fresh list (newest first)
    const gAdmin = await invokeRawServer(serverHandler, { method: 'GET', url: '/api/registrations' });
    assert.equal(gAdmin.json[0].id, 'usr-mobile-1');
    assert.equal(gAdmin.json[0].accessStatus, 'pendente');

    // 3. PUT /api/registrations/status without PIN -> 401
    const putNoPin = await invokeRawServer(serverHandler, {
      method: 'PUT',
      url: '/api/registrations/status',
      headers: { 'content-type': 'application/json' },
      body: { userId: 'usr-mobile-1', accessStatus: 'aprovado' },
    });
    assert.equal(putNoPin.status, 401);

    // 4. Batch PUT /api/registrations with PIN -> 200
    const putBatch = await invokeRawServer(serverHandler, {
      method: 'PUT',
      url: '/api/registrations',
      headers: {
        'content-type': 'application/json',
        'x-admin-pin': '1304',
      },
      body: {
        userIds: ['usr-legacy-1', 'usr-mobile-1'],
        accessStatus: 'aprovado',
      },
    });
    assert.equal(putBatch.status, 200);
    assert.equal(putBatch.json.updated.length, 2);

    // Context A refreshes and detects approval
    const gContextA = await invokeRawServer(serverHandler, { method: 'GET', url: '/api/registrations' });
    const approvedUser = gContextA.json.find((u) => u.id === 'usr-mobile-1');
    assert.equal(approvedUser.accessStatus, 'aprovado');

    // 5. Unknown /api/* returns 404 JSON (never index.html)
    const unknownApi = await invokeRawServer(serverHandler, { method: 'GET', url: '/api/nonexistent' });
    assert.equal(unknownApi.status, 404);
    assert.match(unknownApi.headers['content-type'] || '', /application\/json/);

    // 6. Static dist/sw.js has no-cache and excludes /api/ & bumps cache to equiflow-pwa-v2
    const swRes = await invokeRawServer(serverHandler, { method: 'GET', url: '/sw.js' });
    assert.equal(swRes.status, 200);
    assert.match(swRes.headers['cache-control'] || '', /no-cache/);
    assert.match(swRes.text, /equiflow-pwa-v\d+/);
    assert.match(swRes.text, /startsWith\('\/api\/'\)/);

    // 7. Root / serves built SPA index.html
    const rootRes = await invokeRawServer(serverHandler, { method: 'GET', url: '/' });
    assert.equal(rootRes.status, 200);
    assert.match(rootRes.headers['content-type'] || '', /text\/html/);
    assert.match(rootRes.text, /EquiFlow/);

    // 8. DELETE with PIN persists tombstone and removes record
    const delRes = await invokeRawServer(serverHandler, {
      method: 'DELETE',
      url: '/api/registrations?id=usr-legacy-1',
      headers: { 'x-admin-pin': '1304' },
    });
    assert.equal(delRes.status, 200);

    const g2 = await invokeRawServer(serverHandler, { method: 'GET', url: '/api/registrations' });
    assert.deepEqual(
      g2.json.map((u) => u.id),
      ['usr-mobile-1']
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

function createStorageMock() {
  const store = new Map();
  return {
    getItem(k) {
      return store.has(k) ? store.get(k) : null;
    },
    setItem(k, v) {
      store.set(k, String(v));
    },
    removeItem(k) {
      store.delete(k);
    },
    clear() {
      store.clear();
    },
  };
}

test('cloudRegistrations.ts two-profile multi-device sync, offline queue flush, PIN enforcement, and delete non-resurrection', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'equiflow-client-sync-'));
  const tmpDataFile = path.join(tmpDir, 'registrations.json');
  const serverHandler = createServerHandler({
    dataFile: tmpDataFile,
    distDir: path.join(ROOT_DIR, 'dist'),
    env: { ADMIN_PIN: '1304', DISABLE_NTFY: '1' },
    notify: false,
  });

  const origWindow = globalThis.window;
  const origLocalStorage = globalThis.localStorage;
  const origSessionStorage = globalThis.sessionStorage;
  const origFetch = globalThis.fetch;

  const profileA = { local: createStorageMock(), session: createStorageMock() };
  const profileB = { local: createStorageMock(), session: createStorageMock() };
  let offlineMode = false;

  function activateProfile(profile) {
    globalThis.window = globalThis;
    globalThis.localStorage = profile.local;
    globalThis.sessionStorage = profile.session;
  }

  globalThis.fetch = async (url, init = {}) => {
    if (offlineMode) {
      throw new Error('Simulated offline network');
    }
    const res = await invokeRawServer(serverHandler, {
      method: init.method || 'GET',
      url: String(url),
      headers: init.headers || {},
      body: init.body,
    });
    return new Response(res.text, {
      status: res.status,
      headers: res.headers,
    });
  };

  const mockSeed = [
    {
      id: 'usr-seed-1',
      name: 'Seed User',
      role: 'Cavaleiro',
      subTitle: 'Seed',
      email: 'seed@equiflow.pt',
      phone: '+351 910 000 000',
      city: 'Lisboa',
      region: 'Lisboa & Tejo',
      avatar: '',
      paymentMethod: 'MB WAY',
      paymentVerified: true,
      identityVerified: true,
      experienceVerified: true,
      isVip: false,
      registeredAt: 'Hoje',
      createdAtIso: '2026-11-01T10:00:00.000Z',
      accessStatus: 'aprovado',
    },
  ];

  try {
    // 1. Profile A submits offline -> queued in equiflow_pending_sync
    activateProfile(profileA);
    offlineMode = true;
    const offlineUser = {
      ...mockSeed[0],
      id: 'usr-offline-1',
      name: 'Offline Rider',
      email: 'offline@equiflow.pt',
      createdAtIso: '2026-11-28T09:00:00.000Z',
      accessStatus: 'pendente',
    };
    const offlineSave = await saveRegistrationToCloud(offlineUser);
    assert.equal(offlineSave.ok, false);
    assert.equal(offlineSave.queued, true);
    assert.ok(profileA.local.getItem('equiflow_pending_sync'));

    // 2. Profile A comes online and fetches -> flushes offline queue to server
    offlineMode = false;
    const fetchA1 = await fetchRegistrationsFromCloud(mockSeed);
    assert.equal(fetchA1.ok, true);
    assert.equal(profileA.local.getItem('equiflow_pending_sync'), null);
    assert.deepEqual(
      fetchA1.users.map((u) => u.id),
      ['usr-offline-1']
    );

    // 3. Profile A submits online registration
    const mobileUser = {
      ...mockSeed[0],
      id: 'usr-mobile-2',
      name: 'Mobile Rider 2',
      email: 'mobile2@equiflow.pt',
      createdAtIso: '2026-11-28T10:00:00.000Z',
      accessStatus: 'pendente',
    };
    const onlineSave = await saveRegistrationToCloud(mobileUser);
    assert.equal(onlineSave.ok, true);
    assert.equal(onlineSave.synced, true);

    // 4. Profile B (isolated browser) fetches -> sees mobileUser newest-first
    activateProfile(profileB);
    const fetchB1 = await fetchRegistrationsFromCloud(mockSeed);
    assert.equal(fetchB1.ok, true);
    assert.deepEqual(
      fetchB1.users.map((u) => u.id),
      ['usr-mobile-2', 'usr-offline-1']
    );

    // 5. Profile B without PIN gets 401 (never silent true)
    const noPinUpdate = await updateRegistrationStatusInCloud('usr-mobile-2', 'aprovado');
    assert.equal(noPinUpdate.ok, false);
    assert.equal(noPinUpdate.status, 401);

    // 6. Profile B unlocks PIN 1304 and batch-approves both pending users
    profileB.session.setItem('equiflow_admin_pin', '1304');
    const batchRes = await batchUpdateRegistrationStatusInCloud(
      ['usr-mobile-2', 'usr-offline-1'],
      'aprovado'
    );
    assert.equal(batchRes.ok, true);
    assert.equal(batchRes.synced, true);

    // 7. Profile A refreshes -> sees approved status
    activateProfile(profileA);
    const fetchA2 = await fetchRegistrationsFromCloud(mockSeed);
    assert.equal(
      fetchA2.users.find((u) => u.id === 'usr-mobile-2')?.accessStatus,
      'aprovado'
    );

    // 8. Profile B deletes both users -> Profile A does NOT resurrect them or mockSeed
    activateProfile(profileB);
    const del1 = await deleteRegistrationInCloud('usr-mobile-2');
    const del2 = await deleteRegistrationInCloud('usr-offline-1');
    assert.equal(del1.ok, true);
    assert.equal(del2.ok, true);

    activateProfile(profileA);
    const fetchA3 = await fetchRegistrationsFromCloud(mockSeed);
    assert.equal(fetchA3.ok, true);
    assert.deepEqual(fetchA3.users, []);
  } finally {
    globalThis.window = origWindow;
    globalThis.localStorage = origLocalStorage;
    globalThis.sessionStorage = origSessionStorage;
    globalThis.fetch = origFetch;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Upstash & Supabase converge concurrent case-variant email POSTs to 1 canonical record', async () => {
  // 1. Upstash concurrent case-variant email dedup
  const upstashMock = createMockUpstashFetch({ delayMs: 12 });
  const upstashHandler = createRegistrationsHandler({
    env: {
      KV_REST_API_URL: 'https://example.upstash.io',
      KV_REST_API_TOKEN: 'test-kv-token',
      DISABLE_NTFY: '1',
    },
    fetchImpl: upstashMock.fetchImpl,
  });

  await Promise.all([
    invokeHandler(upstashHandler, {
      method: 'POST',
      body: { id: 'ca-1', name: 'Ana Um', email: 'Ana@Test.pt' },
    }),
    invokeHandler(upstashHandler, {
      method: 'POST',
      body: { id: 'ca-2', name: 'Ana Dois', email: 'ana@test.pt' },
    }),
  ]);
  const upstashList = await invokeHandler(upstashHandler, { method: 'GET' });
  assert.equal(upstashList.status, 200);
  assert.equal(upstashList.json.length, 1);

  // 2. Supabase concurrent case-variant email dedup (409 conflict retry-merge)
  const sbMock = createMockSupabaseFetch({ delayMs: 12 });
  const sbHandler = createRegistrationsHandler({
    env: {
      SUPABASE_URL: 'https://demo.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'sb-service-role-secret',
      DISABLE_NTFY: '1',
    },
    fetchImpl: sbMock.fetchImpl,
  });

  const [sbRes1, sbRes2] = await Promise.all([
    invokeHandler(sbHandler, {
      method: 'POST',
      body: { id: 'sb-ca-1', name: 'Ana Um', email: 'Ana@Test.pt' },
    }),
    invokeHandler(sbHandler, {
      method: 'POST',
      body: { id: 'sb-ca-2', name: 'Ana Dois', email: 'ana@test.pt' },
    }),
  ]);
  assert.ok(sbRes1.status === 200 || sbRes1.status === 201);
  assert.ok(sbRes2.status === 200 || sbRes2.status === 201);
  const sbList = await invokeHandler(sbHandler, { method: 'GET' });
  assert.equal(sbList.status, 200);
  assert.equal(sbList.json.length, 1);
});

test('API validation & security: PUT blank name -> 400, unauthenticated POST forces pendente/non-VIP, ntfy sanitizes emoji/CRLF', async () => {
  const { fetchImpl, ntfyCalls } = createMockUpstashFetch();
  const handler = createRegistrationsHandler({
    env: {
      KV_REST_API_URL: 'https://example.upstash.io',
      KV_REST_API_TOKEN: 'test-kv-token',
      ADMIN_PIN: '1304',
    },
    fetchImpl,
  });

  // 1. Unauthenticated POST attempting self-approval/VIP/prototype keys is sanitized
  const unauthPost = await invokeHandler(handler, {
    method: 'POST',
    body: JSON.stringify({
      id: 'usr-sec-1',
      name: 'Joana 🐎 €\r\nTeste',
      role: 'Cavaleiro',
      email: 'sec@test.pt',
      accessStatus: 'aprovado',
      isVip: true,
      identityVerified: true,
      experienceVerified: true,
      __proto__: { polluted: true },
      constructor: { bad: true },
    }),
  });
  assert.equal(unauthPost.status, 201);
  assert.equal(unauthPost.json.user.accessStatus, 'pendente');
  assert.equal(unauthPost.json.user.isVip, false);
  assert.equal(unauthPost.json.user.identityVerified, false);
  assert.equal(unauthPost.json.user.experienceVerified, false);
  assert.equal(Object.prototype.hasOwnProperty.call(unauthPost.json.user, 'constructor'), false);
  assert.equal(ntfyCalls.length, 1);
  assert.doesNotMatch(ntfyCalls[0].init.headers.Title, /[\r\n🐎€]/u);

  // 1b. Official site self-registration auto-approves accessStatus while still stripping VIP/verified flags
  const officialPost = await invokeHandler(handler, {
    method: 'POST',
    body: JSON.stringify({
      id: 'usr-official-1',
      name: 'Maria Oficial',
      role: 'Cavaleiro',
      email: 'maria.oficial@test.pt',
      registrationSource: 'official_site',
      isVip: true,
      identityVerified: true,
    }),
  });
  assert.equal(officialPost.status, 201);
  assert.equal(officialPost.json.user.accessStatus, 'aprovado');
  assert.equal(officialPost.json.user.isVip, false);
  assert.equal(officialPost.json.user.identityVerified, false);

  // 1c. Instagram bio registration stays pendente even if registrationSource is spoofed
  const instaPost = await invokeHandler(handler, {
    method: 'POST',
    body: JSON.stringify({
      id: 'usr-insta-999',
      name: 'Lead Instagram',
      role: 'Cavaleiro',
      email: 'lead.insta@test.pt',
      registrationSource: 'official_site',
    }),
  });
  assert.equal(instaPost.status, 201);
  assert.equal(instaPost.json.user.accessStatus, 'pendente');

  // 2. Authenticated POST with valid x-admin-pin preserves aprovado & isVip
  const authPost = await invokeHandler(handler, {
    method: 'POST',
    headers: { 'x-admin-pin': '1304' },
    body: {
      id: 'usr-sec-2',
      name: 'Admin Created',
      email: 'admin-created@test.pt',
      accessStatus: 'aprovado',
      isVip: true,
      identityVerified: true,
      experienceVerified: true,
    },
  });
  assert.equal(authPost.status, 201);
  assert.equal(authPost.json.user.accessStatus, 'aprovado');
  assert.equal(authPost.json.user.isVip, true);
  assert.equal(authPost.json.user.identityVerified, true);
  assert.equal(authPost.json.user.experienceVerified, true);

  // 3. PUT blank name -> 400; invalid horsesCount -> 400
  const blankNamePut = await invokeHandler(handler, {
    method: 'PUT',
    headers: { 'x-admin-pin': '1304' },
    body: { userId: 'usr-sec-1', name: '   ' },
  });
  assert.equal(blankNamePut.status, 400);

  const badHorsesPut = await invokeHandler(handler, {
    method: 'PUT',
    headers: { 'x-admin-pin': '1304' },
    body: { userId: 'usr-sec-1', horsesCount: 0 },
  });
  assert.equal(badHorsesPut.status, 400);
});

test('cloudRegistrations.ts: single-flight flush + live-queue reconciliation, 401 admin retention, and 400 localStorage rollback', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'equiflow-client-edge-'));
  const tmpDataFile = path.join(tmpDir, 'registrations.json');
  const serverHandler = createServerHandler({
    dataFile: tmpDataFile,
    distDir: path.join(ROOT_DIR, 'dist'),
    env: { ADMIN_PIN: '1304', DISABLE_NTFY: '1' },
    notify: false,
  });

  const origWindow = globalThis.window;
  const origLocalStorage = globalThis.localStorage;
  const origSessionStorage = globalThis.sessionStorage;
  const origFetch = globalThis.fetch;

  const storage = { local: createStorageMock(), session: createStorageMock() };
  globalThis.window = globalThis;
  globalThis.localStorage = storage.local;
  globalThis.sessionStorage = storage.session;

  let networkDown = false;
  let delayNextPostMs = 0;
  let postCount = 0;

  globalThis.fetch = async (url, init = {}) => {
    if (networkDown) {
      throw new Error('Offline');
    }
    if ((init.method || 'GET') === 'POST') {
      postCount += 1;
      if (delayNextPostMs > 0) {
        const d = delayNextPostMs;
        delayNextPostMs = 0;
        await new Promise((r) => setTimeout(r, d));
      }
    }
    const res = await invokeRawServer(serverHandler, {
      method: init.method || 'GET',
      url: String(url),
      headers: init.headers || {},
      body: init.body,
    });
    return new Response(res.text, {
      status: res.status,
      headers: res.headers,
    });
  };

  try {
    // 1. HTTP 400 must NOT leak rejected user into localStorage['equiflow_registered_users']
    const badRes = await saveRegistrationToCloud({
      id: 'usr-bad-400',
      name: '   ',
      role: 'Cavaleiro',
      subTitle: 'Test',
      email: 'bad@test.pt',
      phone: '+351 910 000 000',
      city: 'Lisboa',
      region: 'Lisboa & Tejo',
      avatar: '',
      paymentMethod: 'MB WAY',
      paymentVerified: true,
      identityVerified: false,
      experienceVerified: false,
      isVip: false,
      registeredAt: 'Hoje',
      accessStatus: 'pendente',
    });
    assert.equal(badRes.ok, false);
    assert.equal(badRes.queued, false);
    assert.equal(badRes.status, 400);
    const localAfter400 = JSON.parse(storage.local.getItem('equiflow_registered_users') || '[]');
    assert.equal(localAfter400.some((u) => u.id === 'usr-bad-400'), false);

    // 2. Concurrent flushPendingSyncQueue() + offline saveRegistrationToCloud() retains newly queued item
    networkDown = true;
    await saveRegistrationToCloud({
      id: 'usr-race-1',
      name: 'Race Um',
      role: 'Cavaleiro',
      subTitle: 'Test',
      email: 'race1@test.pt',
      phone: '+351 910 000 001',
      city: 'Lisboa',
      region: 'Lisboa & Tejo',
      avatar: '',
      paymentMethod: 'MB WAY',
      paymentVerified: true,
      identityVerified: false,
      experienceVerified: false,
      isVip: false,
      registeredAt: 'Hoje',
      createdAtIso: '2026-11-28T10:00:00.000Z',
      accessStatus: 'pendente',
    });

    networkDown = false;
    delayNextPostMs = 40;
    postCount = 0;

    // Two concurrent flushes share single-flight promise
    const flushP1 = flushPendingSyncQueue();
    const flushP2 = flushPendingSyncQueue();

    // Mid-flight, network drops and a second user is queued offline
    await new Promise((r) => setTimeout(r, 10));
    networkDown = true;
    await saveRegistrationToCloud({
      id: 'usr-race-2',
      name: 'Race Dois',
      role: 'Cavaleiro',
      subTitle: 'Test',
      email: 'race2@test.pt',
      phone: '+351 910 000 002',
      city: 'Lisboa',
      region: 'Lisboa & Tejo',
      avatar: '',
      paymentMethod: 'MB WAY',
      paymentVerified: true,
      identityVerified: false,
      experienceVerified: false,
      isVip: false,
      registeredAt: 'Hoje',
      createdAtIso: '2026-11-28T10:01:00.000Z',
      accessStatus: 'pendente',
    });

    const [f1, f2] = await Promise.all([flushP1, flushP2]);
    assert.equal(postCount, 1);
    assert.deepEqual(f1, f2);
    assert.equal(f1.flushed, 1);
    const queueMid = JSON.parse(storage.local.getItem('equiflow_pending_sync') || '[]');
    assert.deepEqual(
      queueMid.map((q) => q.id),
      ['usr-race-2']
    );

    // Flush remaining usr-race-2
    networkDown = false;
    const flushRace2 = await flushPendingSyncQueue();
    assert.equal(flushRace2.flushed, 1);
    assert.equal(storage.local.getItem('equiflow_pending_sync'), null);

    // 3. Admin PUT queued offline is retained when PIN is missing or 401, and flushes once PIN is provided
    networkDown = true;
    storage.session.setItem('equiflow_admin_pin', '1304');
    const queuedApprove = await updateRegistrationStatusInCloud('usr-race-1', 'aprovado');
    assert.equal(queuedApprove.queued, true);

    // Simulate reload in new tab (sessionStorage cleared, wrong/missing PIN)
    networkDown = false;
    storage.session.removeItem('equiflow_admin_pin');
    const flushNoPin = await flushPendingSyncQueue();
    assert.equal(flushNoPin.flushed, 0);
    assert.equal(flushNoPin.remaining, 1);

    const flushWrongPin = await flushPendingSyncQueue('9999');
    assert.equal(flushWrongPin.flushed, 0);
    assert.equal(flushWrongPin.remaining, 1);

    // Admin unlocks PIN 1304 -> queued approval flushes cleanly
    const flushValidPin = await flushPendingSyncQueue('1304');
    assert.equal(flushValidPin.flushed, 1);
    assert.equal(flushValidPin.remaining, 0);
    assert.equal(storage.local.getItem('equiflow_pending_sync'), null);

    const verifiedList = await fetchRegistrationsFromCloud([]);
    assert.equal(
      verifiedList.users.find((u) => u.id === 'usr-race-1')?.accessStatus,
      'aprovado'
    );
  } finally {
    globalThis.window = origWindow;
    globalThis.localStorage = origLocalStorage;
    globalThis.sessionStorage = origSessionStorage;
    globalThis.fetch = origFetch;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
