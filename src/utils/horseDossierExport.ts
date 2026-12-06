import type { Horse } from '../types/equiflow';

function escapeHtml(value?: string | number): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatHorseShareText(horse: Horse): string {
  const lines: string[] = [
    `🐴 *FICHA COMPLETA DO CAVALO — EquiFlow*`,
    ``,
    `*Nome:* ${horse.name}${horse.stableName ? ` ("${horse.stableName}")` : ''}`,
    `*Raça / Género / Idade:* ${horse.breed} • ${horse.gender} • ${horse.age} anos (${horse.coat})`,
    `*Nascimento:* ${horse.birthDate || '—'}`,
    `*Microchip:* ${horse.microchip || '—'}`,
    `*Passaporte:* ${horse.passportNumber || '—'}`,
    ...(horse.studbook ? [`*Studbook / Genealogia:* ${horse.studbook}`] : []),
    ``,
    `👤 *Equipa Responsável*`,
    `• Proprietário: ${horse.ownerName || '—'}`,
    `• Cavaleiro: ${horse.riderName || '—'}`,
    `• Tratador: ${horse.groomName || '—'}`,
    `• Veterinário: ${horse.vetName || '—'}${horse.vetPhone ? ` (${horse.vetPhone})` : ''}`,
    `• Ferrador: ${horse.farrierName || '—'}${horse.farrierPhone ? ` (${horse.farrierPhone})` : ''}`,
    ``,
    `🌾 *Alimentação & Maneio*`,
    `• Concentrado: ${horse.feedingPlan?.concentrate || '—'}`,
    `• Forragem: ${horse.feedingPlan?.forage || '—'}`,
    `• Horários: ${horse.feedingPlan?.schedule || '—'} (${horse.feedingPlan?.portionsPerDay || 0} porções/dia)`,
    ...(horse.feedingPlan?.supplements ? [`• Suplementos: ${horse.feedingPlan.supplements}`] : []),
    ...(horse.feedingPlan?.allergies ? [`• Alergias: ${horse.feedingPlan.allergies}`] : []),
    ...(horse.feedingPlan?.specialNotes ? [`• Notas: ${horse.feedingPlan.specialNotes}`] : []),
  ];

  if (horse.vaccines && horse.vaccines.length > 0) {
    lines.push('', `💉 *Vacinas (${horse.vaccines.length})*`);
    horse.vaccines.forEach((v) => {
      lines.push(`• ${v.name}: ${v.dateAdministered} (Próxima: ${v.nextDueDate} • ${v.status})`);
    });
  }

  if (horse.medicalHistory && horse.medicalHistory.length > 0) {
    lines.push('', `🩺 *Tratamentos & Histórico Clínico (${horse.medicalHistory.length})*`);
    horse.medicalHistory.forEach((m) => {
      lines.push(
        `• ${m.date} [${m.type}] ${m.diagnosis} — Tratamento: ${m.treatment}${
          m.currentMedication ? ` | Medicação: ${m.currentMedication}` : ''
        } (${m.veterinarian})`
      );
    });
  }

  if (horse.farrierHistory && horse.farrierHistory.length > 0) {
    lines.push('', `🔨 *Ferragens (${horse.farrierHistory.length})*`);
    horse.farrierHistory.forEach((f) => {
      lines.push(
        `• ${f.date}: ${f.shoeingType} | Cascos: ${f.hoofCondition} | Próxima: ${f.nextDate} (${f.farrierName})`
      );
    });
  }

  lines.push('', `🏆 *Histórico de Concursos (${horse.competitionHistory?.length || 0})*`);
  if (!horse.competitionHistory || horse.competitionHistory.length === 0) {
    lines.push('• Sem concursos registados até ao momento.');
  } else {
    horse.competitionHistory.forEach((c, idx) => {
      const loc = c.location ? ` • ${c.location}` : '';
      const rank = c.ranking ? ` — ${c.ranking}` : '';
      const perf = `${c.faults} faltas${c.time ? ` (${c.time})` : ''}`;
      lines.push(
        `${idx + 1}. ${c.eventName} (${c.date}${loc}) | ${c.classCategory}${rank} | ${perf}${
          c.riderName ? ` | Cavaleiro: ${c.riderName}` : ''
        }${c.notes ? ` | Nota: ${c.notes}` : ''}`
      );
    });
  }

  lines.push('', `Gerado via EquiFlow • https://equiflow-pt.vercel.app`);
  return lines.join('\n');
}

export async function shareHorseDossier(
  horse: Horse
): Promise<{ method: 'native' | 'clipboard' | 'whatsapp'; ok: boolean }> {
  const text = formatHorseShareText(horse);
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: `Ficha EquiFlow — ${horse.name}`,
        text,
      });
      return { method: 'native', ok: true };
    } catch {
      // User cancelled or share unsupported for text — fallback to clipboard
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return { method: 'clipboard', ok: true };
    } catch {
      // Fallback below
    }
  }

  if (typeof window !== 'undefined') {
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    return { method: 'whatsapp', ok: true };
  }
  return { method: 'clipboard', ok: false };
}

export function openHorseWhatsAppShare(horse: Horse): void {
  if (typeof window === 'undefined') return;
  const text = formatHorseShareText(horse);
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
}

export function printHorseDossier(horse: Horse): boolean {
  if (typeof window === 'undefined') return false;
  const win = window.open('', '_blank', 'width=900,height=1050');
  if (!win) return false;

  const photoSrc = horse.photo
    ? horse.photo.startsWith('http') || horse.photo.startsWith('data:')
      ? horse.photo
      : `${window.location.origin}${horse.photo.startsWith('/') ? '' : '/'}${horse.photo}`
    : '';

  const competitionsHtml =
    horse.competitionHistory && horse.competitionHistory.length > 0
      ? `<table>
          <thead>
            <tr>
              <th>Data</th>
              <th>Concurso &amp; Local</th>
              <th>Prova / Categoria</th>
              <th>Cavaleiro</th>
              <th>Resultado</th>
              <th>Faltas / Tempo</th>
            </tr>
          </thead>
          <tbody>
            ${horse.competitionHistory
              .map(
                (c) => `<tr>
                  <td>${escapeHtml(c.date)}</td>
                  <td>
                    <strong>${escapeHtml(c.eventName)}</strong>
                    ${c.location ? `<div class="muted">${escapeHtml(c.location)}</div>` : ''}
                    ${c.notes ? `<div class="muted">${escapeHtml(c.notes)}</div>` : ''}
                  </td>
                  <td>${escapeHtml(c.classCategory)}</td>
                  <td>${escapeHtml(c.riderName)}</td>
                  <td><span class="pill">${escapeHtml(c.ranking || 'Concluído')}</span></td>
                  <td>${escapeHtml(c.faults)} faltas${c.time ? ` • ${escapeHtml(c.time)}` : ''}</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>`
      : `<p class="muted">Sem concursos registados até ao momento.</p>`;

  const vaccinesHtml =
    horse.vaccines && horse.vaccines.length > 0
      ? `<table>
          <thead><tr><th>Vacina</th><th>Data</th><th>Próxima Dose</th><th>Estado</th></tr></thead>
          <tbody>
            ${horse.vaccines
              .map(
                (v) => `<tr>
                  <td><strong>${escapeHtml(v.name)}</strong></td>
                  <td>${escapeHtml(v.dateAdministered)}</td>
                  <td>${escapeHtml(v.nextDueDate)}</td>
                  <td>${escapeHtml(v.status)}</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>`
      : `<p class="muted">Sem registo de vacinas.</p>`;

  const medicalHtml =
    horse.medicalHistory && horse.medicalHistory.length > 0
      ? `<table>
          <thead><tr><th>Data</th><th>Tipo</th><th>Veterinário</th><th>Diagnóstico &amp; Tratamento</th></tr></thead>
          <tbody>
            ${horse.medicalHistory
              .map(
                (m) => `<tr>
                  <td>${escapeHtml(m.date)}</td>
                  <td>${escapeHtml(m.type)}</td>
                  <td>${escapeHtml(m.veterinarian)}</td>
                  <td><strong>${escapeHtml(m.diagnosis)}</strong><div class="muted">${escapeHtml(m.treatment)}</div></td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>`
      : `<p class="muted">Sem ocorrências clínicas registadas.</p>`;

  const farrierHtml =
    horse.farrierHistory && horse.farrierHistory.length > 0
      ? `<table>
          <thead><tr><th>Data</th><th>Próxima</th><th>Ferrador</th><th>Tipo &amp; Cascos</th></tr></thead>
          <tbody>
            ${horse.farrierHistory
              .map(
                (f) => `<tr>
                  <td>${escapeHtml(f.date)}</td>
                  <td>${escapeHtml(f.nextDate)}</td>
                  <td>${escapeHtml(f.farrierName)}</td>
                  <td><strong>${escapeHtml(f.shoeingType)}</strong><div class="muted">${escapeHtml(f.hoofCondition)}${f.notes ? ` • ${escapeHtml(f.notes)}` : ''}</div></td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>`
      : `<p class="muted">Sem registos de ferragem.</p>`;

  const html = `<!doctype html>
<html lang="pt">
<head>
  <meta charset="utf-8" />
  <title>Ficha do Cavalo — ${escapeHtml(horse.name)} | EquiFlow</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #1e2420;
      margin: 0;
      padding: 28px;
      background: #ffffff;
      font-size: 12px;
      line-height: 1.45;
    }
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 3px solid #1c3a2d;
      padding-bottom: 16px;
      margin-bottom: 20px;
      gap: 16px;
    }
    .hero-left { display: flex; align-items: center; gap: 16px; }
    .avatar {
      width: 84px;
      height: 84px;
      border-radius: 14px;
      object-fit: cover;
      border: 2px solid #e5dfd3;
    }
    h1 { margin: 0; font-size: 24px; color: #1c3a2d; }
    .subtitle { color: #5c645e; margin-top: 4px; font-size: 13px; }
    .brand { text-align: right; font-size: 11px; color: #5c645e; }
    .brand strong { color: #1c3a2d; font-size: 15px; display: block; }
    h2 {
      font-size: 13px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #1c3a2d;
      border-bottom: 1px solid #e5dfd3;
      padding-bottom: 4px;
      margin: 20px 0 10px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
    }
    .box {
      background: #f9f7f2;
      border: 1px solid #e5dfd3;
      border-radius: 8px;
      padding: 8px 10px;
    }
    .label { font-size: 10px; text-transform: uppercase; color: #5c645e; display: block; }
    .val { font-weight: 600; color: #1e2420; margin-top: 2px; display: block; }
    table { width: 100%; border-collapse: collapse; margin-top: 6px; }
    th, td { border: 1px solid #e5dfd3; padding: 7px 8px; text-align: left; vertical-align: top; }
    th { background: #f9f7f2; color: #1c3a2d; font-size: 11px; }
    .pill {
      display: inline-block;
      background: #ecfdf5;
      color: #065f46;
      border: 1px solid #a7f3d0;
      padding: 2px 7px;
      border-radius: 999px;
      font-weight: 700;
      font-size: 11px;
    }
    .muted { color: #5c645e; font-size: 11px; margin-top: 2px; }
    .footer {
      margin-top: 28px;
      padding-top: 10px;
      border-top: 1px solid #e5dfd3;
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      color: #5c645e;
    }
    @media print {
      body { padding: 14px; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="hero-left">
      ${photoSrc ? `<img class="avatar" src="${escapeHtml(photoSrc)}" alt="${escapeHtml(horse.name)}" />` : ''}
      <div>
        <h1>${escapeHtml(horse.name)}${horse.stableName ? ` <span style="font-weight:400;font-size:15px;color:#5c645e;">"${escapeHtml(horse.stableName)}"</span>` : ''}</h1>
        <div class="subtitle">${escapeHtml(horse.breed)} • ${escapeHtml(horse.gender)} • ${escapeHtml(horse.age)} anos • ${escapeHtml(horse.coat)}</div>
      </div>
    </div>
    <div class="brand">
      <strong>EquiFlow Team</strong>
      Ficha Oficial do Cavalo<br />
      Emitida em ${escapeHtml(new Date().toLocaleDateString('pt-PT'))}
    </div>
  </div>

  <h2>1. Identificação &amp; Equipa</h2>
  <div class="grid">
    <div class="box"><span class="label">Data de Nascimento</span><span class="val">${escapeHtml(horse.birthDate || '—')}</span></div>
    <div class="box"><span class="label">Microchip</span><span class="val">${escapeHtml(horse.microchip || '—')}</span></div>
    <div class="box"><span class="label">Passaporte FEP / FEI</span><span class="val">${escapeHtml(horse.passportNumber || '—')}</span></div>
    <div class="box"><span class="label">Proprietário</span><span class="val">${escapeHtml(horse.ownerName || '—')}</span></div>
    <div class="box"><span class="label">Cavaleiro</span><span class="val">${escapeHtml(horse.riderName || '—')}</span></div>
    <div class="box"><span class="label">Tratador Habitual</span><span class="val">${escapeHtml(horse.groomName || '—')}</span></div>
    <div class="box"><span class="label">Veterinário</span><span class="val">${escapeHtml(horse.vetName || '—')}${horse.vetPhone ? ` (${escapeHtml(horse.vetPhone)})` : ''}</span></div>
    <div class="box"><span class="label">Ferrador</span><span class="val">${escapeHtml(horse.farrierName || '—')}${horse.farrierPhone ? ` (${escapeHtml(horse.farrierPhone)})` : ''}</span></div>
    <div class="box"><span class="label">Studbook / Genealogia</span><span class="val">${escapeHtml(horse.studbook || '—')}</span></div>
  </div>

  <h2>2. Histórico / Palmarés de Concursos (${horse.competitionHistory?.length || 0})</h2>
  ${competitionsHtml}

  <h2>3. Alimentação &amp; Maneio</h2>
  <div class="grid">
    <div class="box"><span class="label">Concentrado / Ração</span><span class="val">${escapeHtml(horse.feedingPlan?.concentrate || '—')}</span></div>
    <div class="box"><span class="label">Forragem / Feno</span><span class="val">${escapeHtml(horse.feedingPlan?.forage || '—')}</span></div>
    <div class="box"><span class="label">Refeições &amp; Horários</span><span class="val">${escapeHtml(horse.feedingPlan?.portionsPerDay || 0)}/dia • ${escapeHtml(horse.feedingPlan?.schedule || '—')}</span></div>
    <div class="box"><span class="label">Suplementos</span><span class="val">${escapeHtml(horse.feedingPlan?.supplements || '—')}</span></div>
    <div class="box"><span class="label">Alergias</span><span class="val">${escapeHtml(horse.feedingPlan?.allergies || 'Nenhuma')}</span></div>
    <div class="box"><span class="label">Notas de Maneio</span><span class="val">${escapeHtml(horse.feedingPlan?.specialNotes || '—')}</span></div>
  </div>

  <h2>4. Vacinação</h2>
  ${vaccinesHtml}

  <h2>5. Tratamentos &amp; Histórico Veterinário</h2>
  ${medicalHtml}

  <h2>6. Histórico de Ferragens</h2>
  ${farrierHtml}

  <div class="footer">
    <span>EquiFlow — Plataforma Equestre Portugal &amp; Espanha (equiflow-pt.vercel.app)</span>
    <span>Documento gerado automaticamente para impressão / arquivo PDF</span>
  </div>

  <script>
    window.addEventListener('load', () => {
      setTimeout(() => { window.print(); }, 250);
    });
  </script>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}
