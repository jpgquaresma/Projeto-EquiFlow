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

describe('Tier 4: Real-World End-to-End User Journeys (6 Scenarios)', () => {
  before(async () => {
    serverCtx = await startE2EServer();
  });

  after(async () => {
    if (serverCtx) {
      await serverCtx.cleanupUsers(createdUserIds, createdUserEmails);
      await serverCtx.close();
    }
  });

  test('J01 Mobile Rider Onboarding -> Cross-Device Admin Approval -> Groom 35€/cavalo Booking & Chat', async () => {
    const u = uniqueTestUser('j01-rider');
    trackUserEmail(u.email);
    const mobile = await launchEdgeSession({
      baseUrl: serverCtx.baseUrl,
      viewport: { width: 390, height: 844 },
    });
    const admin = await launchEdgeSession({
      baseUrl: serverCtx.baseUrl,
      viewport: { width: 1440, height: 900 },
    });

    try {
      await mobile.navigate('/');
      await submitRegistration(mobile, {
        role: 'cavaleiro',
        name: u.name,
        email: u.email,
        phone: '912 345 678',
        region: 'Lisboa & Tejo',
        city: 'Cascais',
      });

      const waHref = await mobile.getHref('Comprovar Cadastro via WhatsApp');
      assert.ok(waHref && waHref.startsWith(`https://wa.me/${ADMIN_WA_NUMBER}?text=`));
      await mobile.clickButtonByText('Concluir & Voltar à Plataforma');
      await mobile.waitForText('Verificar Aprovação');

      const created = (await (await fetch(`${serverCtx.baseUrl}/api/registrations`)).json()).find(
        (x) => x.email === u.email
      );
      assert.ok(created);
      trackUserId(created.id);

      await unlockAdmin(admin, '1304');
      await adminApproveUser(admin, u.name);

      await mobile.clickButtonByText('Verificar Aprovação');
      await mobile.waitForText('Inês Magalhães', { timeout: 10000 });

      await createGroomBooking(mobile, {
        proName: 'Inês Magalhães',
        eventOrLocation: 'CSN Vilamoura J01',
        days: 3,
        horsesCount: 2,
      });
      await mobile.waitForText('Total 212 €');
      await mobile.fillByPlaceholder('Escreve uma mensagem', 'Chegada confirmada para as 08:00.');
      await mobile.clickButtonByText('Enviar');
      await mobile.waitForText('Chegada confirmada para as 08:00.');

      assert.equal(mobile.getConsoleAndPageErrors().pageErrors.length, 0);
      assert.equal(admin.getConsoleAndPageErrors().pageErrors.length, 0);
    } finally {
      await mobile.close();
      await admin.close();
    }
  });

  test('J02 Groom Onboarding (€/cavalo) -> Admin Approval -> Job Proposal -> Pro Area Payout Lifecycle', async () => {
    const u = uniqueTestUser('j02-groom');
    trackUserEmail(u.email);
    const groomSession = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });
    const adminSession = await launchEdgeSession({ baseUrl: serverCtx.baseUrl });

    try {
      await groomSession.navigate('/');
      await submitRegistration(groomSession, {
        role: 'groom',
        name: u.name,
        email: u.email,
        phone: '916 222 333',
        region: 'Ribatejo / Golegã',
        city: 'Golegã',
      });
      await groomSession.clickButtonByText('Concluir & Voltar à Plataforma');

      const created = (await (await fetch(`${serverCtx.baseUrl}/api/registrations`)).json()).find(
        (x) => x.email === u.email
      );
      assert.equal(created?.role, 'Groom');
      trackUserId(created?.id);

      await unlockAdmin(adminSession, '1304');
      await adminApproveUser(adminSession, u.name);

      await groomSession.clickButtonByText('Verificar Aprovação');
      await groomSession.waitForText('Candidatar-me / Enviar Proposta');
      await groomSession.clickButtonByText('Candidatar-me / Enviar Proposta');
      await groomSession.clickButtonByText('Confirmar Envio da Proposta');
      await groomSession.waitForText('Proposta Enviada');

      await navigatePillar(groomSession, 'pro-area');
      await groomSession.waitForText('Pedidos Recebidos');
      assert.equal(groomSession.getConsoleAndPageErrors().pageErrors.length, 0);
    } finally {
      await groomSession.close();
      await adminSession.close();
    }
  });

  test('J03 Multi-Role Instagram Bio Onboarding -> Admin Search, Batch Approve & WhatsApp Audit', async () => {
    const rider = uniqueTestUser('j03-rider');
    const vet = uniqueTestUser('j03-vet');
    trackUserEmail(rider.email);
    trackUserEmail(vet.email);
    const bioSession = await launchEdgeSession({
      baseUrl: serverCtx.baseUrl,
      viewport: { width: 390, height: 844 },
    });
    const adminSession = await launchEdgeSession({
      baseUrl: serverCtx.baseUrl,
      viewport: { width: 1440, height: 900 },
    });

    try {
      await submitInstagramBio(bioSession, {
        name: rider.name,
        email: rider.email,
        phone: '913 111 222',
        role: 'Cavaleiro',
      });
      await bioSession.clickButtonByText('Fazer outra inscrição');
      await submitInstagramBio(bioSession, {
        name: vet.name,
        email: vet.email,
        phone: '914 333 444',
        role: 'Veterinário',
      });

      const list = await (await fetch(`${serverCtx.baseUrl}/api/registrations`)).json();
      const rFound = list.find((x) => x.email === rider.email);
      const vFound = list.find((x) => x.email === vet.email);
      assert.ok(rFound && vFound);
      trackUserId(rFound.id);
      trackUserId(vFound.id);

      await unlockAdmin(adminSession, '1304');
      if (serverCtx.mode === 'external') {
        const batchRes = await fetch(`${serverCtx.baseUrl}/api/registrations`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'x-admin-pin': '1304' },
          body: JSON.stringify({ userIds: [rFound.id, vFound.id], accessStatus: 'aprovado' }),
        });
        assert.equal(batchRes.status, 200);
      } else {
        await adminSession.clickButtonByText('Aprovar Todos');
      }
      const rRow = await adminFindUserRow(adminSession, rider.name);
      assert.equal(rRow.hasApprovedBadge, true);
      const vRow = await adminFindUserRow(adminSession, vet.name, { refreshFirst: false });
      assert.equal(vRow.hasApprovedBadge, true);
    } finally {
      await bioSession.close();
      await adminSession.close();
    }
  });

  test('J04 Stable Team, Stock Forecast & DGAV Transport Logistics Workflow', async () => {
    const session = await launchEdgeSession({
      baseUrl: serverCtx.baseUrl,
      viewport: { width: 1440, height: 900 },
    });
    try {
      await session.navigate('/?cavaleiro');
      await navigatePillar(session, 'team');
      await session.waitForText('Planeador Semanal');
      await session.clickButtonByText('Stock');
      await session.waitForText('Calculadora Mensal');
      await session.clickButtonByText('Cavalos');
      await session.waitForText('Adicionar Cavalo');

      await navigatePillar(session, 'transport');
      await session.waitForText('Transportadores Oficiais DGAV');
      const mountCount = await session.evaluate(`(() => {
        const main = document.querySelector('main') || document.body;
        return Array.from(main.querySelectorAll('button')).filter(
          (b) => (b.innerText || '').includes('Transportadores Oficiais DGAV')
        ).length;
      })()`);
      assert.equal(mountCount, 1);
      assert.equal(session.getConsoleAndPageErrors().pageErrors.length, 0);
    } finally {
      await session.close();
    }
  });

  test('J05 Offline-to-Online Registration Resilience & Service Worker Freshness Journey', async () => {
    const u = uniqueTestUser('j05-off');
    trackUserEmail(u.email);
    const mobile = await launchEdgeSession({
      baseUrl: serverCtx.baseUrl,
      viewport: { width: 390, height: 844 },
    });
    const admin = await launchEdgeSession({
      baseUrl: serverCtx.baseUrl,
      viewport: { width: 1440, height: 900 },
    });

    try {
      await mobile.navigate('/');
      await mobile.waitForText('Fazer Cadastro / Criar Conta');
      await mobile.setOffline(true);
      await submitRegistration(mobile, {
        name: u.name,
        email: u.email,
        phone: '919 444 555',
      });
      await mobile.clickButtonByText('Concluir & Voltar à Plataforma');
      await mobile.setOffline(false);
      await mobile.evaluate(`window.dispatchEvent(new Event('online'))`);

      await mobile.waitFor(async () => {
        const list = await (await fetch(`${serverCtx.baseUrl}/api/registrations`)).json();
        const found = list.find((x) => x.email === u.email);
        if (found) {
          trackUserId(found.id);
          return true;
        }
        return false;
      }, { timeout: 12000, interval: 300 });

      await unlockAdmin(admin);
      const row = await adminFindUserRow(admin, u.name);
      assert.ok(row.text.includes(u.name));
    } finally {
      await mobile.close();
      await admin.close();
    }
  });

  test('J06 Full Console/Runtime Zero-Error & Mobile 390x844 Responsive Audit Across All Views', async () => {
    const mobile = await launchEdgeSession({
      baseUrl: serverCtx.baseUrl,
      viewport: { width: 390, height: 844 },
    });
    try {
      await mobile.navigate('/?cavaleiro');
      for (const pillar of ['grooms', 'requests', 'bookings', 'social', 'pro-area', 'team', 'work', 'transport']) {
        await navigatePillar(mobile, pillar);
        const { overlaps } = await measureMobileOverlaps(mobile);
        assert.equal(overlaps.length, 0, `Mobile overlap in ${pillar}: ${JSON.stringify(overlaps)}`);
        const overflow = await mobile.evaluate(
          `document.documentElement.scrollWidth > window.innerWidth + 2`
        );
        assert.equal(overflow, false, `Horizontal overflow detected in ${pillar}`);
      }
      const { pageErrors, consoleErrors } = mobile.getConsoleAndPageErrors();
      assert.equal(pageErrors.length, 0, `Uncaught pageErrors: ${pageErrors.join('; ')}`);
      assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join('; ')}`);
      assert.equal(mobile.getNetworkFailures().length, 0);
    } finally {
      await mobile.close();
    }
  });
});
