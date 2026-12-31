import type { ChatCommand } from './types.js';

const VALID_COLORS = new Set([
  'rosa',
  'azul',
  'verde',
  'morado',
  'amarillo',
  'naranja',
  'rojo',
  'cian',
]);

export function parseChatCommand(rawText: string | undefined | null): ChatCommand | null {
  if (!rawText || typeof rawText !== 'string') return null;
  const trimmed = rawText.trim();
  if (!trimmed) return null;
  const lower = trimmed
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  // Vote 1, 2, or 3 (or !voto 1)
  const voteMatch = lower.match(/^(?:!voto\s+|voto\s+)?([123])$/);
  if (voteMatch) {
    return { kind: 'vote', arg: voteMatch[1] };
  }

  if (/^(?:!dash|dash|bum|embestir)\b/.test(lower)) {
    return { kind: 'dash' };
  }

  if (/^(?:!salto|salto|jump|brinco)\b/.test(lower)) {
    return { kind: 'jump' };
  }

  const focusMatch = trimmed.match(/^(?:!foco|!target|!atacar|!lider)\s*(.*)$/i);
  if (focusMatch) {
    const arg = (focusMatch[1] || '').trim().replace(/^@+/, '').slice(0, 20);
    return { kind: 'focus', arg: arg || undefined };
  }

  const colorMatch = lower.match(/^(?:!color|color)\s+([a-z]+)\b/);
  if (colorMatch && VALID_COLORS.has(colorMatch[1])) {
    return { kind: 'color', arg: colorMatch[1] };
  }

  if (/^(?:!gorro|!estilo|gorro|sombrero)\b/.test(lower)) {
    return { kind: 'hat' };
  }

  return null;
}
