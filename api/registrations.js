const VALID_ACCESS_STATUSES = new Set(['aprovado', 'pendente', 'bloqueado']);

const UPDATABLE_FIELDS = new Set([
  'accessStatus',
  'identityVerified',
  'experienceVerified',
  'paymentVerified',
  'isVip',
  'name',
  'role',
  'subTitle',
  'email',
  'phone',
  'nif',
  'passwordHash',
  'gdprConsentAt',
  'city',
  'region',
  'notes',
  'horsesCount',
  'avatar',
  'bio',
  'competencies',
  'profilePublished',
  'dailyRate',
  'rateUnit',
  'experienceYears',
  'headline',
]);

const SELF_PROFILE_FIELDS = new Set([
  'name',
  'avatar',
  'bio',
  'competencies',
  'phone',
  'city',
  'region',
  'subTitle',
  'profilePublished',
  'dailyRate',
  'rateUnit',
  'experienceYears',
  'headline',
]);

const BOOLEAN_FIELDS = new Set([
  'identityVerified',
  'experienceVerified',
  'paymentVerified',
  'isVip',
  'profilePublished',
]);

const HASH_KEY = 'equiflow:registrations:v1';
const EMAIL_IDX_KEY = 'equiflow:registrations:email_idx';
const INIT_KEY = 'equiflow:registrations:initialized';
const DELETED_KEY = 'equiflow:registrations:deleted_ids';
const PROMO_KEY = 'equiflow:promo:first_month_vip';
const DEFAULT_PROMO_CONFIG = { enabled: true, maxSlots: 30 };
const BLOB_PREFIX = 'equiflow/registrations';
const BLOB_USERS_PREFIX = 'equiflow/registrations/users/';
const BLOB_DELETED_PREFIX = 'equiflow/registrations/deleted/';
const BLOB_INIT_PATHNAME = 'equiflow/registrations/initialized.json';
const LEGACY_BLOB_PATHNAME = 'equiflow/registrations.json';
const NTFY_TOPIC_URL = 'https://ntfy.sh/equiflow_gestor_939210794';
const FORBIDDEN_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function stripUnsafeKeys(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {};
  const clean = {};
  for (const [key, value] of Object.entries(obj)) {
    if (FORBIDDEN_OBJECT_KEYS.has(key)) continue;
    clean[key] = value;
  }
  return clean;
}

/**
 * RGPD / GDPR Data Minimization (Art. 5.º n.º 1 c & f, Art. 32.º):
 * - Public GET never leaks PII (NIF, email, phone, private notes) or passwordHash.
 * - Admin & self responses never expose raw passwordHash.
 */
function sanitizeUserForPublic(user) {
  if (!user || typeof user !== 'object') return user;
  const {
    passwordHash: _ph,
    nif: _nif,
    email: _email,
    phone: _phone,
    notes: _notes,
    gdprConsentAt: _consent,
    ...publicFields
  } = user;
  return {
    ...publicFields,
    email: '',
    phone: '',
  };
}

function sanitizeUserForAdminOrSelf(user) {
  if (!user || typeof user !== 'object') return user;
  const { passwordHash, ...safeFields } = user;
  return {
    ...safeFields,
    hasPassword: Boolean(passwordHash),
  };
}

export function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function extractNumericSuffix(id) {
  if (typeof id !== 'string') return 0;
  const match = id.match(/(\d+)$/);
  return match ? Number(match[1]) || 0 : 0;
}

export function sortUsersNewestFirst(users) {
  if (!Array.isArray(users)) return [];
  return [...users].sort((a, b) => {
    const timeA = Date.parse(a?.createdAtIso || '') || 0;
    const timeB = Date.parse(b?.createdAtIso || '') || 0;
    if (timeB !== timeA) return timeB - timeA;
    return extractNumericSuffix(b?.id) - extractNumericSuffix(a?.id);
  });
}

function setCommonHeaders(res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-pin');
  res.setHeader(
    'Access-Control-Expose-Headers',
    'X-EquiFlow-Store-Initialized, X-EquiFlow-Storage-Backend'
  );
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req) {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      if (!req.body.trim()) return {};
      return JSON.parse(req.body);
    }
    if (req.body !== null && typeof req.body === 'object') {
      return req.body;
    }
    throw new SyntaxError('Invalid JSON payload');
  }

  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf-8').trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

export function buildStoredUser(incoming, existing, nowIso, { allowPrivileged = false } = {}) {
  const cleanExisting = stripUnsafeKeys(existing);
  const cleanIncoming = stripUnsafeKeys(incoming);
  const createdAtIso =
    typeof cleanIncoming.createdAtIso === 'string' && !Number.isNaN(Date.parse(cleanIncoming.createdAtIso))
      ? cleanIncoming.createdAtIso
      : cleanExisting.createdAtIso || nowIso;

  const accessStatus = allowPrivileged
    ? VALID_ACCESS_STATUSES.has(cleanIncoming.accessStatus)
      ? cleanIncoming.accessStatus
      : cleanExisting.accessStatus || 'pendente'
    : cleanExisting.accessStatus === 'bloqueado'
      ? 'bloqueado'
      : isOfficialSiteRegistration(cleanIncoming)
        ? 'aprovado'
        : 'pendente';

  const isVip = allowPrivileged
    ? typeof cleanIncoming.isVip === 'boolean'
      ? cleanIncoming.isVip
      : Boolean(cleanExisting.isVip)
    : false;

  const identityVerified = allowPrivileged
    ? typeof cleanIncoming.identityVerified === 'boolean'
      ? cleanIncoming.identityVerified
      : Boolean(cleanExisting.identityVerified)
    : false;

  const experienceVerified = allowPrivileged
    ? typeof cleanIncoming.experienceVerified === 'boolean'
      ? cleanIncoming.experienceVerified
      : Boolean(cleanExisting.experienceVerified)
    : false;

  return {
    ...cleanExisting,
    ...cleanIncoming,
    id: cleanIncoming.id.trim(),
    name: cleanIncoming.name.trim(),
    email: typeof cleanIncoming.email === 'string' ? cleanIncoming.email.trim() : cleanExisting.email || '',
    phone: typeof cleanIncoming.phone === 'string' ? cleanIncoming.phone.trim() : cleanExisting.phone || '',
    accessStatus,
    isVip,
    identityVerified,
    experienceVerified,
    createdAtIso,
    updatedAtIso: nowIso,
  };
}

function buildPatch(body, { allowedFields = UPDATABLE_FIELDS } = {}) {
  const patch = {};
  for (const [key, value] of Object.entries(body)) {
    if (FORBIDDEN_OBJECT_KEYS.has(key) || !allowedFields.has(key) || value === undefined) continue;
    if (key === 'accessStatus') {
      if (typeof value !== 'string' || !VALID_ACCESS_STATUSES.has(value)) {
        return { error: 'Invalid accessStatus value' };
      }
      patch.accessStatus = value;
    } else if (BOOLEAN_FIELDS.has(key)) {
      if (typeof value !== 'boolean') {
        return { error: `Field ${key} must be a boolean` };
      }
      patch[key] = value;
    } else if (key === 'horsesCount') {
      if (value !== null && (typeof value !== 'number' || !Number.isInteger(value) || value < 1)) {
        return { error: 'Field horsesCount must be a positive integer' };
      }
      patch[key] = value;
    } else if (key === 'dailyRate') {
      const num = Number(value);
      if (!Number.isFinite(num) || num < 0 || num > 10000) {
        return { error: 'Field dailyRate must be a valid non-negative number' };
      }
      patch.dailyRate = Math.round(num * 100) / 100;
    } else if (key === 'experienceYears') {
      const num = Number(value);
      if (!Number.isFinite(num) || num < 0 || num > 70) {
        return { error: 'Field experienceYears must be between 0 and 70' };
      }
      patch.experienceYears = Math.floor(num);
    } else if (key === 'headline') {
      patch.headline = typeof value === 'string' ? value.trim().slice(0, 140) : '';
    } else if (key === 'name') {
      const trimmedName = typeof value === 'string' ? value.trim() : '';
      if (!trimmedName) {
        return { error: 'Field name must be a non-empty string' };
      }
      patch.name = trimmedName;
    } else if (key === 'competencies') {
      if (!Array.isArray(value)) {
        return { error: 'Field competencies must be an array of strings' };
      }
      patch.competencies = value
        .filter((item) => typeof item === 'string' && item.trim().length > 0)
        .map((item) => item.trim().slice(0, 80))
        .slice(0, 20);
    } else if (key === 'avatar') {
      const avatarStr = typeof value === 'string' ? value.trim() : '';
      if (avatarStr.length > 220000) {
        return { error: 'Avatar image is too large (max ~150KB compressed)' };
      }
      patch.avatar = avatarStr;
    } else if (key === 'bio') {
      patch.bio = typeof value === 'string' ? value.trim().slice(0, 1200) : '';
    } else if (key === 'notes') {
      patch.notes = value === null ? undefined : String(value);
    } else {
      patch[key] = String(value).trim();
    }
  }
  return { patch };
}

function createUpstashRedisAdapter(baseUrl, token, fetchImpl) {
  const cleanUrl = baseUrl.replace(/\/+$/, '');

  async function redisPipeline(commands) {
    const res = await fetchImpl(`${cleanUrl}/pipeline`, {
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

    const results = await res.json();
    if (!Array.isArray(results)) {
      throw new Error('Upstash Redis pipeline returned invalid payload');
    }
    for (const item of results) {
      if (item && item.error) {
        throw new Error(`Upstash Redis error: ${item.error}`);
      }
    }
    return results;
  }

  function parseHashValues(rawValues) {
    if (!Array.isArray(rawValues)) return [];
    const users = [];
    for (const entry of rawValues) {
      if (!entry) continue;
      try {
        const parsed = typeof entry === 'string' ? JSON.parse(entry) : entry;
        if (parsed && typeof parsed === 'object' && parsed.id) {
          users.push(parsed);
        }
      } catch {
        // ignore corrupted individual record
      }
    }
    return users;
  }

  return {
    backend: 'upstash-redis',
    async list() {
      const [hvalsRes, initRes, deletedRes] = await redisPipeline([
        ['HVALS', HASH_KEY],
        ['GET', INIT_KEY],
        ['SMEMBERS', DELETED_KEY],
      ]);
      const users = sortUsersNewestFirst(parseHashValues(hvalsRes?.result));
      const deletedIds = Array.isArray(deletedRes?.result) ? deletedRes.result : [];
      const initialized =
        initRes?.result === '1' || initRes?.result === true || users.length > 0 || deletedIds.length > 0;
      return { initialized, deletedIds, users };
    },
    async upsert(incoming, options = {}) {
      const emailNorm = normalizeEmail(incoming.email);
      const preCommands = [];
      if (emailNorm) {
        preCommands.push(['HSETNX', EMAIL_IDX_KEY, emailNorm, incoming.id]);
        preCommands.push(['HGET', EMAIL_IDX_KEY, emailNorm]);
      }
      preCommands.push(['HVALS', HASH_KEY]);

      const preResults = await redisPipeline(preCommands);
      const hsetnxResult = emailNorm ? preResults[0]?.result : null;
      const emailOwnerId = emailNorm ? preResults[1]?.result : null;
      const hvalsRes = emailNorm ? preResults[2] : preResults[0];
      const currentUsers = parseHashValues(hvalsRes?.result);

      let existingById = null;
      const staleIds = [];
      const staleEmails = [];
      for (const u of currentUsers) {
        if (u.id === incoming.id) {
          existingById = u;
        } else if (emailNorm && normalizeEmail(u.email) === emailNorm) {
          staleIds.push(u.id);
          if (!existingById) existingById = u;
        }
      }

      // Handle concurrent same-email race: another invocation won HSETNX and may still be writing HASH_KEY
      let targetIncoming = incoming;
      if (
        emailNorm &&
        Number(hsetnxResult) === 0 &&
        typeof emailOwnerId === 'string' &&
        emailOwnerId &&
        emailOwnerId !== incoming.id
      ) {
        const ownerInHash = currentUsers.find((u) => u.id === emailOwnerId);
        if (!ownerInHash) {
          // Concurrent sibling won HSETNX and hasn't committed HASH_KEY yet: converge on ownerId
          targetIncoming = { ...incoming, id: emailOwnerId };
          if (!existingById) {
            existingById = { id: emailOwnerId };
          }
        }
      }

      if (existingById) {
        const prevEmailNorm = normalizeEmail(existingById.email);
        if (prevEmailNorm && prevEmailNorm !== emailNorm) {
          staleEmails.push(prevEmailNorm);
        }
      }

      const nowIso = new Date().toISOString();
      const storedUser = buildStoredUser(targetIncoming, existingById, nowIso, options);
      const commands = [
        ...staleIds.filter((oldId) => oldId !== storedUser.id).map((oldId) => ['HDEL', HASH_KEY, oldId]),
        ...staleEmails.map((oldEmail) => ['HDEL', EMAIL_IDX_KEY, oldEmail]),
        ['HSET', HASH_KEY, storedUser.id, JSON.stringify(storedUser)],
        ...(emailNorm ? [['HSET', EMAIL_IDX_KEY, emailNorm, storedUser.id]] : []),
        ['SET', INIT_KEY, '1'],
        ['SREM', DELETED_KEY, storedUser.id],
      ];
      await redisPipeline(commands);

      return { created: !existingById, user: storedUser };
    },
    async updateMany(userIds, patch) {
      if (userIds.length === 0) return { updated: [] };
      const [hmgetRes] = await redisPipeline([['HMGET', HASH_KEY, ...userIds]]);
      const rawEntries = Array.isArray(hmgetRes?.result) ? hmgetRes.result : [];
      const nowIso = new Date().toISOString();
      const updated = [];
      const commands = [];

      for (const entry of rawEntries) {
        if (!entry) continue;
        let existing;
        try {
          existing = typeof entry === 'string' ? JSON.parse(entry) : entry;
        } catch {
          existing = null;
        }
        if (!existing || !existing.id) continue;
        const nextUser = {
          ...existing,
          ...patch,
          id: existing.id,
          createdAtIso: existing.createdAtIso || nowIso,
          updatedAtIso: nowIso,
        };
        updated.push(nextUser);
        commands.push(['HSET', HASH_KEY, nextUser.id, JSON.stringify(nextUser)]);
      }

      if (commands.length > 0) {
        commands.push(['SET', INIT_KEY, '1']);
        await redisPipeline(commands);
      }

      return { updated };
    },
    async remove(id) {
      const [hgetRes] = await redisPipeline([['HGET', HASH_KEY, id]]);
      let existingEmailNorm = '';
      if (hgetRes?.result) {
        try {
          const parsed = typeof hgetRes.result === 'string' ? JSON.parse(hgetRes.result) : hgetRes.result;
          existingEmailNorm = normalizeEmail(parsed?.email);
        } catch {
          existingEmailNorm = '';
        }
      }
      const commands = [
        ['HDEL', HASH_KEY, id],
        ['SET', INIT_KEY, '1'],
        ['SADD', DELETED_KEY, id],
      ];
      if (existingEmailNorm) {
        commands.push(['HDEL', EMAIL_IDX_KEY, existingEmailNorm]);
      }
      const [hdelRes] = await redisPipeline(commands);
      return { removed: Number(hdelRes?.result || 0) > 0 };
    },
    async getPromo() {
      try {
        const [res] = await redisPipeline([['GET', PROMO_KEY]]);
        if (res?.result) {
          const parsed = typeof res.result === 'string' ? JSON.parse(res.result) : res.result;
          if (parsed && typeof parsed === 'object') {
            return {
              enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
              maxSlots:
                typeof parsed.maxSlots === 'number' && Number.isFinite(parsed.maxSlots)
                  ? Math.max(0, Math.floor(parsed.maxSlots))
                  : 30,
            };
          }
        }
      } catch {
        // fallback to default
      }
      return { ...DEFAULT_PROMO_CONFIG };
    },
    async setPromo(config) {
      const clean = {
        enabled: Boolean(config?.enabled),
        maxSlots:
          typeof config?.maxSlots === 'number' && Number.isFinite(config.maxSlots)
            ? Math.max(0, Math.floor(config.maxSlots))
            : 30,
      };
      await redisPipeline([['SET', PROMO_KEY, JSON.stringify(clean)]]);
      return clean;
    },
  };
}

function createVercelBlobAdapter(token, fetchImpl) {
  const blobBase = 'https://blob.vercel-storage.com';
  let writeChain = Promise.resolve();

  function enqueue(fn) {
    const run = writeChain.then(fn, fn);
    writeChain = run.catch(() => {});
    return run;
  }

  function userBlobPath(id) {
    return `${BLOB_USERS_PREFIX}${encodeURIComponent(id)}.json`;
  }

  function deletedBlobPath(id) {
    return `${BLOB_DELETED_PREFIX}${encodeURIComponent(id)}.json`;
  }

  function decodeBlobId(pathname, prefix) {
    const raw = pathname.slice(prefix.length, -'.json'.length);
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }

  async function listBlobs(prefix = BLOB_PREFIX) {
    const blobs = [];
    let cursor = '';
    do {
      const qs = new URLSearchParams({ prefix, limit: '1000' });
      if (cursor) qs.set('cursor', cursor);
      const listRes = await fetchImpl(`${blobBase}?${qs.toString()}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'x-api-version': '7',
        },
        cache: 'no-store',
      });

      if (!listRes.ok) {
        const errText = await listRes.text().catch(() => '');
        throw new Error(`Vercel Blob list HTTP ${listRes.status}${errText ? `: ${errText}` : ''}`);
      }

      const listData = await listRes.json();
      if (Array.isArray(listData?.blobs)) {
        blobs.push(...listData.blobs);
      }
      cursor = listData?.hasMore && listData?.cursor ? String(listData.cursor) : '';
    } while (cursor);
    return blobs;
  }

  async function readBlobJson(blob) {
    const downloadBase = blob.downloadUrl || blob.url;
    if (!downloadBase) {
      throw new Error('Vercel Blob entry missing downloadUrl');
    }
    const sep = downloadBase.includes('?') ? '&' : '?';
    const contentRes = await fetchImpl(`${downloadBase}${sep}t=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
    });

    if (!contentRes.ok) {
      const errText = await contentRes.text().catch(() => '');
      throw new Error(`Vercel Blob read HTTP ${contentRes.status}${errText ? `: ${errText}` : ''}`);
    }

    return contentRes.json();
  }

  async function putBlobJson(pathname, payload) {
    const putRes = await fetchImpl(`${blobBase}/${pathname}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'x-api-version': '7',
        'x-content-type': 'application/json',
        'x-add-random-suffix': '0',
        'x-allow-overwrite': '1',
        'x-cache-control-max-age': '0',
      },
      body: JSON.stringify(payload),
    });

    if (!putRes.ok) {
      const errText = await putRes.text().catch(() => '');
      throw new Error(`Vercel Blob write HTTP ${putRes.status}${errText ? `: ${errText}` : ''}`);
    }
  }

  async function deleteBlobs(blobsToDelete) {
    const urls = blobsToDelete
      .map((b) => b?.url || b?.downloadUrl || (b?.pathname ? `${blobBase}/${b.pathname}` : ''))
      .filter(Boolean);
    if (urls.length === 0) return;

    const delRes = await fetchImpl(`${blobBase}/delete`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'x-api-version': '7',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ urls }),
    });

    if (!delRes.ok) {
      const errText = await delRes.text().catch(() => '');
      throw new Error(`Vercel Blob delete HTTP ${delRes.status}${errText ? `: ${errText}` : ''}`);
    }
  }

  async function readLegacyBlob(legacyBlob) {
    if (!legacyBlob) return null;
    const parsed = await readBlobJson(legacyBlob);
    if (Array.isArray(parsed)) {
      return {
        initialized: parsed.length > 0,
        deletedIds: [],
        users: sortUsersNewestFirst(parsed),
      };
    }
    const users = Array.isArray(parsed?.users) ? parsed.users : [];
    const deletedIds = Array.isArray(parsed?.deletedIds) ? parsed.deletedIds : [];
    return {
      initialized: Boolean(parsed?.initialized) || users.length > 0 || deletedIds.length > 0,
      deletedIds,
      users: sortUsersNewestFirst(users),
    };
  }

  async function readState() {
    const blobs = await listBlobs(BLOB_PREFIX);
    const legacyBlob = blobs.find((b) => b.pathname === LEGACY_BLOB_PATHNAME) || null;
    const initBlob = blobs.find((b) => b.pathname === BLOB_INIT_PATHNAME) || null;
    const userBlobs = blobs.filter(
      (b) => typeof b.pathname === 'string' && b.pathname.startsWith(BLOB_USERS_PREFIX) && b.pathname.endsWith('.json')
    );
    const deletedBlobs = blobs.filter(
      (b) => typeof b.pathname === 'string' && b.pathname.startsWith(BLOB_DELETED_PREFIX) && b.pathname.endsWith('.json')
    );

    const [legacyState, perUserPayloads] = await Promise.all([
      readLegacyBlob(legacyBlob),
      Promise.all(userBlobs.map((b) => readBlobJson(b))),
    ]);

    const deletedSet = new Set(deletedBlobs.map((b) => decodeBlobId(b.pathname, BLOB_DELETED_PREFIX)));
    if (legacyState?.deletedIds) {
      for (const delId of legacyState.deletedIds) {
        if (typeof delId === 'string' && delId) deletedSet.add(delId);
      }
    }

    const userMap = new Map();
    if (legacyState?.users) {
      for (const u of legacyState.users) {
        if (u && typeof u === 'object' && u.id && !deletedSet.has(u.id)) {
          userMap.set(u.id, u);
        }
      }
    }
    for (const u of perUserPayloads) {
      if (u && typeof u === 'object' && u.id) {
        userMap.set(u.id, u);
      }
    }

    const deletedIds = Array.from(deletedSet);
    const users = sortUsersNewestFirst(Array.from(userMap.values()));
    const initialized =
      Boolean(initBlob) || Boolean(legacyState?.initialized) || users.length > 0 || deletedIds.length > 0;

    return {
      initialized,
      deletedIds,
      users,
      legacyBlob,
      legacyState,
      initBlob,
      userBlobs,
      deletedBlobs,
    };
  }

  async function migrateLegacyIfNeeded(state, nowIso) {
    if (!state.legacyBlob) return;
    const existingBlobIds = new Set(
      state.userBlobs.map((b) => decodeBlobId(b.pathname, BLOB_USERS_PREFIX))
    );
    const existingDeletedBlobIds = new Set(
      state.deletedBlobs.map((b) => decodeBlobId(b.pathname, BLOB_DELETED_PREFIX))
    );
    const deletedSet = new Set(state.deletedIds);
    const writes = [];

    for (const u of state.legacyState?.users || []) {
      if (u?.id && !deletedSet.has(u.id) && !existingBlobIds.has(u.id)) {
        writes.push(putBlobJson(userBlobPath(u.id), u));
      }
    }
    for (const delId of state.legacyState?.deletedIds || []) {
      if (delId && !existingDeletedBlobIds.has(delId)) {
        writes.push(putBlobJson(deletedBlobPath(delId), { id: delId, deletedAtIso: nowIso }));
      }
    }
    await Promise.all(writes);
    await deleteBlobs([state.legacyBlob]);
  }

  return {
    backend: 'vercel-blob',
    async list() {
      const { initialized, deletedIds, users } = await readState();
      return { initialized, deletedIds, users };
    },
    async upsert(incoming, options = {}) {
      return enqueue(async () => {
        const nowIso = new Date().toISOString();
        const state = await readState();
        await migrateLegacyIfNeeded(state, nowIso);

        const emailNorm = normalizeEmail(incoming.email);
        let existing = state.users.find((u) => u.id === incoming.id) || null;
        const staleIds = [];
        for (const u of state.users) {
          if (u.id !== incoming.id && emailNorm && normalizeEmail(u.email) === emailNorm) {
            staleIds.push(u.id);
            if (!existing) existing = u;
          }
        }

        const storedUser = buildStoredUser(incoming, existing, nowIso, options);
        const writes = [putBlobJson(userBlobPath(storedUser.id), storedUser)];
        if (!state.initBlob) {
          writes.push(putBlobJson(BLOB_INIT_PATHNAME, { initialized: true, updatedAtIso: nowIso }));
        }
        await Promise.all(writes);

        const staleSet = new Set(staleIds);
        const blobsToDelete = [
          ...state.userBlobs.filter((b) => staleSet.has(decodeBlobId(b.pathname, BLOB_USERS_PREFIX))),
          ...state.deletedBlobs.filter(
            (b) => decodeBlobId(b.pathname, BLOB_DELETED_PREFIX) === storedUser.id
          ),
        ];
        if (blobsToDelete.length > 0) {
          await deleteBlobs(blobsToDelete);
        }

        return { created: !existing, user: storedUser };
      });
    },
    async updateMany(userIds, patch) {
      return enqueue(async () => {
        const nowIso = new Date().toISOString();
        const state = await readState();
        await migrateLegacyIfNeeded(state, nowIso);

        const targetSet = new Set(userIds);
        const updated = [];
        const writes = [];
        for (const u of state.users) {
          if (!targetSet.has(u.id)) continue;
          const nextUser = {
            ...u,
            ...patch,
            id: u.id,
            createdAtIso: u.createdAtIso || nowIso,
            updatedAtIso: nowIso,
          };
          updated.push(nextUser);
          writes.push(putBlobJson(userBlobPath(nextUser.id), nextUser));
        }

        if (updated.length > 0) {
          if (!state.initBlob) {
            writes.push(putBlobJson(BLOB_INIT_PATHNAME, { initialized: true, updatedAtIso: nowIso }));
          }
          await Promise.all(writes);
        }
        return { updated };
      });
    },
    async remove(id) {
      return enqueue(async () => {
        const nowIso = new Date().toISOString();
        const state = await readState();
        await migrateLegacyIfNeeded(state, nowIso);

        const existed = state.users.some((u) => u.id === id);
        const userBlobMatches = state.userBlobs.filter(
          (b) => decodeBlobId(b.pathname, BLOB_USERS_PREFIX) === id
        );
        if (userBlobMatches.length > 0) {
          await deleteBlobs(userBlobMatches);
        }

        const writes = [putBlobJson(deletedBlobPath(id), { id, deletedAtIso: nowIso })];
        if (!state.initBlob) {
          writes.push(putBlobJson(BLOB_INIT_PATHNAME, { initialized: true, updatedAtIso: nowIso }));
        }
        await Promise.all(writes);

        return { removed: existed };
      });
    },
  };
}

function createSupabaseAdapter(baseUrl, serviceKey, fetchImpl) {
  const cleanUrl = baseUrl.replace(/\/+$/, '');
  const baseHeaders = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  };

  async function sbFetch(path, options = {}) {
    const res = await fetchImpl(`${cleanUrl}/rest/v1/${path}`, {
      ...options,
      headers: {
        ...baseHeaders,
        ...(options.headers || {}),
      },
      cache: 'no-store',
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      const err = new Error(`Supabase HTTP ${res.status}${errText ? `: ${errText}` : ''}`);
      err.status = res.status;
      throw err;
    }
    const text = await res.text();
    if (!text) return null;
    return JSON.parse(text);
  }

  function toRow(user) {
    return {
      id: user.id,
      name: user.name,
      role: user.role || 'Cavaleiro',
      sub_title: user.subTitle || '',
      email: user.email || '',
      phone: user.phone || '',
      city: user.city || '',
      region: user.region || 'Lisboa & Tejo',
      avatar: user.avatar || '',
      payment_method: user.paymentMethod || '',
      payment_verified: Boolean(user.paymentVerified),
      identity_verified: Boolean(user.identityVerified),
      experience_verified: Boolean(user.experienceVerified),
      is_vip: Boolean(user.isVip),
      registered_at: user.registeredAt || '',
      created_at_iso: user.createdAtIso,
      horses_count: user.horsesCount ?? null,
      access_status: user.accessStatus || 'pendente',
      notes: user.notes ?? null,
      payload: user,
      updated_at: user.updatedAtIso || new Date().toISOString(),
    };
  }

  async function readAppState() {
    const rows = await sbFetch(
      'app_state?key=in.(registrations_initialized,registrations_deleted_ids)&select=key,value'
    );
    let initialized = false;
    let deletedIds = [];
    if (Array.isArray(rows)) {
      for (const row of rows) {
        if (row.key === 'registrations_initialized') {
          initialized = row.value === true || row.value === 'true';
        } else if (row.key === 'registrations_deleted_ids' && Array.isArray(row.value)) {
          deletedIds = row.value;
        }
      }
    }
    return { initialized, deletedIds };
  }

  async function writeAppState(initialized, deletedIds) {
    await sbFetch('app_state?on_conflict=key', {
      method: 'POST',
      headers: {
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify([
        {
          key: 'registrations_initialized',
          value: Boolean(initialized),
          updated_at: new Date().toISOString(),
        },
        {
          key: 'registrations_deleted_ids',
          value: Array.isArray(deletedIds) ? deletedIds : [],
          updated_at: new Date().toISOString(),
        },
      ]),
    });
  }

  return {
    backend: 'supabase',
    async list() {
      const [rows, appState] = await Promise.all([
        sbFetch('registrations?select=payload,created_at_iso&order=created_at_iso.desc'),
        readAppState(),
      ]);
      const users = sortUsersNewestFirst(
        Array.isArray(rows) ? rows.map((r) => r.payload).filter(Boolean) : []
      );
      const initialized =
        appState.initialized || users.length > 0 || appState.deletedIds.length > 0;
      return { initialized, deletedIds: appState.deletedIds, users };
    },
    async upsert(incoming, options = {}) {
      const emailNorm = normalizeEmail(incoming.email);
      const idMatches = await sbFetch(
        `registrations?select=id,payload&id=eq.${encodeURIComponent(incoming.id)}`
      );
      let existing = Array.isArray(idMatches) && idMatches[0]?.payload ? idMatches[0].payload : null;
      const staleIds = [];

      if (emailNorm) {
        const emailMatches = await sbFetch(
          `registrations?select=id,email,payload&email=ilike.${encodeURIComponent(emailNorm)}`
        );
        if (Array.isArray(emailMatches)) {
          for (const row of emailMatches) {
            if (normalizeEmail(row.email || row.payload?.email) !== emailNorm) continue;
            if (row.id !== incoming.id) {
              staleIds.push(row.id);
              if (!existing && row.payload) existing = row.payload;
            }
          }
        }
      }

      const nowIso = new Date().toISOString();
      let storedUser = buildStoredUser(incoming, existing, nowIso, options);

      for (const oldId of staleIds) {
        await sbFetch(`registrations?id=eq.${encodeURIComponent(oldId)}`, {
          method: 'DELETE',
        });
      }

      try {
        await sbFetch('registrations?on_conflict=id', {
          method: 'POST',
          headers: {
            Prefer: 'resolution=merge-duplicates,return=representation',
          },
          body: JSON.stringify(toRow(storedUser)),
        });
      } catch (err) {
        if (err && err.status === 409 && emailNorm) {
          const conflictRows = await sbFetch(
            `registrations?select=id,email,payload&email=ilike.${encodeURIComponent(emailNorm)}`
          );
          const winner = Array.isArray(conflictRows)
            ? conflictRows.find((r) => normalizeEmail(r.email || r.payload?.email) === emailNorm)
            : null;
          if (!winner) throw err;
          existing = winner.payload || { id: winner.id };
          storedUser = buildStoredUser({ ...incoming, id: winner.id }, existing, nowIso, options);
          await sbFetch('registrations?on_conflict=id', {
            method: 'POST',
            headers: {
              Prefer: 'resolution=merge-duplicates,return=representation',
            },
            body: JSON.stringify(toRow(storedUser)),
          });
        } else {
          throw err;
        }
      }

      const appState = await readAppState();
      const nextDeleted = appState.deletedIds.filter((d) => d !== storedUser.id);
      await writeAppState(true, nextDeleted);

      return { created: !existing, user: storedUser };
    },
    async updateMany(userIds, patch) {
      if (userIds.length === 0) return { updated: [] };
      const encodedIds = userIds
        .map((id) => `"${encodeURIComponent(String(id).replace(/"/g, ''))}"`)
        .join(',');
      const rows = await sbFetch(`registrations?id=in.(${encodedIds})&select=payload`);
      const nowIso = new Date().toISOString();
      const updated = [];

      if (Array.isArray(rows)) {
        for (const row of rows) {
          if (!row?.payload?.id) continue;
          const nextUser = {
            ...row.payload,
            ...patch,
            id: row.payload.id,
            createdAtIso: row.payload.createdAtIso || nowIso,
            updatedAtIso: nowIso,
          };
          updated.push(nextUser);
        }
      }

      if (updated.length > 0) {
        await sbFetch('registrations?on_conflict=id', {
          method: 'POST',
          headers: {
            Prefer: 'resolution=merge-duplicates,return=representation',
          },
          body: JSON.stringify(updated.map(toRow)),
        });
        const appState = await readAppState();
        await writeAppState(true, appState.deletedIds);
      }

      return { updated };
    },
    async remove(id) {
      const deletedRows = await sbFetch(`registrations?id=eq.${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: {
          Prefer: 'return=representation',
        },
      });
      const appState = await readAppState();
      const nextDeleted = appState.deletedIds.includes(id)
        ? appState.deletedIds
        : [...appState.deletedIds, id];
      await writeAppState(true, nextDeleted);
      return { removed: Array.isArray(deletedRows) && deletedRows.length > 0 };
    },
  };
}

function resolveAdapter({ store, env, fetchImpl }) {
  if (store) return store;

  const kvUrl = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
  const kvToken = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
  if (kvUrl && kvToken) {
    return createUpstashRedisAdapter(kvUrl, kvToken, fetchImpl);
  }

  if (env.BLOB_READ_WRITE_TOKEN) {
    return createVercelBlobAdapter(env.BLOB_READ_WRITE_TOKEN, fetchImpl);
  }

  const supabaseUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL;
  if (supabaseUrl && env.SUPABASE_SERVICE_ROLE_KEY) {
    return createSupabaseAdapter(supabaseUrl, env.SUPABASE_SERVICE_ROLE_KEY, fetchImpl);
  }

  return null;
}

function sanitizeHttpHeaderValue(value) {
  let out = '';
  for (const ch of String(value || '')) {
    const code = ch.codePointAt(0) || 0;
    if ((code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff)) {
      out += ch;
    } else if (code === 0x0a || code === 0x0d || code < 0x20 || code === 0x7f) {
      out += ' ';
    }
  }
  return out.replace(/\s+/g, ' ').trim();
}

async function sendNtfyNotification(user, env, fetchImpl, notify) {
  if (notify === false) return;
  const disableFlag = String(env.DISABLE_NTFY || '').trim().toLowerCase();
  if (disableFlag === '1' || disableFlag === 'true') return;

  const safeTitle =
    sanitizeHttpHeaderValue(`Novo Cadastro EquiFlow: ${user.name} (${user.role || 'Membro'})`) ||
    'Novo Cadastro EquiFlow';

  try {
    await fetchImpl(NTFY_TOPIC_URL, {
      method: 'POST',
      headers: {
        Title: safeTitle,
        Priority: 'urgent',
        Tags: 'horse,white_check_mark',
      },
      body: `Novo registo recebido!\nNome: ${user.name}\nFunção: ${user.role || 'Membro'}\nNIF: ${user.nif || '-'}\nTelemóvel: ${user.phone || '-'}\nLocalidade: ${user.city || user.region || '-'}\nEmail: ${user.email || '-'}\nValidação: https://equiflow-pt.vercel.app/?admin`,
      signal: AbortSignal.timeout(1500),
    });
  } catch {
    // Non-blocking notification failure must never fail registration persistence
  }
}

function isInstagramRegistration(user) {
  const id = String(user?.id || '').toLowerCase();
  const regAt = String(user?.registeredAt || '').toLowerCase();
  const sub = String(user?.subTitle || '').toLowerCase();
  const notes = String(user?.notes || '').toLowerCase();
  const source = String(user?.registrationSource || '').toLowerCase();
  return (
    source === 'instagram_bio' ||
    id.startsWith('usr-insta-') ||
    regAt.includes('instagram') ||
    sub.includes('instagram') ||
    notes.includes('instagram')
  );
}

function isOfficialSiteRegistration(user) {
  return String(user?.registrationSource || '').trim().toLowerCase() === 'official_site' && !isInstagramRegistration(user);
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function sendInstagramWelcomeEmail(user, env, fetchImpl, notify, { promoActive = true } = {}) {
  if (notify === false) return { sent: false, reason: 'disabled' };
  const toEmail = normalizeEmail(user?.email);
  if (!toEmail || !toEmail.includes('@')) return { sent: false, reason: 'no_email' };
  if (!isInstagramRegistration(user)) return { sent: false, reason: 'not_instagram' };

  const brevoKey = String(env.BREVO_API_KEY || '').trim();
  const resendKey = String(env.RESEND_API_KEY || '').trim();
  if (!brevoKey && !resendKey) return { sent: false, reason: 'no_provider_key' };

  const senderEmail = String(env.EMAIL_FROM || 'carol.gq@outlook.com').trim();
  const senderName = String(env.EMAIL_FROM_NAME || 'EquiFlow Portugal & Espanha').trim();
  const safeName = escapeHtml(user.name || 'Membro');
  const safeRole = escapeHtml(user.role || 'Membro');

  const subject = promoActive
    ? '👑 EquiFlow — Concluiu o seu cadastro! 1º Mês VIP Garantido'
    : '🐴 EquiFlow — Concluiu o seu cadastro com sucesso!';

  const headerBadge = promoActive
    ? '👑 Vaga de Fundador • Instagram'
    : '🐴 Comunidade EquiFlow • Portugal & Espanha';

  const bodyLead = promoActive
    ? `<strong>Concluiu o seu cadastro na EquiFlow</strong> como <strong>${safeRole}</strong> através do nosso Instagram e <strong>terá o seu 1º mês VIP garantido</strong>! 🎉`
    : `<strong>Concluiu o seu cadastro na EquiFlow</strong> como <strong>${safeRole}</strong> com sucesso! 🎉`;

  const promoBlock = promoActive
    ? `<div style="background: #fffbeb; border: 1px solid #fcd34d; border-radius: 14px; padding: 16px; margin: 20px 0;">
            <p style="margin: 0; font-size: 14px; color: #78350f;">
              <strong>👑 O que está incluído no seu 1º Mês VIP Garantido:</strong><br/>
              Acesso prioritário na plataforma EquiFlow assim que o seu perfil for validado pela nossa equipa — sem qualquer custo no primeiro mês.
            </p>
          </div>`
    : '';

  const htmlContent = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f9f7f2; padding: 28px 16px; color: #1e2420;">
      <div style="max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 20px; border: 1px solid #e5dfd3; overflow: hidden; box-shadow: 0 8px 24px rgba(28,58,45,0.08);">
        <div style="background: linear-gradient(135deg, #1c3a2d, #244b3a); padding: 28px 24px; text-align: center; color: #f9f7f2;">
          <div style="display: inline-block; background: rgba(212,175,55,0.2); border: 1px solid rgba(212,175,55,0.5); color: #f6e3a8; font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; padding: 5px 12px; border-radius: 999px; margin-bottom: 12px;">
            ${headerBadge}
          </div>
          <h1 style="margin: 0; font-size: 24px; line-height: 1.25; color: #ffffff;">
            Cadastro Concluído com Sucesso!
          </h1>
        </div>
        <div style="padding: 28px 24px; font-size: 15px; line-height: 1.6; color: #1e2420;">
          <p style="margin-top: 0;">Olá <strong>${safeName}</strong>,</p>
          <p>
            ${bodyLead}
          </p>
          ${promoBlock}
          <p style="font-size: 14px; color: #5c645e;">
            A nossa equipa já recebeu o seu registo para validação de segurança. Assim que for aprovado, basta entrar na app com este email.
          </p>
          <div style="text-align: center; margin: 26px 0 12px;">
            <a href="https://equiflow-pt.vercel.app" style="display: inline-block; background: #1c3a2d; color: #f9f7f2; text-decoration: none; font-weight: 700; font-size: 14px; padding: 13px 26px; border-radius: 12px;">
              Abrir EquiFlow App →
            </a>
          </div>
          <p style="font-size: 12px; color: #5c645e; text-align: center; margin-top: 20px;">
            Dúvidas ou validação prioritária? Fale connosco no WhatsApp: <strong>+351 939 210 794</strong>
          </p>
        </div>
      </div>
    </div>
  `.trim();

  try {
    if (brevoKey) {
      const res = await fetchImpl('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': brevoKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          sender: { name: senderName, email: senderEmail },
          to: [{ email: toEmail, name: user.name || 'Membro EquiFlow' }],
          subject,
          htmlContent,
        }),
        signal: AbortSignal.timeout(4000),
      });
      return { sent: res.ok, provider: 'brevo', status: res.status };
    }

    if (resendKey) {
      const resendFrom = String(env.RESEND_FROM || `${senderName} <onboarding@resend.dev>`).trim();
      const res = await fetchImpl('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [toEmail],
          subject,
          html: htmlContent,
        }),
        signal: AbortSignal.timeout(4000),
      });
      return { sent: res.ok, provider: 'resend', status: res.status };
    }
  } catch {
    return { sent: false, reason: 'network_error' };
  }
  return { sent: false, reason: 'none' };
}

export function createRegistrationsHandler({
  store = null,
  env = process.env,
  fetchImpl = globalThis.fetch,
  notify = true,
} = {}) {
  return async function handler(req, res) {
    setCommonHeaders(res);

    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    const adapter = resolveAdapter({ store, env, fetchImpl });
    if (!adapter) {
      res.setHeader('X-EquiFlow-Storage-Backend', 'unconfigured');
      res.setHeader('X-EquiFlow-Store-Initialized', 'false');
      return sendJson(res, 500, {
        error: 'Cloud registration storage is not configured',
        code: 'STORAGE_NOT_CONFIGURED',
      });
    }

    res.setHeader('X-EquiFlow-Storage-Backend', adapter.backend || 'custom');

    const parsedReqUrl = new URL(req.url || '/api/registrations', 'http://localhost');
    const isPromoQuery = parsedReqUrl.searchParams.get('promo') === '1' || req.query?.promo === '1';

    if (req.method === 'GET' && isPromoQuery) {
      try {
        const promoCfg = adapter.getPromo ? await adapter.getPromo() : { ...DEFAULT_PROMO_CONFIG };
        const { users } = await adapter.list();
        const instaCount = users.filter(isInstagramRegistration).length;
        const activeNow = Boolean(
          promoCfg.enabled && (promoCfg.maxSlots <= 0 || instaCount < promoCfg.maxSlots)
        );
        return sendJson(res, 200, {
          enabled: promoCfg.enabled,
          maxSlots: promoCfg.maxSlots,
          instaCount,
          activeNow,
        });
      } catch (err) {
        return sendJson(res, 500, {
          error: err instanceof Error ? err.message : 'Promo read failed',
          code: 'STORAGE_ERROR',
        });
      }
    }

    if (req.method === 'PUT' && isPromoQuery) {
      const expectedPin = String(env.ADMIN_PIN || '1304').trim();
      const providedPin = String(req.headers?.['x-admin-pin'] || '').trim();
      if (!providedPin || providedPin !== expectedPin) {
        return sendJson(res, 401, { error: 'PIN de administrador inválido ou em falta' });
      }
      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, { error: 'Invalid JSON payload' });
      }
      try {
        const saved = adapter.setPromo
          ? await adapter.setPromo(body)
          : {
              enabled: Boolean(body?.enabled),
              maxSlots: typeof body?.maxSlots === 'number' ? Math.max(0, Math.floor(body.maxSlots)) : 30,
            };
        const { users } = await adapter.list();
        const instaCount = users.filter(isInstagramRegistration).length;
        const activeNow = Boolean(
          saved.enabled && (saved.maxSlots <= 0 || instaCount < saved.maxSlots)
        );
        return sendJson(res, 200, {
          success: true,
          enabled: saved.enabled,
          maxSlots: saved.maxSlots,
          instaCount,
          activeNow,
        });
      } catch (err) {
        return sendJson(res, 500, {
          error: err instanceof Error ? err.message : 'Promo update failed',
          code: 'STORAGE_ERROR',
        });
      }
    }

    if (req.method === 'GET') {
      try {
        const expectedPin = String(env.ADMIN_PIN || '1304').trim();
        const providedPin = String(req.headers?.['x-admin-pin'] || '').trim();
        const isAdmin = Boolean(providedPin && providedPin === expectedPin);
        const { initialized, users } = await adapter.list();
        res.setHeader('X-EquiFlow-Store-Initialized', initialized ? 'true' : 'false');
        const sorted = sortUsersNewestFirst(users);
        const payload = isAdmin
          ? sorted.map(sanitizeUserForAdminOrSelf)
          : sorted.map(sanitizeUserForPublic);
        return sendJson(res, 200, payload);
      } catch (err) {
        return sendJson(res, 500, {
          error: err instanceof Error ? err.message : 'Storage read failed',
          code: 'STORAGE_ERROR',
        });
      }
    }

    const action = String(parsedReqUrl.searchParams.get('action') || req.query?.action || '').trim().toLowerCase();

    if (req.method === 'POST' && (action === 'login' || action === 'export' || action === 'delete-self' || action === 'change-password' || action === 'reset-password')) {
      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, { error: 'Invalid JSON payload' });
      }
      const reqEmail = normalizeEmail(body?.email);
      const reqUserId = typeof body?.userId === 'string' ? body.userId.trim() : '';
      const reqPasswordHash = typeof body?.passwordHash === 'string' ? body.passwordHash.trim() : '';

      if (!reqEmail && !reqUserId) {
        return sendJson(res, 400, { error: 'Email ou ID de utilizador obrigatório.' });
      }

      try {
        const { users } = await adapter.list();
        const existing = users.find((u) => {
          if (reqUserId && u.id === reqUserId) {
            return !reqEmail || normalizeEmail(u.email) === reqEmail;
          }
          return Boolean(reqEmail && normalizeEmail(u.email) === reqEmail);
        });

        if (!existing) {
          return sendJson(res, 404, {
            code: 'NOT_FOUND',
            error: 'Este email ainda não tem conta criada na EquiFlow. Faz primeiro o teu cadastro.',
          });
        }

        if (action === 'login') {
          if (existing.accessStatus === 'pendente') {
            return sendJson(res, 403, {
              code: 'PENDING',
              error:
                '⏳ O teu registo foi submetido com sucesso mas ainda está a aguardar aprovação pelo Gestor da EquiFlow. Assim que o Gestor validar o teu perfil, terás acesso imediato.',
            });
          }
          if (existing.accessStatus === 'bloqueado') {
            return sendJson(res, 403, {
              code: 'BLOCKED',
              error: '🔒 O acesso a esta conta foi suspenso pela administração da EquiFlow.',
            });
          }
          if (existing.passwordHash) {
            if (!reqPasswordHash || existing.passwordHash !== reqPasswordHash) {
              return sendJson(res, 401, {
                code: 'INVALID_PASSWORD',
                error:
                  '❌ Palavra-passe incorreta. Verifica a palavra-passe que criaste no cadastro e tenta novamente.',
              });
            }
          }
          return sendJson(res, 200, {
            success: true,
            user: sanitizeUserForAdminOrSelf(existing),
          });
        }

        if (action === 'reset-password') {
          if (existing.accessStatus === 'bloqueado') {
            return sendJson(res, 403, {
              code: 'BLOCKED',
              error: '🔒 O acesso a esta conta foi suspenso pela administração da EquiFlow.',
            });
          }
          const normalizeIdDoc = (v) =>
            String(v || '')
              .trim()
              .toUpperCase()
              .replace(/[^A-Z0-9]/g, '');
          const providedNif = normalizeIdDoc(body?.nif);
          const storedNif = normalizeIdDoc(existing.nif);
          if (!providedNif || !storedNif || providedNif !== storedNif) {
            return sendJson(res, 401, {
              code: 'INVALID_NIF',
              error:
                '❌ O NIF / DNI introduzido não corresponde ao registado nesta conta. Verifica os dígitos ou contacta o suporte EquiFlow.',
            });
          }
          const newPasswordHash = typeof body?.newPasswordHash === 'string' ? body.newPasswordHash.trim() : '';
          if (!newPasswordHash || newPasswordHash.length < 10) {
            return sendJson(res, 400, { error: 'Nova palavra-passe inválida (mínimo 6 caracteres).' });
          }
          await adapter.updateOne(existing.id, { passwordHash: newPasswordHash });
          return sendJson(res, 200, {
            success: true,
            message: 'Palavra-passe redefinida com sucesso! Já podes iniciar sessão com a nova palavra-passe.',
          });
        }

        // For export, delete-self, and change-password, verify current password if the account has one
        if (existing.passwordHash && (!reqPasswordHash || existing.passwordHash !== reqPasswordHash)) {
          return sendJson(res, 401, {
            code: 'INVALID_PASSWORD',
            error: 'Palavra-passe atual incorreta. Confirma a tua palavra-passe para continuar.',
          });
        }

        if (action === 'change-password') {
          const newPasswordHash = typeof body?.newPasswordHash === 'string' ? body.newPasswordHash.trim() : '';
          if (!newPasswordHash || newPasswordHash.length < 10) {
            return sendJson(res, 400, { error: 'Nova palavra-passe inválida.' });
          }
          await adapter.updateOne(existing.id, { passwordHash: newPasswordHash });
          return sendJson(res, 200, {
            success: true,
            message: 'Palavra-passe alterada com sucesso e guardada na base de dados!',
          });
        }

        if (action === 'export') {
          return sendJson(res, 200, {
            success: true,
            exportedAt: new Date().toISOString(),
            regulation: 'RGPD (UE) 2016/679 — Direito de Acesso e Portabilidade (Art. 15.º e 20.º)',
            controller: 'EquiFlow (Portugal / União Europeia)',
            dataHosting: 'União Europeia (Irlanda — Upstash Redis / França — Brevo)',
            user: sanitizeUserForAdminOrSelf(existing),
          });
        }

        // action === 'delete-self' (Art. 17.º RGPD — Direito ao Apagamento)
        await adapter.remove(existing.id);
        return sendJson(res, 200, {
          success: true,
          deletedId: existing.id,
          message: 'Conta e dados pessoais eliminados permanentemente da base de dados.',
        });
      } catch (err) {
        return sendJson(res, 500, {
          error: err instanceof Error ? err.message : 'Operation failed',
          code: 'STORAGE_ERROR',
        });
      }
    }

    if (req.method === 'POST') {
      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, { error: 'Invalid JSON payload' });
      }

      if (
        !body ||
        typeof body !== 'object' ||
        Array.isArray(body) ||
        typeof body.id !== 'string' ||
        !body.id.trim() ||
        typeof body.name !== 'string' ||
        !body.name.trim()
      ) {
        return sendJson(res, 400, { error: 'Missing required fields: id and name' });
      }

      const expectedPin = String(env.ADMIN_PIN || '1304').trim();
      const providedPin = String(req.headers?.['x-admin-pin'] || '').trim();
      const allowPrivileged = Boolean(providedPin && providedPin === expectedPin);
      const sanitizedBody = stripUnsafeKeys(body);
      if (!allowPrivileged) {
        sanitizedBody.accessStatus = isOfficialSiteRegistration(sanitizedBody) ? 'aprovado' : 'pendente';
        sanitizedBody.isVip = false;
        sanitizedBody.identityVerified = false;
        sanitizedBody.experienceVerified = false;
      }

      try {
        const { created, user } = await adapter.upsert(sanitizedBody, { allowPrivileged });
        res.setHeader('X-EquiFlow-Store-Initialized', 'true');
        await sendNtfyNotification(user, env, fetchImpl, notify);
        let promoActive = true;
        if (notify !== false && isInstagramRegistration(user)) {
          try {
            const promoCfg = adapter.getPromo ? await adapter.getPromo() : { ...DEFAULT_PROMO_CONFIG };
            const { users } = await adapter.list();
            const instaCount = users.filter(isInstagramRegistration).length;
            promoActive = Boolean(
              promoCfg.enabled && (promoCfg.maxSlots <= 0 || instaCount <= promoCfg.maxSlots)
            );
          } catch {
            promoActive = true;
          }
        }
        const welcomeEmail = await sendInstagramWelcomeEmail(user, env, fetchImpl, notify, { promoActive });
        return sendJson(res, created ? 201 : 200, {
          success: true,
          user: sanitizeUserForAdminOrSelf(user),
          welcomeEmail,
        });
      } catch (err) {
        return sendJson(res, 500, {
          error: err instanceof Error ? err.message : 'Storage write failed',
          code: 'STORAGE_ERROR',
        });
      }
    }

    if (req.method === 'PUT') {
      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, { error: 'Invalid JSON payload' });
      }

      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return sendJson(res, 400, { error: 'Invalid request body' });
      }

      const expectedPin = String(env.ADMIN_PIN || '1304').trim();
      const providedPin = String(req.headers?.['x-admin-pin'] || '').trim();
      const isAdmin = Boolean(providedPin && providedPin === expectedPin);

      // Safe self-profile edit path (non-privileged fields only: photo, competencies, bio, name, phone, city, region)
      if (!isAdmin && body.selfProfileUpdate === true) {
        const reqEmail = normalizeEmail(body.email);
        const reqUserId = typeof body.userId === 'string' ? body.userId.trim() : '';
        if (!reqEmail && !reqUserId) {
          return sendJson(res, 400, { error: 'Missing userId or email for profile update' });
        }
        const { patch, error: patchError } = buildPatch(body, { allowedFields: SELF_PROFILE_FIELDS });
        if (patchError) {
          return sendJson(res, 400, { error: patchError });
        }
        if (Object.keys(patch).length === 0) {
          return sendJson(res, 400, { error: 'No valid profile fields provided' });
        }
        try {
          const { users } = await adapter.list();
          const target = users.find(
            (u) =>
              (reqUserId && u.id === reqUserId) ||
              (reqEmail && normalizeEmail(u.email) === reqEmail)
          );
          if (!target) {
            return sendJson(res, 404, { error: 'User profile not found' });
          }
          const { updated } = await adapter.updateMany([target.id], patch);
          res.setHeader('X-EquiFlow-Store-Initialized', 'true');
          return sendJson(res, 200, { success: true, updated });
        } catch (err) {
          return sendJson(res, 500, {
            error: err instanceof Error ? err.message : 'Profile update failed',
            code: 'STORAGE_ERROR',
          });
        }
      }

      if (!isAdmin) {
        return sendJson(res, 401, { error: 'PIN de administrador inválido ou em falta' });
      }

      const { patch, error: patchError } = buildPatch(body);
      if (patchError) {
        return sendJson(res, 400, { error: patchError });
      }
      if (Object.keys(patch).length === 0) {
        return sendJson(res, 400, { error: 'No valid fields provided for update' });
      }

      const isBatch = Array.isArray(body.userIds);
      const isSingle = typeof body.userId === 'string' && body.userId.trim().length > 0;

      if (!isBatch && !isSingle) {
        return sendJson(res, 400, { error: 'Missing required userId or userIds' });
      }

      if (isBatch) {
        const cleanIds = body.userIds
          .filter((id) => typeof id === 'string' && id.trim().length > 0)
          .map((id) => id.trim());
        if (cleanIds.length === 0 || cleanIds.length !== body.userIds.length) {
          return sendJson(res, 400, { error: 'userIds must be a non-empty array of IDs' });
        }
        try {
          const { updated } = await adapter.updateMany(cleanIds, patch);
          res.setHeader('X-EquiFlow-Store-Initialized', 'true');
          return sendJson(res, 200, { success: true, updated });
        } catch (err) {
          return sendJson(res, 500, {
            error: err instanceof Error ? err.message : 'Storage update failed',
            code: 'STORAGE_ERROR',
          });
        }
      }

      try {
        const { updated } = await adapter.updateMany([body.userId.trim()], patch);
        res.setHeader('X-EquiFlow-Store-Initialized', 'true');
        if (updated.length === 0) {
          return sendJson(res, 404, { error: 'User not found' });
        }
        return sendJson(res, 200, { success: true, updated });
      } catch (err) {
        return sendJson(res, 500, {
          error: err instanceof Error ? err.message : 'Storage update failed',
          code: 'STORAGE_ERROR',
        });
      }
    }

    if (req.method === 'DELETE') {
      const expectedPin = String(env.ADMIN_PIN || '1304').trim();
      const providedPin = String(req.headers?.['x-admin-pin'] || '').trim();
      if (!providedPin || providedPin !== expectedPin) {
        return sendJson(res, 401, { error: 'PIN de administrador inválido ou em falta' });
      }

      const parsedUrl = new URL(req.url || '/api/registrations', 'http://localhost');
      const rawId = req.query?.id ?? parsedUrl.searchParams.get('id');
      const targetId = typeof rawId === 'string' ? rawId.trim() : '';
      if (!targetId) {
        return sendJson(res, 400, { error: 'Missing required query parameter: id' });
      }

      try {
        await adapter.remove(targetId);
        res.setHeader('X-EquiFlow-Store-Initialized', 'true');
        return sendJson(res, 200, { success: true, id: targetId });
      } catch (err) {
        return sendJson(res, 500, {
          error: err instanceof Error ? err.message : 'Storage delete failed',
          code: 'STORAGE_ERROR',
        });
      }
    }

    return sendJson(res, 405, { error: 'Method not allowed' });
  };
}

export default createRegistrationsHandler();
