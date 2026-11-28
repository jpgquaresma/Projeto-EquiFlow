import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { fileURLToPath } from 'node:url';
import {
  extractWsUrlFromStderr,
  parseDevToolsActivePort,
  rectsOverlap,
  resolveTargetUrl,
} from './lib/cdp.mjs';
import {
  createIsolatedRequestHandler,
  getMimeType,
  sortRegistrationsNewestFirst,
  DEFAULT_DIST_DIR,
} from './lib/server.mjs';
import {
  computeGroomBookingTotals,
  normalizePtWhatsAppNumber,
} from './lib/helpers.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function createMockReqRes({ method = 'GET', url = '/', headers = {}, body = '' }) {
  const req = new EventEmitter();
  req.method = method;
  req.url = url;
  req.headers = { host: '127.0.0.1:0', ...headers };

  let statusCode = 200;
  const resHeaders = {};
  const chunks = [];
  let resolveDone;
  const done = new Promise((resolve) => {
    resolveDone = resolve;
  });

  const res = {
    setHeader(name, value) {
      resHeaders[String(name).toLowerCase()] = value;
    },
    writeHead(code, hdrs = {}) {
      statusCode = code;
      for (const [k, v] of Object.entries(hdrs)) {
        resHeaders[String(k).toLowerCase()] = v;
      }
    },
    end(chunk) {
      if (chunk !== undefined && chunk !== null) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      }
      resolveDone({
        status: statusCode,
        headers: resHeaders,
        text: () => Buffer.concat(chunks).toString('utf8'),
        json: () => JSON.parse(Buffer.concat(chunks).toString('utf8')),
      });
    },
  };

  queueMicrotask(() => {
    if (Array.isArray(body)) {
      for (const part of body) {
        req.emit('data', Buffer.isBuffer(part) ? part : Buffer.from(String(part)));
      }
    } else if (body) {
      req.emit('data', Buffer.from(String(body)));
    }
    req.emit('end');
  });

  return { req, res, done };
}

async function invokeHandler(handler, reqSpec) {
  const { req, res, done } = createMockReqRes(reqSpec);
  await handler(req, res);
  return await done;
}

function countTestsInFile(filePath) {
  const src = fs.readFileSync(filePath, 'utf8');
  const matches = src.match(/^\s*test\s*\(/gm);
  return matches ? matches.length : 0;
}

describe('EquiFlow E2E Harness Self-Test (Zero-TCP Offline)', () => {
  test('All E2E files use zero third-party dependencies (node:* and relative imports only)', () => {
    const files = [
      path.join(__dirname, 'lib', 'cdp.mjs'),
      path.join(__dirname, 'lib', 'server.mjs'),
      path.join(__dirname, 'lib', 'helpers.mjs'),
      path.join(__dirname, 'tier1-features.test.mjs'),
      path.join(__dirname, 'tier2-boundaries.test.mjs'),
      path.join(__dirname, 'tier3-combinations.test.mjs'),
      path.join(__dirname, 'tier4-journeys.test.mjs'),
      path.join(__dirname, 'self-test.mjs'),
      path.join(__dirname, 'run-all.mjs'),
    ];
    for (const file of files) {
      assert.equal(fs.existsSync(file), true, `Missing file: ${file}`);
      const content = fs.readFileSync(file, 'utf8');
      const imports = [...content.matchAll(/import\s+[\s\S]*?\s+from\s+['"]([^'"]+)['"]/g)].map(
        (m) => m[1]
      );
      for (const spec of imports) {
        const isBuiltinOrRelative = spec.startsWith('node:') || spec.startsWith('./') || spec.startsWith('../');
        assert.equal(isBuiltinOrRelative, true, `Disallowed non-builtin import "${spec}" in ${file}`);
      }
    }
  });

  test('Tier 1..4 test counts meet or exceed TEST_INFRA.md thresholds (60 / 60 / 12 / 6)', () => {
    const t1 = countTestsInFile(path.join(__dirname, 'tier1-features.test.mjs'));
    const t2 = countTestsInFile(path.join(__dirname, 'tier2-boundaries.test.mjs'));
    const t3 = countTestsInFile(path.join(__dirname, 'tier3-combinations.test.mjs'));
    const t4 = countTestsInFile(path.join(__dirname, 'tier4-journeys.test.mjs'));

    assert.ok(t1 >= 60, `Tier 1 count ${t1} < 60`);
    assert.ok(t2 >= 60, `Tier 2 count ${t2} < 60`);
    assert.ok(t3 >= 12, `Tier 3 count ${t3} < 12`);
    assert.ok(t4 >= 6, `Tier 4 count ${t4} < 6`);

    const infraPath =
      process.env.TEST_INFRA_PATH ||
      'C:\\Users\\carol\\.gemini\\antigravity\\brain\\606f07bc-097c-4482-a189-a05f59bfd662\\scratch\\.agents\\teamwork\\TEST_INFRA.md';
    if (fs.existsSync(infraPath)) {
      const md = fs.readFileSync(infraPath, 'utf8');
      assert.ok(md.includes(`| **Total** | **All 12 EquiFlow Features** | **${t1}** | **${t2}** | **${t3}** | **${t4}** |`));
    }
  });

  test('CDP pure helpers parse stderr WS URL, DevToolsActivePort, URLs, and rect overlaps', () => {
    assert.equal(
      extractWsUrlFromStderr('DevTools listening on ws://127.0.0.1:59022/devtools/browser/abc-123\r\n'),
      'ws://127.0.0.1:59022/devtools/browser/abc-123'
    );
    assert.equal(extractWsUrlFromStderr('DevTools listening on ws://127.0.0.1:5'), null);
    assert.equal(extractWsUrlFromStderr('noise only'), null);

    assert.equal(
      parseDevToolsActivePort('59023\n/devtools/browser/xyz-789\n'),
      'ws://127.0.0.1:59023/devtools/browser/xyz-789'
    );
    assert.equal(parseDevToolsActivePort('65536\n/devtools/browser/xyz\n'), null);
    assert.equal(parseDevToolsActivePort('0\n/devtools/browser/xyz\n'), null);
    assert.equal(parseDevToolsActivePort('bad'), null);

    assert.equal(resolveTargetUrl('/?admin', 'http://127.0.0.1:5173'), 'http://127.0.0.1:5173/?admin');

    assert.equal(
      rectsOverlap({ top: 0, left: 0, right: 100, bottom: 56, width: 100, height: 56 }, { top: 8, left: 10, right: 380, bottom: 68, width: 370, height: 60 }),
      true
    );
    assert.equal(
      rectsOverlap({ top: 0, left: 0, right: 100, bottom: 56, width: 100, height: 56 }, { top: 64, left: 10, right: 380, bottom: 120, width: 370, height: 56 }),
      false
    );
  });

  test('EquiFlow domain math & PT WhatsApp normalization helpers enforce contract', () => {
    const res = computeGroomBookingTotals({
      dailyRate: 35,
      rateUnit: 'cavalo',
      horsesCount: 2,
      days: 3,
      platformFee: 2,
    });
    assert.deepEqual(res, {
      days: 3,
      horsesCount: 2,
      subtotal: 210,
      platformFee: 2,
      total: 212,
    });

    const clamped = computeGroomBookingTotals({
      dailyRate: 35,
      rateUnit: 'cavalo',
      horsesCount: -2,
      days: 2.9,
      platformFee: 2,
    });
    assert.equal(clamped.horsesCount, 1);
    assert.equal(clamped.days, 2);
    assert.equal(clamped.subtotal, 70);
    assert.equal(clamped.total, 72);

    assert.equal(normalizePtWhatsAppNumber('912 345 678'), '351912345678');
    assert.equal(normalizePtWhatsAppNumber('+351 939 210 794'), '351939210794');

    assert.throws(() =>
      computeGroomBookingTotals({ dailyRate: 35, horsesCount: Infinity, days: 2 })
    );
    assert.throws(() =>
      computeGroomBookingTotals({ dailyRate: 35, horsesCount: 2, days: Number.NaN })
    );
  });

  test('Isolated server request handler handles GET/POST/PUT/DELETE/OPTIONS/Static offline', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'equiflow-selftest-'));
    const dataFile = path.join(tmpDir, 'registrations.json');
    fs.writeFileSync(
      dataFile,
      JSON.stringify([{ id: 'seed-1', name: 'Seed User', email: 'seed@test.pt', accessStatus: 'aprovado', createdAtIso: '2026-01-01T00:00:00.000Z' }])
    );

    try {
      const handler = createIsolatedRequestHandler({
        distDir: DEFAULT_DIST_DIR,
        dataFile,
        adminPin: '1304',
      });

      // OPTIONS
      const opt = await invokeHandler(handler, { method: 'OPTIONS', url: '/api/registrations' });
      assert.equal(opt.status, 204);
      assert.equal(opt.headers['access-control-allow-origin'], '*');

      // POST validation 400
      const badPost = await invokeHandler(handler, {
        method: 'POST',
        url: '/api/registrations',
        body: JSON.stringify({ name: 'Missing Id' }),
      });
      assert.equal(badPost.status, 400);

      // POST empty email dedup safety
      const p1 = await invokeHandler(handler, {
        method: 'POST',
        url: '/api/registrations',
        body: JSON.stringify({ id: 'e-1', name: 'Empty 1', email: '', createdAtIso: '2026-02-01T00:00:00.000Z' }),
      });
      const p2 = await invokeHandler(handler, {
        method: 'POST',
        url: '/api/registrations',
        body: JSON.stringify({ id: 'e-2', name: 'Empty 2', email: '', createdAtIso: '2026-03-01T00:00:00.000Z' }),
      });
      assert.equal(p1.status, 201);
      assert.equal(p2.status, 201);

      // GET newest first + no-store
      const g = await invokeHandler(handler, { method: 'GET', url: '/api/registrations' });
      assert.equal(g.status, 200);
      assert.match(g.headers['cache-control'], /no-store/);
      const list = g.json();
      assert.equal(list.length, 3);
      assert.equal(list[0].id, 'e-2');

      // PUT unauthorized 401
      const putUnauth = await invokeHandler(handler, {
        method: 'PUT',
        url: '/api/registrations',
        body: JSON.stringify({ userId: 'e-1', accessStatus: 'aprovado' }),
      });
      assert.equal(putUnauth.status, 401);

      // PUT batch approve via /api/registrations/status with PIN 1304
      const putBatch = await invokeHandler(handler, {
        method: 'PUT',
        url: '/api/registrations/status',
        headers: { 'x-admin-pin': '1304' },
        body: JSON.stringify({ userIds: ['e-1', 'e-2'], accessStatus: 'aprovado' }),
      });
      assert.equal(putBatch.status, 200);
      assert.equal(putBatch.json().updated.length, 2);

      // DELETE unauthorized 401 & valid 200
      const delUnauth = await invokeHandler(handler, { method: 'DELETE', url: '/api/registrations?id=e-1' });
      assert.equal(delUnauth.status, 401);

      const delOk = await invokeHandler(handler, {
        method: 'DELETE',
        url: '/api/registrations?id=e-1',
        headers: { 'x-admin-pin': '1304' },
      });
      assert.equal(delOk.status, 200);

      // Static + SPA fallback + traversal guard
      const travEncoded = await invokeHandler(handler, { method: 'GET', url: '/%2e%2e/package.json' });
      assert.equal(travEncoded.status, 403);
      const travNormalized = await invokeHandler(handler, { method: 'GET', url: '/../package.json' });
      assert.equal(travNormalized.text().includes('"devDependencies"'), false);

      assert.equal(getMimeType('sw.js'), 'application/javascript; charset=utf-8');
      assert.equal(sortRegistrationsNewestFirst([{ createdAtIso: '2026-01-01' }, { createdAtIso: '2026-05-01' }])[0].createdAtIso, '2026-05-01');

      // Regression 1: Multi-chunk UTF-8 split mid-codepoint (João Ávila)
      const utf8Buf = Buffer.from(
        JSON.stringify({
          id: 'utf8-split',
          name: 'João Ávila',
          email: 'utf8@equiflow-test.pt',
          createdAtIso: '2026-07-01T00:00:00.000Z',
        }),
        'utf8'
      );
      const splitIdx = utf8Buf.indexOf(Buffer.from([0xc3, 0xa3])) + 1;
      const splitRes = await invokeHandler(handler, {
        method: 'POST',
        url: '/api/registrations',
        body: [utf8Buf.subarray(0, splitIdx), utf8Buf.subarray(splitIdx)],
      });
      assert.equal(splitRes.status, 201);
      const splitGet = await invokeHandler(handler, { method: 'GET', url: '/api/registrations' });
      assert.equal(splitGet.json().find((x) => x.id === 'utf8-split')?.name, 'João Ávila');

      // Regression 2: Invalid createdAtIso sort stability (strict weak ordering)
      const sorted = sortRegistrationsNewestFirst([
        { id: 'no-date' },
        { id: 'bad-date', createdAtIso: 'not-a-date' },
        { id: 'older', createdAtIso: '2026-01-01T00:00:00Z' },
        { id: 'newer', createdAtIso: '2026-06-01T00:00:00Z' },
      ]);
      assert.equal(sorted[0].id, 'newer');
      assert.equal(sorted[1].id, 'older');

      // Regression 3: Single PUT cannot overwrite id + { users: [...] } object store support
      const putIdRes = await invokeHandler(handler, {
        method: 'PUT',
        url: '/api/registrations',
        headers: { 'x-admin-pin': '1304' },
        body: JSON.stringify({ userId: 'utf8-split', id: 'hijacked-id', accessStatus: 'aprovado' }),
      });
      assert.equal(putIdRes.status, 200);
      assert.equal(putIdRes.json().updated[0].id, 'utf8-split');

      const objDataFile = path.join(tmpDir, 'obj-registrations.json');
      fs.writeFileSync(
        objDataFile,
        JSON.stringify({ initialized: true, deletedIds: [], users: [{ id: 'obj-1', name: 'Obj User' }] })
      );
      const objHandler = createIsolatedRequestHandler({
        distDir: DEFAULT_DIST_DIR,
        dataFile: objDataFile,
        adminPin: '1304',
      });
      const objGet = await invokeHandler(objHandler, { method: 'GET', url: '/api/registrations' });
      assert.equal(objGet.status, 200);
      assert.equal(objGet.json()[0].id, 'obj-1');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
