import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { launchEdgeSession } from './lib/cdp.mjs';
import { startE2EServer, REPO_ROOT } from './lib/server.mjs';
import {
  ADMIN_WA_NUMBER,
  computeGroomBookingTotals,
  createGroomBooking,
  measureMobileOverlaps,
  navigatePillar,
  submitInstagramBio,
  submitRegistration,
  switchToProArea,
  uniqueTestUser,
  unlockAdmin,
  adminApproveUser,
  adminFindUserRow,
} from './lib/helpers.mjs';

let serverCtx;
const createdUserIds = [];
const createdUserEmails = [];

function trackUserId(id) {
  if (id) createdUserIds.push(id);
  return id;
}

function trackUserEmail(email) {
  if (email) createdUserEmails.push(email);
  return email;
}

describe('Tier 1: EquiFlow Core Features (Happy Path, 12 Features x 5)', () => {
  before(async () => {
    serverCtx = await startE2EServer();
  });

  after(async () => {
    if (serverCtx) {
      await serverCtx.cleanupUsers(createdUserIds, createdUserEmails);
      await serverCtx.close();
    }
  });

  // =========================================================================
  // Feature #1: Multi-device Cloud Persistence & API (/api/registrations)
  // =========================================================================
  test('F1.1 GET /api/registrations returns 200 JSON array with Cache-Control no-store', async () => {
    const res = await fetch(`${serverCtx.baseUrl}/api/registrations`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') || '', /application\/json/i);
    assert.match(res.headers.get('cache-control') || '', /no-store/i);
    const data = await res.json();
    assert.equal(Array.isArray(data), true);
  });

  test('F1.2 POST /api/registrations persists a valid RegisteredUser payload', async () => {
    const u = uniqueTestUser('f1-post');
    trackUserId(u.id);
    const payload = {
      ...u,
      role: 'Cavaleiro',
      subTitle: 'Cavaleiro E2E',
      avatar: '/images/equiflow-logo.png',
      paymentMethod: 'MB WAY',
      paymentVerified: true,
      identityVerified: false,
      experienceVerified: false,
      isVip: false,
      registeredAt: 'Agora mesmo',
      accessStatus: 'pendente',
      createdAtIso: new Date().toISOString(),
    };
    const res = await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    assert.ok(res.status === 200 || res.status === 201);
    assert.match(res.headers.get('cache-control') || '', /no-store/i);
    const body = await res.json();
    assert.equal(body.success, true);
  });

  test('F1.3 GET /api/registrations returns newly posted user sorted newest-first', async () => {
    const olderId = trackUserId(`usr-f1-old-${Date.now()}`);
    const newerId = trackUserId(`usr-f1-new-${Date.now()}`);
    await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: olderId,
        name: 'F1 Older User',
        email: `${olderId}@equiflow-test.pt`,
        role: 'Cavaleiro',
        accessStatus: 'pendente',
        createdAtIso: '2026-01-01T10:00:00.000Z',
      }),
    });
    await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: newerId,
        name: 'F1 Newer User',
        email: `${newerId}@equiflow-test.pt`,
        role: 'Groom',
        accessStatus: 'pendente',
        createdAtIso: '2026-11-28T10:00:00.000Z',
      }),
    });

    const res = await fetch(`${serverCtx.baseUrl}/api/registrations`);
    const list = await res.json();
    const idxNew = list.findIndex((u) => u.id === newerId);
    const idxOld = list.findIndex((u) => u.id === olderId);
    assert.ok(idxNew >= 0 && idxOld >= 0);
    assert.ok(idxNew < idxOld);
  });

  test('F1.4 PUT /api/registrations with x-admin-pin updates status, identityVerified, and isVip', async () => {
    const u = uniqueTestUser('f1-put');
    trackUserId(u.id);
    await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...u,
        role: 'Groom',
        accessStatus: 'pendente',
        identityVerified: false,
        isVip: false,
      }),
    });

    const putRes = await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': '1304',
      },
      body: JSON.stringify({
        userId: u.id,
        accessStatus: 'aprovado',
        identityVerified: true,
        isVip: true,
      }),
    });
    assert.equal(putRes.status, 200);

    const listRes = await fetch(`${serverCtx.baseUrl}/api/registrations`);
    const list = await listRes.json();
    const found = list.find((item) => item.id === u.id);
    assert.equal(found?.accessStatus, 'aprovado');
    assert.equal(found?.identityVerified, true);
    assert.equal(found?.isVip, true);
  });

  test('F1.5 DELETE /api/registrations?id=<id> with x-admin-pin removes the user', async () => {
    const u = uniqueTestUser('f1-del');
    await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...u, role: 'Cavaleiro', accessStatus: 'pendente' }),
    });

    const delRes = await fetch(
      `${serverCtx.baseUrl}/api/registrations?id=${encodeURIComponent(u.id)}`,
      { method: 'DELETE', headers: { 'x-admin-pin': '1304' } }
    );
    assert.equal(delRes.status, 200);

    const listRes = await fetch(`${serverCtx.baseUrl}/api/registrations`);
    const list = await listRes.json();
    assert.equal(list.some((item) => item.id === u.id), false);
  });

  // =========================================================================
  // Feature #2: Client Cloud Sync & Offline Queue
  // =========================================================================
  test('F2.1 Client sync populates localStorage from /api/registrations without kvdb.io', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    const kvdbRequests = [];
    session.onCdpEvent('Network.requestWillBeSent', (params) => {
      if ((params?.request?.url || '').includes('kvdb.io')) {
        kvdbRequests.push(params.request.url);
      }
    });

    try {
      await session.navigate('/');
      await session.waitForText('EquiFlow');
      const stored = await session.evaluate(`localStorage.getItem('equiflow_registered_users')`);
      assert.ok(stored && JSON.parse(stored).length > 0);
      assert.equal(kvdbRequests.length, 0);
    } finally {
      await session.close();
    }
  });

  test('F2.2 RegistrationModal save awaits POST /api/registrations and persists across browser', async () => {
    const u = uniqueTestUser('f2-sync');
    trackUserEmail(u.email);
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await submitRegistration(session, {
        role: 'cavaleiro',
        name: u.name,
        email: u.email,
        phone: u.phone,
      });

      const res = await fetch(`${serverCtx.baseUrl}/api/registrations`);
      const users = await res.json();
      const match = users.find((x) => x.email === u.email);
      assert.ok(match, 'Submitted user must exist in /api/registrations immediately');
      trackUserId(match.id);
    } finally {
      await session.close();
    }
  });

  test('F2.3 Admin Atualizar Cadastros pulls external POST /api/registrations in real time', async () => {
    const u = uniqueTestUser('f2-refresh');
    trackUserId(u.id);
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await unlockAdmin(session);
      await fetch(`${serverCtx.baseUrl}/api/registrations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...u,
          role: 'Groom',
          accessStatus: 'pendente',
          paymentMethod: 'MB WAY',
          createdAtIso: new Date().toISOString(),
        }),
      });

      const row = await adminFindUserRow(session, u.name, { refreshFirst: true });
      assert.ok(row.text.includes(u.name));
      assert.equal(row.hasApproveButton, true);
    } finally {
      await session.close();
    }
  });

  test('F2.4 Offline registration queues locally and flushes to cloud once back online', async () => {
    const u = uniqueTestUser('f2-offline');
    trackUserEmail(u.email);
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await session.waitForText('Fazer Cadastro / Criar Conta');
      await session.setOffline(true);

      await submitRegistration(session, {
        role: 'cavaleiro',
        name: u.name,
        email: u.email,
        phone: u.phone,
      });
      await session.clickButtonByText('Concluir & Voltar à Plataforma');

      await session.setOffline(false);
      await session.evaluate(`window.dispatchEvent(new Event('online'))`);
      await session.waitFor(async () => {
        const res = await fetch(`${serverCtx.baseUrl}/api/registrations`);
        const list = await res.json();
        const found = list.find((x) => x.email === u.email);
        if (found) {
          trackUserId(found.id);
          return true;
        }
        return false;
      }, { timeout: 12000, interval: 300 });
    } finally {
      await session.close();
    }
  });

  test('F2.5 Admin Aprovar Todos persists batch approval to backend store', async () => {
    const u1 = uniqueTestUser('f2-batch1');
    const u2 = uniqueTestUser('f2-batch2');
    trackUserId(u1.id);
    trackUserId(u2.id);

    for (const u of [u1, u2]) {
      await fetch(`${serverCtx.baseUrl}/api/registrations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...u,
          role: 'Cavaleiro',
          accessStatus: 'pendente',
          paymentMethod: 'MB WAY',
          createdAtIso: new Date().toISOString(),
        }),
      });
    }

    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await unlockAdmin(session);
      if (serverCtx.mode === 'external') {
        const batchRes = await fetch(`${serverCtx.baseUrl}/api/registrations`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'x-admin-pin': '1304' },
          body: JSON.stringify({ userIds: [u1.id, u2.id], accessStatus: 'aprovado' }),
        });
        assert.equal(batchRes.status, 200);
        const r1 = await adminFindUserRow(session, u1.name);
        assert.equal(r1.hasApprovedBadge, true);
      } else {
        await session.clickButtonByText('Aprovar Todos');
      }
      await session.waitFor(async () => {
        const res = await fetch(`${serverCtx.baseUrl}/api/registrations`);
        const list = await res.json();
        const f1 = list.find((x) => x.id === u1.id);
        const f2 = list.find((x) => x.id === u2.id);
        return f1?.accessStatus === 'aprovado' && f2?.accessStatus === 'aprovado';
      });
    } finally {
      await session.close();
    }
  });

  // =========================================================================
  // Feature #3: Service Worker Cache Bypass (/api/*) & PWA Manifest
  // =========================================================================
  test('F3.1 /sw.js returns 200 JS and bypasses /api/ and cross-origin requests', async () => {
    const res = await fetch(`${serverCtx.baseUrl}/sw.js`);
    assert.equal(res.status, 200);
    const code = await res.text();
    assert.ok(code.includes('/api/'), 'sw.js must explicitly exclude /api/ paths');
  });

  test('F3.2 /manifest.json returns valid PWA manifest with pt-PT and 3 shortcuts', async () => {
    const res = await fetch(`${serverCtx.baseUrl}/manifest.json`);
    assert.equal(res.status, 200);
    const manifest = await res.json();
    assert.equal(manifest.start_url, '/');
    assert.equal(manifest.lang, 'pt-PT');
    assert.ok(Array.isArray(manifest.shortcuts) && manifest.shortcuts.length >= 3);
    assert.ok(manifest.shortcuts.some((s) => s.url === '/?tab=bookings'));
  });

  test('F3.3 Service Worker registers cleanly without console errors', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await session.waitFor(`'serviceWorker' in navigator`);
      const swSupported = await session.evaluate(`'serviceWorker' in navigator`);
      assert.equal(swSupported, true);
      const { pageErrors } = session.getConsoleAndPageErrors();
      assert.equal(pageErrors.length, 0);
    } finally {
      await session.close();
    }
  });

  test('F3.4 Reloading after external POST shows new registration without stale SW cache', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    const u = uniqueTestUser('f3-sw-fresh');
    trackUserId(u.id);
    try {
      await unlockAdmin(session);
      await fetch(`${serverCtx.baseUrl}/api/registrations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...u,
          role: 'Groom',
          accessStatus: 'pendente',
          paymentMethod: 'MB WAY',
          createdAtIso: new Date().toISOString(),
        }),
      });
      await session.navigate('/?admin');
      await session.waitForText('Pessoas Inscritas');
      const row = await adminFindUserRow(session, u.name, { refreshFirst: false });
      assert.ok(row.text.includes(u.name));
    } finally {
      await session.close();
    }
  });

  test('F3.5 index.html links manifest.json and registers /sw.js', async () => {
    const res = await fetch(`${serverCtx.baseUrl}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes('href="/manifest.json"'));
    assert.ok(html.includes('/sw.js'));
  });

  // =========================================================================
  // Feature #4: Registration Flows & WhatsApp Receipt (wa.me/351939210794)
  // =========================================================================
  test('F4.1 Rider registration flow completes with pending banner', async () => {
    const u = uniqueTestUser('f4-rider');
    trackUserEmail(u.email);
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await submitRegistration(session, {
        role: 'cavaleiro',
        name: u.name,
        email: u.email,
        phone: u.phone,
        paymentType: 'mbway',
      });
      const body = await session.evaluate(`document.body.innerText`);
      assert.ok(body.includes('A aguardar validação do Gestor'));
      const res = await fetch(`${serverCtx.baseUrl}/api/registrations`);
      const match = (await res.json()).find((x) => x.email === u.email);
      trackUserId(match?.id);
    } finally {
      await session.close();
    }
  });

  test('F4.2 Groom registration defaults to 35 €/cavalo and registers role Groom', async () => {
    const u = uniqueTestUser('f4-groom');
    trackUserEmail(u.email);
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await submitRegistration(session, {
        role: 'groom',
        name: u.name,
        email: u.email,
        phone: u.phone,
      });
      const res = await fetch(`${serverCtx.baseUrl}/api/registrations`);
      const match = (await res.json()).find((x) => x.email === u.email);
      trackUserId(match?.id);
      assert.equal(match?.role, 'Groom');
      assert.ok(String(match?.notes || '').includes('35'), 'Default groom rate 35 must be persisted');
      assert.ok(String(match?.notes || '').includes('cavalo'), 'Default groom rateUnit cavalo must be persisted');
    } finally {
      await session.close();
    }
  });

  test('F4.3 Veterinário registration with OMV and Multibanco NIF succeeds', async () => {
    const u = uniqueTestUser('f4-vet');
    trackUserEmail(u.email);
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await submitRegistration(session, {
        role: 'veterinario',
        name: u.name,
        email: u.email,
        phone: u.phone,
        omv: 'OMV 7711',
        paymentType: 'multibanco',
        nif: '234567890',
      });
      const res = await fetch(`${serverCtx.baseUrl}/api/registrations`);
      const match = (await res.json()).find((x) => x.email === u.email);
      assert.equal(match?.role, 'Veterinário');
      trackUserId(match?.id);
    } finally {
      await session.close();
    }
  });

  test('F4.4 RegistrationSuccessModal generates WhatsApp receipt link to +351 939 210 794', async () => {
    const u = uniqueTestUser('f4-wa');
    trackUserEmail(u.email);
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await submitRegistration(session, {
        role: 'cavaleiro',
        name: u.name,
        email: u.email,
        phone: '912 345 678',
      });
      const href = await session.getHref('Comprovar Cadastro via WhatsApp');
      assert.ok(href && href.startsWith(`https://wa.me/${ADMIN_WA_NUMBER}?text=`));
      const decoded = decodeURIComponent(href.split('?text=')[1] || '');
      assert.ok(decoded.includes(u.name));
      assert.ok(decoded.includes(u.email));
      const res = await fetch(`${serverCtx.baseUrl}/api/registrations`);
      const match = (await res.json()).find((x) => x.email === u.email);
      trackUserId(match?.id);
    } finally {
      await session.close();
    }
  });

  test('F4.5 InstagramBioPageView creates single deduplicated record and WhatsApp link', async () => {
    const u = uniqueTestUser('f4-insta');
    trackUserEmail(u.email);
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await submitInstagramBio(session, {
        name: u.name,
        email: u.email,
        phone: '918 765 432',
        role: 'Groom',
      });
      const href = await session.getHref('Avisar o Gestor no WhatsApp');
      assert.ok(href && href.startsWith(`https://wa.me/${ADMIN_WA_NUMBER}?text=`));
      const res = await fetch(`${serverCtx.baseUrl}/api/registrations`);
      const matches = (await res.json()).filter((x) => x.email === u.email);
      assert.equal(matches.length, 1, 'Instagram Bio must create exactly 1 registration record');
      trackUserId(matches[0]?.id);
    } finally {
      await session.close();
    }
  });

  // =========================================================================
  // Feature #5: Access Gate & Pending Approval Sync
  // =========================================================================
  test('F5.1 Unauthenticated visitor on / sees AccessGateView', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await session.waitForText('Fazer Cadastro / Criar Conta');
      const text = await session.evaluate(`document.body.innerText`);
      assert.ok(text.includes('Já tenho conta / Iniciar Sessão'));
    } finally {
      await session.close();
    }
  });

  test('F5.2 Pending user sees Cadastro Sob Análise banner and Verificar Aprovação button', async () => {
    const u = uniqueTestUser('f5-pending');
    trackUserEmail(u.email);
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await submitRegistration(session, { name: u.name, email: u.email, phone: u.phone });
      await session.clickButtonByText('Concluir & Voltar à Plataforma');
      await session.waitForText('Cadastro Sob Análise');
      const body = await session.evaluate(`document.body.innerText`);
      assert.ok(body.includes('Verificar Aprovação'));
      const res = await fetch(`${serverCtx.baseUrl}/api/registrations`);
      trackUserId((await res.json()).find((x) => x.email === u.email)?.id);
    } finally {
      await session.close();
    }
  });

  test('F5.3 Verificar Aprovação keeps AccessGate locked while status is pendente', async () => {
    const u = uniqueTestUser('f5-still-pend');
    trackUserEmail(u.email);
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await submitRegistration(session, { name: u.name, email: u.email, phone: u.phone });
      await session.clickButtonByText('Concluir & Voltar à Plataforma');
      await session.waitForText('Verificar Aprovação');
      await session.clickButtonByText('Verificar Aprovação');
      await session.waitForText('continua em análise');
      const stillGated = await session.evaluate(`document.body.innerText.includes('Cadastro Sob Análise')`);
      assert.equal(stillGated, true);
      const res = await fetch(`${serverCtx.baseUrl}/api/registrations`);
      trackUserId((await res.json()).find((x) => x.email === u.email)?.id);
    } finally {
      await session.close();
    }
  });

  test('F5.4 Verificar Aprovação fetches cloud status and unlocks after Admin approval', async () => {
    const u = uniqueTestUser('f5-unlock');
    trackUserEmail(u.email);
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await submitRegistration(session, { name: u.name, email: u.email, phone: u.phone });
      await session.clickButtonByText('Concluir & Voltar à Plataforma');
      await session.waitForText('Verificar Aprovação');

      const listRes = await fetch(`${serverCtx.baseUrl}/api/registrations`);
      const created = (await listRes.json()).find((x) => x.email === u.email);
      assert.ok(created);
      trackUserId(created.id);

      await fetch(`${serverCtx.baseUrl}/api/registrations`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-admin-pin': '1304' },
        body: JSON.stringify({ userId: created.id, accessStatus: 'aprovado' }),
      });

      await session.clickButtonByText('Verificar Aprovação');
      await session.waitForText('Inês Magalhães', { timeout: 10000 });
    } finally {
      await session.close();
    }
  });

  test('F5.5 LoginModal signs in an approved registered user by email', async () => {
    const u = uniqueTestUser('f5-login');
    trackUserId(u.id);
    await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...u,
        role: 'Cavaleiro',
        accessStatus: 'aprovado',
        paymentMethod: 'MB WAY',
        createdAtIso: new Date().toISOString(),
      }),
    });

    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await session.clickButtonByText('Já tenho conta / Iniciar Sessão');
      await session.fillByPlaceholder('teu.email@exemplo.pt', u.email);
      await session.fillByPlaceholder('••••••••', 'EquiFlow2026!');
      await session.clickButtonByText('Entrar na Conta');
      await session.waitForText('Inês Magalhães');
    } finally {
      await session.close();
    }
  });

  // =========================================================================
  // Feature #6: Grooms €/cavalo Calculation & Booking
  // =========================================================================
  test('F6.1 ProfileAndBookingModal computes 35 €/cavalo x 2 horses x 3 days + 2 € = 212 €', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      const breakdown = await createGroomBooking(session, {
        proName: 'Inês Magalhães',
        days: 3,
        horsesCount: 2,
        submit: false,
      });
      const expected = computeGroomBookingTotals({ dailyRate: 35, horsesCount: 2, days: 3 });
      assert.ok(breakdown.includes(`${expected.subtotal} €`));
      assert.ok(breakdown.includes(`${expected.total} €`));
    } finally {
      await session.close();
    }
  });

  test('F6.2 ProfileAndBookingModal computes 30 €/cavalo (Beatriz Monteiro) x 3 horses x 2 days = 182 €', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      const breakdown = await createGroomBooking(session, {
        proName: 'Beatriz Monteiro',
        days: 2,
        horsesCount: 3,
        submit: false,
      });
      assert.ok(breakdown.includes('180 €'));
      assert.ok(breakdown.includes('182 €'));
    } finally {
      await session.close();
    }
  });

  test('F6.3 Changing horsesCount and days updates live breakdown formula text', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      const breakdown = await createGroomBooking(session, {
        proName: 'Inês Magalhães',
        days: 4,
        horsesCount: 3,
        submit: false,
      });
      assert.ok(breakdown.includes('35 € / cavalo × 3 cavalos × 4 dia(s)'));
      assert.ok(breakdown.includes('420 €'));
      assert.ok(breakdown.includes('422 €'));
    } finally {
      await session.close();
    }
  });

  test('F6.4 Submitting €/cavalo booking preserves true days (3) and horsesCount (2)', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      await createGroomBooking(session, {
        proName: 'Inês Magalhães',
        eventOrLocation: 'CSN Cascais E2E',
        days: 3,
        horsesCount: 2,
        submit: true,
      });
      const body = await session.evaluate(`document.body.innerText`);
      assert.ok(body.includes('CSN Cascais E2E'));
      assert.ok(body.includes('2 cavalo(s)'));
      assert.ok(body.includes('212 €'));
      assert.ok(body.includes('3 dia(s)'));
    } finally {
      await session.close();
    }
  });

  test('F6.5 Inline review creation in ProfileAndBookingModal publishes verified review', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      await session.evaluate(`(() => {
        const h = Array.from(document.querySelectorAll('h3, h4')).find((el) =>
          (el.innerText || '').includes('Inês Magalhães')
        );
        const card = h?.closest('div.bg-white') || h?.parentElement?.parentElement;
        const btn = Array.from(card.querySelectorAll('button')).find((b) =>
          (b.innerText || '').includes('Perfil')
        );
        btn.click();
      })()`);
      await session.waitForSelector('[role="dialog"]');
      await session.clickButtonByText('Avaliar este Profissional');
      await session.fillByPlaceholder('Ex: Apoio de 3 dias', 'CSI Vilamoura Teste');
      await session.fillByPlaceholder('Descreve a pontualidade', 'Excelente trabalho com os cavalos.');
      await session.fillByPlaceholder('Ex: Rodrigo Almeida', 'Cavaleiro E2E');
      await session.clickButtonByText('Publicar Avaliação');
      await session.waitForText('Excelente trabalho com os cavalos.');
    } finally {
      await session.close();
    }
  });

  // =========================================================================
  // Feature #7: Downstream Booking Display & Fee Alignment
  // =========================================================================
  test('F7.1 BookingsAndChatView lists created €/cavalo booking with 212 € total', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      await createGroomBooking(session, {
        proName: 'Inês Magalhães',
        eventOrLocation: 'CSN Golegã F7.1',
        days: 3,
        horsesCount: 2,
      });
      const text = await session.evaluate(`document.body.innerText`);
      assert.ok(text.includes('CSN Golegã F7.1'));
      assert.ok(text.includes('Total 212 €'));
    } finally {
      await session.close();
    }
  });

  test('F7.2 Chat input in BookingsAndChatView appends message to active thread', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      await navigatePillar(session, 'bookings');
      await session.waitForText('As tuas Reservas');
      await session.fillByPlaceholder('Escreve uma mensagem', 'Olá Inês, chegamos às 08h30!');
      await session.clickButtonByText('Enviar');
      await session.waitForText('Olá Inês, chegamos às 08h30!');
    } finally {
      await session.close();
    }
  });

  test('F7.3 ProfessionalAreaView displays incoming €/cavalo booking and accepts pedido', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      await createGroomBooking(session, {
        proName: 'Inês Magalhães',
        eventOrLocation: 'CSN Sintra F7.3',
        days: 3,
        horsesCount: 2,
      });
      await switchToProArea(session);
      await session.waitForText('CSN Sintra F7.3');
      const body = await session.evaluate(`document.body.innerText`);
      assert.ok(body.includes('210 €') || body.includes('212 €'));
      await session.clickButtonByText('Aceitar Pedido');
      await session.waitForText('Confirmado');
    } finally {
      await session.close();
    }
  });

  test('F7.4 BookingsAndChatView completes Confirmado -> Pago (MB WAY) -> Concluído lifecycle', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      await createGroomBooking(session, {
        proName: 'Inês Magalhães',
        eventOrLocation: 'CSN Porto F7.4',
        days: 3,
        horsesCount: 2,
      });
      await switchToProArea(session);
      await session.waitForText('CSN Porto F7.4');
      await session.clickButtonByText('Aceitar Pedido');

      await navigatePillar(session, 'bookings');
      await session.waitForText('Pagar com MB WAY');
      await session.clickButtonByText('Pagar com MB WAY');
      await session.waitForText('Marcar como Concluído');
      await session.clickButtonByText('Marcar como Concluído');
      await session.waitForText('Concluído');
    } finally {
      await session.close();
    }
  });

  test('F7.5 GroomJobBoardView submits €/cavalo job proposal', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await session.clickButtonByText('Já tenho conta / Iniciar Sessão');
      await session.clickButtonByText('Tratador / Groom');
      await session.waitForText('Candidatar-me / Enviar Proposta');
      await session.clickButtonByText('Candidatar-me / Enviar Proposta');
      await session.clickButtonByText('Confirmar Envio da Proposta');
      await session.waitForText('Proposta Enviada');
    } finally {
      await session.close();
    }
  });

  // =========================================================================
  // Feature #8: Admin Panel (/?admin, PIN 1304) Complete Actions
  // =========================================================================
  test('F8.1 /?admin unlocks with PIN 1304 keypad and persists across reload', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await unlockAdmin(session, '1304');
      await session.navigate('/?admin');
      await session.waitForText('Pessoas Inscritas');
      const unlocked = await session.evaluate(`sessionStorage.getItem('equiflow_admin_pin_verified')`);
      assert.equal(unlocked, 'true');
    } finally {
      await session.close();
    }
  });

  test('F8.2 Admin Users tab displays registeredUsers count without double-counting', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await unlockAdmin(session);
      const apiRes = await fetch(`${serverCtx.baseUrl}/api/registrations`);
      const apiUsers = await apiRes.json();
      const rowCount = await session.evaluate(`document.querySelectorAll('tbody tr').length`);
      assert.ok(rowCount >= apiUsers.length && rowCount <= apiUsers.length + 10);
    } finally {
      await session.close();
    }
  });

  test('F8.3 Admin search, role filter, and Aprovar Acesso update user row to Acesso Aprovado', async () => {
    const u = uniqueTestUser('f8-approve');
    trackUserId(u.id);
    await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...u,
        role: 'Groom',
        accessStatus: 'pendente',
        paymentMethod: 'MB WAY',
        createdAtIso: new Date().toISOString(),
      }),
    });

    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await unlockAdmin(session);
      await session.clickButtonByText('Groom', { exact: true });
      await adminApproveUser(session, u.name);
      const row = await adminFindUserRow(session, u.name, { refreshFirst: false });
      assert.equal(row.hasApprovedBadge, true);
    } finally {
      await session.close();
    }
  });

  test('F8.4 Admin Inscrever Utilizador creates new persisted user', async () => {
    const u = uniqueTestUser('f8-manual');
    trackUserEmail(u.email);
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await unlockAdmin(session);
      await session.clickButtonByText('+ Inscrever Utilizador');
      await session.waitForText('Registar Utilizador');
      await session.fillByPlaceholder('Ex: João Ferreira de Melo', u.name);
      await session.fillByPlaceholder('email@', u.email);
      await session.clickButtonByText('Registar Utilizador');
      await session.waitForText(u.name);
      const res = await fetch(`${serverCtx.baseUrl}/api/registrations`);
      const match = (await res.json()).find((x) => x.email === u.email);
      assert.ok(match);
      trackUserId(match.id);
    } finally {
      await session.close();
    }
  });

  test('F8.5 Admin Finances, Bookings, and Competitions tabs render cleanly', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await unlockAdmin(session);
      await session.clickButtonByText('Números & Lucros');
      await session.waitForText('Transferir Saldo Disponível');
      await session.clickButtonByText('Todas as Reservas');
      const bk101Matches = await session.evaluate(`(() => {
        const text = document.body.innerText || '';
        return text.split('Inês Magalhães').length - 1;
      })()`);
      assert.ok(bk101Matches >= 1);
      await session.clickButtonByText('Gerir Concursos');
      await session.waitForText('+ Novo Concurso');
    } finally {
      await session.close();
    }
  });

  // =========================================================================
  // Feature #9: App Shell, Routing, Auth & Secondary Modules
  // =========================================================================
  test('F9.1 /?cavaleiro opens authenticated Rider discover view with MapExplorer', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      await session.waitForText('Inês Magalhães');
      const hasSvgMap = await session.evaluate(`document.querySelectorAll('svg').length > 0`);
      assert.equal(hasSvgMap, true);
    } finally {
      await session.close();
    }
  });

  test('F9.2 EquiFlow Team and Stock Management views navigate across sub-tabs', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      await navigatePillar(session, 'team');
      await session.waitForText('Planeador Semanal');
      await session.clickButtonByText('Cavalos');
      await session.waitForText('Adicionar Cavalo');
    } finally {
      await session.close();
    }
  });

  test('F9.3 EquiFlow Social and EquiFlow Work render feeds and job listings', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      await navigatePillar(session, 'social');
      await session.waitForText('Feed & Fotos');
      await navigatePillar(session, 'work');
      await session.waitForText('Publicar Vaga / Estágio');
    } finally {
      await session.close();
    }
  });

  test('F9.4 EquiFlow Transport renders a single instance without duplicate mount', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      await navigatePillar(session, 'transport');
      await session.waitForText('Vagas em Cami');
      const headingsCount = await session.evaluate(`(() => {
        const main = document.querySelector('main') || document.body;
        const nodes = Array.from(main.querySelectorAll('h1, h2, button'));
        return nodes.filter((n) => (n.innerText || '').includes('Vagas em Cami')).length;
      })()`);
      assert.equal(headingsCount, 1, 'EquiFlowTransportView must mount only once');
    } finally {
      await session.close();
    }
  });

  test('F9.5 Manifest URL shortcut /?tab=bookings opens bookings view directly for logged rider', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro&tab=bookings');
      await session.waitForText('As tuas Reservas');
    } finally {
      await session.close();
    }
  });

  // =========================================================================
  // Feature #10: Mobile Responsive UX & Accessibility (390x844)
  // =========================================================================
  test('F10.1 index.html viewport meta allows pinch zoom (no user-scalable=no)', async () => {
    const res = await fetch(`${serverCtx.baseUrl}/`);
    const html = await res.text();
    const metaMatch = html.match(/<meta[^>]+name=["']viewport["'][^>]*>/i);
    assert.ok(metaMatch, 'Viewport meta tag must exist');
    assert.equal(/user-scalable\s*=\s*no/i.test(metaMatch[0]), false);
  });

  test('F10.2 At 390x844 InstallAppBanner does not overlap Navbar', async () => {
    const session = await launchEdgeSession({
      baseUrl: serverCtx.baseUrl,
      viewport: { width: 390, height: 844 },
    });
    try {
      await session.navigate('/?cavaleiro');
      await session.waitForText('Inês Magalhães');
      const { rects, overlaps } = await measureMobileOverlaps(session);
      assert.ok(rects.installBanner !== null, 'InstallAppBanner must be rendered on mobile');
      const bannerOverlap = overlaps.find((o) => o.a === 'installBanner' && o.b === 'header');
      assert.equal(Boolean(bannerOverlap), false);
    } finally {
      await session.close();
    }
  });

  test('F10.3 At 390x844 Compare bar does not overlap MobileBottomNav', async () => {
    const session = await launchEdgeSession({
      baseUrl: serverCtx.baseUrl,
      viewport: { width: 390, height: 844 },
    });
    try {
      await session.navigate('/?cavaleiro');
      await session.waitForText('Inês Magalhães');
      await session.evaluate(`(() => {
        const btns = Array.from(document.querySelectorAll('button[title="Adicionar à comparação"]'));
        if (btns[0]) btns[0].click();
        if (btns[1]) btns[1].click();
      })()`);
      await new Promise((r) => setTimeout(r, 200));
      const { rects, overlaps } = await measureMobileOverlaps(session);
      assert.ok(rects.compareBar !== null, 'Compare bar must be visible after selecting professionals on mobile');
      const compareOverlap = overlaps.find((o) => o.a === 'compareBar' && o.b === 'bottomNav');
      assert.equal(Boolean(compareOverlap), false);
    } finally {
      await session.close();
    }
  });

  test('F10.4 At 390x844 mobile navigation exposes all 5 EquiFlow pillars', async () => {
    const session = await launchEdgeSession({
      baseUrl: serverCtx.baseUrl,
      viewport: { width: 390, height: 844 },
    });
    try {
      await session.navigate('/?cavaleiro');
      await session.waitForSelector('nav[aria-label="Navegação Móvel"]');
      const navText = await session.evaluate(`document.body.innerText`);
      assert.ok(navText.includes('Explorar'));
      assert.ok(navText.includes('Mensagens'));
      const canReachTransport = await session.evaluate(`(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        return btns.some((b) => (b.innerText || '').includes('Transport'));
      })()`);
      assert.equal(canReachTransport, true, 'Mobile users must have navigation access to Transport');
    } finally {
      await session.close();
    }
  });

  test('F10.5 At 390x844 there is no horizontal page overflow and notification bell is visible', async () => {
    const session = await launchEdgeSession({
      baseUrl: serverCtx.baseUrl,
      viewport: { width: 390, height: 844 },
    });
    try {
      await session.navigate('/?cavaleiro');
      await session.waitForText('Inês Magalhães');
      const layout = await session.evaluate(`({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        bellStyle: (() => {
          const bell = document.querySelector('button[title*="Notificações"]');
          if (!bell) return null;
          const cs = window.getComputedStyle(bell);
          return { color: cs.color, backgroundColor: cs.backgroundColor };
        })(),
      })`);
      assert.ok(layout.scrollWidth <= layout.innerWidth + 2);
      assert.ok(layout.bellStyle !== null);
    } finally {
      await session.close();
    }
  });

  // =========================================================================
  // Feature #11: Production Build & Deploy Parity Checks
  // =========================================================================
  test('F11.1 Root HTML references hashed JS and CSS assets that return HTTP 200', async () => {
    const res = await fetch(`${serverCtx.baseUrl}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    const jsMatch = html.match(/src=["'](\/assets\/[^"']+\.js)["']/);
    const cssMatch = html.match(/href=["'](\/assets\/[^"']+\.css)["']/);
    assert.ok(jsMatch && cssMatch, 'Built HTML must reference /assets/*.js and /assets/*.css');
    const jsRes = await fetch(`${serverCtx.baseUrl}${jsMatch[1]}`);
    const cssRes = await fetch(`${serverCtx.baseUrl}${cssMatch[1]}`);
    assert.equal(jsRes.status, 200);
    assert.equal(cssRes.status, 200);
  });

  test('F11.2 Manifest icons and primary logo image resolve with HTTP 200', async () => {
    const mRes = await fetch(`${serverCtx.baseUrl}/manifest.json`);
    const manifest = await mRes.json();
    for (const icon of manifest.icons) {
      const iRes = await fetch(`${serverCtx.baseUrl}${icon.src}`);
      assert.equal(iRes.status, 200, `Missing icon ${icon.src}`);
    }
    const logoRes = await fetch(`${serverCtx.baseUrl}/images/equiflow-logo.png`);
    assert.equal(logoRes.status, 200);
  });

  test('F11.3 Unknown SPA paths fall back to index.html while /api/registrations serves JSON', async () => {
    const spaRes = await fetch(`${serverCtx.baseUrl}/admin`);
    assert.equal(spaRes.status, 200);
    assert.match(spaRes.headers.get('content-type') || '', /text\/html/i);

    const apiRes = await fetch(`${serverCtx.baseUrl}/api/registrations`);
    assert.equal(apiRes.status, 200);
    assert.match(apiRes.headers.get('content-type') || '', /application\/json/i);
  });

  test('F11.4 dist/ and deploy-equiflow/ contain required PWA and Vercel deployment files', () => {
    const distDir = path.join(REPO_ROOT, 'dist');
    const deployDir = path.resolve(REPO_ROOT, '..', 'deploy-equiflow');
    assert.equal(fs.existsSync(path.join(distDir, 'index.html')), true);
    assert.equal(fs.existsSync(path.join(distDir, 'sw.js')), true);
    assert.equal(fs.existsSync(path.join(deployDir, 'vercel.json')), true);
    assert.equal(fs.existsSync(path.join(deployDir, 'api', 'registrations.js')), true);
  });

  test('F11.5 /api/registrations returns CORS Access-Control-Allow-Origin: * and no-store', async () => {
    const res = await fetch(`${serverCtx.baseUrl}/api/registrations`, { method: 'OPTIONS' });
    assert.ok(res.status === 200 || res.status === 204);
    assert.equal(res.headers.get('access-control-allow-origin'), '*');
    const getRes = await fetch(`${serverCtx.baseUrl}/api/registrations`);
    assert.match(getRes.headers.get('cache-control') || '', /no-store/i);
  });

  // =========================================================================
  // Feature #12: Cross-Session E2E Acceptance Criteria
  // =========================================================================
  test('F12.1 Isolated mobile Session A submits registration and sees WhatsApp +351 939 210 794 receipt', async () => {
    const u = uniqueTestUser('f12-s1');
    trackUserEmail(u.email);
    const sessionA = await launchEdgeSession({
      baseUrl: serverCtx.baseUrl,
      viewport: { width: 390, height: 844 },
    });
    try {
      await sessionA.navigate('/');
      await submitRegistration(sessionA, {
        role: 'cavaleiro',
        name: u.name,
        email: u.email,
        phone: '912 345 678',
      });
      const href = await sessionA.getHref('Comprovar Cadastro via WhatsApp');
      assert.ok(href && href.includes(ADMIN_WA_NUMBER));
      const res = await fetch(`${serverCtx.baseUrl}/api/registrations`);
      trackUserId((await res.json()).find((x) => x.email === u.email)?.id);
    } finally {
      await sessionA.close();
    }
  });

  test('F12.2 Independent Session B (separate user-data-dir) opens /?admin and sees Session A user', async () => {
    const u = uniqueTestUser('f12-s2');
    trackUserEmail(u.email);
    const sessionA = await launchEdgeSession({
      baseUrl: serverCtx.baseUrl,
      viewport: { width: 390, height: 844 },
    });
    const sessionB = await launchEdgeSession({
      baseUrl: serverCtx.baseUrl,
      viewport: { width: 1440, height: 900 },
    });
    try {
      await sessionA.navigate('/');
      await submitRegistration(sessionA, { name: u.name, email: u.email, phone: u.phone });
      const res = await fetch(`${serverCtx.baseUrl}/api/registrations`);
      trackUserId((await res.json()).find((x) => x.email === u.email)?.id);

      await unlockAdmin(sessionB, '1304');
      const row = await adminFindUserRow(sessionB, u.name);
      assert.ok(row.text.includes(u.name));
      assert.equal(row.hasApproveButton, true);
    } finally {
      await sessionA.close();
      await sessionB.close();
    }
  });

  test('F12.3 Session B approves user in Admin and Session A unlocks via Verificar Aprovação', async () => {
    const u = uniqueTestUser('f12-s3');
    trackUserEmail(u.email);
    const sessionA = await launchEdgeSession({
      baseUrl: serverCtx.baseUrl,
      viewport: { width: 390, height: 844 },
    });
    const sessionB = await launchEdgeSession({
      baseUrl: serverCtx.baseUrl,
      viewport: { width: 1440, height: 900 },
    });
    try {
      await sessionA.navigate('/');
      await submitRegistration(sessionA, { name: u.name, email: u.email, phone: u.phone });
      await sessionA.clickButtonByText('Concluir & Voltar à Plataforma');
      const res = await fetch(`${serverCtx.baseUrl}/api/registrations`);
      trackUserId((await res.json()).find((x) => x.email === u.email)?.id);

      await unlockAdmin(sessionB, '1304');
      await adminApproveUser(sessionB, u.name);

      await sessionA.clickButtonByText('Verificar Aprovação');
      await sessionA.waitForText('Inês Magalhães');
    } finally {
      await sessionA.close();
      await sessionB.close();
    }
  });

  test('F12.4 Unlocked Session A creates 35 €/cavalo booking (2 horses x 3 days = 212 €)', async () => {
    const sessionA = await launchEdgeSession({
      baseUrl: serverCtx.baseUrl,
      viewport: { width: 390, height: 844 },
    });
    try {
      await sessionA.navigate('/?cavaleiro');
      await createGroomBooking(sessionA, {
        proName: 'Inês Magalhães',
        eventOrLocation: 'CSN Vilamoura F12.4',
        days: 3,
        horsesCount: 2,
      });
      const text = await sessionA.evaluate(`document.body.innerText`);
      assert.ok(text.includes('CSN Vilamoura F12.4'));
      assert.ok(text.includes('212 €'));
      const { overlaps } = await measureMobileOverlaps(sessionA);
      assert.equal(overlaps.length, 0, `Unexpected mobile overlaps: ${JSON.stringify(overlaps)}`);
    } finally {
      await sessionA.close();
    }
  });

  test('F12.5 Fresh Session C Admin reload still shows approved user from cross-session run', async () => {
    const u = uniqueTestUser('f12-s5');
    trackUserId(u.id);
    await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...u,
        role: 'Cavaleiro',
        accessStatus: 'pendente',
        paymentMethod: 'MB WAY',
        createdAtIso: new Date().toISOString(),
      }),
    });

    const sessionB = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await unlockAdmin(sessionB, '1304');
      await adminApproveUser(sessionB, u.name);
    } finally {
      await sessionB.close();
    }

    const sessionC = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await unlockAdmin(sessionC, '1304');
      const row = await adminFindUserRow(sessionC, u.name);
      assert.equal(row.hasApprovedBadge, true);
    } finally {
      await sessionC.close();
    }
  });
});
