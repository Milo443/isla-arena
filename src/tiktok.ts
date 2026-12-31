import { randomUUID } from 'node:crypto';
import {
  ControlEvent,
  TikTokLiveConnection,
  WebcastEvent,
  type TikTokLiveConnectionState,
  type User,
  type WebcastChatMessage,
  type WebcastGiftMessage,
  type WebcastLikeMessage,
  type WebcastMemberMessage,
  type WebcastRoomUserSeqMessage,
  type WebcastSocialMessage,
} from 'tiktok-live-connector';
import { classifyGiftTier, config, defaultGiftNameForCoins } from './config.js';
import { sanitizeChatText, sanitizeUsername } from './moderation.js';
import type { ArenaActionEvent, TikTokStatus, ViewerProfile } from './types.js';

interface ConnectionEmitter {
  on(event: string, listener: (...args: any[]) => void): unknown;
}

const RECONNECT_DELAYS_MS = [5000, 10000, 20000, 30000];

interface TikTokBridgeCallbacks {
  onAction: (action: ArenaActionEvent) => void;
  onStatusChange: (status: TikTokStatus) => void;
  onViewerCount: (count: number) => void;
}

function mapUser(u: User | undefined): ViewerProfile {
  const rawNick = u?.nickname || u?.displayId || 'Invitado';
  const rawHandle = u?.displayId || rawNick;
  const avatarUrl =
    u?.avatarThumb?.urlList?.[0] ||
    u?.avatarMedium?.urlList?.[0] ||
    u?.avatarLarge?.urlList?.[0] ||
    '';

  return {
    userId: u?.id || `tt_${rawHandle.toLowerCase()}`,
    username: sanitizeUsername(rawHandle),
    nickname: sanitizeUsername(rawNick),
    avatarUrl,
  };
}

export class TikTokBridge {
  private readonly callbacks: TikTokBridgeCallbacks;
  private connection: TikTokLiveConnection | null = null;
  private manualDisconnect = false;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private likeBuckets = new Map<string, { count: number; updatedAt: number }>();
  private joinCooldowns = new Map<string, number>();
  private readonly pruneInterval: NodeJS.Timeout;

  private state: TikTokStatus = {
    status: 'disconnected',
    username: '',
    roomId: null,
    viewerCount: 0,
    lastError: null,
    reconnectAttempt: 0,
  };

  constructor(callbacks: TikTokBridgeCallbacks) {
    this.callbacks = callbacks;
    this.pruneInterval = setInterval(() => this.pruneMaps(), 15 * 60 * 1000);
    this.pruneInterval.unref();
  }

  public pruneMaps(now: number = Date.now()): void {
    const maxEntries = 5000;
    const joinTtl = 120_000;
    const likeTtl = 30 * 60 * 1000;

    for (const [id, ts] of this.joinCooldowns) {
      if (now - ts > joinTtl) this.joinCooldowns.delete(id);
    }
    if (this.joinCooldowns.size > maxEntries) {
      const sorted = [...this.joinCooldowns.entries()].sort((a, b) => a[1] - b[1]);
      for (let i = 0; i < sorted.length - maxEntries; i++) {
        this.joinCooldowns.delete(sorted[i][0]);
      }
    }

    for (const [id, bucket] of this.likeBuckets) {
      if (now - bucket.updatedAt > likeTtl) this.likeBuckets.delete(id);
    }
    if (this.likeBuckets.size > maxEntries) {
      const sorted = [...this.likeBuckets.entries()].sort((a, b) => a[1].updatedAt - b[1].updatedAt);
      for (let i = 0; i < sorted.length - maxEntries; i++) {
        this.likeBuckets.delete(sorted[i][0]);
      }
    }
  }

  public dispose(): void {
    clearInterval(this.pruneInterval);
    this.clearReconnect();
    void this.disconnect();
  }

  public getState(): TikTokStatus {
    return { ...this.state };
  }

  private setState(patch: Partial<TikTokStatus>): void {
    this.state = { ...this.state, ...patch };
    this.callbacks.onStatusChange(this.getState());
  }

  private clearReconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  public async connect(rawUsername: string): Promise<void> {
    const username = rawUsername.trim().replace(/^@+/, '');
    if (!username) return;

    this.manualDisconnect = false;
    this.clearReconnect();
    await this.teardownConnection();

    this.setState({
      status: this.state.reconnectAttempt > 0 ? 'reconnecting' : 'connecting',
      username,
      lastError: null,
      roomId: null,
    });

    const conn = new TikTokLiveConnection(username, {
      processInitialData: false,
      fetchRoomInfoOnConnect: true,
      enableExtendedGiftInfo: true,
      ...(config.tiktokSignApiKey ? { apiKey: config.tiktokSignApiKey } : {}),
    });
    this.connection = conn;
    const emitter = conn as unknown as ConnectionEmitter;

    emitter.on(ControlEvent.CONNECTED, (connState: TikTokLiveConnectionState) => {
      if (this.connection !== conn) return;
      this.clearReconnect();
      this.setState({
        status: 'connected',
        roomId: connState.roomId || null,
        lastError: null,
        reconnectAttempt: 0,
      });
    });

    emitter.on(ControlEvent.DISCONNECTED, () => {
      if (this.connection !== conn) return;
      if (this.manualDisconnect) {
        this.setState({ status: 'disconnected', roomId: null, viewerCount: 0 });
        return;
      }
      this.scheduleReconnect('Conexión cerrada por TikTok.');
    });

    emitter.on(ControlEvent.ERROR, (err: unknown) => {
      if (this.connection !== conn) return;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn('[tiktok] Error:', msg);
    });

    emitter.on(WebcastEvent.STREAM_END, () => {
      if (this.connection !== conn) return;
      this.manualDisconnect = true;
      this.clearReconnect();
      this.setState({
        status: 'disconnected',
        roomId: null,
        viewerCount: 0,
        lastError: 'El directo terminó.',
      });
    });

    emitter.on(WebcastEvent.ROOM_USER, (msg: WebcastRoomUserSeqMessage) => {
      const total = Number(msg.total || 0);
      if (Number.isFinite(total)) {
        this.state.viewerCount = total;
        this.callbacks.onViewerCount(total);
      }
    });

    emitter.on(WebcastEvent.CHAT, (msg: WebcastChatMessage) => {
      const user = mapUser(msg.user);
      const text = sanitizeChatText(msg.content);
      this.callbacks.onAction({
        id: randomUUID(),
        type: 'chat',
        user,
        text,
        timestamp: Date.now(),
      });
    });

    emitter.on(WebcastEvent.MEMBER, (msg: WebcastMemberMessage) => {
      const user = mapUser(msg.user);
      const now = Date.now();
      const last = this.joinCooldowns.get(user.userId) ?? 0;
      if (now - last < 45000) return;
      this.joinCooldowns.set(user.userId, now);
      this.callbacks.onAction({
        id: randomUUID(),
        type: 'join',
        user,
        timestamp: now,
      });
    });

    emitter.on(WebcastEvent.LIKE, (msg: WebcastLikeMessage) => {
      const user = mapUser(msg.user);
      const now = Date.now();
      const incoming = Math.max(1, Number(msg.count || 1));
      const prev = this.likeBuckets.get(user.userId);
      const totalForUser = (prev?.count ?? 0) + incoming;
      if (totalForUser >= 10) {
        const triggerCount = Math.floor(totalForUser / 10) * 10;
        const remainder = totalForUser - triggerCount;
        if (remainder > 0) {
          this.likeBuckets.set(user.userId, { count: remainder, updatedAt: now });
        } else {
          this.likeBuckets.delete(user.userId);
        }
        this.callbacks.onAction({
          id: randomUUID(),
          type: 'like',
          user,
          likes: triggerCount,
          timestamp: now,
        });
      } else {
        this.likeBuckets.set(user.userId, { count: totalForUser, updatedAt: now });
      }
    });

    emitter.on(WebcastEvent.FOLLOW, (msg: WebcastSocialMessage) => {
      const user = mapUser(msg.user);
      this.callbacks.onAction({
        id: randomUUID(),
        type: 'follow',
        user,
        timestamp: Date.now(),
      });
    });

    emitter.on(WebcastEvent.GIFT, (msg: WebcastGiftMessage) => {
      const giftType = msg.gift?.type ?? 0;
      const isStreakable = giftType === 1 || Boolean(msg.gift?.combo);
      // Avoid double counting mid-streak events; emit once the combo ends
      if (isStreakable && msg.repeatEnd === 0) {
        return;
      }

      const user = mapUser(msg.user);
      const repeatCount = Math.max(1, Number(msg.repeatCount || 1));
      const unitCoins = Math.max(1, Number(msg.gift?.diamondCount || 1));
      const totalCoins = unitCoins * repeatCount;
      const giftName = msg.gift?.name || defaultGiftNameForCoins(totalCoins);
      const giftIdNum = Number(msg.giftId || 0);

      this.callbacks.onAction({
        id: randomUUID(),
        type: 'gift',
        user,
        giftName,
        giftId: Number.isFinite(giftIdNum) ? giftIdNum : undefined,
        coins: totalCoins,
        repeatCount,
        tier: classifyGiftTier(totalCoins),
        timestamp: Date.now(),
      });
    });

    try {
      await conn.connect();
    } catch (err) {
      if (this.connection !== conn) return;
      const message = err instanceof Error ? err.message : String(err);
      this.setState({
        status: 'error',
        lastError: `No se pudo conectar a @${username}: ${message}`,
      });
      if (!this.manualDisconnect) {
        this.scheduleReconnect(message);
      }
    }
  }

  private scheduleReconnect(reason: string): void {
    this.clearReconnect();
    const attempt = this.state.reconnectAttempt + 1;
    const delay = RECONNECT_DELAYS_MS[Math.min(RECONNECT_DELAYS_MS.length - 1, attempt - 1)];
    this.setState({
      status: 'reconnecting',
      reconnectAttempt: attempt,
      lastError: reason,
    });
    const username = this.state.username;
    this.reconnectTimer = setTimeout(() => {
      if (!this.manualDisconnect && username) {
        void this.connect(username);
      }
    }, delay);
  }

  private async teardownConnection(): Promise<void> {
    const old = this.connection;
    this.connection = null;
    if (old) {
      try {
        await old.disconnect();
      } catch {
        // Ignore teardown errors
      }
    }
  }

  public async disconnect(): Promise<void> {
    this.manualDisconnect = true;
    this.clearReconnect();
    await this.teardownConnection();
    this.likeBuckets.clear();
    this.joinCooldowns.clear();
    this.setState({
      status: 'disconnected',
      roomId: null,
      viewerCount: 0,
      lastError: null,
      reconnectAttempt: 0,
    });
  }
}
