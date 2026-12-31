import { randomUUID } from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { config } from './config.js';
import { sanitizeUsername } from './moderation.js';
import { synthesizeSpeech } from './tts.js';
import type {
  ArenaSettings,
  CommentaryMood,
  CommentaryPayload,
  CommentaryPriority,
} from './types.js';

export type CommentaryEvent =
  | { kind: 'gift_t1'; user: string; giftName: string; coins: number }
  | { kind: 'gift_t1_burst'; users: string[]; totalCoins: number; count: number }
  | { kind: 'gift_t2'; user: string; giftName: string; coins: number }
  | { kind: 'gift_t3'; user: string; giftName: string; coins: number }
  | { kind: 'gift_t4'; user: string; giftName: string; coins: number }
  | { kind: 'round_winner'; user: string; round: number; kills: number; isBot: boolean }
  | { kind: 'final_three'; survivors: string[]; round: number }
  | { kind: 'streak'; killer: string; count: number }
  | { kind: 'hype'; aliveCount: number; timeLeftSec: number }
  | { kind: 'boss_spawn'; round: number }
  | { kind: 'boss_defeated'; round: number; count: number }
  | { kind: 'bounty_set'; user: string; kills: number }
  | { kind: 'bounty_claimed'; killer: string; victim: string }
  | { kind: 'chest_open'; user: string; reward: string }
  | { kind: 'team_winner'; team: string; round: number }
  | { kind: 'goal_reached'; target: number }
  | { kind: 'modifier_chosen'; modifier: string; round: number }
  | { kind: 'welcome'; user: string }
  | { kind: 'happy_hour_start' }
  | { kind: 'happy_hour_claimed'; user: string }
  | { kind: 'test_voice'; text: string };

interface QueuedCommentary {
  event: CommentaryEvent;
  priority: CommentaryPriority;
  mood: CommentaryMood;
  enqueuedAt: number;
}

const SYSTEM_PROMPT =
  'Narrador alegre estilo anime de "Isla Kawaii" en TikTok Live. Responde en español latino con UNA sola frase corta y divertida (máx 16 palabras). Nombra al jugador tal cual aparece. Sin emojis, hashtags, comillas, asteriscos ni saltos de línea. Apto para todo público.';

const TEMPLATES: Record<Exclude<CommentaryEvent['kind'], 'test_voice'>, string[]> = {
  gift_t1: [
    '¡Burbuja mágica y poder extra para {user} gracias a ese {giftName}!',
    '¡Qué lindo! {user} se infla y activa su burbuja protectora en la Isla Kawaii.',
    '¡Tremendo impulso para {user}! Ahora cuesta muchísimo mandarlo a las nubes.',
    '¡{user} brilla en la isla con su nueva burbuja mágica!',
  ],
  gift_t1_burst: [
    '¡Lluvia de corazones y regalos! ¡Gracias a {users} por llenar la isla de magia!',
    '¡Se encendió la Isla Kawaii! Burbujas y poder extra para {users}.',
    '¡Qué apoyo tan adorable de {users}! Todos rebotan de emoción.',
  ],
  gift_t2: [
    '¡Cuidado todos! ¡{user} invocó estrellas orbitales y va a mandar rivales a las nubes!',
    '¡Estrellas doradas x2 para {user}! ¡Nadie se le acerque o sale volando!',
    '¡{user} brilla con todo! ¡Esas estrellas giratorias no perdonan a nadie!',
  ],
  gift_t3: [
    '¡LOCURA KAWAII! ¡{user} invoca cinco mini clones y un rayo estelar directo al líder!',
    '¡Qué jugada tan épica de {user}! Cinco clones adorables y un destello mágico en el centro.',
    '¡{user} desató el poder del cielo! ¡Rayo de estrellas y escuadrón chibi al ataque!',
  ],
  gift_t4: [
    '¡LLUVIA ESTELAR KAWAII! ¡{user} invoca estrellas fugaces y se corona como coloso dorado!',
    '¡HISTÓRICO EN LA ISLA! ¡{user} llenó el cielo de estrellas y ahora es invencible!',
    '¡Que suenen las campanitas! ¡{user} domina la isla flotante con su corona dorada!',
  ],
  round_winner: [
    '¡VICTORIA MÁGICA! ¡{user} es el último en pie en la ronda {round} con {kills} expulsiones!',
    '¡Qué campeón! ¡{user} conquista la Isla Kawaii en una ronda inolvidable!',
    '¡Nadie pudo con {user}! ¡Rey absoluto de las nubes en la ronda {round}!',
  ],
  final_three: [
    '¡Duelo final en las alturas! Solo quedan tres chibis: {survivors}. ¡Todo o nada!',
    '¡La isla está chiquitita! ¡Final épico entre {survivors}!',
    '¡Últimos tres sobrevivientes! {survivors} se disputan la corona dorada ahora mismo.',
  ],
  streak: [
    '¡Imparable! ¡{killer} ya mandó a volar a {count} rivales entre las nubes!',
    '¡Alguien detenga a {killer}! Lleva una racha mágica de {count} expulsiones seguidas.',
  ],
  hype: [
    '¡Quedan {aliveCount} chibis y solo {timeLeftSec} segundos! ¡La isla se encoge!',
    '¡Los pétalos vuelan y la isla se achica! Comenta para entrar o manda estrellas para dominar.',
    '¡Tensión kawaii con {aliveCount} guerreros en pie! ¿Quién se llevará la corona?',
  ],
  boss_spawn: [
    '¡ALARMA EN LA ISLA! ¡Ha caído el Rey Slime Minish! ¡Únanse todos para derrotarlo!',
    '¡RONDA DE JEFE! ¡El gigante Rey Slime invade la arena! ¡Toca pantalla y manda regalos!',
  ],
  boss_defeated: [
    '¡VICTORIA COOPERATIVA! ¡El chat derrotó al Rey Slime Minish en la ronda {round}!',
    '¡INCREÍBLE TRABAJO EN EQUIPO! ¡{count} héroes tumbaron al jefe gigante!',
  ],
  bounty_set: [
    '¡SE BUSCA! ¡{user} lleva {kills} expulsiones! Quien lo saque se lleva recompensa doble.',
    '¡Alerta de peligro! ¡{user} tiene corona de Se Busca en la Isla Kawaii!',
  ],
  bounty_claimed: [
    '¡RECOMPENSA COBRADA! ¡{killer} acaba de sacar a {victim} y se lleva gloria doble!',
    '¡GOLPE LEGENDARIO! ¡{killer} derribó al más buscado, {victim}!',
  ],
  chest_open: [
    '¡{user} abrió un cofre Minish y ganó {reward}! ¡Qué suerte tan épica!',
    '¡Sorpresa en la isla! ¡El cofre de {user} soltó {reward}!',
  ],
  team_winner: [
    '¡VICTORIA DEL EQUIPO {team}! ¡Conquistan la ronda {round} en la Isla Kawaii!',
    '¡Nadie pudo con el equipo {team}! ¡Campeones absolutos de esta batalla!',
  ],
  goal_reached: [
    '¡META CUMPLIDA! ¡Gracias por los {target} likes! ¡Llueven estrellas y cristales bonus!',
    '¡El chat está encendido! ¡Meta de {target} corazones alcanzada, lluvia de premios!',
  ],
  modifier_chosen: [
    '¡El chat decidió! ¡La ronda {round} se juega en modo {modifier}!',
    '¡Prepárense! ¡Comienza la ronda especial de {modifier}!',
  ],
  welcome: [
    '¡Bienvenido {user} a la Isla Kawaii! Ya estás en la arena, escribe dash o gorro.',
    '¡Hola {user}! Tu chibi acaba de aterrizar en la isla, ¡a darlo todo!',
  ],
  happy_hour_start: [
    '¡HORA FELIZ ACTIVADA! El próximo regalo desde una rosa abre un Cofre Sorpresa.',
    '¡Aprovechen la Hora Feliz! Cualquier regalo ahora mismo invoca un Cofre Minish.',
  ],
  happy_hour_claimed: [
    '¡{user} aprovechó la Hora Feliz y acaba de ganar un Cofre Sorpresa Minish!',
    '¡Brutal {user}! Rompió el hielo en la Hora Feliz con un Cofre Sorpresa.',
  ],
};

function priorityForEvent(event: CommentaryEvent): CommentaryPriority {
  switch (event.kind) {
    case 'gift_t4':
    case 'gift_t3':
    case 'round_winner':
    case 'boss_spawn':
    case 'boss_defeated':
    case 'bounty_claimed':
    case 'team_winner':
    case 'happy_hour_claimed':
    case 'test_voice':
      return 3;
    case 'gift_t2':
    case 'final_three':
    case 'streak':
    case 'bounty_set':
    case 'chest_open':
    case 'goal_reached':
    case 'modifier_chosen':
    case 'happy_hour_start':
      return 2;
    default:
      return 1;
  }
}

function moodForEvent(event: CommentaryEvent): CommentaryMood {
  switch (event.kind) {
    case 'gift_t4':
      return 'apocalypse';
    case 'gift_t3':
    case 'final_three':
      return 'dramatic';
    case 'round_winner':
      return 'victory';
    case 'hype':
      return 'chill';
    default:
      return 'hype';
  }
}

function formatPrompt(event: CommentaryEvent): string {
  switch (event.kind) {
    case 'gift_t1':
      return `${event.user} mandó ${event.giftName} (${event.coins} moneda) y ganó escudo/tamaño/revivir.`;
    case 'gift_t1_burst':
      return `Ráfaga de ${event.count} regalos pequeños (${event.totalCoins} monedas) de: ${event.users.join(', ')}.`;
    case 'gift_t2':
      return `${event.user} mandó ${event.giftName} (${event.coins} monedas) y activó una sierra orbital con empuje doble.`;
    case 'gift_t3':
      return `${event.user} mandó ${event.giftName} (${event.coins} monedas): invocó 5 clones y lanzó un rayo al líder.`;
    case 'gift_t4':
      return `¡EVENTO APOCALIPSIS! ${event.user} mandó ${event.giftName} (${event.coins} monedas): meteoritos y modo gigante invencible.`;
    case 'round_winner':
      return `${event.user} ganó la ronda ${event.round} con ${event.kills} eliminaciones.`;
    case 'final_three':
      return `Quedan solo 3 sobrevivientes en la ronda ${event.round}: ${event.survivors.join(', ')}.`;
    case 'streak':
      return `${event.killer} lleva una racha de ${event.count} eliminaciones.`;
    case 'hype':
      return `Quedan ${event.aliveCount} luchadores y ${event.timeLeftSec} segundos; la isla se encoge.`;
    case 'boss_spawn':
      return `¡Ronda de jefe ${event.round}! Aparece el gigante Rey Slime Minish y todo el chat coopera.`;
    case 'boss_defeated':
      return `¡El chat venció al Rey Slime Minish en la ronda ${event.round} con ${event.count} sobrevivientes!`;
    case 'bounty_set':
      return `${event.user} tiene cartel de Se Busca tras ${event.kills} expulsiones.`;
    case 'bounty_claimed':
      return `${event.killer} derribó al más buscado ${event.victim} y cobró la recompensa.`;
    case 'chest_open':
      return `${event.user} abrió un cofre sorpresa Minish y recibió ${event.reward}.`;
    case 'team_winner':
      return `El equipo ${event.team} ganó la batalla de equipos de la ronda ${event.round}.`;
    case 'goal_reached':
      return `¡Se alcanzó la meta de ${event.target} likes! Llueven estrellas y cristales bonus.`;
    case 'modifier_chosen':
      return `El chat votó el modificador ${event.modifier} para la ronda ${event.round}.`;
    case 'welcome':
      return `Saluda brevemente a ${event.user} que acaba de entrar al directo e invítalo a escribir dash o gorro.`;
    case 'happy_hour_start':
      return 'Anuncia la Hora Feliz: el próximo regalo desde 1 rosa abre un Cofre Sorpresa Minish.';
    case 'happy_hour_claimed':
      return `¡${event.user} reclamó la Hora Feliz y activó un Cofre Sorpresa Minish!`;
    case 'test_voice':
      return event.text;
  }
}

function cleanGeneratedLine(text: string): string {
  return text
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/[*_`#"<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);
}

export class Commentator {
  private readonly aiClient: GoogleGenAI | null;
  private readonly getSettings: () => ArenaSettings;
  private readonly onEmit: (payload: CommentaryPayload) => void;

  private queue: QueuedCommentary[] = [];
  private processing = false;
  private lastEmitAt = 0;
  private consecutiveAiFailures = 0;
  private aiCooldownUntil = 0;
  private readonly lastTemplateIdx = new Map<string, number>();

  private burstUsers: Set<string> = new Set();
  private burstCoins = 0;
  private burstCount = 0;
  private burstTimer: NodeJS.Timeout | null = null;

  constructor(options: {
    getSettings: () => ArenaSettings;
    onEmit: (payload: CommentaryPayload) => void;
  }) {
    this.getSettings = options.getSettings;
    this.onEmit = options.onEmit;
    this.aiClient = config.aiProvider === 'gemini'
      ? new GoogleGenAI({ apiKey: config.geminiApiKey })
      : null;
  }

  public enqueue(event: CommentaryEvent): void {
    if (event.kind === 'gift_t1') {
      this.bufferTier1(event.user, event.giftName, event.coins);
      return;
    }

    const priority = priorityForEvent(event);
    const mood = moodForEvent(event);

    // High priority clears ambient/low-priority backlog so big moments react immediately
    if (priority === 3) {
      this.queue = this.queue.filter((item) => item.priority >= 3);
    }

    this.queue.push({ event, priority, mood, enqueuedAt: Date.now() });
    this.queue.sort((a, b) => b.priority - a.priority || a.enqueuedAt - b.enqueuedAt);

    if (this.queue.length > 5) {
      this.queue = this.queue.slice(0, 5);
    }

    void this.pump();
  }

  private bufferTier1(user: string, giftName: string, coins: number): void {
    const safeUser = sanitizeUsername(user);
    if (!this.burstTimer) {
      // Wait 2.5s to group burst gifts cleanly
      this.burstUsers.add(safeUser);
      this.burstCoins = coins;
      this.burstCount = 1;
      const firstGiftName = giftName;

      this.burstTimer = setTimeout(() => {
        const users = Array.from(this.burstUsers).slice(0, 3);
        const totalCoins = this.burstCoins;
        const count = this.burstCount;
        this.burstUsers.clear();
        this.burstCoins = 0;
        this.burstCount = 0;
        this.burstTimer = null;

        const evt: CommentaryEvent =
          count === 1
            ? { kind: 'gift_t1', user: users[0] ?? 'un retador misterioso', giftName: firstGiftName, coins: totalCoins }
            : { kind: 'gift_t1_burst', users, totalCoins, count };

        this.queue.push({
          event: evt,
          priority: 1,
          mood: 'hype',
          enqueuedAt: Date.now(),
        });
        if (this.queue.length > 5) {
          this.queue.sort((a, b) => b.priority - a.priority || a.enqueuedAt - b.enqueuedAt);
          this.queue = this.queue.slice(0, 5);
        }
        void this.pump();
      }, 2500);
      return;
    }

    this.burstUsers.add(safeUser);
    this.burstCoins += coins;
    this.burstCount += 1;
  }

  private async pump(): Promise<void> {
    if (this.processing) return;
    this.processing = true;

    try {
      while (this.queue.length > 0) {
        const next = this.queue.shift();
        if (!next) break;

        // Enforce cooldown for non-critical events
        const elapsed = Date.now() - this.lastEmitAt;
        if (next.priority < 3 && elapsed < 2500) {
          await new Promise((r) => setTimeout(r, 2500 - elapsed));
        }

        // Drop stale low-priority lines if queue got busy while waiting
        if (next.priority === 1 && Date.now() - next.enqueuedAt > 12000) {
          continue;
        }

        const settings = this.getSettings();
        const generated = await this.generateText(next.event, settings, next.priority);
        const audioBase64 = settings.ttsEnabled
          ? await synthesizeSpeech(generated.text, settings.ttsVoice)
          : null;

        this.lastEmitAt = Date.now();
        this.onEmit({
          id: randomUUID(),
          text: generated.text,
          mood: next.mood,
          priority: next.priority,
          source: generated.source,
          audioBase64,
          createdAt: Date.now(),
        });
      }
    } finally {
      this.processing = false;
    }
  }

  private recordAiSuccess(): void {
    this.consecutiveAiFailures = 0;
    this.aiCooldownUntil = 0;
  }

  private recordAiFailure(provider: string, err: unknown): void {
    this.consecutiveAiFailures += 1;
    if (this.consecutiveAiFailures >= 2) {
      this.aiCooldownUntil = Date.now() + 30_000;
      console.warn(`[commentator] ${provider} en pausa 30s por fallos consecutivos (usando plantillas).`);
      return;
    }
    console.warn(`[commentator] ${provider} falló, usando plantilla:`, err instanceof Error ? err.message : err);
  }

  private async generateText(
    event: CommentaryEvent,
    settings: ArenaSettings,
    priority: CommentaryPriority,
  ): Promise<{ text: string; source: CommentaryPayload['source'] }> {
    if (event.kind === 'test_voice') {
      return { text: cleanGeneratedLine(event.text) || '¡La arena está lista para la batalla!', source: 'system' };
    }

    const canCallAi =
      settings.aiEnabled &&
      priority >= config.aiMinPriority &&
      Date.now() >= this.aiCooldownUntil;

    if (!canCallAi) {
      return { text: this.pickTemplate(event), source: 'template' };
    }

    const timeoutMs = priority >= 3
      ? config.aiTimeoutMs
      : Math.max(2500, Math.round(config.aiTimeoutMs * 0.8));

    if (config.aiProvider === 'nvidia') {
      try {
        const prompt = formatPrompt(event);
        const res = await fetch(`${config.nvidiaBaseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${config.nvidiaApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: config.nvidiaModel,
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              { role: 'user', content: prompt },
            ],
            max_tokens: 50,
            stop: ['\n'],
            temperature: 0.7,
            top_p: 0.9,
            stream: false,
            chat_template_kwargs: { enable_thinking: false },
          }),
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (!res.ok) {
          const errBody = (await res.text().catch(() => '')).slice(0, 180);
          throw new Error(`HTTP ${res.status}${errBody ? `: ${errBody}` : ''}`);
        }
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string | null } }>;
        };
        const rawContent = data.choices?.[0]?.message?.content;
        const line = typeof rawContent === 'string' ? cleanGeneratedLine(rawContent) : '';
        if (line.length >= 6) {
          this.recordAiSuccess();
          return { text: line, source: 'nvidia' };
        }
        this.recordAiFailure('NVIDIA Nemotron', new Error('respuesta vacía o demasiado corta'));
      } catch (err) {
        this.recordAiFailure('NVIDIA Nemotron', err);
      }
    }

    if (this.aiClient && config.aiProvider === 'gemini') {
      let timer: NodeJS.Timeout | null = null;
      try {
        const prompt = formatPrompt(event);
        const req = this.aiClient.interactions.create({
          model: config.geminiModel,
          input: prompt,
          system_instruction: SYSTEM_PROMPT,
          store: false,
          generation_config: {
            max_output_tokens: 60,
          },
        });
        const timeout = new Promise<null>((resolve) => {
          timer = setTimeout(() => resolve(null), timeoutMs);
        });
        const res = await Promise.race([req, timeout]);
        const line = res && 'output_text' in res && res.output_text ? cleanGeneratedLine(res.output_text) : '';
        if (line.length >= 6) {
          this.recordAiSuccess();
          return { text: line, source: 'gemini' };
        }
        this.recordAiFailure('Gemini', new Error('timeout o respuesta vacía'));
      } catch (err) {
        this.recordAiFailure('Gemini', err);
      } finally {
        if (timer) clearTimeout(timer);
      }
    }

    return { text: this.pickTemplate(event), source: 'template' };
  }

  private pickTemplate(event: Exclude<CommentaryEvent, { kind: 'test_voice' }>): string {
    const pool = TEMPLATES[event.kind];
    const lastIdx = this.lastTemplateIdx.get(event.kind) ?? -1;
    let idx = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && idx === lastIdx) {
      idx = (idx + 1) % pool.length;
    }
    this.lastTemplateIdx.set(event.kind, idx);

    let tpl = pool[idx];
    switch (event.kind) {
      case 'gift_t1':
      case 'gift_t2':
      case 'gift_t3':
      case 'gift_t4':
        tpl = tpl
          .replace('{user}', sanitizeUsername(event.user))
          .replace('{giftName}', event.giftName);
        break;
      case 'gift_t1_burst': {
        const list = event.users.length > 1
          ? `${event.users.slice(0, -1).join(', ')} y ${event.users[event.users.length - 1]}`
          : event.users[0] ?? 'el chat';
        tpl = tpl.replace('{users}', list);
        break;
      }
      case 'round_winner':
        tpl = tpl
          .replace('{user}', sanitizeUsername(event.user))
          .replace('{round}', String(event.round))
          .replace('{kills}', String(event.kills));
        break;
      case 'final_three':
        tpl = tpl.replace('{survivors}', event.survivors.map(sanitizeUsername).join(', '));
        break;
      case 'streak':
        tpl = tpl
          .replace('{killer}', sanitizeUsername(event.killer))
          .replace('{count}', String(event.count));
        break;
      case 'hype':
        tpl = tpl
          .replace('{aliveCount}', String(event.aliveCount))
          .replace('{timeLeftSec}', String(event.timeLeftSec));
        break;
      case 'boss_spawn':
        tpl = tpl.replace('{round}', String(event.round));
        break;
      case 'boss_defeated':
        tpl = tpl
          .replace('{round}', String(event.round))
          .replace('{count}', String(event.count));
        break;
      case 'bounty_set':
        tpl = tpl
          .replace('{user}', sanitizeUsername(event.user))
          .replace('{kills}', String(event.kills));
        break;
      case 'bounty_claimed':
        tpl = tpl
          .replace('{killer}', sanitizeUsername(event.killer))
          .replace('{victim}', sanitizeUsername(event.victim));
        break;
      case 'chest_open':
        tpl = tpl
          .replace('{user}', sanitizeUsername(event.user))
          .replace('{reward}', event.reward);
        break;
      case 'team_winner':
        tpl = tpl
          .replace('{team}', event.team)
          .replace('{round}', String(event.round));
        break;
      case 'goal_reached':
        tpl = tpl.replace('{target}', String(event.target));
        break;
      case 'modifier_chosen':
        tpl = tpl
          .replace('{modifier}', event.modifier)
          .replace('{round}', String(event.round));
        break;
      case 'welcome':
      case 'happy_hour_claimed':
        tpl = tpl.replace('{user}', sanitizeUsername(event.user));
        break;
      case 'happy_hour_start':
        break;
    }
    return tpl;
  }

  public dispose(): void {
    if (this.burstTimer) {
      clearTimeout(this.burstTimer);
      this.burstTimer = null;
    }
  }
}
