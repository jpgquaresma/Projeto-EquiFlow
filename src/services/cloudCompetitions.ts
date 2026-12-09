import type { Competition } from '../types/equiflow';

import { resolveApiUrl } from './apiConfig';

const COMPETITIONS_API = resolveApiUrl('/api/competitions');
const ADMIN_PIN_STORAGE_KEY = 'equiflow_admin_pin_session';

function getStoredAdminPin(explicitPin?: string): string {
  if (explicitPin && explicitPin.trim()) return explicitPin.trim();
  if (typeof window !== 'undefined') {
    return (
      sessionStorage.getItem(ADMIN_PIN_STORAGE_KEY) ||
      localStorage.getItem(ADMIN_PIN_STORAGE_KEY) ||
      '1304'
    );
  }
  return '1304';
}

export function isRaideCompetition(c: Competition): boolean {
  const cat = String(c.mainCategory || '').toLowerCase();
  const disc = String(c.discipline || '').toLowerCase();
  const name = String(c.name || '').toLowerCase();
  const lvl = String(c.level || '').toUpperCase();
  return (
    cat.includes('raide') ||
    cat.includes('endurance') ||
    disc.includes('raide') ||
    disc.includes('endurance') ||
    name.includes('raide') ||
    name.includes('raid ') ||
    lvl === 'CRN' ||
    lvl === 'CEI'
  );
}

export function isCompetitionExpired(c: Competition, nowMs = Date.now()): boolean {
  const raw = String(c.dates || '').trim();
  if (!raw) return false;
  const dmyMatches = [...raw.matchAll(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/g)];
  if (dmyMatches.length > 0) {
    const last = dmyMatches[dmyMatches.length - 1];
    const end = new Date(Date.UTC(Number(last[3]), Number(last[2]) - 1, Number(last[1]), 23, 59, 59, 999));
    return end.getTime() < nowMs;
  }
  const isoMatches = [...raw.matchAll(/(\d{4})-(\d{2})-(\d{2})/g)];
  if (isoMatches.length > 0) {
    const last = isoMatches[isoMatches.length - 1];
    const end = new Date(Date.UTC(Number(last[1]), Number(last[2]) - 1, Number(last[3]), 23, 59, 59, 999));
    return end.getTime() < nowMs;
  }
  return false;
}

export async function fetchCompetitionsFromCloud(): Promise<{
  ok: boolean;
  initialized: boolean;
  competitions: Competition[];
}> {
  try {
    const res = await fetch(COMPETITIONS_API, { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as {
        ok?: boolean;
        initialized?: boolean;
        competitions?: Competition[];
      };
      if (data?.ok) {
        return {
          ok: true,
          initialized: Boolean(data.initialized),
          competitions: Array.isArray(data.competitions)
            ? data.competitions.filter((c) => !isRaideCompetition(c) && !isCompetitionExpired(c))
            : [],
        };
      }
    }
  } catch {
    // fallback to local
  }
  return { ok: false, initialized: false, competitions: [] };
}

export async function saveCompetitionsToCloud(
  competitions: Competition[],
  adminPin?: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(COMPETITIONS_API, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': getStoredAdminPin(adminPin),
      },
      body: JSON.stringify({ competitions }),
    });
    const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    return { ok: Boolean(res.ok && data?.ok), error: data?.error };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Sem ligação ao servidor' };
  }
}


export interface CompetitionSyncResult {
  ok: boolean;
  addedCount: number;
  totalCount: number;
  competitions: Competition[];
  emailReport?: {
    sentCount: number;
    failedCount: number;
    totalRecipients: number;
    reason?: string;
  } | null;
  error?: string;
}

export async function syncFepCompetitionsInCloud(options: {
  sendEmails?: boolean;
  notifyOnly?: boolean;
  adminPin?: string;
} = {}): Promise<CompetitionSyncResult> {
  const action = options.notifyOnly ? 'notify' : 'sync';
  try {
    const res = await fetch(`${COMPETITIONS_API}?action=${action}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': getStoredAdminPin(options.adminPin),
      },
      body: JSON.stringify({ sendEmails: Boolean(options.sendEmails) }),
    });
    const data = (await res.json().catch(() => null)) as Partial<CompetitionSyncResult> | null;
    if (res.ok && data?.ok) {
      return {
        ok: true,
        addedCount: Number(data.addedCount || 0),
        totalCount: Number(data.totalCount || 0),
        competitions: Array.isArray(data.competitions) ? data.competitions : [],
        emailReport: data.emailReport || null,
      };
    }
    return {
      ok: false,
      addedCount: 0,
      totalCount: 0,
      competitions: [],
      error: data?.error || `Erro HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      addedCount: 0,
      totalCount: 0,
      competitions: [],
      error: err instanceof Error ? err.message : 'Sem ligação ao servidor',
    };
  }
}


export async function applyGroomToCompetitionInCloud(
  competitionId: string,
  candidate: {
    groomId: string;
    groomName: string;
    phone: string;
    email?: string;
    pricePerHorse: number;
    maxHorses: number;
    notes?: string;
  }
): Promise<{ ok: boolean; competitions?: Competition[]; error?: string }> {
  try {
    const res = await fetch(`${COMPETITIONS_API}?action=apply-groom`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ competitionId, candidate }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      competitions?: Competition[];
      error?: string;
    } | null;
    if (res.ok && data?.ok) {
      return { ok: true, competitions: data.competitions };
    }
    return { ok: false, error: data?.error || `Erro HTTP ${res.status}` };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Sem ligação ao servidor' };
  }
}

export async function removeGroomFromCompetitionInCloud(
  competitionId: string,
  groomId: string
): Promise<{ ok: boolean; competitions?: Competition[]; error?: string }> {
  try {
    const res = await fetch(`${COMPETITIONS_API}?action=remove-groom`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ competitionId, groomId }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      competitions?: Competition[];
      error?: string;
    } | null;
    if (res.ok && data?.ok) {
      return { ok: true, competitions: data.competitions };
    }
    return { ok: false, error: data?.error || `Erro HTTP ${res.status}` };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Sem ligação ao servidor' };
  }
}
