const COMPETITIONS_KEY = 'equiflow:competitions:v1';
const REGISTRATIONS_HASH_KEY = 'equiflow:registrations:v1';

const OFFICIAL_FEP_FEI_2027_FEED = [
  {
    id: 'fep-2027-met-spring-1',
    name: 'Mediterranean Equestrian Tour — Spring MET I 2027 (CSI3*)',
    discipline: 'Saltos de Obstáculos (CSI3*)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSI',
    levelLabel: 'CSI3* / CSI2* / CSIYH*',
    country: 'Espanha',
    federation: 'FEI / RFHE',
    location: 'Centro Ecuestre Oliva Nova, Valência',
    region: 'Espanha — Valência (Oliva Nova)',
    dates: '12 Jan – 31 Jan 2027',
    organizer: 'MET Oliva Nova / FEI',
    contactPhone: '+34 962 963 909',
    contactEmail: 'metshowoffice@olivanova.com',
    prizeMoney: 'Prémios oficiais FEI',
    website: 'https://metolivanova.com',
    officialUrl: 'https://metolivanova.com',
    description:
      'Arranque do circuito Spring MET I 2027 em Oliva Nova (Valência) com provas CSI1*, CSI2*, CSI3* e Cavalos Novos.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-sunshine-tour',
    name: 'Andalucía Sunshine Tour 2027 (XXXIII Edição — CSI4* / CSIO)',
    discipline: 'Saltos de Obstáculos (CSI / RFHE)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSI',
    levelLabel: 'CSI4* / CSIO / CSIYH*',
    country: 'Espanha',
    federation: 'FEI / RFHE',
    location: 'Dehesa de Montenmedio, Vejer de la Frontera',
    region: 'Espanha — Andaluzia (Vejer / Sunshine Tour)',
    dates: '14 Jan – 21 Mar 2027',
    organizer: 'Andalucía Sunshine Tour / RFHE / FEI',
    contactPhone: '+34 956 447 125',
    contactEmail: 'sunshinetour@sunshinetour.net',
    prizeMoney: 'Prémios oficiais FEI',
    website: 'https://www.sunshinetour.net',
    officialUrl: 'https://www.sunshinetour.net',
    description:
      'XXXIII edição do maior circuito de inverno da Europa (CSI1* a CSI4*, CSIO e Jovens Cavaleiros). Forte procura de grooms portugueses.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-met-spring-2',
    name: 'Mediterranean Equestrian Tour — Spring MET II 2027 (CSI3*)',
    discipline: 'Saltos de Obstáculos (CSI3*)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSI',
    levelLabel: 'CSI3* / CSI2* / CSIYH*',
    country: 'Espanha',
    federation: 'FEI / RFHE',
    location: 'Centro Ecuestre Oliva Nova, Valência',
    region: 'Espanha — Valência (Oliva Nova)',
    dates: '09 Fev – 28 Fev 2027',
    organizer: 'MET Oliva Nova / FEI',
    contactPhone: '+34 962 963 909',
    contactEmail: 'metshowoffice@olivanova.com',
    prizeMoney: 'Prémios oficiais FEI',
    website: 'https://metolivanova.com',
    officialUrl: 'https://metolivanova.com',
    description:
      'Segundo bloco internacional Spring MET II 2027 em Oliva Nova.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-vilamoura-master-w1',
    name: 'Algarve Vilamoura Classic — Master Tour I Semana 1 (CSI5* / CSI3*)',
    discipline: 'Saltos de Obstáculos (CSI5* / FEP)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSI',
    levelLabel: 'CSI5* / CSI3* / CSI1* / CSIYH*',
    country: 'Portugal',
    federation: 'FEP / FEI',
    location: 'Vilamoura Equestrian Centre, Quarteira',
    region: 'Algarve / Vilamoura',
    dates: '02 Mar – 07 Mar 2027',
    organizer: 'GRANDPRIX Events / Vilamoura Equestrian Centre / FEP',
    contactPhone: '+351 960 308 299',
    contactEmail: 'showoffice@grandprixgroup.com',
    prizeMoney: 'GP CSI5* 1,60m — €308.600',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description:
      'Regresso histórico do CSI5* a Portugal! Semana 1 do Algarve Vilamoura Classic com Grande Prémio CSI5* no domingo, 7 de Março.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-vilamoura-master-w23',
    name: 'Algarve Vilamoura Classic — Master Tour I Semanas 2 & 3 (CSI4*)',
    discipline: 'Saltos de Obstáculos (CSI4* / FEP)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSI',
    levelLabel: 'CSI4* / CSI1* / CSIYH*',
    country: 'Portugal',
    federation: 'FEP / FEI',
    location: 'Vilamoura Equestrian Centre, Quarteira',
    region: 'Algarve / Vilamoura',
    dates: '09 Mar – 21 Mar 2027',
    organizer: 'GRANDPRIX Events / Vilamoura Equestrian Centre / FEP',
    contactPhone: '+351 960 308 299',
    contactEmail: 'showoffice@grandprixgroup.com',
    prizeMoney: 'Prémios oficiais CSI4*',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description:
      'Semanas 2 (09–14 Mar) e 3 (16–21 Mar) do Master Tour I em Vilamoura com CSI4*, CSI1* e Cavalos Novos.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-met-spring-3',
    name: 'Mediterranean Equestrian Tour — Spring MET III 2027 (CSI3*)',
    discipline: 'Saltos de Obstáculos (CSI3*)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSI',
    levelLabel: 'CSI3* / CSI2* / CSIYH*',
    country: 'Espanha',
    federation: 'FEI / RFHE',
    location: 'Centro Ecuestre Oliva Nova, Valência',
    region: 'Espanha — Valência (Oliva Nova)',
    dates: '09 Mar – 28 Mar 2027',
    organizer: 'MET Oliva Nova / FEI',
    contactPhone: '+34 962 963 909',
    contactEmail: 'metshowoffice@olivanova.com',
    prizeMoney: 'Prémios oficiais FEI',
    website: 'https://metolivanova.com',
    officialUrl: 'https://metolivanova.com',
    description: 'Terceiro bloco internacional Spring MET III 2027 em Oliva Nova.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-met-spring-4',
    name: 'Mediterranean Equestrian Tour — Spring MET IV 2027 (CSI3*)',
    discipline: 'Saltos de Obstáculos (CSI3*)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSI',
    levelLabel: 'CSI3* / CSI2* / CSIYH*',
    country: 'Espanha',
    federation: 'FEI / RFHE',
    location: 'Centro Ecuestre Oliva Nova, Valência',
    region: 'Espanha — Valência (Oliva Nova)',
    dates: '06 Abr – 25 Abr 2027',
    organizer: 'MET Oliva Nova / FEI',
    contactPhone: '+34 962 963 909',
    contactEmail: 'metshowoffice@olivanova.com',
    prizeMoney: 'Prémios oficiais FEI',
    website: 'https://metolivanova.com',
    officialUrl: 'https://metolivanova.com',
    description: 'Encerramento da temporada de primavera Spring MET IV 2027 em Oliva Nova.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-shp-ranking',
    name: 'SHP Ranking Tour & CSN-A Sociedade Hípica Portuguesa 2027',
    discipline: 'Saltos de Obstáculos (CSN-A / FEP)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-A',
    levelLabel: 'CSN-A / CSN-C / Dressage',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Hipódromo do Campo Grande, Lisboa',
    region: 'Lisboa & Tejo',
    dates: 'Calendário Oficial FEP 2027 (Primavera)',
    organizer: 'Sociedade Hípica Portuguesa / FEP',
    contactPhone: '+351 217 817 410',
    contactEmail: 'geral@sociedadehipica.pt',
    prizeMoney: 'Calendário Oficial FEP',
    website: 'https://www.sociedadehipica.pt',
    officialUrl: 'https://www.fep.pt',
    description:
      'Concursos nacionais CSN-A, CSN-C e Dressage no Hipódromo do Campo Grande (Lisboa). Contacta o secretariado ou candidata-te como tratador abaixo.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-beloura',
    name: 'Centro Hípico da Beloura — CSN-A & Provas FEP 2027',
    discipline: 'Saltos de Obstáculos (CSN-A / FEP)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-A',
    levelLabel: 'CSN-A / CSN-B',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Quinta da Beloura II, Sintra',
    region: 'Lisboa & Tejo',
    dates: 'Calendário Oficial FEP 2027',
    organizer: 'Centro Hípico da Beloura / FEP',
    contactPhone: '+351 219 234 159',
    contactEmail: 'co.belouracentrohipico@gmail.com',
    prizeMoney: 'Calendário Oficial FEP',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description: 'Provas oficiais de Saltos de Obstáculos FEP na Quinta da Beloura (Sintra).',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-chp-matosinhos',
    name: 'Centro Hípico do Porto e Matosinhos (CHP) — CSN / CDN FEP 2027',
    discipline: 'Saltos de Obstáculos & Dressage (FEP)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSN-A',
    levelLabel: 'CSN-A / CDN',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Leça da Palmeira, Matosinhos',
    region: 'Porto & Norte',
    dates: 'Calendário Oficial FEP 2027',
    organizer: 'Centro Hípico do Porto e Matosinhos / FEP',
    contactPhone: '+351 229 952 133',
    contactEmail: 'geral@chp.pt',
    prizeMoney: 'Calendário Oficial FEP',
    website: 'https://www.chp.pt',
    officialUrl: 'https://www.fep.pt',
    description:
      'Provas oficiais FEP de Obstáculos e Dressage no Norte de Portugal (Leça da Palmeira).',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-barroca-cce',
    name: "CCE Internacional de Barroca d'Alva — Concurso Completo FEP 2027",
    discipline: 'Concurso Completo de Equitação (CCE / CCI)',
    mainCategory: 'Concurso Completo (CCE)',
    level: 'CCE',
    levelLabel: 'CCI3*-S / CNC',
    country: 'Portugal',
    federation: 'FEP / FEI',
    location: "Herdade da Barroca d'Alva, Alcochete",
    region: 'Lisboa & Tejo',
    dates: 'Calendário Oficial FEP 2027',
    organizer: "Centro Hípico Barroca d'Alva / FEP",
    contactPhone: '+351 212 309 160',
    contactEmail: 'rita.moura@fep.pt',
    prizeMoney: 'Calendário Oficial FEP / FEI',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description:
      "Concurso Completo Internacional e Nacional na Herdade da Barroca d'Alva (Ensino, Cross e Obstáculos).",
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-vilamoura-master-2',
    name: 'Algarve Vilamoura Classic — Master Tour II 2027 (CSI5* / CSI4* / CSI3*)',
    discipline: 'Saltos de Obstáculos (CSI5* / FEP)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSI',
    levelLabel: 'CSI5* / CSI4* / CSI3*',
    country: 'Portugal',
    federation: 'FEP / FEI',
    location: 'Vilamoura Equestrian Centre, Quarteira',
    region: 'Algarve / Vilamoura',
    dates: '05 Out – 24 Out 2027',
    organizer: 'GRANDPRIX Events / Vilamoura Equestrian Centre / FEP',
    contactPhone: '+351 960 308 299',
    contactEmail: 'showoffice@grandprixgroup.com',
    prizeMoney: 'Prémios oficiais FEI 5*',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description:
      'Etapa de outono do Algarve Vilamoura Classic com 3 semanas internacionais (CSI5*, CSI3* e CSI4*).',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-vilamoura-classic-3',
    name: 'Algarve Vilamoura Classic — Classic Tour III 2027 (CSI4* / CSI3*)',
    discipline: 'Saltos de Obstáculos (CSI4* / FEP)',
    mainCategory: 'Saltos de Obstáculos',
    level: 'CSI',
    levelLabel: 'CSI4* / CSI3*',
    country: 'Portugal',
    federation: 'FEP / FEI',
    location: 'Vilamoura Equestrian Centre, Quarteira',
    region: 'Algarve / Vilamoura',
    dates: '02 Nov – 21 Nov 2027',
    organizer: 'GRANDPRIX Events / Vilamoura Equestrian Centre / FEP',
    contactPhone: '+351 960 308 299',
    contactEmail: 'showoffice@grandprixgroup.com',
    prizeMoney: 'Prémios oficiais FEI',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description:
      'Encerramento da época internacional em Vilamoura com 2 semanas CSI3* e semana final CSI4*.',
    featured: false,
    availableProsCount: 0,
    status: 'Agendado',
  },
  {
    id: 'fep-2027-golega-fnc',
    name: 'Golegã — Feira Nacional do Cavalo & Taça Dressage (CDN-A / FEP 2027)',
    discipline: 'Dressage / Ensino & Equitação de Trabalho (FEP)',
    mainCategory: 'Dressage',
    level: 'CDN',
    levelLabel: 'CDN-A / Equitação de Trabalho',
    country: 'Portugal',
    federation: 'FEP',
    location: 'Hippos Golegã / Largo do Arneiro, Golegã',
    region: 'Ribatejo / Golegã',
    dates: 'Nov 2027 (Feira Nacional do Cavalo)',
    organizer: 'Município da Golegã / Hippos / FEP',
    contactPhone: '+351 249 979 122',
    contactEmail: 'hippos@cm-golega.pt',
    prizeMoney: 'Taça de Portugal FEP',
    website: 'https://www.fep.pt',
    officialUrl: 'https://www.fep.pt',
    description:
      'Provas oficiais de Dressage, Equitação de Trabalho e eventos equestres na Capital do Cavalo.',
    featured: true,
    availableProsCount: 0,
    status: 'Agendado',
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

async function loadCompetitions(env) {
  const [getRes] = await redisPipeline(env, [['GET', COMPETITIONS_KEY]]);
  if (!getRes?.result) return { initialized: false, list: [] };
  try {
    const parsed = typeof getRes.result === 'string' ? JSON.parse(getRes.result) : getRes.result;
    const list = Array.isArray(parsed) ? parsed.filter((c) => !isRaide(c)) : [];
    return { initialized: true, list };
  } catch {
    return { initialized: true, list: [] };
  }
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
  const topComps = competitionsList.slice(0, 14);

  const compRowsHtml = topComps
    .map(
      (c) => `
      <li style="margin-bottom:10px;padding:10px 12px;background:#f9f7f2;border:1px solid #e5dfd3;border-radius:10px;list-style:none;">
        <strong style="color:#1c3a2d;font-size:14px;">🏆 ${escapeHtml(c.name)}</strong><br/>
        <span style="color:#5c645e;font-size:12px;">📅 ${escapeHtml(c.dates)} • 📍 ${escapeHtml(c.location)}</span><br/>
        ${c.contactPhone || c.contactEmail ? `<span style="color:#1c3a2d;font-size:11px;">📞 ${escapeHtml(c.contactPhone || '—')} • ✉️ ${escapeHtml(c.contactEmail || '—')}</span>` : ''}
      </li>`
    )
    .join('');

  const subject = `🏆 Calendário Desportivo FEP / FEI 2027 (${topComps.length} provas) — EquiFlow`;

  let sentCount = 0;
  let failedCount = 0;

  for (const recipient of recipients) {
    const htmlContent = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#1e2420;background:#ffffff;border:1px solid #e5dfd3;border-radius:16px;overflow:hidden;">
        <div style="background:#1c3a2d;color:#ffffff;padding:24px;text-align:center;">
          <h1 style="margin:0;font-size:22px;color:#d4af37;">EquiFlow — Calendário FEP / FEI 2027</h1>
          <p style="margin:6px 0 0;font-size:13px;color:#e5dfd3;">Datas oficiais, contactos e candidaturas de tratadores</p>
        </div>
        <div style="padding:24px;font-size:14px;line-height:1.55;">
          <p>Olá <strong>${escapeHtml(recipient.name)}</strong>,</p>
          <p>O <strong>Calendário Desportivo FEP / FEI 2027</strong> já está disponível na EquiFlow com datas oficiais e contactos das organizações. Os tratadores já se podem candidatar diretamente a cada concurso para que os cavaleiros os encontrem!</p>
          <ul style="padding:0;margin:16px 0;">${compRowsHtml}</ul>
          <div style="text-align:center;margin:24px 0 12px;">
            <a href="https://equiflow-pt.vercel.app" style="display:inline-block;padding:12px 24px;background:#1c3a2d;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:bold;font-size:14px;">
              Abrir Calendário na EquiFlow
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
      const { initialized, list } = await loadCompetitions(env);
      return sendJson(res, 200, { ok: true, initialized, competitions: list });
    }

    const parsedUrl = new URL(req.url || '/api/competitions', 'http://localhost');
    const action = String(parsedUrl.searchParams.get('action') || req.query?.action || '').toLowerCase();

    // Public/member Groom application to a specific competition (no Admin PIN required)
    if (req.method === 'POST' && (action === 'apply-groom' || action === 'remove-groom')) {
      const body = await readJsonBody(req);
      const competitionId = String(body?.competitionId || '').trim();
      if (!competitionId) {
        return sendJson(res, 400, { ok: false, error: 'competitionId obrigatório' });
      }
      const { list } = await loadCompetitions(env);
      const targetIdx = list.findIndex((c) => c.id === competitionId);
      if (targetIdx === -1) {
        return sendJson(res, 404, { ok: false, error: 'Concurso não encontrado' });
      }

      const comp = list[targetIdx];
      const currentCandidates = Array.isArray(comp.groomCandidates) ? comp.groomCandidates : [];

      if (action === 'remove-groom') {
        const groomId = String(body?.groomId || '').trim();
        const nextCandidates = currentCandidates.filter((g) => g.groomId !== groomId && g.id !== groomId);
        const updatedComp = {
          ...comp,
          groomCandidates: nextCandidates,
          availableProsCount: nextCandidates.length,
        };
        const nextList = list.map((c, idx) => (idx === targetIdx ? updatedComp : c));
        await redisPipeline(env, [['SET', COMPETITIONS_KEY, JSON.stringify(nextList)]]);
        return sendJson(res, 200, { ok: true, competition: updatedComp, competitions: nextList });
      }

      const raw = body?.candidate || {};
      const groomName = String(raw.groomName || '').trim();
      const groomId = String(raw.groomId || `groom-${Date.now()}`).trim();
      if (!groomName) {
        return sendJson(res, 400, { ok: false, error: 'Nome do tratador obrigatório' });
      }

      const candidate = {
        id: String(raw.id || `cand-${Date.now()}`),
        groomId,
        groomName,
        phone: String(raw.phone || '').trim(),
        email: String(raw.email || '').trim(),
        pricePerHorse: Math.max(0, Number(raw.pricePerHorse) || 35),
        maxHorses: Math.max(1, Math.min(20, Math.floor(Number(raw.maxHorses) || 3))),
        notes: String(raw.notes || '').trim().slice(0, 300),
        createdAtIso: new Date().toISOString(),
      };

      const nextCandidates = [
        candidate,
        ...currentCandidates.filter((g) => g.groomId !== groomId),
      ];
      const updatedComp = {
        ...comp,
        groomCandidates: nextCandidates,
        availableProsCount: nextCandidates.length,
      };
      const nextList = list.map((c, idx) => (idx === targetIdx ? updatedComp : c));
      await redisPipeline(env, [['SET', COMPETITIONS_KEY, JSON.stringify(nextList)]]);
      return sendJson(res, 200, { ok: true, competition: updatedComp, competitions: nextList });
    }

    // Admin-protected operations below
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
      const body = await readJsonBody(req);
      const sendEmails = Boolean(body?.sendEmails || action === 'notify');
      const { list: existing } = await loadCompetitions(env);

      let addedCount = 0;
      let merged = [...existing];

      if (action === 'sync' || !action) {
        const byId = new Map(merged.map((c) => [String(c.id), c]));
        // Replace old generic 2027 entries with updated exact 2027 dates + contacts while keeping groomCandidates
        const updatedFeed = OFFICIAL_FEP_FEI_2027_FEED.map((item) => {
          const prev = byId.get(item.id);
          if (!prev) {
            addedCount += 1;
            return { ...item, groomCandidates: [] };
          }
          return {
            ...item,
            groomCandidates: Array.isArray(prev.groomCandidates) ? prev.groomCandidates : [],
            availableProsCount: Array.isArray(prev.groomCandidates)
              ? prev.groomCandidates.length
              : prev.availableProsCount || 0,
          };
        });

        const feedIds = new Set(OFFICIAL_FEP_FEI_2027_FEED.map((f) => f.id));
        const customAdminComps = merged.filter(
          (c) => !feedIds.has(String(c.id)) && !String(c.id).startsWith('fep-2027-vilamoura-classic-1') && !String(c.id).startsWith('fep-2027-vilamoura-master') && !String(c.id).startsWith('fep-2027-vilamoura-autumn') && !String(c.id).startsWith('comp-')
        );
        merged = [...updatedFeed, ...customAdminComps];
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
