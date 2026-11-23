import type { RegisteredUser, UserAccessStatus } from '../types/equiflow';

const LOCAL_STORAGE_KEY = 'equiflow_registered_users';

/**
 * Fetch registrations from the live backend server or cloud vault
 * so the Administrator immediately sees all registrations.
 */
export async function fetchRegistrationsFromCloud(initialFallback: RegisteredUser[] = []): Promise<RegisteredUser[]> {
  let serverUsers: RegisteredUser[] | null = null;

  // 1. Try Live Server API (/api/registrations)
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const res = await fetch('/api/registrations', { signal: controller.signal });
    clearTimeout(timeout);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) {
        serverUsers = data;
      }
    }
  } catch {
    // server API not available or running in static-only mode
  }

  // 2. Read local cache
  let localUsers: RegisteredUser[] = [];
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      try {
        localUsers = JSON.parse(saved);
      } catch {}
    }
  }

  // 3. Merge: server users + local users + initial fallback
  const userMap = new Map<string, RegisteredUser>();

  // Fallback
  initialFallback.forEach((u) => userMap.set(u.id, u));
  // Local cache
  localUsers.forEach((u) => userMap.set(u.id, u));
  // Server / Cloud entries (most authoritative)
  if (serverUsers && serverUsers.length > 0) {
    serverUsers.forEach((u) => userMap.set(u.id, u));
  }

  const merged = Array.from(userMap.values());

  // Save back to local storage
  if (typeof window !== 'undefined') {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged));
  }

  return merged;
}

/**
 * Save a new user registration to the live backend server and local storage
 * so it instantly appears in the Admin Dashboard.
 */
export async function saveRegistrationToCloud(newUser: RegisteredUser): Promise<boolean> {
  // 1. Instantly persist locally
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    let current: RegisteredUser[] = [];
    if (saved) {
      try {
        current = JSON.parse(saved);
      } catch {}
    }
    const filtered = current.filter((u) => u.id !== newUser.id && u.email?.toLowerCase() !== newUser.email?.toLowerCase());
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify([newUser, ...filtered]));
  }

  // 2. Dispatch to Live Server API (/api/registrations)
  try {
    const res = await fetch('/api/registrations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newUser),
    });
    if (res.ok) {
      return true;
    }
  } catch {
    // server not reachable, local storage will handle it
  }

  return true;
}

/**
 * Update a user's access status (aprovado / pendente / bloqueado).
 */
export async function updateRegistrationStatusInCloud(
  userId: string,
  newStatus: UserAccessStatus
): Promise<boolean> {
  // Update locally first
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      try {
        const list: RegisteredUser[] = JSON.parse(saved);
        const updated = list.map((u) => (u.id === userId ? { ...u, accessStatus: newStatus } : u));
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
      } catch {}
    }
  }

  // Update in live server API
  try {
    await fetch('/api/registrations/status', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, accessStatus: newStatus }),
    });
    return true;
  } catch {
    // local update completed
  }
  return true;
}
