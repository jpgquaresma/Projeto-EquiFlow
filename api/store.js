const ALLOWED_BUCKETS = new Set([
  'transportRides',
  'transportRequests',
  'jobOffers',
  'requests',
  'bookings',
  'socialPosts',
  'socialReels',
  'communityReviews',
  'vetClients',
  'vetTreatments',
  'farrierClients',
  'farrierShoeings',
]);

const BUCKET_PREFIX = 'equiflow:store:';

function setHeaders(res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-pin');
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req) {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      return req.body.trim() ? JSON.parse(req.body) : {};
    }
    if (req.body !== null && typeof req.body === 'object') {
      return req.body;
    }
    throw new SyntaxError('Invalid JSON');
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf-8').trim();
  return raw ? JSON.parse(raw) : {};
}

async function redisPipeline(env, commands) {
  const baseUrl = (env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL || '').replace(/\/+$/, '');
  const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN || '';
  if (!baseUrl || !token) {
    throw new Error('UPSTASH_NOT_CONFIGURED');
  }
  const res = await fetch(`${baseUrl}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commands),
    cache: 'no-store',
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Upstash Redis HTTP ${res.status}${errText ? `: ${errText}` : ''}`);
  }
  return res.json();
}

function parseList(raw) {
  if (!raw) return null;
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  setHeaders(res);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const env = process.env;
  const parsedUrl = new URL(req.url || '/api/store', 'http://localhost');

  try {
    if (req.method === 'GET') {
      const singleBucket = String(req.query?.bucket ?? parsedUrl.searchParams.get('bucket') ?? '').trim();
      if (singleBucket) {
        if (!ALLOWED_BUCKETS.has(singleBucket)) {
          return sendJson(res, 400, { ok: false, error: 'Invalid bucket name' });
        }
        const [getRes] = await redisPipeline(env, [['GET', `${BUCKET_PREFIX}${singleBucket}`]]);
        const items = parseList(getRes?.result);
        return sendJson(res, 200, {
          ok: true,
          bucket: singleBucket,
          initialized: items !== null,
          items: items || [],
        });
      }

      // Batch GET all shared buckets in a single Redis pipeline call
      const bucketNames = Array.from(ALLOWED_BUCKETS);
      const results = await redisPipeline(
        env,
        bucketNames.map((name) => ['GET', `${BUCKET_PREFIX}${name}`])
      );
      const data = {};
      bucketNames.forEach((name, idx) => {
        const items = parseList(results[idx]?.result);
        if (items !== null) {
          data[name] = items;
        }
      });
      return sendJson(res, 200, { ok: true, data });
    }

    if (req.method === 'PUT') {
      const body = await readJsonBody(req);
      const bucket = String(body?.bucket || '').trim();
      if (!ALLOWED_BUCKETS.has(bucket)) {
        return sendJson(res, 400, { ok: false, error: 'Invalid bucket name' });
      }
      if (!Array.isArray(body?.items)) {
        return sendJson(res, 400, { ok: false, error: 'items must be an array' });
      }

      let finalItems = body.items;
      const ownerField = typeof body?.ownerField === 'string' ? body.ownerField.trim() : '';
      const ownerId = typeof body?.ownerId === 'string' ? body.ownerId.trim() : '';
      if (ownerField && ownerId && (ownerField === 'vetId' || ownerField === 'farrierId')) {
        const [getRes] = await redisPipeline(env, [['GET', `${BUCKET_PREFIX}${bucket}`]]);
        const existing = parseList(getRes?.result) || [];
        const others = existing.filter((item) => item && typeof item === 'object' && item[ownerField] !== ownerId);
        const scopedMine = body.items.filter((item) => item && typeof item === 'object' && item[ownerField] === ownerId);
        finalItems = [...scopedMine, ...others];
      }

      const serialized = JSON.stringify(finalItems);
      if (serialized.length > 900000) {
        return sendJson(res, 413, { ok: false, error: 'Payload too large for bucket' });
      }

      await redisPipeline(env, [['SET', `${BUCKET_PREFIX}${bucket}`, serialized]]);
      return sendJson(res, 200, { ok: true, bucket, count: finalItems.length });
    }

    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  } catch (err) {
    return sendJson(res, 500, {
      ok: false,
      error: err instanceof Error ? err.message : 'Store error',
    });
  }
}
