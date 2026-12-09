import { Capacitor } from '@capacitor/core';

const PRODUCTION_API_ORIGIN = 'https://equiflow-pt.vercel.app';

/**
 * Resolves relative `/api/*` paths to the live production origin when running
 * inside a native Capacitor WebView (Android/iOS) or Electron file:// shell,
 * while keeping same-origin relative URLs in normal web browsers.
 */
export function resolveApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  if (typeof window === 'undefined') {
    return normalizedPath;
  }

  const configuredOrigin = (
    (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_API_ORIGIN || ''
  )
    .trim()
    .replace(/\/+$/, '');

  const isNative =
    Capacitor.isNativePlatform() ||
    window.location.protocol === 'capacitor:' ||
    window.location.protocol === 'file:';

  if (isNative) {
    return `${configuredOrigin || PRODUCTION_API_ORIGIN}${normalizedPath}`;
  }

  return configuredOrigin ? `${configuredOrigin}${normalizedPath}` : normalizedPath;
}
