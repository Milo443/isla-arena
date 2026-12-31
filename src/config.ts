import 'dotenv/config';
import type { ArenaSettings, GiftTier } from './types.js';

function parseBool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value.trim() === '') return fallback;
  return ['true', '1', 'yes', 'on'].includes(value.trim().toLowerCase());
}

function parseNum(value: string | undefined, fallback: number, min: number, max: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export const config = {
  host: (process.env.HOST || '127.0.0.1').trim() || '127.0.0.1',
  port: parseNum(process.env.PORT, 3000, 1, 65535),
  adminPassword: (process.env.ADMIN_PASSWORD || '').trim(),
  tiktokUsername: (process.env.TIKTOK_USERNAME || '').trim().replace(/^@+/, ''),
  tiktokSignApiKey: (process.env.TIKTOK_SIGN_API_KEY || '').trim(),
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim(),
  ttsEnabled: parseBool(process.env.TTS_ENABLED, true),
  musicEnabled: parseBool(process.env.MUSIC_ENABLED, true),
  likeGoalTarget: parseNum(process.env.LIKE_GOAL_TARGET, 50, 20, 50000),
  happyHourIdleSec: parseNum(process.env.HAPPY_HOUR_IDLE_SEC, 300, 30, 3600),
  ttsVoice: (process.env.TTS_VOICE || 'es-MX-JorgeNeural').trim(),
  minBots: parseNum(process.env.MIN_BOTS, 8, 2, 24),
  roundDurationSec: parseNum(process.env.ROUND_DURATION_SEC, 75, 25, 300),
};

export function createInitialSettings(): ArenaSettings {
  return {
    botsEnabled: true,
    aiEnabled: Boolean(config.geminiApiKey),
    ttsEnabled: config.ttsEnabled,
    musicEnabled: config.musicEnabled,
    minBots: config.minBots,
    roundDurationSec: config.roundDurationSec,
    ttsVoice: config.ttsVoice,
  };
}

export function classifyGiftTier(coins: number): GiftTier {
  const safeCoins = Number.isFinite(coins) ? Math.max(0, coins) : 0;
  if (safeCoins >= 200) return 4;
  if (safeCoins >= 30) return 3;
  if (safeCoins >= 5) return 2;
  return 1;
}

export function defaultGiftNameForCoins(coins: number): string {
  const tier = classifyGiftTier(coins);
  if (tier === 4) return 'Galaxia Apocalipsis';
  if (tier === 3) return 'Dona Suprema';
  if (tier === 2) return 'Helado Turbo';
  return 'Rosa';
}
