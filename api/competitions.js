const COMPETITIONS_KEY = 'equiflow:competitions:v1';
const REGISTRATIONS_HASH_KEY = 'equiflow:registrations:v1';

const OFFICIAL_FEP_FEI_2027_FEED = [
  {
    id: 'fep-2027-sunshine-tour',
    name: 'Andalucía Sunshine Tour 2027 (XXXIII Edição — CSI4* / CSIO)',
    discipline: 'Saltos de Obstáculos (CSI / RFHE)',
    location: 'Dehesa de Montenmedio, Vejer de la Frontera',
    region: 'Espanha — Andaluzia (Vejer / Sunshine Tour)',
    dates: '14 Jan – 21 Mar 2027',
    organizer: 'Andalucía Sunshine Tour / RFHE / FEI',
    prizeMoney: 'Prémios oficiais FEI',
    website: 'https://www.sunshinetour.net',
    description:
      'O maior circuito de inverno da Europa (CSI1*, CSI2*, CSI3*, CSI4*, CSIYH* e CSIO). Forte participação de cavaleiros e tratadores portugueses.',
    featured: true,
    openGroomRequestsCount: 0,
  },
  {
    id: 'fep-2027-met-spring-1',
    name: 'Mediterranean Equestrian Tour — Spring MET I & II 2027 (CSI3*)',
    discipline: 'Saltos de Obstáculos (CSI3*)',
    location: 'Centro Ecuestre Oliva Nova, Valência',
    region: 'Espanha — Valência (Oliva Nova)',
    dates: '12 Jan – 28 Fev 2027',
    organizer: 'MET Oliva Nova / FEI',
    prizeMoney: 'Prémios oficiais FEI',
    website: 'https://metolivanova.com',
    description:
      'Blocos de inverno Spring MET I (12–31 Jan) e Spring MET II (09–28 Fev) em Oliva Nova com provas CSI1*, CSI2*, CSI3* e Cavalos Novos.',
    featured: true,
    openGroomRequestsCount: 0,
  },
  {
    id: 'fep-2027-vilamoura-classic-1',
    name: 'Algarve Vilamoura Classic — Tour I 2027 (CSI3* / CSI1* / CSIYH*)',
    discipline: 'Saltos de Obstáculos (CSI / FEP)',
    location: 'Vilamoura Equestrian Centre, Quarteira',
    region: 'Algarve / Vilamoura',
    dates: 'Fev – Mar 2027',
    organizer: 'GRANDPRIX Events / Vilamoura Equestrian Centre / FEP',
    prizeMoney: 'Prémios oficiais FEI',
    website: 'https://www.fep.pt',
    description:
      'Arranque oficial do novo circuito internacional Algarve Vilamoura Classic 2027 em solo português.',
    featured: true,
    openGroomRequestsCount: 0,
  },
  {
    id: 'fep-2027-vilamoura-master',
    name: 'Algarve Vilamoura Classic — Master Tour 2027 (CSI5* / CSI4*)',
    discipline: 'Saltos de Obstáculos (CSI5* / FEI)',
    location: 'Vilamoura Equestrian Centre, Quarteira',
    region: 'Algarve / Vilamoura',
    dates: 'Mar 2027',
    organizer: 'GRANDPRIX Events / FEP / FEI',
    prizeMoney: 'Grande Prémio CSI5*',
    website: 'https://www.fep.pt',
    description:
      'Regresso do nível 5 estrelas (CSI5* e CSI4*) a Portugal no Vilamoura Equestrian Centre.',
    featured: true,
    openGroomRequestsCount: 0,
  },
  {
    id: 'fep-2027-met-spring-3',
    name: 'Mediterranean Equestrian Tour — Spring MET III & IV 2027 (CSI3*)',
    discipline: 'Saltos de Obstáculos (CSI3*)',
    location: 'Centro Ecuestre Oliva Nova, Valência',
    region: 'Espanha — Valência (Oliva Nova)',
    dates: '09 Mar – 25 Abr 2027',
    organizer: 'MET Oliva Nova / FEI',
    prizeMoney: 'Prémios oficiais FEI',
    website: 'https://metolivanova.com',
    description:
      'Spring MET III (09–28 Mar) e Spring MET IV (06–25 Abr) no circuito internacional de primavera.',
    featured: false,
    openGroomRequestsCount: 0,
  },
  {
    id: 'fep-2027-shp-ranking',
    name: 'SHP Ranking Tour & CSN-A Sociedade Hípica Portuguesa 2027',
    discipline: 'Saltos de Obstáculos (CSN-A / FEP)',
    location: 'Hipódromo do Campo Grande, Lisboa',
    region: 'Lisboa & Tejo',
    dates: 'Primavera 2027 (Calendário FEP)',
    organizer: 'Sociedade Hípica Portuguesa / FEP',
    prizeMoney: 'Calendário Oficial FEP',
    website: 'https://www.sociedadehipica.pt',
    description:
      'Provas nacionais CSN-A e CSN-C no Hipódromo do Campo Grande em Lisboa (obstáculos e dressage).',
    featured: true,
    openGroomRequestsCount: 0,
  },
  {
    id: 'fep-2027-vilamoura-autumn',
    name: 'Algarve Vilamoura Classic — Autumn Tour II & III 2027 (CSI3*)',
    discipline: 'Saltos de Obstáculos (CSI / FEP)',
    location: 'Vilamoura Equestrian Centre, Quarteira',
    region: 'Algarve / Vilamoura',
    dates: 'Out – Dez 2027',
    organizer: 'GRANDPRIX Events / FEP / FEI',
    prizeMoney: 'Prémios oficiais FEI',
    website: 'https://www.fep.pt',
    description:
      'Circuitos internacionais de outono em Vilamoura com várias semanas CSI1*, CSI3* e Cavalos Novos.',
    featured: false,
    openGroomRequestsCount: 0,
  },
];

function setHeaders(res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-pin');
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req) {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      return req.body.trim() ? JSON.parse(req.body) : {};
    }
    if (req.body !== null && typeof req.body === 'object') {
      return req.body;
    }
    throw new SyntaxError('Invalid JSON');
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf-8').trim();
  return raw ? JSON.parse(raw) : {};
}

async function redisPipeline(env, commands) {
  const baseUrl = (env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL || '').replace(/\/+$/, '');
  const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN || '';
  if (!baseUrl || !token) {
    throw new Error('UPSTASH_NOT_CONFIGURED');
  }
  const res = await fetch(`${baseUrl}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commands),
    cache: 'no-store',
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Upstash Redis HTTP ${res.status}${errText ? `: ${errText}` : ''}`);
  }
  return res.json();
}

function isRaide(comp) {
  const text = `${comp?.discipline || ''} ${comp?.name || ''}`.toLowerCase();
  return text.includes('raide') || text.includes('endurance');
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function sendCompetitionsEmailDigest(env, competitionsList) {
  const brevoKey = String(env.BREVO_API_KEY || '').trim();
  if (!brevoKey) {
    return { sentCount: 0, failedCount: 0, totalRecipients: 0, reason: 'brevo_not_configured' };
  }

  const [hvalsRes] = await redisPipeline(env, [['HVALS', REGISTRATIONS_HASH_KEY]]);
  const rawValues = Array.isArray(hvalsRes?.result) ? hvalsRes.result : [];
  const recipientsMap = new Map();
  for (const entry of rawValues) {
    if (!entry) continue;
    try {
      const u = typeof entry === 'string' ? JSON.parse(entry) : entry;
      const email = typeof u?.email === 'string' ? u.email.trim().toLowerCase() : '';
      if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && u.accessStatus !== 'bloqueado') {
        if (!recipientsMap.has(email)) {
          recipientsMap.set(email, { email, name: String(u.name || 'Membro EquiFlow').trim() });
        }
      }
    } catch {
      // ignore malformed record
    }
  }

  const recipients = Array.from(recipientsMap.values());
  if (recipients.length === 0) {
    return { sentCount: 0, failedCount: 0, totalRecipients: 0, reason: 'no_recipients' };
  }

  const senderEmail = String(env.EMAIL_FROM || 'carolquaresminha@gmail.com').trim();
  const senderName = String(env.EMAIL_FROM_NAME || 'EquiFlow Oficial').trim();
  const topComps = competitionsList.slice(0, 12);

  const compRowsHtml = topComps
    .map(
      (c) => `
      <li style="margin-bottom:10px;padding:10px 12px;background:#f9f7f2;border:1px solid #e5dfd3;border-radius:10px;list-style:none;">
        <strong style="color:#1c3a2d;font-size:14px;">🏆 ${escapeHtml(c.name)}</strong><br/>
        <span style="color:#5c645e;font-size:12px;">📅 ${escapeHtml(c.dates)} • 📍 ${escapeHtml(c.location)} (${escapeHtml(c.discipline)})</span>
      </li>`
    )
    .join('');

  const subject = `🏆 Calendário Atualizado de Concursos FEP / FEI (${topComps.length} provas) — EquiFlow`;

  let sentCount = 0;
  let failedCount = 0;

  for (const recipient of recipients) {
    const htmlContent = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#1e2420;background:#ffffff;border:1px solid #e5dfd3;border-radius:16px;overflow:hidden;">
        <div style="background:#1c3a2d;color:#ffffff;padding:24px;text-align:center;">
          <h1 style="margin:0;font-size:22px;color:#d4af37;">EquiFlow — Concursos FEP / FEI</h1>
          <p style="margin:6px 0 0;font-size:13px;color:#e5dfd3;">Calendário Oficial Atualizado • Portugal &amp; Espanha</p>
        </div>
        <div style="padding:24px;font-size:14px;line-height:1.55;">
          <p>Olá <strong>${escapeHtml(recipient.name)}</strong>,</p>
          <p>Atualizámos o calendário oficial de concursos na <strong>EquiFlow</strong>! Já podes consultar as datas, reservar grooms/tratadores por cavalo e combinar transporte partilhado:</p>
          <ul style="padding:0;margin:16px 0;">${compRowsHtml}</ul>
          <div style="text-align:center;margin:24px 0 12px;">
            <a href="https://equiflow-pt.vercel.app" style="display:inline-block;padding:12px 24px;background:#1c3a2d;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:bold;font-size:14px;">
              Abrir App EquiFlow
            </a>
          </div>
          <p style="font-size:11px;color:#5c645e;margin-top:20px;border-top:1px solid #e5dfd3;padding-top:12px;">
            Recebeste este email por estares inscrito na EquiFlow (RGPD • União Europeia).
          </p>
        </div>
      </div>`;

    try {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': brevoKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: senderName, email: senderEmail },
          to: [{ email: recipient.email, name: recipient.name }],
          subject,
          htmlContent,
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        sentCount += 1;
      } else {
        failedCount += 1;
      }
    } catch {
      failedCount += 1;
    }
  }

  return { sentCount, failedCount, totalRecipients: recipients.length };
}

export default async function handler(req, res) {
  setHeaders(res);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const env = process.env;

  try {
    if (req.method === 'GET') {
      const [getRes] = await redisPipeline(env, [['GET', COMPETITIONS_KEY]]);
      if (!getRes?.result) {
        return sendJson(res, 200, { ok: true, initialized: false, competitions: [] });
      }
      const parsed = typeof getRes.result === 'string' ? JSON.parse(getRes.result) : getRes.result;
      const list = Array.isArray(parsed) ? parsed.filter((c) => !isRaide(c)) : [];
      return sendJson(res, 200, { ok: true, initialized: true, competitions: list });
    }

    const expectedPin = String(env.ADMIN_PIN || '1304').trim();
    const providedPin = String(req.headers?.['x-admin-pin'] || '').trim();
    if (!providedPin || providedPin !== expectedPin) {
      return sendJson(res, 401, { ok: false, error: 'PIN de administrador inválido ou em falta' });
    }

    if (req.method === 'PUT') {
      const body = await readJsonBody(req);
      if (!Array.isArray(body?.competitions)) {
        return sendJson(res, 400, { ok: false, error: 'competitions must be an array' });
      }
      const cleanList = body.competitions.filter((c) => !isRaide(c));
      await redisPipeline(env, [['SET', COMPETITIONS_KEY, JSON.stringify(cleanList)]]);
      return sendJson(res, 200, { ok: true, competitions: cleanList });
    }

    if (req.method === 'POST') {
      const parsedUrl = new URL(req.url || '/api/competitions', 'http://localhost');
      const action = String(parsedUrl.searchParams.get('action') || req.query?.action || 'sync').toLowerCase();
      const body = await readJsonBody(req);
      const sendEmails = Boolean(body?.sendEmails || action === 'notify');

      const [getRes] = await redisPipeline(env, [['GET', COMPETITIONS_KEY]]);
      let existing = [];
      if (getRes?.result) {
        try {
          const parsed = typeof getRes.result === 'string' ? JSON.parse(getRes.result) : getRes.result;
          if (Array.isArray(parsed)) existing = parsed.filter((c) => !isRaide(c));
        } catch {
          existing = [];
        }
      }

      let addedCount = 0;
      let merged = [...existing];

      if (action === 'sync') {
        const existingIds = new Set(merged.map((c) => String(c.id || '')));
        const existingNames = new Set(merged.map((c) => String(c.name || '').trim().toLowerCase()));
        for (const item of OFFICIAL_FEP_FEI_2027_FEED) {
          const normName = item.name.trim().toLowerCase();
          if (!existingIds.has(item.id) && !existingNames.has(normName)) {
            merged = [item, ...merged];
            existingIds.add(item.id);
            existingNames.add(normName);
            addedCount += 1;
          }
        }
        await redisPipeline(env, [['SET', COMPETITIONS_KEY, JSON.stringify(merged)]]);
      }

      let emailReport = null;
      if (sendEmails) {
        emailReport = await sendCompetitionsEmailDigest(env, merged);
      }

      return sendJson(res, 200, {
        ok: true,
        addedCount,
        totalCount: merged.length,
        competitions: merged,
        emailReport,
      });
    }

    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  } catch (err) {
    return sendJson(res, 500, {
      ok: false,
      error: err instanceof Error ? err.message : 'Competitions storage error',
    });
  }
}
