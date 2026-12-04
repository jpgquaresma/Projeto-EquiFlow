import crypto from 'node:crypto';

const TEAM_OWNER_PREFIX = 'equiflow:team:owner:';
const TEAM_CODE_PREFIX = 'equiflow:team:code:';
const TEAM_WORKSPACE_PREFIX = 'equiflow:team:workspace:';

const EMPTY_WORKSPACE = {
  horses: [],
  dailyLogs: [],
  teamMembers: [],
  competitionEvents: [],
  teamNotifications: [],
  stockItems: [],
};

function setHeaders(res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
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

function normalizeOwnerKey(ownerId, ownerEmail) {
  const cleanEmail = String(ownerEmail || '').trim().toLowerCase();
  if (cleanEmail) {
    return `email:${cleanEmail}`;
  }
  const cleanId = String(ownerId || '').trim().toLowerCase();
  return cleanId ? `id:${cleanId}` : '';
}

function normalizeCode(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '');
}

function generateUniqueCodeCandidate(ownerName) {
  const letters = String(ownerName || 'TEAM')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 4)
    .padEnd(3, 'X');
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(4);
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `EF-${letters}-${suffix}`;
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
  const data = await res.json();
  if (!Array.isArray(data)) {
    throw new Error('Invalid Redis pipeline response');
  }
  return data;
}

function parseJsonSafe(raw, fallback) {
  if (!raw) return fallback;
  try {
    return typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return fallback;
  }
}

async function allocateUniqueCode(env, ownerName) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = generateUniqueCodeCandidate(ownerName);
    const [existsRes] = await redisPipeline(env, [['GET', `${TEAM_CODE_PREFIX}${candidate}`]]);
    if (!existsRes?.result) {
      return candidate;
    }
  }
  return `EF-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export default async function handler(req, res) {
  setHeaders(res);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const env = process.env;
  const parsedUrl = new URL(req.url || '/api/team', 'http://localhost');

  try {
    // 1. GET /api/team?code=EF-XXXX-YYYY  (Tratador lookup / sync by unique code)
    //    GET /api/team?ownerId=...&ownerEmail=...&ownerName=... (Cavaleiro auto-get-or-create unique team)
    if (req.method === 'GET') {
      const codeParam = normalizeCode(req.query?.code ?? parsedUrl.searchParams.get('code'));
      if (codeParam) {
        const [ownerKeyRes] = await redisPipeline(env, [['GET', `${TEAM_CODE_PREFIX}${codeParam}`]]);
        const ownerKey = ownerKeyRes?.result;
        if (!ownerKey) {
          return sendJson(res, 404, {
            ok: false,
            error: 'Código de equipa inválido ou não encontrado. Confirma o código único com o teu Cavaleiro.',
          });
        }
        const [teamRes, wsRes] = await redisPipeline(env, [
          ['GET', `${TEAM_OWNER_PREFIX}${ownerKey}`],
          ['GET', `${TEAM_WORKSPACE_PREFIX}${ownerKey}`],
        ]);
        const team = parseJsonSafe(teamRes?.result, null);
        if (!team) {
          return sendJson(res, 404, {
            ok: false,
            error: 'Equipa não encontrada para este código.',
          });
        }
        const workspace = {
          ...EMPTY_WORKSPACE,
          ...parseJsonSafe(wsRes?.result, {}),
        };
        return sendJson(res, 200, { ok: true, team, workspace });
      }

      const ownerId = String(req.query?.ownerId ?? parsedUrl.searchParams.get('ownerId') ?? '').trim();
      const ownerEmail = String(req.query?.ownerEmail ?? parsedUrl.searchParams.get('ownerEmail') ?? '').trim();
      const ownerName = String(req.query?.ownerName ?? parsedUrl.searchParams.get('ownerName') ?? 'Cavaleiro').trim();
      const ownerKey = normalizeOwnerKey(ownerId, ownerEmail);

      if (!ownerKey) {
        return sendJson(res, 400, { ok: false, error: 'Missing ownerId/ownerEmail or code' });
      }

      const [existingTeamRes, wsRes] = await redisPipeline(env, [
        ['GET', `${TEAM_OWNER_PREFIX}${ownerKey}`],
        ['GET', `${TEAM_WORKSPACE_PREFIX}${ownerKey}`],
      ]);

      let team = parseJsonSafe(existingTeamRes?.result, null);
      if (!team || !team.code) {
        const newCode = await allocateUniqueCode(env, ownerName);
        team = {
          ownerKey,
          ownerId: ownerId || ownerKey,
          ownerName,
          ownerEmail,
          code: newCode,
          createdAtIso: new Date().toISOString(),
          updatedAtIso: new Date().toISOString(),
        };
        await redisPipeline(env, [
          ['SET', `${TEAM_OWNER_PREFIX}${ownerKey}`, JSON.stringify(team)],
          ['SET', `${TEAM_CODE_PREFIX}${newCode}`, ownerKey],
        ]);
      }

      const workspace = {
        ...EMPTY_WORKSPACE,
        ...parseJsonSafe(wsRes?.result, {}),
      };

      return sendJson(res, 200, { ok: true, team, workspace });
    }

    // 2. POST /api/team { action: 'rotate_code', ownerId, ownerEmail, ownerName }
    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      if (body?.action !== 'rotate_code') {
        return sendJson(res, 400, { ok: false, error: 'Unsupported action' });
      }
      const ownerKey = normalizeOwnerKey(body.ownerId, body.ownerEmail);
      if (!ownerKey) {
        return sendJson(res, 400, { ok: false, error: 'Missing ownerId or ownerEmail' });
      }

      const [existingTeamRes] = await redisPipeline(env, [['GET', `${TEAM_OWNER_PREFIX}${ownerKey}`]]);
      const existing = parseJsonSafe(existingTeamRes?.result, null);
      const oldCode = existing?.code ? normalizeCode(existing.code) : '';
      const newCode = await allocateUniqueCode(env, body.ownerName || existing?.ownerName || 'Cavaleiro');

      const nextTeam = {
        ownerKey,
        ownerId: body.ownerId || existing?.ownerId || ownerKey,
        ownerName: body.ownerName || existing?.ownerName || 'Cavaleiro',
        ownerEmail: body.ownerEmail || existing?.ownerEmail || '',
        code: newCode,
        createdAtIso: existing?.createdAtIso || new Date().toISOString(),
        updatedAtIso: new Date().toISOString(),
      };

      const commands = [
        ['SET', `${TEAM_OWNER_PREFIX}${ownerKey}`, JSON.stringify(nextTeam)],
        ['SET', `${TEAM_CODE_PREFIX}${newCode}`, ownerKey],
      ];
      if (oldCode && oldCode !== newCode) {
        commands.push(['DEL', `${TEAM_CODE_PREFIX}${oldCode}`]);
      }
      await redisPipeline(env, commands);

      return sendJson(res, 200, { ok: true, team: nextTeam });
    }

    // 3. PUT /api/team { code?, ownerId?, ownerEmail?, workspace: { horses, dailyLogs, ... } }
    if (req.method === 'PUT') {
      const body = await readJsonBody(req);
      const codeParam = normalizeCode(body?.code);
      let ownerKey = normalizeOwnerKey(body?.ownerId, body?.ownerEmail);

      if (codeParam) {
        const [codeOwnerRes] = await redisPipeline(env, [['GET', `${TEAM_CODE_PREFIX}${codeParam}`]]);
        if (codeOwnerRes?.result) {
          ownerKey = codeOwnerRes.result;
        }
      }

      if (!ownerKey) {
        return sendJson(res, 400, { ok: false, error: 'Missing valid team code or owner identity' });
      }

      const incomingWs = body?.workspace && typeof body.workspace === 'object' ? body.workspace : {};
      const nextWorkspace = {
        horses: Array.isArray(incomingWs.horses) ? incomingWs.horses : [],
        dailyLogs: Array.isArray(incomingWs.dailyLogs) ? incomingWs.dailyLogs : [],
        teamMembers: Array.isArray(incomingWs.teamMembers) ? incomingWs.teamMembers : [],
        competitionEvents: Array.isArray(incomingWs.competitionEvents) ? incomingWs.competitionEvents : [],
        teamNotifications: Array.isArray(incomingWs.teamNotifications) ? incomingWs.teamNotifications : [],
        stockItems: Array.isArray(incomingWs.stockItems) ? incomingWs.stockItems : [],
        updatedAtIso: new Date().toISOString(),
      };

      await redisPipeline(env, [
        ['SET', `${TEAM_WORKSPACE_PREFIX}${ownerKey}`, JSON.stringify(nextWorkspace)],
      ]);

      return sendJson(res, 200, { ok: true, updatedAtIso: nextWorkspace.updatedAtIso });
    }

    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  } catch (err) {
    return sendJson(res, 500, {
      ok: false,
      error: err instanceof Error ? err.message : 'Team storage error',
    });
  }
}
