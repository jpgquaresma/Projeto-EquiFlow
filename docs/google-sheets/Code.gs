/**
 * EquiFlow — Recetor de leads do formulário de validação (Google Apps Script).
 *
 * Instalação: ver docs/google-sheets/README.md
 *
 * O frontend envia um POST com o corpo em JSON (Content-Type: text/plain para
 * evitar o preflight CORS). Este script valida os campos, ignora bots que
 * preenchem o honeypot e acrescenta uma linha à folha "Leads".
 */

var SHEET_NAME = 'Leads';
var HEADERS = [
  'Recebido em',
  'ID',
  'Criado em (cliente)',
  'Perfil',
  'Nome',
  'Email',
  'WhatsApp',
  'Região',
  'Categorias',
  'Frequência',
  'Dificuldades',
  'VIP / Fundador',
  'Notas',
  'Origem',
  'Consentimento RGPD',
  'Versão política privacidade',
];

var MAX_LEN = {
  short: 120,
  long: 1000,
};

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return json_({ ok: false, error: 'empty-body' });
    }

    var data = JSON.parse(e.postData.contents);

    // Honeypot: campo invisível para humanos. Se vier preenchido, é um bot.
    // Responde ok para não dar pistas, mas não grava nada.
    if (data.website) {
      return json_({ ok: true });
    }

    var name = clean_(data.name, MAX_LEN.short);
    var email = clean_(data.email, MAX_LEN.short);
    var whatsapp = clean_(data.whatsapp, 40);

    if (!name || !whatsapp || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json_({ ok: false, error: 'invalid-fields' });
    }

    // RGPD: sem consentimento explícito não se grava nada.
    if (data.privacyConsent !== true) {
      return json_({ ok: false, error: 'missing-consent' });
    }

    var role = data.role === 'profissional' ? 'profissional' : 'cavaleiro';

    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var sheet = getSheet_();
      sheet.appendRow([
        new Date(),
        clean_(data.id, 40),
        clean_(data.createdAt, 40),
        role,
        name,
        email,
        whatsapp,
        clean_(data.region, MAX_LEN.short),
        joinList_(data.categories),
        clean_(data.frequency, MAX_LEN.short),
        joinList_(data.difficulties),
        data.interestedInVip ? 'Sim' : 'Não',
        clean_(data.notes, MAX_LEN.long),
        clean_(data.source, 40),
        'Sim',
        clean_(data.privacyPolicyVersion, 40),
      ]);
    } finally {
      lock.releaseLock();
    }

    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: 'server-error' });
  }
}

/** Permite testar no browser se o deployment está ativo. */
function doGet() {
  return json_({ ok: true, service: 'equiflow-leads' });
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  }
  return sheet;
}

function clean_(value, maxLen) {
  if (value === null || value === undefined) return '';
  var s = String(value).trim().slice(0, maxLen);
  // Evita injeção de fórmulas na folha (=, +, -, @ no início da célula).
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function joinList_(list) {
  if (!Array.isArray(list)) return '';
  return clean_(list.slice(0, 20).join(', '), MAX_LEN.long);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
