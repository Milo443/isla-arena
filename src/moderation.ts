const BLOCKED_TERMS = [
  // Español (ofensas graves, odio, contenido explícito/ilegal)
  'puto',
  'puta',
  'pendejo',
  'pendeja',
  'verga',
  'vergazo',
  'chinguen',
  'chinga',
  'cabron',
  'maricon',
  'marica',
  'joto',
  'zorra',
  'perra',
  'mierda',
  'culiao',
  'culero',
  'hijueputa',
  'hp',
  'gonorrea',
  'malparido',
  'malparida',
  'conchetumare',
  'pelotudo',
  'boludo',
  'idiota',
  'estupido',
  'imbecil',
  'nazi',
  'hitler',
  'porn',
  'porno',
  'xxx',
  'sexo',
  'nude',
  'desnuda',
  'onlyfans',
  'suicid',
  'matarte',
  'violad',
  'pedofil',
  // Inglés
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'faggot',
  'nigger',
  'nigga',
  'cunt',
  'dick',
  'cock',
  'pussy',
  'whore',
  'slut',
  'rape',
  'retard',
];

const URL_REGEX = /https?:\/\/\S+|www\.\S+|\b[a-z0-9-]+\.(com|net|org|io|gg|tv|me|xyz|co)\b/gi;
const CONTROL_REGEX = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\uFEFF]/g;

function normalizeForCheck(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/@/g, 'a')
    .replace(/\$/g, 's')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function containsBlockedTerm(text: string): boolean {
  const normalized = normalizeForCheck(text);
  if (!normalized) return false;
  const compact = normalized.replace(/\s+/g, '');
  const words = normalized.split(' ');

  for (const term of BLOCKED_TERMS) {
    if (term.length <= 2) {
      if (words.includes(term)) return true;
      continue;
    }
    if (normalized.includes(term) || compact.includes(term)) {
      return true;
    }
  }
  return false;
}

export function sanitizeUsername(raw: string | undefined | null): string {
  if (!raw || typeof raw !== 'string') return 'un retador misterioso';

  let cleaned = raw
    .replace(CONTROL_REGEX, '')
    .replace(URL_REGEX, '')
    .replace(/[^\p{L}\p{N}_.\-\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length > 20) {
    cleaned = cleaned.slice(0, 20).trim();
  }

  if (!cleaned || cleaned.length < 2) {
    return 'un retador misterioso';
  }

  if (containsBlockedTerm(raw) || containsBlockedTerm(cleaned)) {
    return 'un retador misterioso';
  }

  return cleaned;
}

export function sanitizeChatText(raw: string | undefined | null): string {
  if (!raw || typeof raw !== 'string') return '';

  let cleaned = raw
    .replace(CONTROL_REGEX, '')
    .replace(URL_REGEX, '[link]')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';

  if (containsBlockedTerm(cleaned)) {
    return '¡A pelear!';
  }

  if (cleaned.length > 80) {
    cleaned = `${cleaned.slice(0, 77).trim()}...`;
  }

  return cleaned;
}
