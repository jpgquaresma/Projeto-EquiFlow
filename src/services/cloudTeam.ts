import type {
  Horse,
  DailyLogEntry,
  TeamMember,
  CompetitionHubEvent,
  TeamNotification,
  StockItem,
} from '../types/equiflow';

export interface TeamInfo {
  ownerKey: string;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  code: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface TeamWorkspaceData {
  horses: Horse[];
  dailyLogs: DailyLogEntry[];
  teamMembers: TeamMember[];
  competitionEvents: CompetitionHubEvent[];
  teamNotifications: TeamNotification[];
  stockItems?: StockItem[];
  updatedAtIso?: string;
}

export interface TeamApiResult {
  ok: boolean;
  team?: TeamInfo;
  workspace?: TeamWorkspaceData;
  error?: string;
}

import { resolveApiUrl } from './apiConfig';

const TEAM_API = resolveApiUrl('/api/team');

export function buildLocalFallbackTeamCode(ownerId: string, ownerName: string): string {
  const letters = String(ownerName || 'EQ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 4)
    .padEnd(3, 'X');
  let hash = 0;
  const seed = `${ownerId}:${ownerName}`;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const suffix = hash.toString(36).toUpperCase().padStart(4, '0').slice(0, 4);
  return `EF-${letters}-${suffix}`;
}

export async function fetchOrCreateRiderTeam(
  ownerId: string,
  ownerEmail: string | undefined,
  ownerName: string
): Promise<TeamApiResult> {
  try {
    const params = new URLSearchParams({
      ownerId: ownerId || '',
      ownerEmail: ownerEmail || '',
      ownerName: ownerName || 'Cavaleiro',
    });
    const res = await fetch(`${TEAM_API}?${params.toString()}`, { cache: 'no-store' });
    const data = (await res.json().catch(() => null)) as TeamApiResult | null;
    if (res.ok && data?.ok && data.team) {
      return data;
    }
    return { ok: false, error: data?.error || `HTTP ${res.status}` };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Sem ligação ao servidor' };
  }
}

export async function joinTeamByCode(rawCode: string): Promise<TeamApiResult> {
  const cleanCode = rawCode.trim().toUpperCase();
  if (!cleanCode) {
    return { ok: false, error: 'Introduz o código enviado pelo teu Cavaleiro.' };
  }
  try {
    const res = await fetch(`${TEAM_API}?code=${encodeURIComponent(cleanCode)}`, {
      cache: 'no-store',
    });
    const data = (await res.json().catch(() => null)) as TeamApiResult | null;
    if (res.ok && data?.ok && data.team) {
      return data;
    }
    return {
      ok: false,
      error: data?.error || 'Código inválido ou não encontrado. Confirma com o teu Cavaleiro.',
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Sem ligação ao servidor' };
  }
}

export async function rotateRiderTeamCode(
  ownerId: string,
  ownerEmail: string | undefined,
  ownerName: string
): Promise<TeamApiResult> {
  try {
    const res = await fetch(TEAM_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'rotate_code',
        ownerId,
        ownerEmail: ownerEmail || '',
        ownerName,
      }),
    });
    const data = (await res.json().catch(() => null)) as TeamApiResult | null;
    if (res.ok && data?.ok && data.team) {
      return data;
    }
    return { ok: false, error: data?.error || `HTTP ${res.status}` };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Sem ligação ao servidor' };
  }
}

export async function saveTeamWorkspaceToCloud(
  identity: { code?: string; ownerId?: string; ownerEmail?: string },
  workspace: TeamWorkspaceData
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(TEAM_API, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: identity.code || '',
        ownerId: identity.ownerId || '',
        ownerEmail: identity.ownerEmail || '',
        workspace,
      }),
    });
    const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    return { ok: Boolean(res.ok && data?.ok), error: data?.error };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Sem ligação ao servidor' };
  }
}
