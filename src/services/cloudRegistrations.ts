import type { RegisteredUser, UserAccessStatus } from '../types/equiflow';

// Master Cloud Vault IDs for Global Cross-Device Registration Sync
const PRIMARY_VAULT_ID = 'ff808181a09d98f701a209bfd3232aa2';
const MIRROR_VAULT_ID = 'ff808181a09d98f701a209c02ac82aa4';

const LOCAL_STORAGE_KEY = 'equiflow_registered_users';

/**
 * Fetch registrations from the cloud vault so any device (including the Administrator)
 * immediately sees registrations made by visitors from anywhere.
 */
export async function fetchRegistrationsFromCloud(initialFallback: RegisteredUser[] = []): Promise<RegisteredUser[]> {
  let cloudUsers: RegisteredUser[] | null = null;

  // Try Primary Vault
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`https://api.restful-api.dev/objects/${PRIMARY_VAULT_ID}`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.data?.registrations)) {
        cloudUsers = data.data.registrations;
      }
    }
  } catch (err) {
    console.warn('[EquiFlow Cloud] Primary vault unreachable, trying mirror...', err);
  }

  // Try Mirror Vault if primary failed
  if (!cloudUsers) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(`https://api.restful-api.dev/objects/${MIRROR_VAULT_ID}`, {
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.data?.registrations)) {
          cloudUsers = data.data.registrations;
        }
      }
    } catch (err) {
      console.warn('[EquiFlow Cloud] Mirror vault unreachable:', err);
    }
  }

  // Read local cache
  let localUsers: RegisteredUser[] = [];
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      try {
        localUsers = JSON.parse(saved);
      } catch {}
    }
  }

  // Merge: cloud users + local users + fallback
  const userMap = new Map<string, RegisteredUser>();

  // 1. Initial fallback
  initialFallback.forEach((u) => userMap.set(u.id, u));
  // 2. Local cache
  localUsers.forEach((u) => userMap.set(u.id, u));
  // 3. Cloud entries (most authoritative)
  if (cloudUsers && cloudUsers.length > 0) {
    cloudUsers.forEach((u) => userMap.set(u.id, u));
  }

  const merged = Array.from(userMap.values());

  // Save back to local storage
  if (typeof window !== 'undefined') {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged));
  }

  return merged;
}

/**
 * Save a new user registration to the global cloud vault so it instantly appears
 * in the Admin Dashboard on any device.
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
    const filtered = current.filter((u) => u.id !== newUser.id);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify([newUser, ...filtered]));
  }

  // 2. Background email & archive dispatch
  try {
    fetch('https://formsubmit.co/ajax/351939210794@equiflow.pt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        _subject: `Novo Registo EquiFlow: ${newUser.name} (${newUser.role})`,
        nome: newUser.name,
        funcao: newUser.role,
        telefone: newUser.phone,
        email: newUser.email,
        localidade: `${newUser.city} (${newUser.region})`,
        notas: newUser.notes || 'Inscrição efetuada no portal EquiFlow',
      }),
    }).catch(() => {});
  } catch {}

  // 3. Push to Cloud Vaults
  try {
    // Fetch latest cloud registrations to prevent overwriting
    let currentCloud: RegisteredUser[] = [];
    try {
      const getRes = await fetch(`https://api.restful-api.dev/objects/${PRIMARY_VAULT_ID}`);
      if (getRes.ok) {
        const json = await getRes.json();
        if (Array.isArray(json?.data?.registrations)) {
          currentCloud = json.data.registrations;
        }
      }
    } catch {}

    // Deduplicate and prepend new user
    const updatedRegistrations = [
      newUser,
      ...currentCloud.filter(
        (u) => u.id !== newUser.id && u.email.toLowerCase() !== newUser.email.toLowerCase()
      ),
    ];

    const payload = JSON.stringify({
      name: 'EquiFlow Production Registrations Cloud Vault',
      data: {
        app: 'equiflow-pt',
        updatedAt: new Date().toISOString(),
        registrations: updatedRegistrations,
      },
    });

    // Update Primary
    fetch(`https://api.restful-api.dev/objects/${PRIMARY_VAULT_ID}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
    }).catch((err) => console.warn('[EquiFlow Cloud] Primary PUT error:', err));

    // Update Mirror
    fetch(`https://api.restful-api.dev/objects/${MIRROR_VAULT_ID}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
    }).catch((err) => console.warn('[EquiFlow Cloud] Mirror PUT error:', err));

    return true;
  } catch (err) {
    console.error('[EquiFlow Cloud] Error syncing registration to cloud:', err);
    return false;
  }
}

/**
 * Update a user's access status (aprovado / pendente / bloqueado) in the cloud vault.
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

  // Update in cloud
  try {
    const getRes = await fetch(`https://api.restful-api.dev/objects/${PRIMARY_VAULT_ID}`);
    if (getRes.ok) {
      const json = await getRes.json();
      const list: RegisteredUser[] = json?.data?.registrations || [];
      const updated = list.map((u) => (u.id === userId ? { ...u, accessStatus: newStatus } : u));

      const payload = JSON.stringify({
        name: 'EquiFlow Production Registrations Cloud Vault',
        data: {
          app: 'equiflow-pt',
          updatedAt: new Date().toISOString(),
          registrations: updated,
        },
      });

      fetch(`https://api.restful-api.dev/objects/${PRIMARY_VAULT_ID}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      }).catch(() => {});

      fetch(`https://api.restful-api.dev/objects/${MIRROR_VAULT_ID}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      }).catch(() => {});

      return true;
    }
  } catch (err) {
    console.error('[EquiFlow Cloud] Error updating status in cloud:', err);
  }
  return false;
}
