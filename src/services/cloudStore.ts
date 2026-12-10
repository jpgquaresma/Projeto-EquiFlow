export type StoreBucketName =
  | 'transportRides'
  | 'transportRequests'
  | 'jobOffers'
  | 'requests'
  | 'bookings'
  | 'socialPosts'
  | 'socialReels'
  | 'communityReviews'
  | 'vetClients'
  | 'vetTreatments'
  | 'farrierClients'
  | 'farrierShoeings';

import { resolveApiUrl } from './apiConfig.ts';

const STORE_API = resolveApiUrl('/api/store');

export async function fetchAllStoreBucketsFromCloud(): Promise<{
  ok: boolean;
  data: Partial<Record<StoreBucketName, unknown[]>>;
}> {
  try {
    const res = await fetch(STORE_API, { cache: 'no-store' });
    if (res.ok) {
      const payload = (await res.json()) as {
        ok?: boolean;
        data?: Partial<Record<StoreBucketName, unknown[]>>;
      };
      if (payload?.ok && payload.data && typeof payload.data === 'object') {
        return { ok: true, data: payload.data };
      }
    }
  } catch {
    // fallback to localStorage
  }
  return { ok: false, data: {} };
}

export async function saveStoreBucketToCloud(
  bucket: StoreBucketName,
  items: unknown[],
  ownerScope?: { ownerField: 'vetId' | 'farrierId'; ownerId: string }
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(STORE_API, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        ownerScope
          ? { bucket, items, ownerField: ownerScope.ownerField, ownerId: ownerScope.ownerId }
          : { bucket, items }
      ),
    });
    const payload = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    return { ok: Boolean(res.ok && payload?.ok), error: payload?.error };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Sem ligação ao servidor' };
  }
}
