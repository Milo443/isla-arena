import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { config } from './config.js';

const MAX_CACHE_ENTRIES = 60;
const SYNTH_TIMEOUT_MS = 6000;

const cache = new Map<string, string>();

function setCache(key: string, value: string): void {
  if (cache.has(key)) {
    cache.delete(key);
  } else if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) {
      cache.delete(oldestKey);
    }
  }
  cache.set(key, value);
}

function getCache(key: string): string | undefined {
  const val = cache.get(key);
  if (val !== undefined) {
    // Refresh LRU order
    cache.delete(key);
    cache.set(key, val);
  }
  return val;
}

export async function synthesizeSpeech(
  text: string,
  voice: string = config.ttsVoice,
  pitch: string = config.ttsPitch,
  rate: string = config.ttsRate,
): Promise<string | null> {
  const cleanText = text.trim();
  if (!cleanText) return null;

  const targetVoice = voice.trim() || config.ttsVoice;
  const targetPitch = pitch.trim() || config.ttsPitch;
  const targetRate = rate.trim() || config.ttsRate;
  const cacheKey = `${targetVoice}:${targetPitch}:${targetRate}:${cleanText}`;
  const cached = getCache(cacheKey);
  if (cached) return cached;

  const tts = new MsEdgeTTS({
    connectionTimeoutMs: 4500,
    synthesisTimeoutMs: SYNTH_TIMEOUT_MS,
  });
  let timer: NodeJS.Timeout | null = null;

  try {
    const work = (async (): Promise<string | null> => {
      await tts.setMetadata(targetVoice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
      const { audioStream } = tts.toStream(cleanText, {
        rate: targetRate,
        pitch: targetPitch,
      });

      const chunks: Buffer[] = [];
      await new Promise<void>((resolve, reject) => {
        audioStream.on('data', (chunk: Buffer | Uint8Array | string) => {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        });
        audioStream.on('end', () => resolve());
        audioStream.on('error', (err: Error) => reject(err));
      });

      if (chunks.length === 0) return null;
      return Buffer.concat(chunks).toString('base64');
    })();

    const timeout = new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), SYNTH_TIMEOUT_MS);
    });

    const result = await Promise.race([work, timeout]);
    if (result) {
      setCache(cacheKey, result);
      return result;
    }
    console.warn('[tts] Tiempo de espera agotado sintetizando audio; usando fallback del navegador.');
    return null;
  } catch (err) {
    console.warn('[tts] Edge TTS no disponible:', err instanceof Error ? err.message : err);
    return null;
  } finally {
    if (timer) clearTimeout(timer);
    try {
      tts?.close();
    } catch {
      // Ignore close errors
    }
  }
}
