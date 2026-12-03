export interface NifValidationResult {
  valid: boolean;
  normalized: string;
  country?: 'PT' | 'ES';
  typeLabel?: string;
  reason?: string;
}

const PT_SINGLE_PREFIXES = new Set(['1', '2', '3', '5', '6', '8']);
const PT_DOUBLE_PREFIXES = new Set([
  '45',
  '70',
  '71',
  '72',
  '74',
  '75',
  '77',
  '78',
  '79',
  '90',
  '91',
  '98',
  '99',
]);
const ES_DNI_LETTERS = 'TRWAGMYFPDXBNJZSQVHLCKE';

/**
 * Validates a Portuguese NIF (official Autoridade Tributária Mod-11 algorithm)
 * or a Spanish DNI/NIE (official Mod-23 control letter).
 */
export function validateIberianNif(raw: string): NifValidationResult {
  const normalized = String(raw || '')
    .toUpperCase()
    .replace(/[\s.-]/g, '')
    .replace(/^(PT|ES)/, '');

  if (!normalized) {
    return { valid: false, normalized: '', reason: 'Introduz o teu NIF (9 dígitos).' };
  }

  // 1. Portuguese NIF (9 digits)
  if (/^\d{9}$/.test(normalized)) {
    const first1 = normalized[0];
    const first2 = normalized.slice(0, 2);

    if (!PT_SINGLE_PREFIXES.has(first1) && !PT_DOUBLE_PREFIXES.has(first2)) {
      return {
        valid: false,
        normalized,
        reason: 'Prefixo de NIF português inválido. Verifica os primeiros dígitos.',
      };
    }

    let sum = 0;
    for (let i = 0; i < 8; i += 1) {
      sum += Number(normalized[i]) * (9 - i);
    }
    const remainder = sum % 11;
    const expectedCheckDigit = remainder < 2 ? 0 : 11 - remainder;
    const actualCheckDigit = Number(normalized[8]);

    if (actualCheckDigit !== expectedCheckDigit) {
      return {
        valid: false,
        normalized,
        reason: 'NIF inválido (dígito de controlo incorreto). Confirma os 9 números.',
      };
    }

    let typeLabel = 'Contribuinte PT';
    if (first1 === '1' || first1 === '2' || first1 === '3') {
      typeLabel = 'Pessoa Singular (PT)';
    } else if (first1 === '5') {
      typeLabel = 'Empresa / Entidade (PT)';
    } else if (first2 === '45' || first1 === '9') {
      typeLabel = 'Não Residente / Entidade (PT)';
    }

    return {
      valid: true,
      normalized,
      country: 'PT',
      typeLabel,
    };
  }

  // 2. Spanish DNI (8 digits + control letter)
  if (/^\d{8}[A-Z]$/.test(normalized)) {
    const num = Number(normalized.slice(0, 8));
    const expectedLetter = ES_DNI_LETTERS[num % 23];
    if (normalized[8] === expectedLetter) {
      return {
        valid: true,
        normalized,
        country: 'ES',
        typeLabel: 'DNI Válido (ES)',
      };
    }
    return {
      valid: false,
      normalized,
      reason: 'Letra de controlo do DNI espanhol incorreta.',
    };
  }

  // 3. Spanish NIE (X/Y/Z + 7 digits + control letter)
  if (/^[XYZ]\d{7}[A-Z]$/.test(normalized)) {
    const prefixMap: Record<string, string> = { X: '0', Y: '1', Z: '2' };
    const num = Number(`${prefixMap[normalized[0]]}${normalized.slice(1, 8)}`);
    const expectedLetter = ES_DNI_LETTERS[num % 23];
    if (normalized[8] === expectedLetter) {
      return {
        valid: true,
        normalized,
        country: 'ES',
        typeLabel: 'NIE Válido (ES)',
      };
    }
    return {
      valid: false,
      normalized,
      reason: 'Letra de controlo do NIE espanhol incorreta.',
    };
  }

  return {
    valid: false,
    normalized,
    reason: 'Formato inválido — usa 9 dígitos (NIF Portugal) ou DNI/NIE (Espanha).',
  };
}
