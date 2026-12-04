const SALT_PREFIX = 'equiflow-pt-v1:';

function fallbackHash(input: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `fb:${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

export async function hashPassword(rawPassword: string): Promise<string> {
  const input = `${SALT_PREFIX}${rawPassword}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const data = new TextEncoder().encode(input);
      const digest = await crypto.subtle.digest('SHA-256', data);
      const bytes = Array.from(new Uint8Array(digest));
      return `sha256:${bytes.map((b) => b.toString(16).padStart(2, '0')).join('')}`;
    } catch {
      return fallbackHash(input);
    }
  }
  return fallbackHash(input);
}

export async function verifyPassword(rawPassword: string, storedHash?: string): Promise<boolean> {
  if (!storedHash) return true; // Legacy accounts created before passwords were required
  const computed = await hashPassword(rawPassword);
  if (computed === storedHash) return true;
  if (storedHash.startsWith('fb:')) {
    return fallbackHash(`${SALT_PREFIX}${rawPassword}`) === storedHash;
  }
  return false;
}
