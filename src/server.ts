import http from 'node:http';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { resolve } from 'node:path';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import {
  classifyGiftTier,
  config,
  createInitialSettings,
  defaultGiftNameForCoins,
} from './config.js';
import { Commentator } from './commentator.js';
import { parseChatCommand } from './commands.js';
import { LeaderboardStore } from './leaderboard.js';
import { sanitizeChatText, sanitizeUsername } from './moderation.js';
import { TikTokBridge } from './tiktok.js';
import type {
  AdminCommand,
  ArenaActionEvent,
  ArenaSettings,
  ArenaStatusSnapshot,
  CommunityGoalState,
  EventLogEntry,
  OverlayTelemetryEvent,
  ServerMessage,
  ServerStatus,
  ViewerProfile,
} from './types.js';

type ClientRole = 'overlay' | 'admin';

interface TrackedClient {
  ws: WebSocket;
  role: ClientRole;
  preview: boolean;
}

function isAuthoritativeOverlay(target: TrackedClient): boolean {
  let firstPrimary: TrackedClient | null = null;
  let firstPreview: TrackedClient | null = null;
  for (const c of clients) {
    if (c.role !== 'overlay' || c.ws.readyState !== WebSocket.OPEN) continue;
    if (!c.preview && !firstPrimary) firstPrimary = c;
    if (c.preview && !firstPreview) firstPreview = c;
  }
  return firstPrimary ? firstPrimary === target : firstPreview === target;
}

function safeEqual(a: string, b: string): boolean {
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb);
}

function isAdminAuthorized(req: http.IncomingMessage, tokenParam?: string | null): boolean {
  if (!config.adminPassword) return true;
  if (tokenParam && safeEqual(tokenParam, config.adminPassword)) return true;

  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Basic ')) {
    const decoded = Buffer.from(authHeader.slice(6).trim(), 'base64').toString('utf-8');
    const colonIdx = decoded.indexOf(':');
    const pass = colonIdx >= 0 ? decoded.slice(colonIdx + 1) : decoded;
    return safeEqual(pass, config.adminPassword);
  }
  return false;
}

const app = express();
app.use(express.json());

// Protect /admin HTTP routes when ADMIN_PASSWORD is set; /overlay and /api/health stay open for OBS
app.use('/admin', (req, res, next) => {
  if (isAdminAuthorized(req)) {
    next();
    return;
  }
  res.setHeader('WWW-Authenticate', 'Basic realm="La Arena Admin"');
  res.status(401).send('Autenticación requerida.');
});

const publicDir = resolve(process.cwd(), 'public');
app.use('/vendor/three', express.static(resolve(process.cwd(), 'node_modules', 'three', 'build')));
app.use(express.static(publicDir));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

const settings: ArenaSettings = createInitialSettings();
const leaderboard = new LeaderboardStore();
const clients = new Set<TrackedClient>();
const recentLogs: EventLogEntry[] = [];
let arenaSnapshot: ArenaStatusSnapshot | null = null;
let lastHypeAt = 0;
let happyHour = false;
let lastGiftAt = Date.now();
let lastWelcomeAt = 0;

function computeDynamicLikeTarget(viewers: number): number {
  if (viewers >= 50) return 600;
  if (viewers >= 10) return 200;
  return 50;
}

const communityGoal: CommunityGoalState = {
  likes: 0,
  target: config.likeGoalTarget,
  completedCount: 0,
};

function sendTo(ws: WebSocket, msg: ServerMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcast(msg: ServerMessage, roleFilter?: ClientRole): void {
  const payload = JSON.stringify(msg);
  for (const client of clients) {
    if (roleFilter && client.role !== roleFilter) continue;
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(payload);
    }
  }
}

function pushLog(kind: EventLogEntry['kind'], label: string, detail: string): void {
  const entry: EventLogEntry = {
    id: randomUUID(),
    kind,
    label,
    detail,
    timestamp: Date.now(),
  };
  recentLogs.push(entry);
  if (recentLogs.length > 60) {
    recentLogs.shift();
  }
  broadcast({ type: 'log', entry }, 'admin');
}

function buildStatus(): ServerStatus {
  let overlayClients = 0;
  let adminClients = 0;
  for (const c of clients) {
    if (c.role === 'overlay' && !c.preview) overlayClients += 1;
    else if (c.role === 'admin') adminClients += 1;
  }

  return {
    tiktok: tiktok.getState(),
    settings: { ...settings },
    aiConfigured: config.aiConfigured,
    aiProvider: config.aiProvider,
    aiModel: config.aiModel,
    overlayClients,
    adminClients,
    happyHour,
    arena: arenaSnapshot,
  };
}

function broadcastStatus(): void {
  broadcast({ type: 'status', status: buildStatus() });
}

const commentator = new Commentator({
  getSettings: () => settings,
  onEmit: (commentary) => {
    broadcast({ type: 'commentary', commentary });
    pushLog(
      'commentary',
      commentary.source === 'nvidia' || commentary.source === 'gemini'
        ? 'IA'
        : commentary.source === 'system'
          ? 'VOZ'
          : 'NARRADOR',
      commentary.text,
    );
  },
});

function emitArenaAction(action: ArenaActionEvent): void {
  if (action.type === 'gift') {
    lastGiftAt = Date.now();
    const coins = action.coins ?? 1;
    const tier = action.tier ?? classifyGiftTier(coins);
    action.tier = tier;
    const snap = leaderboard.recordGift(action.user, coins);
    action.progress = leaderboard.addXp(action.user, coins * 5, { coins });
    broadcast({ type: 'leaderboard', leaderboard: snap });

    if (happyHour) {
      happyHour = false;
      action.chest = true;
      broadcast({ type: 'happy_hour', active: false });
      broadcastStatus();
      pushLog('round', 'HORA FELIZ', `¡${action.user.nickname} reclamó el Cofre Sorpresa!`);
      commentator.enqueue({ kind: 'happy_hour_claimed', user: action.user.nickname });
    }

    pushLog(
      'action',
      `REGALO T${tier}`,
      `${action.user.nickname} envió ${action.giftName ?? 'Regalo'} (${coins} monedas)`,
    );

    if (tier === 4) {
      commentator.enqueue({ kind: 'gift_t4', user: action.user.nickname, giftName: action.giftName ?? 'Galaxia', coins });
    } else if (tier === 3) {
      commentator.enqueue({ kind: 'gift_t3', user: action.user.nickname, giftName: action.giftName ?? 'Dona', coins });
    } else if (tier === 2) {
      commentator.enqueue({ kind: 'gift_t2', user: action.user.nickname, giftName: action.giftName ?? 'Helado', coins });
    } else {
      commentator.enqueue({ kind: 'gift_t1', user: action.user.nickname, giftName: action.giftName ?? 'Rosa', coins });
    }
  } else if (action.type === 'join') {
    action.progress = leaderboard.addXp(action.user, 5);
    pushLog('action', 'ENTRADA', `${action.user.nickname} aterrizó en la isla`);
    if (tiktok.getState().viewerCount < 15 && Date.now() - lastWelcomeAt > 8000) {
      lastWelcomeAt = Date.now();
      commentator.enqueue({ kind: 'welcome', user: action.user.nickname });
    }
  } else if (action.type === 'chat') {
    action.command = parseChatCommand(action.text) ?? undefined;
    action.progress = leaderboard.addXp(action.user, 10);
    pushLog(
      'action',
      action.command ? `CMD ${action.command.kind.toUpperCase()}` : 'CHAT',
      `${action.user.nickname}: ${action.text ?? ''}`,
    );
  } else if (action.type === 'like') {
    const likesAdded = Math.max(1, action.likes ?? 10);
    action.progress = leaderboard.addXp(action.user, 15);
    communityGoal.likes += likesAdded;
    let triggered = false;
    if (communityGoal.likes >= communityGoal.target) {
      communityGoal.likes -= communityGoal.target;
      communityGoal.completedCount += 1;
      triggered = true;
      pushLog('round', 'META ❤️', `¡${communityGoal.target} likes alcanzados! Lluvia de bonus.`);
      commentator.enqueue({ kind: 'goal_reached', target: communityGoal.target });
    }
    broadcast({ type: 'goal', goal: { ...communityGoal }, triggered });
    pushLog('action', 'LIKES', `${action.user.nickname} (+${likesAdded} likes)`);
  } else if (action.type === 'follow') {
    action.progress = leaderboard.addXp(action.user, 25);
    pushLog('action', 'FOLLOW', `${action.user.nickname} ahora sigue el directo`);
  }

  broadcast({ type: 'arena_action', action });
}

const tiktok = new TikTokBridge({
  onAction: emitArenaAction,
  onStatusChange: (status) => {
    broadcastStatus();
    if (status.status === 'connected') {
      pushLog('system', 'TIKTOK', `Conectado a @${status.username}`);
    } else if (status.status === 'error' && status.lastError) {
      pushLog('system', 'ERROR', status.lastError);
    } else if (status.status === 'reconnecting') {
      pushLog('system', 'TIKTOK', `Reconectando intento #${status.reconnectAttempt}...`);
    }
  },
  onViewerCount: (count) => {
    const nextTarget = computeDynamicLikeTarget(count);
    if (communityGoal.target !== nextTarget) {
      communityGoal.target = nextTarget;
      broadcast({ type: 'goal', goal: { ...communityGoal } });
    }
    broadcastStatus();
  },
});

function buildSimUser(partial?: Partial<ViewerProfile>): ViewerProfile {
  const safeNick = sanitizeUsername(partial?.nickname || partial?.username || 'Invitado');
  const id = (partial?.userId || `sim_${safeNick.toLowerCase().replace(/[^a-z0-9]/g, '_')}`).slice(0, 48);
  return {
    userId: id,
    username: sanitizeUsername(partial?.username || safeNick),
    nickname: safeNick,
    avatarUrl: partial?.avatarUrl || '',
  };
}

function handleAdminCommand(cmd: AdminCommand): void {
  switch (cmd.type) {
    case 'sim_chat': {
      const user = buildSimUser(cmd.user);
      const text = sanitizeChatText(cmd.text || '¡Vamos a ganar!');
      emitArenaAction({
        id: randomUUID(),
        type: 'chat',
        user,
        text,
        timestamp: Date.now(),
      });
      break;
    }
    case 'sim_like': {
      const user = buildSimUser(cmd.user);
      emitArenaAction({
        id: randomUUID(),
        type: 'like',
        user,
        likes: cmd.count ?? 10,
        timestamp: Date.now(),
      });
      break;
    }
    case 'sim_follow': {
      const user = buildSimUser(cmd.user);
      emitArenaAction({
        id: randomUUID(),
        type: 'follow',
        user,
        timestamp: Date.now(),
      });
      break;
    }
    case 'sim_gift': {
      const user = buildSimUser(cmd.user);
      const repeatCount = Math.max(1, Math.round(cmd.repeatCount ?? 1));
      const coins = Math.max(1, Math.round(cmd.coins));
      const totalCoins = coins * repeatCount;
      emitArenaAction({
        id: randomUUID(),
        type: 'gift',
        user,
        giftName: cmd.giftName || defaultGiftNameForCoins(totalCoins),
        coins: totalCoins,
        repeatCount,
        tier: classifyGiftTier(totalCoins),
        timestamp: Date.now(),
      });
      break;
    }
    case 'connect_tiktok': {
      const clean = (cmd.username || '').trim().replace(/^@+/, '');
      if (clean) {
        void tiktok.connect(clean);
      }
      break;
    }
    case 'disconnect_tiktok': {
      void tiktok.disconnect();
      pushLog('system', 'TIKTOK', 'Desconectado manualmente.');
      break;
    }
    case 'reset_round': {
      broadcast({ type: 'reset_round' });
      pushLog('round', 'RONDA', 'Reinicio manual solicitado.');
      break;
    }
    case 'update_settings': {
      if (cmd.settings) {
        if (typeof cmd.settings.botsEnabled === 'boolean') settings.botsEnabled = cmd.settings.botsEnabled;
        if (typeof cmd.settings.aiEnabled === 'boolean') {
          settings.aiEnabled = cmd.settings.aiEnabled && config.aiConfigured;
        }
        if (typeof cmd.settings.ttsEnabled === 'boolean') settings.ttsEnabled = cmd.settings.ttsEnabled;
        if (typeof cmd.settings.musicEnabled === 'boolean') settings.musicEnabled = cmd.settings.musicEnabled;
        if (typeof cmd.settings.minBots === 'number') {
          settings.minBots = Math.max(2, Math.min(24, Math.round(cmd.settings.minBots)));
        }
        if (typeof cmd.settings.roundDurationSec === 'number') {
          settings.roundDurationSec = Math.max(25, Math.min(300, Math.round(cmd.settings.roundDurationSec)));
        }
        if (typeof cmd.settings.ttsVoice === 'string' && cmd.settings.ttsVoice.trim()) {
          settings.ttsVoice = cmd.settings.ttsVoice.trim();
        }
        broadcast({ type: 'settings', settings: { ...settings } });
        broadcastStatus();
      }
      break;
    }
    case 'test_voice': {
      commentator.enqueue({
        kind: 'test_voice',
        text: cmd.text || '¡Hola chat! El comentarista de La Arena está listo para narrar la batalla.',
      });
      break;
    }
    case 'reset_leaderboard': {
      const snap = leaderboard.reset();
      broadcast({ type: 'leaderboard', leaderboard: snap });
      pushLog('system', 'RANKING', 'Salón de la Fama reiniciado.');
      break;
    }
    case 'set_theme': {
      const allowed = new Set(['day', 'sunset', 'sakura_storm', 'starfall']);
      if (allowed.has(cmd.theme)) {
        broadcast({ type: 'set_theme', theme: cmd.theme });
        pushLog('system', 'CLIMA', `Tema cambiado a ${cmd.theme}`);
      }
      break;
    }
    case 'sim_chest': {
      const user = buildSimUser(cmd.user);
      const progress = leaderboard.addXp(user, 20);
      broadcast({ type: 'sim_chest', user, progress });
      pushLog('action', 'COFRE 🎁', `Cofre sorpresa para ${user.nickname}`);
      break;
    }
    case 'sim_join': {
      const user = buildSimUser(cmd.user);
      emitArenaAction({
        id: randomUUID(),
        type: 'join',
        user,
        timestamp: Date.now(),
      });
      break;
    }
    case 'toggle_happy_hour': {
      happyHour = typeof cmd.active === 'boolean' ? cmd.active : !happyHour;
      broadcast({ type: 'happy_hour', active: happyHour });
      broadcastStatus();
      pushLog('round', 'HORA FELIZ', happyHour ? 'Activada manualmente' : 'Desactivada');
      if (happyHour) {
        commentator.enqueue({ kind: 'happy_hour_start' });
      }
      break;
    }
    case 'force_mode': {
      const validModes = new Set(['classic', 'teams', 'boss']);
      if (validModes.has(cmd.mode)) {
        broadcast({ type: 'force_mode', mode: cmd.mode, modifier: cmd.modifier });
        pushLog('round', 'MODO', `Forzado modo ${cmd.mode}${cmd.modifier ? ` (${cmd.modifier})` : ''}`);
      }
      break;
    }
  }
}

function handleOverlayTelemetry(evt: OverlayTelemetryEvent): void {
  switch (evt.type) {
    case 'round_start':
      pushLog('round', `RONDA #${evt.round}`, `Inició con ${evt.fighters} guerreros.`);
      break;
    case 'final_three':
      commentator.enqueue({
        kind: 'final_three',
        round: evt.round,
        survivors: evt.survivors,
      });
      pushLog('round', 'FINAL 3', evt.survivors.join(', '));
      break;
    case 'elimination_streak':
      commentator.enqueue({
        kind: 'streak',
        killer: evt.killer,
        count: evt.count,
      });
      pushLog('round', 'RACHA', `${evt.killer} lleva ${evt.count} eliminaciones`);
      break;
    case 'round_winner': {
      const safeName = sanitizeUsername(evt.user.nickname);
      const safeUser: ViewerProfile = {
        ...evt.user,
        nickname: safeName,
        username: sanitizeUsername(evt.user.username),
      };
      const snap = leaderboard.recordWin(safeUser, evt.isBot);
      if (!evt.isBot) leaderboard.addXp(safeUser, 120, { win: true });
      broadcast({ type: 'leaderboard', leaderboard: snap });
      pushLog('round', `GANADOR #${evt.round}`, `${safeName} (${evt.kills} KOs)`);
      commentator.enqueue({
        kind: 'round_winner',
        user: safeName,
        round: evt.round,
        kills: evt.kills,
        isBot: evt.isBot,
      });
      break;
    }
    case 'kill_event': {
      if (!evt.isBotKiller) {
        leaderboard.addXp(evt.killer, evt.wasBounty ? 90 : 35, { kill: true });
      }
      if (evt.wasBounty) {
        const killerName = sanitizeUsername(evt.killer.nickname);
        const victimName = sanitizeUsername(evt.victimName);
        pushLog('round', 'RECOMPENSA', `${killerName} derribó a ${victimName}`);
        commentator.enqueue({ kind: 'bounty_claimed', killer: killerName, victim: victimName });
      }
      break;
    }
    case 'bounty_set': {
      const name = sanitizeUsername(evt.user.nickname);
      pushLog('round', 'SE BUSCA', `${name} (${evt.kills} KOs)`);
      commentator.enqueue({ kind: 'bounty_set', user: name, kills: evt.kills });
      break;
    }
    case 'boss_event': {
      if (evt.phase === 'spawn') {
        pushLog('round', 'BOSS RAID', '¡Ha aparecido el Rey Slime Minish!');
        commentator.enqueue({ kind: 'boss_spawn', round: arenaSnapshot?.round ?? 1 });
      } else if (evt.phase === 'defeated') {
        const survivors = evt.survivors ?? [];
        for (const s of survivors) {
          if (!s.userId.startsWith('bot_')) {
            leaderboard.addXp(s, 100, { win: true });
          }
        }
        pushLog('round', 'BOSS KO', `¡Rey Slime derrotado! (${survivors.length} héroes)`);
        commentator.enqueue({
          kind: 'boss_defeated',
          round: arenaSnapshot?.round ?? 1,
          count: survivors.length,
        });
      }
      break;
    }
    case 'chest_opened': {
      const name = sanitizeUsername(evt.user);
      pushLog('action', 'COFRE', `${name} → ${evt.rewardLabel}`);
      commentator.enqueue({ kind: 'chest_open', user: name, reward: evt.rewardLabel });
      break;
    }
    case 'team_winner': {
      for (const s of evt.survivors) {
        if (!s.userId.startsWith('bot_')) {
          leaderboard.addXp(s, 80, { win: true });
        }
      }
      const label = evt.team === 'sakura' ? 'Sakura' : 'Cielo';
      pushLog('round', 'EQUIPOS', `¡Equipo ${label} ganó ronda #${evt.round}!`);
      commentator.enqueue({ kind: 'team_winner', team: label, round: evt.round });
      break;
    }
    case 'modifier_chosen': {
      const modLabels: Record<string, string> = {
        ice: 'Isla de Hielo',
        low_gravity: 'Gravedad Baja',
        bombs: 'Lluvia de Bombas',
      };
      const label = modLabels[evt.modifier] || 'Clásico';
      pushLog('round', 'MODIFICADOR', `Ronda #${evt.round}: ${label}`);
      if (evt.modifier !== 'none') {
        commentator.enqueue({ kind: 'modifier_chosen', modifier: label, round: evt.round });
      }
      break;
    }
    case 'arena_status': {
      arenaSnapshot = evt.snapshot;
      broadcastStatus();
      // Gentle ambient hype line if quiet for 26s during active round
      if (
        evt.snapshot.phase === 'active' &&
        evt.snapshot.timeLeftSec > 12 &&
        Date.now() - lastHypeAt > 26000 &&
        evt.snapshot.aliveCount > 3
      ) {
        lastHypeAt = Date.now();
        commentator.enqueue({
          kind: 'hype',
          aliveCount: evt.snapshot.aliveCount,
          timeLeftSec: evt.snapshot.timeLeftSec,
        });
      }
      break;
    }
  }
}

// REST Endpoints
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    uptime: process.uptime(),
    status: buildStatus(),
  });
});

app.get('/api/stats', (_req, res) => {
  res.json({
    leaderboard: leaderboard.getSnapshot(),
    status: buildStatus(),
  });
});

// Explicit static routes for clean URLs
app.get('/overlay', (_req, res) => {
  res.sendFile(resolve(publicDir, 'overlay', 'index.html'));
});

app.get('/admin', (_req, res) => {
  res.sendFile(resolve(publicDir, 'admin', 'index.html'));
});

// WebSocket lifecycle
wss.on('connection', (ws, req) => {
  const reqUrl = new URL(req.url || '/ws', `http://${req.headers.host || 'localhost'}`);
  const role: ClientRole = reqUrl.searchParams.get('role') === 'admin' ? 'admin' : 'overlay';
  if (role === 'admin' && !isAdminAuthorized(req, reqUrl.searchParams.get('token'))) {
    ws.close(1008, 'Unauthorized');
    return;
  }
  const preview = role === 'overlay' && reqUrl.searchParams.get('preview') === '1';
  const tracked: TrackedClient = { ws, role, preview };
  clients.add(tracked);

  sendTo(ws, {
    type: 'init',
    status: buildStatus(),
    leaderboard: leaderboard.getSnapshot(),
    goal: { ...communityGoal },
    happyHour,
    logs: [...recentLogs].reverse(),
  });
  broadcastStatus();

  ws.on('message', (raw) => {
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(raw.toString('utf-8')) as Record<string, unknown>;
    } catch {
      return;
    }
    if (!parsed || typeof parsed.type !== 'string') return;

    if (role === 'admin') {
      handleAdminCommand(parsed as unknown as AdminCommand);
    } else if (isAuthoritativeOverlay(tracked)) {
      handleOverlayTelemetry(parsed as unknown as OverlayTelemetryEvent);
    }
  });

  ws.on('close', () => {
    clients.delete(tracked);
    broadcastStatus();
  });

  ws.on('error', () => {
    clients.delete(tracked);
  });
});

const happyHourInterval = setInterval(() => {
  if (!happyHour && Date.now() - lastGiftAt >= config.happyHourIdleSec * 1000) {
    happyHour = true;
    broadcast({ type: 'happy_hour', active: true });
    broadcastStatus();
    pushLog('round', 'HORA FELIZ', 'Activada automáticamente por inactividad de regalos.');
    commentator.enqueue({ kind: 'happy_hour_start' });
  }
}, 30000);

function shutdown(): void {
  clearInterval(happyHourInterval);
  leaderboard.flush();
  commentator.dispose();
  tiktok.dispose();
  wss.close();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

server.listen(config.port, config.host, () => {
  const displayHost = config.host === '0.0.0.0' ? 'localhost' : config.host;
  console.log(`\n🔥 La Arena del Chat lista en http://${displayHost}:${config.port} (bind: ${config.host})`);
  console.log(`   • Panel & Simulador : http://${displayHost}:${config.port}/admin${config.adminPassword ? ' (protegido con Basic Auth)' : ''}`);
  console.log(`   • Overlay OBS 9:16  : http://${displayHost}:${config.port}/overlay`);
  const aiSummary = config.aiProvider === 'nvidia'
    ? `Activo (NVIDIA: ${config.aiModel})`
    : config.aiProvider === 'gemini'
      ? `Activo (Gemini: ${config.aiModel})`
      : 'Sin API key (usando plantillas ES)';
  console.log(`   • Narrador IA       : ${aiSummary}`);
  console.log(`   • Edge TTS          : ${settings.ttsEnabled ? `Activo (${settings.ttsVoice})` : 'Desactivado'}`);
  console.log(`   • EulerStream Key   : ${config.tiktokSignApiKey ? 'Configurada' : 'Pública (sin API key)'}\n`);

  if (config.tiktokUsername) {
    console.log(`[tiktok] Auto-conectando a @${config.tiktokUsername}...`);
    void tiktok.connect(config.tiktokUsername);
  }
});
