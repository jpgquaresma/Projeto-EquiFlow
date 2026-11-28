import { rectsOverlap } from './cdp.mjs';

export const ADMIN_WA_NUMBER = '351939210794';

export function normalizePtWhatsAppNumber(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return ADMIN_WA_NUMBER;
  if (digits.length === 9 && digits.startsWith('9')) {
    return `351${digits}`;
  }
  return digits;
}

export function computeGroomBookingTotals({
  dailyRate,
  rateUnit = 'cavalo',
  horsesCount = 1,
  days = 1,
  platformFee = 2,
}) {
  const numDays = Number(days);
  const numHorses = Number(horsesCount);
  const numRate = Number(dailyRate);
  const numFee = Number(platformFee);
  if (
    !Number.isFinite(numDays) ||
    !Number.isFinite(numHorses) ||
    !Number.isFinite(numRate) ||
    !Number.isFinite(numFee)
  ) {
    throw new Error('computeGroomBookingTotals requires finite numeric inputs');
  }
  const safeDays = Math.max(1, Math.floor(numDays || 1));
  const safeHorses = Math.max(1, Math.floor(numHorses || 1));
  const safeRate = Math.max(0, numRate || 0);
  const safeFee = Math.max(0, numFee || 0);
  const subtotal =
    rateUnit === 'cavalo'
      ? Number((safeRate * safeHorses * safeDays).toFixed(2))
      : Number((safeRate * safeDays).toFixed(2));
  const total = Number((subtotal + safeFee).toFixed(2));
  return {
    days: safeDays,
    horsesCount: safeHorses,
    subtotal,
    platformFee: safeFee,
    total,
  };
}

export function uniqueTestUser(prefix = 'e2e') {
  const stamp = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  return {
    id: `usr-${prefix}-${stamp}`,
    name: `Teste ${prefix} ${stamp}`,
    email: `${prefix}.${stamp}@equiflow-test.pt`,
    phone: '912 345 678',
    region: 'Lisboa & Tejo',
    city: 'Cascais',
  };
}

export async function openRegistrationModal(session) {
  const clicked = await session.evaluate(`(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const target = btns.find((b) => {
      const t = (b.innerText || '').trim();
      return t.includes('Fazer Cadastro / Criar Conta') || t.includes('Criar Conta / Cadastro');
    });
    if (!target) return false;
    target.click();
    return true;
  })()`);

  if (!clicked) {
    throw new Error('Could not find registration trigger button');
  }
  await session.waitForText('Criar Conta no EquiFlow');
}

export async function submitRegistration(session, opts = {}) {
  const {
    role = 'cavaleiro',
    name = 'Maria João Teste',
    phone = '912 345 678',
    email = `e2e.${Date.now()}@equiflow-test.pt`,
    region = 'Lisboa & Tejo',
    city = 'Cascais',
    bio = 'Registo automatizado E2E EquiFlow.',
    omv = 'OMV 9999',
    dailyRate,
    paymentType = 'mbway',
    mbWayPhone,
    nif = '234567890',
    cardNumber,
    cardExpiry = '12/28',
    cardCvc = '123',
    expectSuccess = true,
  } = opts;

  const roleLabels = {
    cavaleiro: 'Cavaleiro / Proprietário',
    groom: 'Tratador / Groom',
    ferrador: 'Ferrador',
    veterinario: 'Médico(a) Veterinário(a)',
  };

  await openRegistrationModal(session);
  await session.clickButtonByText(roleLabels[role] || roleLabels.cavaleiro);
  await session.waitForText('Concluir Cadastro & Entrar');

  await session.fillByPlaceholder('Ex: Maria João Silva', name);
  await session.fillByPlaceholder('Ex: 912 345 678', phone);
  await session.fillByPlaceholder('Ex: utilizador@equiflow.pt', email);

  if (region) {
    await session.selectByLabel('Região Principal', region);
  }
  if (city !== undefined) {
    await session.fillByPlaceholder('Ex: Cascais, Golegã, Vilamoura...', city);
  }
  if (bio !== undefined) {
    await session.fillByPlaceholder('Breve descrição da tua experiência', bio);
  }

  if (role === 'groom' && dailyRate !== undefined) {
    await session.fillByPlaceholder('35', String(dailyRate));
  }
  if (role === 'veterinario' && omv !== undefined) {
    await session.fillByPlaceholder('Ex: OMV 5421', omv);
  }

  if (paymentType === 'multibanco') {
    await session.clickButtonByText('Multibanco');
    await session.fillByPlaceholder('Ex: 234567890', nif);
  } else if (paymentType === 'cartao') {
    await session.clickButtonByText('Cartão');
    if (cardNumber !== undefined) {
      await session.fillByPlaceholder('4532', cardNumber);
    }
    await session.fillByPlaceholder('12/28', cardExpiry);
    await session.fillByPlaceholder('•••', cardCvc);
  } else if (mbWayPhone !== undefined) {
    await session.fillByExactPlaceholder('912 345 678', mbWayPhone);
  }

  await session.clickButtonByText('Concluir Cadastro & Entrar');

  if (expectSuccess) {
    await session.waitForText('O teu registo foi recebido!');
  }
}

export async function submitInstagramBio(session, opts = {}) {
  const {
    name = 'João Pereira Teste',
    phone = '913 456 789',
    email = `insta.${Date.now()}@equiflow-test.pt`,
    role = 'Cavaleiro',
    region = 'Lisboa & Tejo',
    city = 'Cascais',
    expectSuccess = true,
  } = opts;

  await session.navigate('/?instagram');
  await session.waitForText('Submeter Cadastro Oficial (Gratuito)');

  await session.fillByPlaceholder('Ex: João Pereira', name);
  await session.fillByPlaceholder('Ex: 912 345 678', phone);
  await session.fillByPlaceholder('exemplo@email.com', email);
  await session.selectByLabel('Qual é o teu Perfil', role);
  await session.selectByLabel('Região Principal', region);
  await session.fillByPlaceholder('Ex: Cascais, Vilamoura, Golegã...', city);

  await session.clickButtonByText('Submeter Cadastro Oficial (Gratuito)');

  if (expectSuccess) {
    await session.waitForText('Inscrição Submetida com Sucesso!');
  }
}

export async function unlockAdmin(session, pin = '1304', opts = {}) {
  const { navigate = true, expectUnlock = true } = opts;
  if (navigate) {
    await session.navigate('/?admin');
  }
  await session.waitFor(
    `(() => {
      const t = document.body?.innerText || '';
      return t.includes('Site Administrativo EquiFlow') || t.includes('Pessoas Inscritas');
    })()`
  );

  const alreadyUnlocked = await session.evaluate(
    `(document.body?.innerText || '').includes('Pessoas Inscritas')`
  );
  if (!alreadyUnlocked) {
    for (const digit of String(pin)) {
      await session.clickButtonByText(digit, { exact: true });
    }
  }

  if (expectUnlock) {
    await session.waitForText('Pessoas Inscritas', { timeout: 10000 });
  }
}

export async function adminFindUserRow(session, nameOrEmail, opts = {}) {
  const { refreshFirst = true } = opts;
  if (refreshFirst) {
    await session.evaluate(`(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) =>
        (b.innerText || '').includes('Atualizar Cadastros')
      );
      if (btn && !btn.disabled) btn.click();
    })()`);
    await new Promise((r) => setTimeout(r, 400));
  }

  await session.fillByPlaceholder(
    'Pesquisar por nome, email, cidade ou telefone...',
    nameOrEmail
  );

  const serialized = JSON.stringify(String(nameOrEmail));
  return await session.waitFor(
    `(() => {
      const needle = ${serialized};
      const rows = Array.from(document.querySelectorAll('tbody tr'));
      const match = rows.find((tr) => (tr.innerText || '').includes(needle));
      if (!match) return null;
      return {
        text: match.innerText,
        hasApproveButton: (match.innerText || '').includes('Aprovar Acesso'),
        hasApprovedBadge: (match.innerText || '').includes('Acesso Aprovado'),
        hasBlockedBadge: (match.innerText || '').includes('Bloqueado'),
      };
    })()`,
    { timeout: opts.timeout ?? 10000 }
  );
}

export async function adminApproveUser(session, nameOrEmail) {
  await adminFindUserRow(session, nameOrEmail, { refreshFirst: true });
  const serialized = JSON.stringify(String(nameOrEmail));
  const clicked = await session.evaluate(`(() => {
    const needle = ${serialized};
    const rows = Array.from(document.querySelectorAll('tbody tr'));
    const row = rows.find((tr) => (tr.innerText || '').includes(needle));
    if (!row) return false;
    const btn = Array.from(row.querySelectorAll('button')).find((b) =>
      (b.innerText || '').includes('Aprovar Acesso')
    );
    if (!btn) return false;
    btn.click();
    return true;
  })()`);

  if (!clicked) {
    throw new Error(`Could not find "Aprovar Acesso" button for ${nameOrEmail}`);
  }

  await session.waitFor(
    `(() => {
      const rows = Array.from(document.querySelectorAll('tbody tr'));
      const row = rows.find((tr) => (tr.innerText || '').includes(${serialized}));
      return Boolean(row && (row.innerText || '').includes('Acesso Aprovado'));
    })()`
  );
}

export async function openBookingModal(session, proName = 'Inês Magalhães') {
  const serialized = JSON.stringify(String(proName));
  await session.waitFor(
    `(() => {
      const cards = Array.from(document.querySelectorAll('article, div'));
      const card = cards.find((c) => {
        const t = c.innerText || '';
        return t.includes(${serialized}) && t.includes('Reservar');
      });
      return Boolean(card);
    })()`
  );

  const clicked = await session.evaluate(`(() => {
    const h = Array.from(document.querySelectorAll('h3, h4')).find((el) =>
      (el.innerText || '').includes(${serialized})
    );
    const card = h?.closest('article') || h?.closest('div.bg-white') || h?.parentElement?.parentElement;
    if (!card) return false;
    const btn = Array.from(card.querySelectorAll('button')).find((b) =>
      (b.innerText || '').trim().includes('Reservar')
    );
    if (!btn) return false;
    btn.click();
    return true;
  })()`);

  if (!clicked) {
    throw new Error(`Could not click Reservar for ${proName}`);
  }

  await session.waitForSelector('[role="dialog"]');
  await session.waitForText('Confirmar & Enviar Pedido de Reserva');
}

export async function createGroomBooking(session, opts = {}) {
  const {
    proName = 'Inês Magalhães',
    eventOrLocation = 'CSN Vilamoura Champions Tour',
    startDate = '2026-12-05',
    days = 3,
    horsesCount = 2,
    paymentMethod = 'MB WAY',
    notes = '2 cavalos de saltos, box B12',
    submit = true,
  } = opts;

  await openBookingModal(session, proName);
  await session.fillByPlaceholder('Ex: CSN Lisboa', eventOrLocation);

  await session.evaluate(`(() => {
    const dialog = document.querySelector('[role="dialog"]');
    if (!dialog) return;
    const setReactVal = (el, val) => {
      const desc = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
      desc.set.call(el, String(val));
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    };
    const dateInput = dialog.querySelector('input[type="date"]');
    if (dateInput) setReactVal(dateInput, ${JSON.stringify(startDate)});

    const numInputs = Array.from(dialog.querySelectorAll('input[type="number"]'));
    if (numInputs[0]) setReactVal(numInputs[0], ${JSON.stringify(String(days))});
    if (numInputs[1]) setReactVal(numInputs[1], ${JSON.stringify(String(horsesCount))});
  })()`);

  await session.clickButtonByText(paymentMethod);
  if (notes !== undefined) {
    await session.fillByPlaceholder('Ex: Horário de chegada no estábulo', notes);
  }

  const breakdown = await session.evaluate(`(() => {
    const dialog = document.querySelector('[role="dialog"]');
    return dialog ? dialog.innerText : '';
  })()`);

  if (submit) {
    await session.click('#btn-confirm-booking');
    await session.waitForText('As tuas Reservas');
  }

  return breakdown;
}

export async function navigatePillar(session, pillar) {
  const labelMap = {
    grooms: ['EquiFlow Grooms', 'Grooms', 'Explorar'],
    team: ['EquiFlow Team', 'Team'],
    social: ['EquiFlow Social', 'Social', 'Comunidade'],
    work: ['EquiFlow Work', 'Work'],
    transport: ['EquiFlow Transport', 'Transport'],
    bookings: ['Reservas & Chat', 'Mensagens'],
    requests: ['Pedidos & Concursos', 'Concursos'],
    'pro-area': ['Área Pro', 'Área Profissional', 'O Meu Perfil & Tarifas'],
    landing: ['Conhecer o Projeto', 'Apresentação'],
  };

  const candidates = labelMap[pillar] || [pillar];
  const serialized = JSON.stringify(candidates);

  await session.waitFor(
    `(() => {
      const targets = ${serialized};
      const buttons = Array.from(document.querySelectorAll('button, a'));
      const visible = buttons.filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
      const match = visible.find((el) => {
        const txt = (el.innerText || el.textContent || '').replace(/\\s+/g, ' ').trim();
        return targets.some((t) => txt === t || txt.includes(t));
      });
      if (!match) return false;
      match.click();
      return true;
    })()`
  );
  await new Promise((r) => setTimeout(r, 200));
}

export async function switchToProArea(session) {
  const hasProNav = await session.evaluate(`(() => {
    const targets = ['Área Pro', 'Área Profissional', 'O Meu Perfil & Tarifas'];
    const buttons = Array.from(document.querySelectorAll('button, a'));
    return buttons.some((el) => {
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return false;
      const txt = (el.innerText || el.textContent || '').replace(/\\s+/g, ' ').trim();
      return targets.some((t) => txt === t || txt.includes(t));
    });
  })()`);

  if (!hasProNav) {
    const openedMenu = await session.evaluate(`(() => {
      const btn = document.querySelector('header .relative > button');
      if (!btn) return false;
      btn.click();
      return true;
    })()`);
    if (!openedMenu) {
      throw new Error('Could not open user profile menu to switch to Tratador / Groom');
    }
    await session.clickButtonByText('Trocar de Perfil / Conta');
    await session.clickButtonByText('Tratador / Groom');
    await session.waitForText('O Meu Perfil & Tarifas');
  }

  await navigatePillar(session, 'pro-area');
}

export async function measureMobileOverlaps(session) {
  const rects = await session.evaluate(`(() => {
    const getR = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return null;
      return { top: r.top, left: r.left, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
    };
    const header = document.querySelector('header');
    const bottomNav = document.querySelector('nav[aria-label="Navegação Móvel"]');
    const installBanner = Array.from(document.querySelectorAll('div.fixed')).find((d) =>
      (d.innerText || '').includes('Instalar EquiFlow')
    );
    const compareBar = Array.from(document.querySelectorAll('div.fixed')).find((d) =>
      (d.innerText || '').includes('Comparar')
    );
    const toast = document.querySelector('div.fixed[role="status"]');

    return {
      header: getR(header),
      bottomNav: getR(bottomNav),
      installBanner: getR(installBanner),
      compareBar: getR(compareBar),
      toast: getR(toast),
    };
  })()`);

  const overlaps = [];
  if (rects.installBanner && rects.header && rectsOverlap(rects.installBanner, rects.header)) {
    overlaps.push({ a: 'installBanner', b: 'header', rectA: rects.installBanner, rectB: rects.header });
  }
  if (rects.compareBar && rects.bottomNav && rectsOverlap(rects.compareBar, rects.bottomNav)) {
    overlaps.push({ a: 'compareBar', b: 'bottomNav', rectA: rects.compareBar, rectB: rects.bottomNav });
  }
  if (rects.toast && rects.bottomNav && rectsOverlap(rects.toast, rects.bottomNav)) {
    overlaps.push({ a: 'toast', b: 'bottomNav', rectA: rects.toast, rectB: rects.bottomNav });
  }

  return { rects, overlaps };
}
