/**
 * Envio de leads do formulário de validação para o Google Sheets
 * (via Web App do Google Apps Script — ver docs/google-sheets/README.md).
 */

/** Versão da política de privacidade (public/privacidade.html). Atualizar quando a política mudar. */
export const PRIVACY_POLICY_VERSION = '2026-11-29';
export const PRIVACY_POLICY_URL = '/privacidade.html';

export interface LeadPayload {
  id: string;
  createdAt: string;
  role: 'cavaleiro' | 'profissional';
  name: string;
  email: string;
  whatsapp: string;
  region: string;
  categories: string[];
  frequency: string;
  difficulties: string[];
  interestedInVip: boolean;
  notes: string;
  /** Consentimento RGPD explícito (art. 6.º, n.º 1, a)). Tem de ser true. */
  privacyConsent: true;
  privacyPolicyVersion: string;
  /** Honeypot anti-spam: tem de ir vazio. */
  website: string;
  source: 'react' | 'standalone';
}

export type LeadSubmitResult =
  | { ok: true }
  | { ok: false; reason: 'not-configured' | 'network' | 'rejected' };

const ENDPOINT = (import.meta.env.VITE_LEADS_ENDPOINT as string | undefined)?.trim() ?? '';

export const isLeadsEndpointConfigured = ENDPOINT.length > 0;

export async function submitLead(payload: LeadPayload): Promise<LeadSubmitResult> {
  if (!isLeadsEndpointConfigured) {
    return { ok: false, reason: 'not-configured' };
  }

  try {
    // text/plain = "simple request": não há preflight CORS, que o Apps Script não suporta.
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });
    if (!res.ok) return { ok: false, reason: 'rejected' };
    const data = (await res.json().catch(() => null)) as { ok?: boolean } | null;
    return data?.ok ? { ok: true } : { ok: false, reason: 'rejected' };
  } catch {
    return { ok: false, reason: 'network' };
  }
}
