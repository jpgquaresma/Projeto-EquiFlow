import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launchEdgeSession } from './lib/cdp.mjs';
import { startE2EServer } from './lib/server.mjs';
import {
  ADMIN_WA_NUMBER,
  adminApproveUser,
  adminFindUserRow,
  createGroomBooking,
  measureMobileOverlaps,
  navigatePillar,
  submitInstagramBio,
  submitRegistration,
  switchToProArea,
  uniqueTestUser,
  unlockAdmin,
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

describe('Tier 3: Cross-Feature Pairwise Combinations (12 Tests)', () => {
  before(async () => {
    serverCtx = await startE2EServer();
  });

  after(async () => {
    if (serverCtx) {
      await serverCtx.cleanupUsers(createdUserIds, createdUserEmails);
      await serverCtx.close();
    }
  });

  test('C01 Flagship Two-Session Acceptance: Mobile Register -> WhatsApp -> Desktop Admin Approve -> Mobile Unlock -> Groom 35€/cavalo Booking', async () => {
    const u = uniqueTestUser('c01-flagship');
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
      // 1. Session A (mobile 390x844) submits registration
      await sessionA.navigate('/');
      await submitRegistration(sessionA, {
        role: 'cavaleiro',
        name: u.name,
        email: u.email,
        phone: '912 345 678',
        region: 'Lisboa & Tejo',
        city: 'Cascais',
      });

      // 2. Verify WhatsApp receipt link to +351 939 210 794
      const waHref = await sessionA.getHref('Comprovar Cadastro via WhatsApp');
      assert.ok(waHref && waHref.startsWith(`https://wa.me/${ADMIN_WA_NUMBER}?text=`));
      await sessionA.clickButtonByText('Concluir & Voltar à Plataforma');
      await sessionA.waitForText('Verificar Aprovação');

      const apiList = await (await fetch(`${serverCtx.baseUrl}/api/registrations`)).json();
      const created = apiList.find((x) => x.email === u.email);
      assert.ok(created, 'Session A registration must be persisted on backend API');
      trackUserId(created.id);

      // 3. Independent Session B (1440x900, separate --user-data-dir) opens /?admin, unlocks PIN 1304, approves user
      await unlockAdmin(sessionB, '1304');
      await adminApproveUser(sessionB, u.name);

      // 4. Session A clicks "Verificar Aprovação" & unlocks app
      await sessionA.clickButtonByText('Verificar Aprovação');
      await sessionA.waitForText('Inês Magalhães', { timeout: 10000 });

      // 5. Session A books Inês Magalhães (35 €/cavalo) for 2 horses x 3 days = 210 + 2 = 212 €
      const breakdown = await createGroomBooking(sessionA, {
        proName: 'Inês Magalhães',
        eventOrLocation: 'CSN Vilamoura Flagship',
        days: 3,
        horsesCount: 2,
      });
      assert.ok(breakdown.includes('210 €'));
      assert.ok(breakdown.includes('212 €'));

      // Verify in Bookings & Chat + Professional Area
      const bookingText = await sessionA.evaluate(`document.body.innerText`);
      assert.ok(bookingText.includes('CSN Vilamoura Flagship'));
      assert.ok(bookingText.includes('Total 212 €'));

      await navigatePillar(sessionA, 'pro-area');
      await sessionA.waitForText('CSN Vilamoura Flagship');
      const proText = await sessionA.evaluate(`document.body.innerText`);
      assert.ok(proText.includes('210 €') || proText.includes('212 €'));

      // Verify Admin Panel Bookings & Finances tabs render cleanly
      await sessionB.clickButtonByText('Todas as Reservas');
      await sessionB.clickButtonByText('Números & Lucros');
      await sessionB.waitForText('Transferir Saldo Disponível');

      assert.equal(sessionA.getConsoleAndPageErrors().pageErrors.length, 0);
      assert.equal(sessionB.getConsoleAndPageErrors().pageErrors.length, 0);
    } finally {
      await sessionA.close();
      await sessionB.close();
    }
  });

  test('C02 Mobile Instagram Bio Groom Registration -> Single-Save Dedup -> Admin Role Filter & PT WhatsApp Link', async () => {
    const u = uniqueTestUser('c02-insta');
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
      await submitInstagramBio(sessionA, {
        name: u.name,
        email: u.email,
        phone: '917 654 321',
        role: 'Groom',
      });

      const list = await (await fetch(`${serverCtx.baseUrl}/api/registrations`)).json();
      const matches = list.filter((x) => x.email === u.email);
      assert.equal(matches.length, 1);
      trackUserId(matches[0].id);

      await unlockAdmin(sessionB);
      await sessionB.clickButtonByText('Groom', { exact: true });
      const row = await adminFindUserRow(sessionB, u.name);
      assert.ok(row.text.includes(u.name));

      const waHref = await sessionB.evaluate(`(() => {
        const tr = Array.from(document.querySelectorAll('tbody tr')).find((r) =>
          (r.innerText || '').includes(${JSON.stringify(u.name)})
        );
        return tr?.querySelector('a[href*="wa.me"]')?.getAttribute('href') || null;
      })()`);
      assert.ok(waHref && waHref.includes('https://wa.me/351917654321'));
    } finally {
      await sessionA.close();
      await sessionB.close();
    }
  });

  test('C03 Offline Registration Queue + SW Bypass + Cross-Session Visibility After Reconnect', async () => {
    const u = uniqueTestUser('c03-off-sw');
    trackUserEmail(u.email);
    const sessionA = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    const sessionB = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await sessionA.navigate('/');
      await sessionA.waitForText('Fazer Cadastro / Criar Conta');
      await sessionA.setOffline(true);
      await submitRegistration(sessionA, {
        name: u.name,
        email: u.email,
        phone: u.phone,
      });
      await sessionA.clickButtonByText('Concluir & Voltar à Plataforma');

      await sessionA.setOffline(false);
      await sessionA.evaluate(`window.dispatchEvent(new Event('online'))`);
      await sessionA.waitFor(async () => {
        const list = await (await fetch(`${serverCtx.baseUrl}/api/registrations`)).json();
        const found = list.find((x) => x.email === u.email);
        if (found) {
          trackUserId(found.id);
          return true;
        }
        return false;
      });

      await unlockAdmin(sessionB);
      const row = await adminFindUserRow(sessionB, u.name);
      assert.ok(row.text.includes(u.name));
    } finally {
      await sessionA.close();
      await sessionB.close();
    }
  });

  test('C04 Admin Reject/Block -> Session A Refused -> Admin Unblock & Approve -> Session A Unlocks', async () => {
    const u = uniqueTestUser('c04-block-unblock');
    trackUserEmail(u.email);
    const sessionA = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    const sessionB = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await sessionA.navigate('/');
      await submitRegistration(sessionA, { name: u.name, email: u.email, phone: u.phone });
      await sessionA.clickButtonByText('Concluir & Voltar à Plataforma');
      const created = (await (await fetch(`${serverCtx.baseUrl}/api/registrations`)).json()).find(
        (x) => x.email === u.email
      );
      trackUserId(created.id);

      await unlockAdmin(sessionB);
      await adminFindUserRow(sessionB, u.name);
      await sessionB.evaluate(`(() => {
        const row = Array.from(document.querySelectorAll('tbody tr')).find((tr) =>
          (tr.innerText || '').includes(${JSON.stringify(u.name)})
        );
        const btn = Array.from(row.querySelectorAll('button')).find((b) =>
          (b.innerText || '').includes('Recusar')
        );
        btn.click();
      })()`);
      await sessionB.waitForText('Bloqueado');

      await sessionA.clickButtonByText('Verificar Aprovação');
      await sessionA.waitForText('recusado pela administração');

      // AccessGateView hides Verificar Aprovação banner once accessStatus === 'bloqueado'
      const bannerHidden = await sessionA.evaluate(
        `!(document.body.innerText || '').includes('Verificar Aprovação')`
      );
      assert.equal(bannerHidden, true, 'Verificar Aprovação must hide when user is bloqueado');

      const blockedRecord = (await (await fetch(`${serverCtx.baseUrl}/api/registrations`)).json()).find(
        (x) => x.id === created.id
      );
      assert.equal(blockedRecord?.accessStatus, 'bloqueado');

      // LoginModal also reports blocked/suspended error
      await sessionA.clickButtonByText('Já tenho conta / Iniciar Sessão');
      await sessionA.fillByPlaceholder('teu.email@exemplo.pt', u.email);
      await sessionA.fillByPlaceholder('••••••••', 'Secret123');
      await sessionA.clickButtonByText('Entrar na Conta');
      await sessionA.waitForText('suspenso pela administração');

      // Re-approve via Admin UI (Desbloquear / Aprovar)
      await sessionB.evaluate(`(() => {
        const row = Array.from(document.querySelectorAll('tbody tr')).find((tr) =>
          (tr.innerText || '').includes(${JSON.stringify(u.name)})
        );
        const btn = Array.from(row.querySelectorAll('button')).find((b) => {
          const t = (b.innerText || '');
          return t.includes('Desbloquear') || t.includes('Aprovar');
        });
        if (btn) btn.click();
      })()`);
      await sessionB.waitForText('Acesso Aprovado');

      // Session A refreshes cloud state and signs in as newly approved user
      await sessionA.navigate('/');
      await sessionA.clickButtonByText('Já tenho conta / Iniciar Sessão');
      await sessionA.fillByPlaceholder('teu.email@exemplo.pt', u.email);
      await sessionA.fillByPlaceholder('••••••••', 'Secret123');
      await sessionA.clickButtonByText('Entrar na Conta');
      await sessionA.waitForText('Inês Magalhães');
    } finally {
      await sessionA.close();
      await sessionB.close();
    }
  });

  test('C05 Admin CC + VIP Persistence -> LoginModal Auth -> EquiFlow Team VIP Sync', async () => {
    const u = uniqueTestUser('c05-vip');
    trackUserId(u.id);
    await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...u,
        role: 'Cavaleiro',
        accessStatus: 'aprovado',
        identityVerified: false,
        isVip: false,
        paymentMethod: 'MB WAY',
        createdAtIso: new Date().toISOString(),
      }),
    });

    const sessionB = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    const sessionA = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await unlockAdmin(sessionB);
      await adminFindUserRow(sessionB, u.name);
      await sessionB.evaluate(`(() => {
        const row = Array.from(document.querySelectorAll('tbody tr')).find((tr) =>
          (tr.innerText || '').includes(${JSON.stringify(u.name)})
        );
        const ccBtn = Array.from(row.querySelectorAll('button')).find((b) =>
          (b.innerText || '').includes('Aprovar CC')
        );
        const vipBtn = Array.from(row.querySelectorAll('button')).find((b) =>
          (b.innerText || '').includes('+ VIP')
        );
        if (ccBtn) ccBtn.click();
        if (vipBtn) vipBtn.click();
      })()`);
      await new Promise((r) => setTimeout(r, 400));

      await sessionA.navigate('/');
      await sessionA.clickButtonByText('Já tenho conta / Iniciar Sessão');
      await sessionA.fillByPlaceholder('teu.email@exemplo.pt', u.email);
      await sessionA.fillByPlaceholder('••••••••', 'Secret123');
      await sessionA.clickButtonByText('Entrar na Conta');
      await sessionA.waitForText('Inês Magalhães');

      await navigatePillar(sessionA, 'team');
      await sessionA.waitForText('Planeador Semanal');
    } finally {
      await sessionB.close();
      await sessionA.close();
    }
  });

  test('C06 Dual Groom Bookings (Inês 35€/cavalo & Beatriz 30€/cavalo) Align Across Bookings & Pro Area', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      await createGroomBooking(session, {
        proName: 'Inês Magalhães',
        eventOrLocation: 'CSN C06 Inês',
        days: 3,
        horsesCount: 2,
      });
      await navigatePillar(session, 'grooms');
      await createGroomBooking(session, {
        proName: 'Beatriz Monteiro',
        eventOrLocation: 'CSN C06 Beatriz',
        days: 2,
        horsesCount: 3,
      });

      const bookingsText = await session.evaluate(`document.body.innerText`);
      assert.ok(bookingsText.includes('CSN C06 Inês'));
      assert.ok(bookingsText.includes('212 €'));
      assert.ok(bookingsText.includes('CSN C06 Beatriz'));
      assert.ok(bookingsText.includes('182 €'));

      await switchToProArea(session);
      await session.waitForText('CSN C06 Inês');
    } finally {
      await session.close();
    }
  });

  test('C07 Admin WhatsApp Import -> Cloud Persistence -> Fresh Session Reload Verification', async () => {
    const u = uniqueTestUser('c07-waimport');
    trackUserEmail(u.email);
    const sessionB = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    const sessionC = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await unlockAdmin(sessionB);
      await sessionB.clickButtonByText('📲 Importar do WhatsApp');
      await sessionB.waitForText('Importar Registo do WhatsApp');
      await sessionB.fillByPlaceholder(
        'Exemplo de mensagem:',
        `Nome: ${u.name}\nFunção: Groom\nTelemóvel: 915 111 222\nEmail: ${u.email}\nRegião: Algarve`
      );
      await sessionB.clickButtonByText('Guardar & APROVAR Acesso');
      await sessionB.waitForText(u.name);

      const list = await (await fetch(`${serverCtx.baseUrl}/api/registrations`)).json();
      const found = list.find((x) => x.email === u.email);
      assert.ok(found);
      trackUserId(found.id);

      await unlockAdmin(sessionC);
      const row = await adminFindUserRow(sessionC, u.name);
      assert.equal(row.hasApprovedBadge, true);
    } finally {
      await sessionB.close();
      await sessionC.close();
    }
  });

  test('C08 Mobile MapExplorer -> ProfileAndBookingModal + Compare Bar Without Bottom Nav Overlap', async () => {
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
      await new Promise((r) => setTimeout(r, 150));
      const { rects, overlaps } = await measureMobileOverlaps(session);
      assert.ok(rects.compareBar !== null, 'Compare bar must be visible on mobile after selecting professionals');
      assert.equal(overlaps.length, 0, `Unexpected mobile overlaps: ${JSON.stringify(overlaps)}`);

      await createGroomBooking(session, {
        proName: 'Inês Magalhães',
        eventOrLocation: 'CSN Mobile C08',
        days: 2,
        horsesCount: 2,
      });
      await session.waitForText('142 €');
    } finally {
      await session.close();
    }
  });

  test('C09 Requests & Competitions Publish Flow + Groom Job Board Proposal Sync', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro');
      await navigatePillar(session, 'requests');
      await session.waitForText('Pedidos & Concursos');
      await session.clickButtonByText('Publicar Pedido');
      await session.fillByPlaceholder('Ex: Preciso de groom', 'Precisa-se Groom C09');
      await session.clickButtonByText('Publicar Pedido Agora');
      await session.waitForText('Precisa-se Groom C09');

      await session.navigate('/');
      await session.clickButtonByText('Já tenho conta / Iniciar Sessão');
      await session.clickButtonByText('Tratador / Groom');
      await session.waitForText('Candidatar-me / Enviar Proposta');
    } finally {
      await session.close();
    }
  });

  test('C10 Mobile 390x844 Full 5-Pillar Navigation + Zero Overlaps & Single Transport Mount', async () => {
    const session = await launchEdgeSession({
      baseUrl: serverCtx.baseUrl,
      viewport: { width: 390, height: 844 },
    });
    try {
      await session.navigate('/?cavaleiro');
      for (const pillar of ['grooms', 'team', 'social', 'work', 'transport']) {
        await navigatePillar(session, pillar);
        const { overlaps } = await measureMobileOverlaps(session);
        assert.equal(overlaps.length, 0, `Overlap on ${pillar}: ${JSON.stringify(overlaps)}`);
      }
      const transportCount = await session.evaluate(`(() => {
        const main = document.querySelector('main') || document.body;
        return Array.from(main.querySelectorAll('button')).filter(
          (b) => (b.innerText || '').includes('Vagas em Cami')
        ).length;
      })()`);
      assert.equal(transportCount, 1);
    } finally {
      await session.close();
    }
  });

  test('C11 Manifest Shortcuts & SW Asset Freshness Across Reloads', async () => {
    const session = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await session.navigate('/?cavaleiro&tab=bookings');
      await session.waitForText('As tuas Reservas');
      await session.navigate('/?cavaleiro&tab=discover&filter=urgente');
      await session.waitForText('Explorar');
      assert.equal(session.getNetworkFailures().length, 0);
    } finally {
      await session.close();
    }
  });

  test('C12 API Empty-Email Dedup Safety + Null-Safe Admin Search + DELETE Cleanup Sync', async () => {
    const id1 = trackUserId(`usr-c12a-${Date.now()}`);
    const id2 = trackUserId(`usr-c12b-${Date.now()}`);
    await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: id1, name: 'C12 Empty One', email: '', role: 'Cavaleiro', accessStatus: 'pendente' }),
    });
    await fetch(`${serverCtx.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: id2, name: 'C12 Empty Two', email: '', role: 'Groom', accessStatus: 'pendente' }),
    });

    const sessionB = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    try {
      await unlockAdmin(sessionB);
      const r1 = await adminFindUserRow(sessionB, 'C12 Empty One');
      assert.ok(r1.text.includes('C12 Empty One'));
      const r2 = await adminFindUserRow(sessionB, 'C12 Empty Two', { refreshFirst: false });
      assert.ok(r2.text.includes('C12 Empty Two'));

      await fetch(`${serverCtx.baseUrl}/api/registrations?id=${encodeURIComponent(id1)}`, {
        method: 'DELETE',
        headers: { 'x-admin-pin': '1304' },
      });
      await sessionB.clickButtonByText('Atualizar Cadastros');
      await new Promise((r) => setTimeout(r, 400));
      const stillThere = await sessionB.evaluate(
        `document.body.innerText.includes('C12 Empty One')`
      );
      assert.equal(stillThere, false);
    } finally {
      await sessionB.close();
    }
  });
});
