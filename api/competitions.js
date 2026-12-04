const COMPETITIONS_KEY = 'equiflow:competitions:v1';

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

export default async function handler(req, res) {
  setHeaders(res);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const env = process.env;

  try {
    if (req.method === 'GET') {
      const [getRes] = await redisPipeline(env, [['GET', COMPETITIONS_KEY]]);
      if (!getRes?.result) {
        return sendJson(res, 200, { ok: true, initialized: false, competitions: [] });
      }
      const parsed = typeof getRes.result === 'string' ? JSON.parse(getRes.result) : getRes.result;
      const list = Array.isArray(parsed) ? parsed : [];
      return sendJson(res, 200, { ok: true, initialized: true, competitions: list });
    }

    if (req.method === 'PUT') {
      const expectedPin = String(env.ADMIN_PIN || '1304').trim();
      const providedPin = String(req.headers?.['x-admin-pin'] || '').trim();
      if (!providedPin || providedPin !== expectedPin) {
        return sendJson(res, 401, { ok: false, error: 'PIN de administrador inválido ou em falta' });
      }

      const body = await readJsonBody(req);
      if (!Array.isArray(body?.competitions)) {
        return sendJson(res, 400, { ok: false, error: 'competitions must be an array' });
      }

      await redisPipeline(env, [['SET', COMPETITIONS_KEY, JSON.stringify(body.competitions)]]);
      return sendJson(res, 200, { ok: true, competitions: body.competitions });
    }

    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  } catch (err) {
    return sendJson(res, 500, {
      ok: false,
      error: err instanceof Error ? err.message : 'Competitions storage error',
    });
  }
}
