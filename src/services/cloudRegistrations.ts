import type { RegisteredUser, UserAccessStatus } from '../types/equiflow';

const LOCAL_STORAGE_KEY = 'equiflow_registered_users';
const PENDING_SYNC_KEY = 'equiflow_pending_sync';
const CLOUD_INITIALIZED_KEY = 'equiflow_cloud_initialized';
const ADMIN_PIN_STORAGE_KEY = 'equiflow_admin_pin';
import { resolveApiUrl } from './apiConfig.ts';

const API_BASE = resolveApiUrl('/api/registrations');

export interface CloudSyncResult<T = unknown> {
  ok: boolean;
  synced: boolean;
  queued?: boolean;
  status?: number;
  data?: T;
  error?: string;
}

export interface CloudFetchResult {
  ok: boolean;
  users: RegisteredUser[];
  initialized?: boolean;
  error?: string;
}

interface PendingSyncItem {
  id: string;
  op: 'upsert' | 'status' | 'batch_status' | 'delete';
  payload: unknown;
  createdAtIso: string;
  nonce?: string;
}

function getPendingItemKey(item: PendingSyncItem): string {
  return `${item.op}::${item.id}::${item.createdAtIso}::${item.nonce || ''}`;
}

function normalizeEmail(email?: string): string {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function sortUsersNewestFirst(users: RegisteredUser[]): RegisteredUser[] {
  return [...users].sort((a, b) => {
    const timeA = Date.parse(a.createdAtIso || '') || 0;
    const timeB = Date.parse(b.createdAtIso || '') || 0;
    return timeB - timeA;
  });
}

function upsertInList(list: RegisteredUser[], user: RegisteredUser): RegisteredUser[] {
  const emailNorm = normalizeEmail(user.email);
  const filtered = list.filter(
    (u) => u.id !== user.id && !(emailNorm !== '' && normalizeEmail(u.email) === emailNorm)
  );
  return sortUsersNewestFirst([user, ...filtered]);
}

function readLocalUsers(): RegisteredUser[] {
  if (typeof window === 'undefined') return [];
  try {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalUsers(users: RegisteredUser[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(sortUsersNewestFirst(users)));
  } catch {
    // ignore quota errors
  }
}

function readPendingQueue(): PendingSyncItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const saved = localStorage.getItem(PENDING_SYNC_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writePendingQueue(items: PendingSyncItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    if (items.length === 0) {
      localStorage.removeItem(PENDING_SYNC_KEY);
    } else {
      localStorage.setItem(PENDING_SYNC_KEY, JSON.stringify(items));
    }
  } catch {
    // ignore storage errors
  }
}

function enqueuePendingItem(item: PendingSyncItem): void {
  const itemWithNonce: PendingSyncItem = {
    ...item,
    nonce: item.nonce || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  };
  const queue = readPendingQueue();
  const filtered =
    itemWithNonce.op === 'upsert' || itemWithNonce.op === 'delete'
      ? queue.filter((q) => !(q.op === itemWithNonce.op && q.id === itemWithNonce.id))
      : queue;
  writePendingQueue([...filtered, itemWithNonce]);
}

function getAdminPinHeader(explicitPin?: string): string {
  if (typeof explicitPin === 'string' && explicitPin.trim()) {
    return explicitPin.trim();
  }
  if (typeof window !== 'undefined') {
    return sessionStorage.getItem(ADMIN_PIN_STORAGE_KEY) || '';
  }
  return '';
}

async function parseErrorMessage(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (data && typeof data.error === 'string' && data.error) {
      return data.error;
    }
  } catch {
    // ignore parse failure
  }
  return `Erro HTTP ${res.status}`;
}

function applyPendingQueueOverlay(baseUsers: RegisteredUser[]): RegisteredUser[] {
  const queue = readPendingQueue();
  if (queue.length === 0) return sortUsersNewestFirst(baseUsers);

  let current = [...baseUsers];
  for (const item of queue) {
    if (item.op === 'upsert') {
      current = upsertInList(current, item.payload as RegisteredUser);
    } else if (item.op === 'status') {
      const { userId, accessStatus } = item.payload as {
        userId: string;
        accessStatus: UserAccessStatus;
      };
      current = current.map((u) => (u.id === userId ? { ...u, accessStatus } : u));
    } else if (item.op === 'batch_status') {
      const { userIds, accessStatus } = item.payload as {
        userIds: string[];
        accessStatus: UserAccessStatus;
      };
      const idSet = new Set(userIds);
      current = current.map((u) => (idSet.has(u.id) ? { ...u, accessStatus } : u));
    } else if (item.op === 'delete') {
      current = current.filter((u) => u.id !== item.id);
    }
  }
  return sortUsersNewestFirst(current);
}

let inFlightFlushPromise: Promise<{ flushed: number; remaining: number; error?: string }> | null =
  null;

/**
 * Flush queued offline registration mutations sequentially with single-flight lock
 * and live-queue reconciliation.
 */
export async function flushPendingSyncQueue(
  adminPin?: string
): Promise<{ flushed: number; remaining: number; error?: string }> {
  if (inFlightFlushPromise) {
    const currentResult = await inFlightFlushPromise;
    const explicitPin = typeof adminPin === 'string' && adminPin.trim() ? adminPin.trim() : '';
    if (!explicitPin || readPendingQueue().length === 0) {
      return currentResult;
    }
  }

  const runFlush = async (): Promise<{ flushed: number; remaining: number; error?: string }> => {
    const snapshot = readPendingQueue();
    if (snapshot.length === 0) {
      return { flushed: 0, remaining: 0 };
    }

    let flushed = 0;
    let lastError: string | undefined;
    const settledKeys = new Set<string>();

    try {
      for (let i = 0; i < snapshot.length; i += 1) {
        const item = snapshot[i];
        const pin = getAdminPinHeader(adminPin);

        if (item.op !== 'upsert' && !pin) {
          lastError =
            lastError || 'PIN de administrador necessário para sincronizar ações pendentes';
          continue;
        }

        try {
          let res: Response;
          if (item.op === 'upsert') {
            const headers: Record<string, string> = { 'Content-Type': 'application/json' };
            if (pin) headers['x-admin-pin'] = pin;
            res = await fetch(API_BASE, {
              method: 'POST',
              headers,
              body: JSON.stringify(item.payload),
            });
          } else if (item.op === 'status' || item.op === 'batch_status') {
            res = await fetch(API_BASE, {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                'x-admin-pin': pin,
              },
              body: JSON.stringify(item.payload),
            });
          } else {
            res = await fetch(`${API_BASE}?id=${encodeURIComponent(item.id)}`, {
              method: 'DELETE',
              headers: {
                'x-admin-pin': pin,
              },
            });
          }

          if (res.ok) {
            flushed += 1;
            settledKeys.add(getPendingItemKey(item));
            if (typeof window !== 'undefined') {
              localStorage.setItem(CLOUD_INITIALIZED_KEY, 'true');
            }
            continue;
          }

          lastError = await parseErrorMessage(res);
          if (res.status === 401 || res.status === 403) {
            // Preserve auth-gated admin ops in queue until valid PIN is provided
            continue;
          }
          if (res.status >= 400 && res.status < 500) {
            // Drop permanent non-auth validation/not-found errors rather than retrying forever
            settledKeys.add(getPendingItemKey(item));
            continue;
          }

          break;
        } catch (err) {
          lastError = err instanceof Error ? err.message : 'Sem ligação ao servidor';
          break;
        }
      }
    } finally {
      const liveQueue = readPendingQueue();
      const reconciled = liveQueue.filter((q) => !settledKeys.has(getPendingItemKey(q)));
      writePendingQueue(reconciled);
    }

    return { flushed, remaining: readPendingQueue().length, error: lastError };
  };

  const promise = runFlush();
  inFlightFlushPromise = promise;
  try {
    return await promise;
  } finally {
    if (inFlightFlushPromise === promise) {
      inFlightFlushPromise = null;
    }
  }
}

/**
 * Authoritative fetch from /api/registrations.
 */
export async function fetchRegistrationsFromCloud(
  initialFallback: RegisteredUser[] = [],
  explicitAdminPin?: string
): Promise<CloudFetchResult> {
  if (readPendingQueue().length > 0) {
    await flushPendingSyncQueue(explicitAdminPin);
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const pin = getAdminPinHeader(explicitAdminPin);
    const reqHeaders: Record<string, string> = {
      'Cache-Control': 'no-cache',
    };
    if (pin) {
      reqHeaders['x-admin-pin'] = pin;
    }
    const res = await fetch(API_BASE, {
      method: 'GET',
      cache: 'no-store',
      headers: reqHeaders,
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      throw new Error(await parseErrorMessage(res));
    }

    const data = await res.json();
    if (!Array.isArray(data)) {
      throw new Error('Resposta inválida do servidor de registos');
    }

    const initializedHeader = res.headers.get('x-equiflow-store-initialized');
    const serverInitialized = initializedHeader === 'true' || data.length > 0;
    const localInitialized =
      typeof window !== 'undefined' && localStorage.getItem(CLOUD_INITIALIZED_KEY) === 'true';

    if (serverInitialized && typeof window !== 'undefined') {
      localStorage.setItem(CLOUD_INITIALIZED_KEY, 'true');
    }

    const shouldSeedMocks =
      data.length === 0 && !serverInitialized && !localInitialized && initialFallback.length > 0;
    const baseUsers: RegisteredUser[] = shouldSeedMocks ? initialFallback : data;
    const merged = applyPendingQueueOverlay(baseUsers);

    writeLocalUsers(merged);

    return {
      ok: true,
      users: merged,
      initialized: serverInitialized || localInitialized,
    };
  } catch (err) {
    const localUsers = readLocalUsers();
    const localInitialized =
      typeof window !== 'undefined' && localStorage.getItem(CLOUD_INITIALIZED_KEY) === 'true';
    const base =
      localUsers.length > 0 || localInitialized ? localUsers : initialFallback;
    const merged = applyPendingQueueOverlay(base);

    return {
      ok: false,
      users: merged,
      initialized: localInitialized,
      error: err instanceof Error ? err.message : 'Erro ao sincronizar com a cloud',
    };
  }
}

/**
 * Persist a registration via POST /api/registrations with strict await and offline queue fallback.
 */
export async function saveRegistrationToCloud(
  newUser: RegisteredUser,
  adminPin?: string
): Promise<CloudSyncResult<RegisteredUser>> {
  const userWithTimestamp: RegisteredUser = {
    ...newUser,
    createdAtIso: newUser.createdAtIso || new Date().toISOString(),
  };

  const pin = getAdminPinHeader(adminPin);
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (pin) {
    headers['x-admin-pin'] = pin;
  }

  try {
    const res = await fetch(API_BASE, {
      method: 'POST',
      headers,
      body: JSON.stringify(userWithTimestamp),
    });

    if (res.ok) {
      const payload = await res.json().catch(() => null);
      const savedUser: RegisteredUser =
        payload && payload.user ? (payload.user as RegisteredUser) : userWithTimestamp;
      writeLocalUsers(upsertInList(readLocalUsers(), savedUser));
      writePendingQueue(
        readPendingQueue().filter((q) => !(q.op === 'upsert' && q.id === savedUser.id))
      );
      if (typeof window !== 'undefined') {
        localStorage.setItem(CLOUD_INITIALIZED_KEY, 'true');
      }
      return {
        ok: true,
        synced: true,
        status: res.status,
        data: savedUser,
      };
    }

    const errorMsg = await parseErrorMessage(res);
    if (res.status >= 400 && res.status < 500) {
      return {
        ok: false,
        synced: false,
        queued: false,
        status: res.status,
        error: errorMsg,
      };
    }

    writeLocalUsers(upsertInList(readLocalUsers(), userWithTimestamp));
    enqueuePendingItem({
      id: userWithTimestamp.id,
      op: 'upsert',
      payload: userWithTimestamp,
      createdAtIso: userWithTimestamp.createdAtIso || new Date().toISOString(),
    });
    return {
      ok: false,
      synced: false,
      queued: true,
      status: res.status,
      error: errorMsg,
    };
  } catch (err) {
    writeLocalUsers(upsertInList(readLocalUsers(), userWithTimestamp));
    enqueuePendingItem({
      id: userWithTimestamp.id,
      op: 'upsert',
      payload: userWithTimestamp,
      createdAtIso: userWithTimestamp.createdAtIso || new Date().toISOString(),
    });
    return {
      ok: false,
      synced: false,
      queued: true,
      error: err instanceof Error ? err.message : 'Sem ligação à cloud',
    };
  }
}

/**
 * Update specific fields (e.g. isVip, identityVerified, paymentVerified) of a single user via PUT /api/registrations.
 */
export async function updateRegistrationFieldsInCloud(
  userId: string,
  fields: Partial<Pick<RegisteredUser, 'isVip' | 'identityVerified' | 'experienceVerified' | 'paymentVerified' | 'accessStatus'>>,
  adminPin?: string
): Promise<CloudSyncResult<RegisteredUser[]>> {
  const payload = { userId, ...fields };

  try {
    const res = await fetch(API_BASE, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': getAdminPinHeader(adminPin),
      },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const body = await res.json().catch(() => null);
      const updatedList = readLocalUsers().map((u) =>
        u.id === userId ? { ...u, ...fields } : u
      );
      writeLocalUsers(updatedList);
      if (typeof window !== 'undefined') {
        localStorage.setItem(CLOUD_INITIALIZED_KEY, 'true');
      }
      return {
        ok: true,
        synced: true,
        status: res.status,
        data: body?.updated || [],
      };
    }

    const errorMsg = await parseErrorMessage(res);
    if (res.status >= 400 && res.status < 500) {
      return {
        ok: false,
        synced: false,
        queued: false,
        status: res.status,
        error: errorMsg,
      };
    }

    enqueuePendingItem({
      id: userId,
      op: 'status',
      payload,
      createdAtIso: new Date().toISOString(),
    });
    return {
      ok: false,
      synced: false,
      queued: true,
      status: res.status,
      error: errorMsg,
    };
  } catch (err) {
    enqueuePendingItem({
      id: userId,
      op: 'status',
      payload,
      createdAtIso: new Date().toISOString(),
    });
    return {
      ok: false,
      synced: false,
      queued: true,
      error: err instanceof Error ? err.message : 'Sem ligação ao servidor',
    };
  }
}

/**
 * Update a single user's access status (or fields) via PUT /api/registrations with x-admin-pin.
 */
export async function updateRegistrationStatusInCloud(
  userId: string,
  newStatus: UserAccessStatus,
  adminPin?: string
): Promise<CloudSyncResult<RegisteredUser[]>> {
  const payload = { userId, accessStatus: newStatus };

  try {
    const res = await fetch(API_BASE, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': getAdminPinHeader(adminPin),
      },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const body = await res.json().catch(() => null);
      const updatedList = readLocalUsers().map((u) =>
        u.id === userId ? { ...u, accessStatus: newStatus } : u
      );
      writeLocalUsers(updatedList);
      if (typeof window !== 'undefined') {
        localStorage.setItem(CLOUD_INITIALIZED_KEY, 'true');
      }
      return {
        ok: true,
        synced: true,
        status: res.status,
        data: body?.updated || [],
      };
    }

    const errorMsg = await parseErrorMessage(res);
    if (res.status >= 400 && res.status < 500) {
      return {
        ok: false,
        synced: false,
        queued: false,
        status: res.status,
        error: errorMsg,
      };
    }

    enqueuePendingItem({
      id: userId,
      op: 'status',
      payload,
      createdAtIso: new Date().toISOString(),
    });
    return {
      ok: false,
      synced: false,
      queued: true,
      status: res.status,
      error: errorMsg,
    };
  } catch (err) {
    enqueuePendingItem({
      id: userId,
      op: 'status',
      payload,
      createdAtIso: new Date().toISOString(),
    });
    return {
      ok: false,
      synced: false,
      queued: true,
      error: err instanceof Error ? err.message : 'Sem ligação à cloud',
    };
  }
}

/**
 * Atomically update multiple users' access status via PUT /api/registrations.
 */
export async function batchUpdateRegistrationStatusInCloud(
  userIds: string[],
  newStatus: UserAccessStatus,
  adminPin?: string
): Promise<CloudSyncResult<RegisteredUser[]>> {
  if (userIds.length === 0) {
    return { ok: true, synced: true, status: 200, data: [] };
  }

  const payload = { userIds, accessStatus: newStatus };

  try {
    const res = await fetch(API_BASE, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': getAdminPinHeader(adminPin),
      },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const body = await res.json().catch(() => null);
      const idSet = new Set(userIds);
      const updatedList = readLocalUsers().map((u) =>
        idSet.has(u.id) ? { ...u, accessStatus: newStatus } : u
      );
      writeLocalUsers(updatedList);
      if (typeof window !== 'undefined') {
        localStorage.setItem(CLOUD_INITIALIZED_KEY, 'true');
      }
      return {
        ok: true,
        synced: true,
        status: res.status,
        data: body?.updated || [],
      };
    }

    const errorMsg = await parseErrorMessage(res);
    if (res.status >= 400 && res.status < 500) {
      return {
        ok: false,
        synced: false,
        queued: false,
        status: res.status,
        error: errorMsg,
      };
    }

    enqueuePendingItem({
      id: `batch-${Date.now()}`,
      op: 'batch_status',
      payload,
      createdAtIso: new Date().toISOString(),
    });
    return {
      ok: false,
      synced: false,
      queued: true,
      status: res.status,
      error: errorMsg,
    };
  } catch (err) {
    enqueuePendingItem({
      id: `batch-${Date.now()}`,
      op: 'batch_status',
      payload,
      createdAtIso: new Date().toISOString(),
    });
    return {
      ok: false,
      synced: false,
      queued: true,
      error: err instanceof Error ? err.message : 'Sem ligação à cloud',
    };
  }
}

/**
 * Delete a registration via DELETE /api/registrations?id=<userId> with x-admin-pin.
 */
export async function deleteRegistrationInCloud(
  userId: string,
  adminPin?: string
): Promise<CloudSyncResult<{ id: string }>> {
  try {
    const res = await fetch(`${API_BASE}?id=${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      headers: {
        'x-admin-pin': getAdminPinHeader(adminPin),
      },
    });

    if (res.ok) {
      writeLocalUsers(readLocalUsers().filter((u) => u.id !== userId));
      if (typeof window !== 'undefined') {
        localStorage.setItem(CLOUD_INITIALIZED_KEY, 'true');
      }
      return {
        ok: true,
        synced: true,
        status: res.status,
        data: { id: userId },
      };
    }

    const errorMsg = await parseErrorMessage(res);
    if (res.status >= 400 && res.status < 500) {
      return {
        ok: false,
        synced: false,
        queued: false,
        status: res.status,
        error: errorMsg,
      };
    }

    writeLocalUsers(readLocalUsers().filter((u) => u.id !== userId));
    enqueuePendingItem({
      id: userId,
      op: 'delete',
      payload: { id: userId },
      createdAtIso: new Date().toISOString(),
    });
    return {
      ok: false,
      synced: false,
      queued: true,
      status: res.status,
      error: errorMsg,
    };
  } catch (err) {
    writeLocalUsers(readLocalUsers().filter((u) => u.id !== userId));
    enqueuePendingItem({
      id: userId,
      op: 'delete',
      payload: { id: userId },
      createdAtIso: new Date().toISOString(),
    });
    return {
      ok: false,
      synced: false,
      queued: true,
      error: err instanceof Error ? err.message : 'Sem ligação à cloud',
    };
  }
}


export async function updateSelfProfileInCloud(
  userId: string,
  email: string | undefined,
  fields: {
    name?: string;
    avatar?: string;
    bio?: string;
    competencies?: string[];
    phone?: string;
    city?: string;
    region?: RegisteredUser['region'];
    subTitle?: string;
    profilePublished?: boolean;
    dailyRate?: number;
    rateUnit?: RegisteredUser['rateUnit'];
    experienceYears?: number;
    headline?: string;
  }
): Promise<CloudSyncResult<RegisteredUser>> {
  const localUsers = readLocalUsers();
  const normalizedEmail = (email || '').trim().toLowerCase();
  const nextLocal = localUsers.map((u) => {
    const match =
      u.id === userId ||
      (normalizedEmail !== '' && (u.email || '').trim().toLowerCase() === normalizedEmail);
    return match ? { ...u, ...fields, updatedAtIso: new Date().toISOString() } : u;
  });
  writeLocalUsers(nextLocal);

  try {
    const res = await fetch(API_BASE, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        selfProfileUpdate: true,
        userId,
        email: email || '',
        ...fields,
      }),
    });

    if (res.ok) {
      const payload = (await res.json().catch(() => null)) as
        | { updated?: RegisteredUser[] }
        | null;
      const updatedUser = payload?.updated?.[0];
      return { ok: true, synced: true, status: res.status, data: updatedUser };
    }

    const errorMsg = await parseErrorMessage(res);
    return { ok: false, synced: false, status: res.status, error: errorMsg };
  } catch (err) {
    return {
      ok: false,
      synced: false,
      error: err instanceof Error ? err.message : 'Sem ligação à cloud',
    };
  }
}


export interface PromoCampaignStatus {
  enabled: boolean;
  maxSlots: number;
  instaCount: number;
  activeNow: boolean;
}

export async function fetchPromoCampaignStatus(): Promise<PromoCampaignStatus> {
  try {
    const res = await fetch(`${API_BASE}?promo=1`, { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as Partial<PromoCampaignStatus>;
      return {
        enabled: typeof data.enabled === 'boolean' ? data.enabled : true,
        maxSlots: typeof data.maxSlots === 'number' ? data.maxSlots : 30,
        instaCount: typeof data.instaCount === 'number' ? data.instaCount : 0,
        activeNow: typeof data.activeNow === 'boolean' ? data.activeNow : true,
      };
    }
  } catch {
    // fallback default
  }
  return { enabled: true, maxSlots: 30, instaCount: 0, activeNow: true };
}

export async function updatePromoCampaignStatus(
  config: { enabled: boolean; maxSlots: number },
  adminPin?: string
): Promise<CloudSyncResult<PromoCampaignStatus>> {
  const pin = getAdminPinHeader(adminPin);
  if (!pin) {
    return { ok: false, synced: false, error: 'PIN de administrador necessário' };
  }
  try {
    const res = await fetch(`${API_BASE}?promo=1`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': pin,
      },
      body: JSON.stringify(config),
    });
    if (res.ok) {
      const data = (await res.json()) as PromoCampaignStatus;
      return { ok: true, synced: true, status: res.status, data };
    }
    const errMsg = await parseErrorMessage(res);
    return { ok: false, synced: false, status: res.status, error: errMsg };
  } catch (err) {
    return {
      ok: false,
      synced: false,
      error: err instanceof Error ? err.message : 'Sem ligação ao servidor',
    };
  }
}


export interface CloudLoginResult {
  ok: boolean;
  user?: RegisteredUser;
  code?: string;
  error?: string;
  networkError?: boolean;
}

export async function loginUserViaCloud(
  email: string,
  passwordHash: string
): Promise<CloudLoginResult> {
  try {
    const res = await fetch(`${API_BASE}?action=login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), passwordHash }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data && data.user) {
      return { ok: true, user: data.user as RegisteredUser };
    }
    return {
      ok: false,
      code: typeof data?.code === 'string' ? data.code : undefined,
      error: typeof data?.error === 'string' ? data.error : `Erro HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      networkError: true,
      error: err instanceof Error ? err.message : 'Sem ligação ao servidor',
    };
  }
}

export async function exportUserDataFromCloud(params: {
  userId?: string;
  email?: string;
  passwordHash?: string;
}): Promise<{ ok: boolean; payload?: unknown; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}?action=export`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data) {
      return { ok: true, payload: data };
    }
    return {
      ok: false,
      error: typeof data?.error === 'string' ? data.error : `Erro HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Sem ligação ao servidor',
    };
  }
}

export async function changeUserPasswordInCloud(params: {
  userId?: string;
  email?: string;
  passwordHash?: string;
  newPasswordHash: string;
}): Promise<{ ok: boolean; message?: string; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}?action=change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data?.success) {
      return {
        ok: true,
        message: typeof data.message === 'string' ? data.message : 'Palavra-passe alterada com sucesso!',
      };
    }
    return {
      ok: false,
      error: typeof data?.error === 'string' ? data.error : `Erro HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Sem ligação ao servidor',
    };
  }
}

export async function resetUserPasswordInCloud(params: {
  email: string;
  nif: string;
  newPasswordHash: string;
}): Promise<{ ok: boolean; message?: string; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}?action=reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data?.success) {
      return {
        ok: true,
        message: typeof data.message === 'string' ? data.message : 'Palavra-passe redefinida com sucesso!',
      };
    }
    return {
      ok: false,
      error: typeof data?.error === 'string' ? data.error : `Erro HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Sem ligação ao servidor',
    };
  }
}

export async function deleteOwnAccountFromCloud(params: {
  userId?: string;
  email?: string;
  passwordHash?: string;
}): Promise<{ ok: boolean; deletedId?: string; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}?action=delete-self`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data?.success) {
      if (params.userId) {
        writeLocalUsers(readLocalUsers().filter((u) => u.id !== params.userId));
      }
      return { ok: true, deletedId: data.deletedId };
    }
    return {
      ok: false,
      error: typeof data?.error === 'string' ? data.error : `Erro HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Sem ligação ao servidor',
    };
  }
}
