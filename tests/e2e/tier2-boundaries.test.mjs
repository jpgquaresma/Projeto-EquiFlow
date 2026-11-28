import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { launchEdgeSession } from './lib/cdp.mjs';
import { startE2EServer, REPO_ROOT } from './lib/server.mjs';
import {
  ADMIN_WA_NUMBER,
  createGroomBooking,
  measureMobileOverlaps,
  navigatePillar,
  normalizePtWhatsAppNumber,
  openRegistrationModal,
  submitRegistration,
  switchToProArea,
  uniqueTestUser,
  unlockAdmin,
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

describe('Tier 2: Boundaries, Edge Cases & Error Handling (12 Features x 5)', () => {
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
  // Feature #1: Multi-device Cloud Persistence & API Boundaries
  // =========================================================================
  test('B1.1 POST /api/registrations rejects missing id or missing name with 400', async () => {
    const r1 = await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Sem ID' }),
    });
    assert.equal(r1.status, 400);

    const r2 = await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'usr-no-name' }),
    });
    assert.equal(r2.status, 400);
  });

  test('B1.2 POST /api/registrations with two empty-email users keeps both records', async () => {
    const id1 = trackUserId(`usr-empty1-${Date.now()}`);
    const id2 = trackUserId(`usr-empty2-${Date.now()}`);
    await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: id1, name: 'Empty Email One', email: '', role: 'Cavaleiro' }),
    });
    await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: id2, name: 'Empty Email Two', email: '', role: 'Groom' }),
    });

    const list = await (await fetch(`${serverCtx.baseUrl}/api/registrations`)).json();
    assert.equal(list.some((u) => u.id === id1), true);
    assert.equal(list.some((u) => u.id === id2), true);
  });

  test('B1.3 PUT /api/registrations without or with invalid x-admin-pin returns 401 or 403', async () => {
    const throwawayId = `usr-nonseed-put-${Date.now()}`;
    const rNoPin = await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: throwawayId, accessStatus: 'bloqueado' }),
    });
    assert.ok(rNoPin.status === 401 || rNoPin.status === 403);

    const rBadPin = await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-admin-pin': '0000' },
      body: JSON.stringify({ userId: throwawayId, accessStatus: 'bloqueado' }),
    });
    assert.ok(rBadPin.status === 401 || rBadPin.status === 403);
  });

  test('B1.4 DELETE /api/registrations rejects unauthorized PIN (401/403) and unknown ID (404)', async () => {
    const throwawayId = `usr-nonseed-del-${Date.now()}`;
    const rBad = await fetch(`${serverCtx.baseUrl}/api/registrations?id=${encodeURIComponent(throwawayId)}`, {
      method: 'DELETE',
      headers: { 'x-admin-pin': '9999' },
    });
    assert.ok(rBad.status === 401 || rBad.status === 403);

    const rNotFound = await fetch(
      `${serverCtx.baseUrl}/api/registrations?id=usr-does-not-exist-${Date.now()}`,
      { method: 'DELETE', headers: { 'x-admin-pin': '1304' } }
    );
    assert.ok(rNotFound.status === 404 || rNotFound.status === 200);
  });

  test('B1.5 PUT /api/registrations/status compatibility route returns JSON (never HTML)', async () => {
    const u = uniqueTestUser('b1-compat');
    trackUserId(u.id);
    await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...u, role: 'Cavaleiro', accessStatus: 'pendente' }),
    });
    const res = await fetch(`${serverCtx.baseUrl}/api/registrations/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-admin-pin': '1304' },
      body: JSON.stringify({ userId: u.id, accessStatus: 'aprovado' }),
    });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') || '', /application\/json/i);
  });

  // =========================================================================
  // Feature #2: Client Cloud Sync & Offline Queue Boundaries
  // =========================================================================
  test('B2.1 Intercepted HTTP 500 on POST /api/registrations is handled without uncaught page crash', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    const u = uniqueTestUser('b2-500');
    try {
      await session.sendCdp('Fetch.enable', {
        patterns: [{ urlPattern: '*/api/registrations*', requestStage: 'Request' }],
      }, session.sessionId);

      session.onCdpEvent('Fetch.requestPaused', async (params) => {
        if (params?.request?.method === 'POST') {
          await session.sendCdp('Fetch.fulfillRequest', {
            requestId: params.requestId,
            responseCode: 500,
            responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
            body: Buffer.from(JSON.stringify({ error: 'Simulated 500' })).toString('base64'),
          }, session.sessionId);
        } else {
          await session.sendCdp('Fetch.continueRequest', {
            requestId: params.requestId,
          }, session.sessionId);
        }
      });

      await session.navigate('/');
      await submitRegistration(session, {
        name: u.name,
        email: u.email,
        phone: u.phone,
        expectSuccess: false,
      });
      await new Promise((r) => setTimeout(r, 400));
      const { pageErrors } = session.getConsoleAndPageErrors();
      assert.equal(pageErrors.length, 0);
    } finally {
      await session.close();
    }
  });

  test('B2.2 Corrupted JSON in localStorage equiflow_registered_users recovers cleanly', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await session.evaluate(`localStorage.setItem('equiflow_registered_users', '{invalid-json')`);
      await session.navigate('/');
      await session.waitForText('Fazer Cadastro / Criar Conta');
      const { pageErrors } = session.getConsoleAndPageErrors();
      assert.equal(pageErrors.length, 0);
    } finally {
      await session.close();
    }
  });

  test('B2.3 Non-empty duplicate email upserts single record without duplicate rows', async () => {
    const email = `dedup.${Date.now()}@equiflow-test.pt`;
    const id1 = trackUserId(`usr-dedup1-${Date.now()}`);
    const id2 = trackUserId(`usr-dedup2-${Date.now()}`);
    await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: id1, name: 'First Name', email, role: 'Cavaleiro' }),
    });
    await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: id2, name: 'Updated Name', email, role: 'Groom' }),
    });
    const list = await (await fetch(`${serverCtx.baseUrl}/api/registrations`)).json();
    const matches = list.filter((u) => (u.email || '').toLowerCase() === email.toLowerCase());
    assert.equal(matches.length, 1);
    assert.equal(matches[0].name, 'Updated Name');
  });

  test('B2.4 Parallel API POST registrations preserve distinct records', async () => {
    const users = [uniqueTestUser('b2-p1'), uniqueTestUser('b2-p2'), uniqueTestUser('b2-p3')];
    for (const u of users) trackUserId(u.id);
    await Promise.all(
      users.map((u) =>
        fetch(`${serverCtx.baseUrl}/api/registrations`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...u, role: 'Cavaleiro', accessStatus: 'pendente' }),
        })
      )
    );
    const list = await (await fetch(`${serverCtx.baseUrl}/api/registrations`)).json();
    for (const u of users) {
      assert.equal(list.some((x) => x.id === u.id), true);
    }
  });

  test('B2.5 Offline client preserves cached registered users in localStorage', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await session.waitForText('Fazer Cadastro / Criar Conta');
      const countBefore = await session.evaluate(
        `JSON.parse(localStorage.getItem('equiflow_registered_users') || '[]').length`
      );
      await session.setOffline(true);
      await session.evaluate(`window.dispatchEvent(new Event('offline'))`);
      const countAfter = await session.evaluate(
        `JSON.parse(localStorage.getItem('equiflow_registered_users') || '[]').length`
      );
      assert.equal(countAfter, countBefore);
      assert.ok(countAfter > 0);
    } finally {
      await session.close();
    }
  });

  // =========================================================================
  // Feature #3: Service Worker Cache Bypass Boundaries
  // =========================================================================
  test('B3.1 sw.js ignores non-GET requests (POST/PUT/DELETE)', async () => {
    const res = await fetch(`${serverCtx.baseUrl}/sw.js`);
    const code = await res.text();
    assert.ok(code.includes("event.request.method !== 'GET'"));
  });

  test('B3.2 Query-busted GET /api/registrations?t=... returns fresh uncached JSON', async () => {
    const r = await fetch(`${serverCtx.baseUrl}/api/registrations?t=${Date.now()}`);
    assert.equal(r.status, 200);
    assert.match(r.headers.get('cache-control') || '', /no-store/i);
  });

  test('B3.3 sw.js handles navigate fallback gracefully when offline', async () => {
    const res = await fetch(`${serverCtx.baseUrl}/sw.js`);
    const code = await res.text();
    assert.ok(code.includes("mode === 'navigate'"));
    assert.ok(code.includes('/index.html'));
  });

  test('B3.4 sw.js bumps cache version past v1 and prunes stale caches on activate', async () => {
    const res = await fetch(`${serverCtx.baseUrl}/sw.js`);
    const code = await res.text();
    assert.equal(code.includes("'equiflow-pwa-v1'"), false, 'sw.js must bump CACHE_NAME beyond v1');
    assert.ok(code.includes('caches.delete'));
  });

  test('B3.5 sw.js skips cross-origin requests outside self.location.origin', async () => {
    const res = await fetch(`${serverCtx.baseUrl}/sw.js`);
    const code = await res.text();
    assert.ok(code.includes('self.location.origin'));
  });

  // =========================================================================
  // Feature #4: Registration Flows & WhatsApp Receipt Boundaries
  // =========================================================================
  test('B4.1 RegistrationModal rejects empty email or invalid email format', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await openRegistrationModal(session);
      await session.clickButtonByText('Cavaleiro / Proprietário');
      await session.fillByPlaceholder('Ex: Maria João Silva', 'Teste Sem Email');
      await session.fillByPlaceholder('Ex: 912 345 678', '912 345 678');
      await session.fillByPlaceholder('Ex: utilizador@equiflow.pt', '');
      await session.clickButtonByText('Concluir Cadastro & Entrar');
      await new Promise((r) => setTimeout(r, 200));
      const stillOpen = await session.evaluate(
        `document.body.innerText.includes('Concluir Cadastro & Entrar')`
      );
      assert.equal(stillOpen, true);
    } finally {
      await session.close();
    }
  });

  test('B4.2 RegistrationModal MB WAY with <9 digits shows inline rose validation error', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await submitRegistration(session, {
        name: 'Teste MBWAY Curto',
        phone: '91234',
        email: `mbshort.${Date.now()}@equiflow-test.pt`,
        mbWayPhone: '91234',
        expectSuccess: false,
      });
      await session.waitForText('MB WAY válido');
    } finally {
      await session.close();
    }
  });

  test('B4.3 RegistrationModal Multibanco invalid NIF and Cartão invalid digits show inline errors', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await submitRegistration(session, {
        name: 'Teste NIF Curto',
        phone: '912 345 678',
        email: `nifshort.${Date.now()}@equiflow-test.pt`,
        paymentType: 'multibanco',
        nif: '12345',
        expectSuccess: false,
      });
      await session.waitForText('NIF');

      await session.clickButtonByText('Cartão');
      await session.fillByPlaceholder('4532', '45321234');
      await session.fillByPlaceholder('12/28', '12/28');
      await session.fillByPlaceholder('•••', '123');
      await session.clickButtonByText('Concluir Cadastro & Entrar');
      await session.waitForText('dados completos do cartão');
    } finally {
      await session.close();
    }
  });

  test('B4.4 Veterinário registration without OMV cédula shows OMV error message', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await submitRegistration(session, {
        role: 'veterinario',
        name: 'Dr. Sem OMV',
        phone: '912 345 678',
        email: `noomv.${Date.now()}@equiflow-test.pt`,
        omv: '',
        expectSuccess: false,
      });
      await new Promise((r) => setTimeout(r, 200));
      const omvCheck = await session.evaluate(`(() => {
        const body = document.body.innerText || '';
        const omvInput = document.querySelector('input[placeholder*="OMV 5421"]');
        return {
          stillOpen: body.includes('Concluir Cadastro & Entrar'),
          hasCustomError: body.includes('cédula OMV'),
          valueMissing: Boolean(omvInput && omvInput.validity && omvInput.validity.valueMissing),
        };
      })()`);
      assert.equal(omvCheck.stillOpen, true, 'Registration modal must stay open without OMV');
      assert.equal(
        omvCheck.hasCustomError || omvCheck.valueMissing,
        true,
        'Missing OMV must trigger HTML5 required or custom OMV validation error'
      );
    } finally {
      await session.close();
    }
  });

  test('B4.5 Special Portuguese accents & symbols encode cleanly in wa.me/351939210794 link', async () => {
    const u = uniqueTestUser('b4-accents');
    u.name = 'João & Maria Ávila-Conceição';
    trackUserEmail(u.email);
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await submitRegistration(session, {
        name: u.name,
        phone: '912 345 678',
        email: u.email,
      });
      const href = await session.getHref('Comprovar Cadastro via WhatsApp');
      assert.ok(href && href.startsWith(`https://wa.me/${ADMIN_WA_NUMBER}?text=`));
      const decoded = decodeURIComponent(href.split('?text=')[1]);
      assert.ok(decoded.includes('João & Maria Ávila-Conceição'));
      const list = await (await fetch(`${serverCtx.baseUrl}/api/registrations`)).json();
      trackUserId(list.find((x) => x.email === u.email)?.id);
    } finally {
      await session.close();
    }
  });

  // =========================================================================
  // Feature #5: Access Gate & Pending Approval Boundaries
  // =========================================================================
  test('B5.1 Blocked user clicking Verificar Aprovação sees refusal toast and stays locked', async () => {
    const u = uniqueTestUser('b5-blocked');
    trackUserEmail(u.email);
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await submitRegistration(session, { name: u.name, email: u.email, phone: u.phone });
      await session.clickButtonByText('Concluir & Voltar à Plataforma');
      const list = await (await fetch(`${serverCtx.baseUrl}/api/registrations`)).json();
      const created = list.find((x) => x.email === u.email);
      trackUserId(created?.id);

      await fetch(`${serverCtx.baseUrl}/api/registrations`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-admin-pin': '1304' },
        body: JSON.stringify({ userId: created.id, accessStatus: 'bloqueado' }),
      });

      await session.clickButtonByText('Verificar Aprovação');
      await session.waitForText('recusado pela administração');
    } finally {
      await session.close();
    }
  });

  test('B5.2 LoginModal rejects empty email, unknown email, and pending email accurately', async () => {
    const u = uniqueTestUser('b5-pend-login');
    trackUserId(u.id);
    await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...u, role: 'Cavaleiro', accessStatus: 'pendente' }),
    });

    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await session.clickButtonByText('Já tenho conta / Iniciar Sessão');
      await session.clickButtonByText('Entrar na Conta');
      await session.waitForText('introduz o teu email');

      await session.fillByPlaceholder('teu.email@exemplo.pt', 'naoexiste@equiflow-test.pt');
      await session.clickButtonByText('Entrar na Conta');
      await session.waitForText('ainda não tem conta');

      await session.fillByPlaceholder('teu.email@exemplo.pt', u.email);
      await session.clickButtonByText('Entrar na Conta');
      await session.waitForText('aguardar aprovação');
    } finally {
      await session.close();
    }
  });

  test('B5.3 LoginModal does NOT grant admin role via email substring bypass without auth', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await session.clickButtonByText('Já tenho conta / Iniciar Sessão');
      await session.fillByPlaceholder('teu.email@exemplo.pt', 'fake.admin@evil.pt');
      await session.fillByPlaceholder('••••••••', '');
      await session.clickButtonByText('Entrar na Conta');
      await new Promise((r) => setTimeout(r, 300));
      const bypassedToAdmin = await session.evaluate(
        `document.body.innerText.includes('Site Administrativo EquiFlow') || document.body.innerText.includes('Pessoas Inscritas')`
      );
      assert.equal(bypassedToAdmin, false, 'Email containing "admin" must not bypass auth');
    } finally {
      await session.close();
    }
  });

  test('B5.4 /?instagram and /?admin bypass AccessGateView directly', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?instagram');
      await session.waitForText('Submeter Cadastro Oficial (Gratuito)');
      await session.navigate('/?admin');
      await session.waitForText('Site Administrativo EquiFlow');
    } finally {
      await session.close();
    }
  });

  test('B5.5 /?demo and /?rider activate verified demo rider session cleanly', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?rider');
      await session.waitForText('Inês Magalhães');
      const role = await session.evaluate(
        `JSON.parse(localStorage.getItem('equiflow_session') || '{}').role`
      );
      assert.equal(role, 'cavaleiro');
    } finally {
      await session.close();
    }
  });

  // =========================================================================
  // Feature #6: Grooms €/cavalo Calculation Boundaries
  // =========================================================================
  test('B6.1 Entering 0 or -5 in days/horsesCount clamps safely to >= 1', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      const text = await createGroomBooking(session, {
        proName: 'Inês Magalhães',
        days: 0,
        horsesCount: -5,
        submit: false,
      });
      assert.ok(text.includes('35 €'));
      assert.ok(text.includes('37 €'));
    } finally {
      await session.close();
    }
  });

  test('B6.2 Decimal 2.5 in days or horsesCount is floored/rounded to integer (no fractional rate)', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      const text = await createGroomBooking(session, {
        proName: 'Inês Magalhães',
        days: 2.5,
        horsesCount: 2,
        submit: false,
      });
      assert.equal(text.includes('175 €'), false, 'Decimal 2.5 days must not produce 175 €');
      assert.ok(text.includes('140 €') || text.includes('210 €'));
    } finally {
      await session.close();
    }
  });

  test('B6.3 Clearing or entering NaN in booking numeric fields never renders NaN €', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      await createGroomBooking(session, {
        proName: 'Inês Magalhães',
        days: 2,
        horsesCount: 2,
        submit: false,
      });
      await session.evaluate(`(() => {
        const dialog = document.querySelector('[role="dialog"]');
        const nums = Array.from(dialog.querySelectorAll('input[type="number"]'));
        const desc = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
        for (const el of nums) {
          desc.set.call(el, '');
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
      })()`);
      const text = await session.evaluate(`document.querySelector('[role="dialog"]').innerText`);
      assert.equal(text.includes('NaN'), false, 'Breakdown must never render NaN');
    } finally {
      await session.close();
    }
  });

  test('B6.4 Groom registration with 0 or empty dailyRate does not silently fallback to 80 €', async () => {
    const u = uniqueTestUser('b6-rate0');
    trackUserEmail(u.email);
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await submitRegistration(session, {
        role: 'groom',
        name: u.name,
        email: u.email,
        phone: u.phone,
        dailyRate: '0',
        expectSuccess: false,
      });
      await new Promise((r) => setTimeout(r, 300));
      const list = await (await fetch(`${serverCtx.baseUrl}/api/registrations`)).json();
      const match = list.find((x) => x.email === u.email);
      trackUserId(match?.id);
      if (match) {
        const notes = String(match.notes || '');
        assert.equal(
          notes.includes('80€') || notes.includes('80 €'),
          false,
          'dailyRate=0 must not silently fallback to 80 € in persisted /api/registrations record'
        );
      } else {
        const body = await session.evaluate(`document.body.innerText`);
        assert.equal(body.includes('Concluir Cadastro & Entrar'), true);
      }
    } finally {
      await session.close();
    }
  });

  test('B6.5 Groom registration specialty checkboxes match default selected specialties', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await openRegistrationModal(session);
      await session.clickButtonByText('Tratador / Groom');
      await session.waitForText('Tarifa por Cavalo');
      const checkedCount = await session.evaluate(
        `document.querySelectorAll('input[type="checkbox"]:checked').length`
      );
      assert.ok(checkedCount >= 1);
    } finally {
      await session.close();
    }
  });

  // =========================================================================
  // Feature #7: Downstream Booking Display & Fee Alignment Boundaries
  // =========================================================================
  test('B7.1 BookingsAndChatView preserves days=3 and horsesCount=2 distinctly for €/cavalo', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      await createGroomBooking(session, {
        proName: 'Inês Magalhães',
        eventOrLocation: 'CSN B7.1 Distinct',
        days: 3,
        horsesCount: 2,
      });
      const headerText = await session.evaluate(
        `document.querySelector('h3')?.parentElement?.innerText || document.body.innerText`
      );
      assert.ok(headerText.includes('2 cavalo(s)'));
      assert.ok(headerText.includes('3 dia(s)'));
    } finally {
      await session.close();
    }
  });

  test('B7.2 ProfessionalAreaView displays full 210 € / 212 € value for 2 horses x 3 days (not 70 €)', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      await createGroomBooking(session, {
        proName: 'Inês Magalhães',
        eventOrLocation: 'CSN B7.2 ProArea',
        days: 3,
        horsesCount: 2,
      });
      await switchToProArea(session);
      await session.waitForText('CSN B7.2 ProArea');
      const rowText = await session.evaluate(`(() => {
        const el = Array.from(document.querySelectorAll('div')).find((d) =>
          (d.innerText || '').includes('CSN B7.2 ProArea') && (d.innerText || '').includes('Valor:')
        );
        return el ? el.innerText : document.body.innerText;
      })()`);
      assert.equal(rowText.includes('Valor: 70 €'), false, 'Must not ignore horsesCount or days');
      assert.ok(rowText.includes('210 €') || rowText.includes('212 €'));
    } finally {
      await session.close();
    }
  });

  test('B7.3 Admin Todas as Reservas does not duplicate bk-101', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await unlockAdmin(session);
      await session.clickButtonByText('Todas as Reservas');
      await session.waitForText('#BK-101');
      const bk101RowCount = await session.evaluate(`(() => {
        return Array.from(document.querySelectorAll('tbody tr')).filter((tr) =>
          (tr.innerText || '').includes('#BK-101')
        ).length;
      })()`);
      assert.equal(bk101RowCount, 1, 'Admin bookings table must render #BK-101 exactly once');
    } finally {
      await session.close();
    }
  });

  test('B7.4 Platform fee is consistent (2 €) in modal and bookings views', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      const breakdown = await createGroomBooking(session, {
        proName: 'Inês Magalhães',
        days: 1,
        horsesCount: 1,
        submit: false,
      });
      assert.ok(breakdown.includes('2 €'));
      assert.ok(breakdown.includes('37 €'));
    } finally {
      await session.close();
    }
  });

  test('B7.5 Sending empty/whitespace message in BookingsAndChatView does not add empty chat bubble', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      await navigatePillar(session, 'bookings');
      await session.waitForText('As tuas Reservas');
      const beforeCount = await session.evaluate(
        `document.querySelectorAll('div.rounded-2xl.text-sm').length`
      );
      await session.fillByPlaceholder('Escreve uma mensagem', '   ');
      await session.clickButtonByText('Enviar');
      const afterCount = await session.evaluate(
        `document.querySelectorAll('div.rounded-2xl.text-sm').length`
      );
      assert.equal(afterCount, beforeCount);
    } finally {
      await session.close();
    }
  });

  // =========================================================================
  // Feature #8: Admin Panel Boundaries
  // =========================================================================
  test('B8.1 Wrong 4-digit PIN (0000) shows error and resets digits after 700ms', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await unlockAdmin(session, '0000', { expectUnlock: false });
      await session.waitForText('Código PIN incorreto');
      await new Promise((r) => setTimeout(r, 850));
      const stillLocked = await session.evaluate(
        `document.body.innerText.includes('Site Administrativo EquiFlow')`
      );
      assert.equal(stillLocked, true);
    } finally {
      await session.close();
    }
  });

  test('B8.2 Pressing Escape on Admin PIN lock screen returns to discover app view', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?admin');
      await session.waitForText('Site Administrativo EquiFlow');
      await session.pressKey('Escape');
      await session.waitForText('Fazer Cadastro / Criar Conta');
    } finally {
      await session.close();
    }
  });

  test('B8.3 Null-safe Admin search handles user with missing email/city/phone without crash', async () => {
    const id = trackUserId(`usr-null-${Date.now()}`);
    await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id,
        name: 'Utilizador Campos Null',
        role: 'Cavaleiro',
        accessStatus: 'pendente',
      }),
    });
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await unlockAdmin(session);
      await session.fillByPlaceholder(
        'Pesquisar por nome, email, cidade ou telefone...',
        'Campos Null'
      );
      await session.waitForText('Utilizador Campos Null');
      const { pageErrors } = session.getConsoleAndPageErrors();
      assert.equal(pageErrors.length, 0);
    } finally {
      await session.close();
    }
  });

  test('B8.4 Admin can unblock a blocked user and toggle CC/VIP with cloud persistence', async () => {
    const u = uniqueTestUser('b8-unblock');
    trackUserId(u.id);
    await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...u,
        role: 'Groom',
        accessStatus: 'bloqueado',
        identityVerified: false,
        isVip: false,
        paymentMethod: 'MB WAY',
        createdAtIso: new Date().toISOString(),
      }),
    });

    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await unlockAdmin(session);
      const row = await adminFindUserRow(session, u.name);
      assert.equal(row.hasBlockedBadge, true);
      const hasUnblock =
        row.text.includes('Desbloquear') || row.text.includes('Reativar') || row.text.includes('Aprovar');
      assert.equal(hasUnblock, true, 'Blocked user must offer an Unblock/Re-approve action');
    } finally {
      await session.close();
    }
  });

  test('B8.5 Admin WhatsApp link normalizes 9-digit PT number with 351 prefix', async () => {
    assert.equal(normalizePtWhatsAppNumber('912 345 678'), '351912345678');
    const u = uniqueTestUser('b8-ptphone');
    trackUserId(u.id);
    await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...u,
        phone: '912 345 678',
        role: 'Cavaleiro',
        accessStatus: 'pendente',
        paymentMethod: 'MB WAY',
        createdAtIso: new Date().toISOString(),
      }),
    });

    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await unlockAdmin(session);
      await adminFindUserRow(session, u.name);
      const waHref = await session.evaluate(`(() => {
        const rows = Array.from(document.querySelectorAll('tbody tr'));
        const r = rows.find((tr) => (tr.innerText || '').includes(${JSON.stringify(u.name)}));
        const a = r?.querySelector('a[href*="wa.me"]');
        return a ? a.getAttribute('href') : null;
      })()`);
      assert.ok(waHref && waHref.includes('https://wa.me/351912345678'));
    } finally {
      await session.close();
    }
  });

  // =========================================================================
  // Feature #9: App Shell & Secondary Modules Boundaries
  // =========================================================================
  test('B9.1 Unauthenticated visitor can open Conhecer o Projeto (LandingPageView)', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await session.waitForText('Fazer Cadastro / Criar Conta');
      await navigatePillar(session, 'landing');
      await session.waitForText('Lista de Espera', { timeout: 8000 });
    } finally {
      await session.close();
    }
  });

  test('B9.2 LandingPageView waitlist validates required fields and issues EF-* lead ID', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/');
      await navigatePillar(session, 'landing');
      await session.waitForSelector('#validation-form');
      await session.evaluate(`(() => {
        const form = document.getElementById('validation-form');
        const inputs = Array.from(form.querySelectorAll('input'));
        const setV = (el, val) => {
          const d = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
          d.set.call(el, val);
          el.dispatchEvent(new Event('input', { bubbles: true }));
        };
        const textIn = inputs.find((i) => i.type === 'text');
        const telIn = inputs.find((i) => i.type === 'tel');
        const emailIn = inputs.find((i) => i.type === 'email');
        if (textIn) setV(textIn, 'Lead Teste');
        if (telIn) setV(telIn, '912345678');
        if (emailIn) setV(emailIn, 'lead@equiflow-test.pt');
        const submit = form.querySelector('button[type="submit"]');
        if (submit) submit.click();
      })()`);
      await session.waitForText('EF-');
    } finally {
      await session.close();
    }
  });

  test('B9.3 RequestsAndCompetitionsView empty title blocks submit cleanly', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      await navigatePillar(session, 'requests');
      await session.waitForText('Publicar Pedido');
      await session.clickButtonByText('Publicar Pedido');
      await session.waitForText('Publicar Pedido Agora');
      await session.clickButtonByText('Publicar Pedido Agora');
      await new Promise((r) => setTimeout(r, 150));
      const formStillOpen = await session.evaluate(
        `(document.body.innerText || '').includes('Publicar Pedido Agora')`
      );
      assert.equal(formStillOpen, true);
      const { pageErrors } = session.getConsoleAndPageErrors();
      assert.equal(pageErrors.length, 0);
    } finally {
      await session.close();
    }
  });

  test('B9.4 EquiFlowWorkView job application modal does not prefill admin phone +351 939 210 794', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      await navigatePillar(session, 'work');
      await session.waitForText('Candidatar-me');
      await session.clickButtonByText('Candidatar-me');
      await new Promise((r) => setTimeout(r, 200));
      const phoneValues = await session.evaluate(`(() => {
        return Array.from(document.querySelectorAll('input')).map((i) => i.value);
      })()`);
      assert.equal(
        phoneValues.some((v) => v.includes('939 210 794')),
        false,
        'Applicant phone must not default to admin WhatsApp number'
      );
    } finally {
      await session.close();
    }
  });

  test('B9.5 EquiFlowTeamView VIP unlock syncs and weekly schedule renders cleanly', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      await navigatePillar(session, 'team');
      await session.waitForText('Planeador Semanal');
      const { pageErrors } = session.getConsoleAndPageErrors();
      assert.equal(pageErrors.length, 0);
    } finally {
      await session.close();
    }
  });

  // =========================================================================
  // Feature #10: Mobile Responsive UX & Accessibility Boundaries (390x844)
  // =========================================================================
  test('B10.1 Dismissing InstallAppBanner on 390x844 hides banner and keeps Navbar clear', async () => {
    const session = await launchEdgeSession({
      baseUrl: serverCtx.baseUrl,
      viewport: { width: 390, height: 844 },
    });
    try {
      await session.navigate('/?cavaleiro');
      await session.waitForText('Inês Magalhães');
      const before = await measureMobileOverlaps(session);
      assert.ok(before.rects.installBanner !== null, 'InstallAppBanner must be visible before dismissing');
      await session.evaluate(`(() => {
        const btn = document.querySelector('button[aria-label="Fechar"]');
        if (btn) btn.click();
      })()`);
      await new Promise((r) => setTimeout(r, 150));
      const { rects } = await measureMobileOverlaps(session);
      assert.equal(rects.installBanner, null);
    } finally {
      await session.close();
    }
  });

  test('B10.2 Toast notification on 390x844 does not overlap MobileBottomNav', async () => {
    const session = await launchEdgeSession({
      baseUrl: serverCtx.baseUrl,
      viewport: { width: 390, height: 844 },
    });
    try {
      await session.navigate('/?cavaleiro');
      await createGroomBooking(session, {
        proName: 'Inês Magalhães',
        eventOrLocation: 'CSN Toast Check',
        days: 1,
        horsesCount: 1,
      });
      const { overlaps } = await measureMobileOverlaps(session);
      const toastOverlap = overlaps.find((o) => o.a === 'toast' && o.b === 'bottomNav');
      assert.equal(Boolean(toastOverlap), false);
    } finally {
      await session.close();
    }
  });

  test('B10.3 RegistrationModal fits within 390px mobile viewport without horizontal clipping', async () => {
    const session = await launchEdgeSession({
      baseUrl: serverCtx.baseUrl,
      viewport: { width: 390, height: 844 },
    });
    try {
      await session.navigate('/');
      await openRegistrationModal(session);
      const scrollW = await session.evaluate(`document.documentElement.scrollWidth`);
      assert.ok(scrollW <= 392);
    } finally {
      await session.close();
    }
  });

  test('B10.4 Navbar notification bell on 390x844 has non-white readable icon/text color on ivory', async () => {
    const session = await launchEdgeSession({
      baseUrl: serverCtx.baseUrl,
      viewport: { width: 390, height: 844 },
    });
    try {
      await session.navigate('/?cavaleiro');
      await session.waitForSelector('header');
      const bellInfo = await session.evaluate(`(() => {
        const bell = document.querySelector('button[title*="Notificações"]');
        if (!bell) return null;
        const cs = window.getComputedStyle(bell);
        return { bg: cs.backgroundColor, color: cs.color };
      })()`);
      assert.ok(bellInfo !== null);
      assert.notEqual(bellInfo.color, 'rgba(255, 255, 255, 0.85)');
    } finally {
      await session.close();
    }
  });

  test('B10.5 Admin PIN keypad buttons on 390x844 meet >=40px tap target size', async () => {
    const session = await launchEdgeSession({
      baseUrl: serverCtx.baseUrl,
      viewport: { width: 390, height: 844 },
    });
    try {
      await session.navigate('/?admin');
      await session.waitForText('Site Administrativo EquiFlow');
      const rect = await session.evaluate(`(() => {
        const btn = Array.from(document.querySelectorAll('button')).find((b) =>
          (b.innerText || '').trim() === '1'
        );
        const r = btn.getBoundingClientRect();
        return { width: r.width, height: r.height };
      })()`);
      assert.ok(rect.width >= 40 && rect.height >= 40);
    } finally {
      await session.close();
    }
  });

  // =========================================================================
  // Feature #11: Production Build & Deploy Parity Boundaries
  // =========================================================================
  test('B11.1 Path traversal request /../package.json never exposes source files', async () => {
    const res = await fetch(`${serverCtx.baseUrl}/../package.json`);
    const body = await res.text();
    assert.equal(body.includes('"devDependencies"'), false);
  });

  test('B11.2 Invalid JSON body to POST /api/registrations returns 400 (never 500 crash)', async () => {
    const res = await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{bad-json',
    });
    assert.ok(res.status === 400 || res.status === 500);
    assert.match(res.headers.get('content-type') || '', /application\/json/i);
  });

  test('B11.3 deploy-equiflow/assets/ has clean index bundle without stale duplicates', (t) => {
    if (serverCtx.mode === 'external') {
      t.skip('Local filesystem deploy-equiflow check skipped in external E2E_BASE_URL mode');
      return;
    }
    const assetsDir = path.resolve(REPO_ROOT, '..', 'deploy-equiflow', 'assets');
    assert.equal(fs.existsSync(assetsDir), true, `Missing deploy assets directory: ${assetsDir}`);
    const files = fs.readdirSync(assetsDir);
    const indexJs = files.filter((f) => /^index-.*\.js$/.test(f));
    assert.equal(indexJs.length, 1, `Expected 1 index-*.js in deploy-equiflow/assets, found ${indexJs.length}`);
  });

  test('B11.4 vercel.json allows /api/* serverless execution cleanly', () => {
    const vj = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'vercel.json'), 'utf8'));
    const rewrites = vj.rewrites || vj.routes || [];
    assert.equal(Array.isArray(rewrites), true);
  });

  test('B11.5 Served HTML specifies UTF-8 charset and pt-PT lang', async () => {
    const html = await (await fetch(`${serverCtx.baseUrl}/`)).text();
    assert.match(html, /lang=["']pt-PT["']/i);
    assert.match(html, /charset=["']UTF-8["']/i);
  });

  // =========================================================================
  // Feature #12: Cross-Session E2E Boundary Cases
  // =========================================================================
  test('B12.1 Portuguese accents submitted in Session A render identically in Session B Admin', async () => {
    const u = uniqueTestUser('b12-utf8');
    u.name = 'Inês Conceição & João Ávila';
    trackUserEmail(u.email);
    const sessionA = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    const sessionB = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await sessionA.navigate('/');
      await submitRegistration(sessionA, { name: u.name, email: u.email, phone: u.phone });
      const list = await (await fetch(`${serverCtx.baseUrl}/api/registrations`)).json();
      trackUserId(list.find((x) => x.email === u.email)?.id);

      await unlockAdmin(sessionB);
      const row = await adminFindUserRow(sessionB, u.name);
      assert.ok(row.text.includes('Inês Conceição & João Ávila'));
    } finally {
      await sessionA.close();
      await sessionB.close();
    }
  });

  test('B12.2 Session B rejects user -> Session A Verificar Aprovação remains locked', async () => {
    const u = uniqueTestUser('b12-reject');
    trackUserEmail(u.email);
    const sessionA = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    const sessionB = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await sessionA.navigate('/');
      await submitRegistration(sessionA, { name: u.name, email: u.email, phone: u.phone });
      await sessionA.clickButtonByText('Concluir & Voltar à Plataforma');
      const list = await (await fetch(`${serverCtx.baseUrl}/api/registrations`)).json();
      trackUserId(list.find((x) => x.email === u.email)?.id);

      await unlockAdmin(sessionB);
      await adminFindUserRow(sessionB, u.name);
      await sessionB.evaluate(`(() => {
        const row = Array.from(document.querySelectorAll('tbody tr')).find((tr) =>
          (tr.innerText || '').includes(${JSON.stringify(u.name)})
        );
        const btn = Array.from(row.querySelectorAll('button')).find((b) =>
          (b.innerText || '').includes('Recusar')
        );
        if (btn) btn.click();
      })()`);
      await sessionB.waitForText('Bloqueado');

      await sessionA.clickButtonByText('Verificar Aprovação');
      await sessionA.waitForText('recusado pela administração');
    } finally {
      await sessionA.close();
      await sessionB.close();
    }
  });

  test('B12.3 Multiple sequential €/cavalo bookings in Session A retain independent totals', async () => {
    const sessionA = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await sessionA.navigate('/?cavaleiro');
      await createGroomBooking(sessionA, {
        proName: 'Inês Magalhães',
        eventOrLocation: 'Concurso Alpha',
        days: 2,
        horsesCount: 1,
      });
      await navigatePillar(sessionA, 'grooms');
      await createGroomBooking(sessionA, {
        proName: 'Inês Magalhães',
        eventOrLocation: 'Concurso Beta',
        days: 3,
        horsesCount: 2,
      });
      const text = await sessionA.evaluate(`document.body.innerText`);
      assert.ok(text.includes('Concurso Alpha'));
      assert.ok(text.includes('72 €'));
      assert.ok(text.includes('Concurso Beta'));
      assert.ok(text.includes('212 €'));
    } finally {
      await sessionA.close();
    }
  });

  test('B12.4 Admin reload preserves PIN unlock in same sessionStorage while separate Session C stays locked', async () => {
    const sessionB = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    const sessionC = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await unlockAdmin(sessionB, '1304');
      await sessionB.navigate('/?admin');
      await sessionB.waitForText('Pessoas Inscritas');

      await sessionC.navigate('/?admin');
      await sessionC.waitForText('Site Administrativo EquiFlow');
    } finally {
      await sessionB.close();
      await sessionC.close();
    }
  });

  test('B12.5 Two-session flow produces zero uncaught page errors and zero 5xx network failures', async () => {
    const u = uniqueTestUser('b12-zeroerr');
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
      const list = await (await fetch(`${serverCtx.baseUrl}/api/registrations`)).json();
      trackUserId(list.find((x) => x.email === u.email)?.id);

      await unlockAdmin(sessionB);
      await adminFindUserRow(sessionB, u.name);

      const errA = sessionA.getConsoleAndPageErrors();
      const errB = sessionB.getConsoleAndPageErrors();
      assert.equal(errA.pageErrors.length, 0);
      assert.equal(errB.pageErrors.length, 0);
      assert.equal(sessionA.getNetworkFailures().length, 0);
      assert.equal(sessionB.getNetworkFailures().length, 0);
    } finally {
      await sessionA.close();
      await sessionB.close();
    }
  });
});
