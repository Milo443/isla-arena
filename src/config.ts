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

const rawNvidiaKey = (process.env.NVIDIA_API_KEY || '').trim();
const rawGeminiKey = (process.env.GEMINI_API_KEY || '').trim();
const nvidiaApiKey = rawNvidiaKey || (rawGeminiKey.startsWith('nvapi-') ? rawGeminiKey : '');
const geminiApiKey = rawGeminiKey.startsWith('nvapi-') ? '' : rawGeminiKey;
const nvidiaBaseUrl = (process.env.NVIDIA_BASE_URL || 'https://integrate.api.nvidia.com/v1').trim().replace(/\/+$/, '');
const nvidiaModel = (process.env.NVIDIA_MODEL || 'nvidia/nemotron-3.5-lightning-30b-a3b').trim();
const geminiModel = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
const aiProvider: 'nvidia' | 'gemini' | 'none' = nvidiaApiKey
  ? 'nvidia'
  : geminiApiKey
    ? 'gemini'
    : 'none';
const aiConfigured = aiProvider !== 'none';
const aiModel = aiProvider === 'nvidia' ? nvidiaModel : geminiModel;

export const config = {
  host: (process.env.HOST || '127.0.0.1').trim() || '127.0.0.1',
  port: parseNum(process.env.PORT, 3000, 1, 65535),
  adminPassword: (process.env.ADMIN_PASSWORD || '').trim(),
  tiktokUsername: (process.env.TIKTOK_USERNAME || '').trim().replace(/^@+/, ''),
  tiktokSignApiKey: (process.env.TIKTOK_SIGN_API_KEY || '').trim(),
  nvidiaApiKey,
  nvidiaBaseUrl,
  nvidiaModel,
  geminiApiKey,
  geminiModel,
  aiProvider,
  aiConfigured,
  aiModel,
  aiTimeoutMs: parseNum(process.env.AI_TIMEOUT_MS, 8500, 1500, 20000),
  aiMinPriority: parseNum(process.env.AI_MIN_PRIORITY, 2, 1, 3),
  ttsEnabled: parseBool(process.env.TTS_ENABLED, true),
  musicEnabled: parseBool(process.env.MUSIC_ENABLED, true),
  likeGoalTarget: parseNum(process.env.LIKE_GOAL_TARGET, 50, 20, 50000),
  happyHourIdleSec: parseNum(process.env.HAPPY_HOUR_IDLE_SEC, 300, 30, 3600),
  ttsVoice: (process.env.TTS_VOICE || 'es-MX-DaliaNeural').trim(),
  ttsPitch: (process.env.TTS_PITCH || '+24Hz').trim() || '+24Hz',
  ttsRate: (process.env.TTS_RATE || '+12%').trim() || '+12%',
  minBots: parseNum(process.env.MIN_BOTS, 8, 2, 24),
  roundDurationSec: parseNum(process.env.ROUND_DURATION_SEC, 75, 25, 300),
};

export function createInitialSettings(): ArenaSettings {
  return {
    botsEnabled: true,
    aiEnabled: config.aiConfigured,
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
