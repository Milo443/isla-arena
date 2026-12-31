export type GiftTier = 1 | 2 | 3 | 4;

export type SkyTheme = 'day' | 'sunset' | 'sakura_storm' | 'starfall';

export type RoundMode = 'classic' | 'teams' | 'boss';

export type RoundModifier = 'none' | 'ice' | 'low_gravity' | 'bombs';

export interface ChatCommand {
  kind: 'dash' | 'jump' | 'focus' | 'color' | 'hat' | 'vote';
  arg?: string;
}

export interface PlayerProgress {
  userId: string;
  xp: number;
  level: number;
  wins: number;
  kills: number;
  coins: number;
  winStreak: number;
}

export interface CommunityGoalState {
  likes: number;
  target: number;
  completedCount: number;
}

export type CommentaryMood = 'hype' | 'dramatic' | 'victory' | 'apocalypse' | 'chill';

export type CommentaryPriority = 1 | 2 | 3;

export interface ViewerProfile {
  userId: string;
  username: string;
  nickname: string;
  avatarUrl: string;
}

export type ArenaActionType = 'join' | 'chat' | 'like' | 'follow' | 'gift';

export interface ArenaActionEvent {
  id: string;
  type: ArenaActionType;
  user: ViewerProfile;
  text?: string;
  likes?: number;
  giftName?: string;
  giftId?: number;
  coins?: number;
  repeatCount?: number;
  tier?: GiftTier;
  command?: ChatCommand;
  progress?: PlayerProgress;
  chest?: boolean;
  timestamp: number;
}

export interface CommentaryPayload {
  id: string;
  text: string;
  mood: CommentaryMood;
  priority: CommentaryPriority;
  source: 'nvidia' | 'gemini' | 'template' | 'system';
  audioBase64: string | null;
  createdAt: number;
}

export interface LeaderboardWinner {
  userId: string;
  username: string;
  nickname: string;
  avatarUrl: string;
  wins: number;
}

export interface LeaderboardGifter {
  userId: string;
  username: string;
  nickname: string;
  avatarUrl: string;
  coins: number;
}

export interface LeaderboardSnapshot {
  winners: LeaderboardWinner[];
  gifters: LeaderboardGifter[];
  totalRounds: number;
  totalCoins: number;
  totalGifts: number;
  updatedAt: number;
}

export type TikTokConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error';

export interface TikTokStatus {
  status: TikTokConnectionStatus;
  username: string;
  roomId: string | null;
  viewerCount: number;
  lastError: string | null;
  reconnectAttempt: number;
}

export interface ArenaSettings {
  botsEnabled: boolean;
  aiEnabled: boolean;
  ttsEnabled: boolean;
  musicEnabled: boolean;
  minBots: number;
  roundDurationSec: number;
  ttsVoice: string;
}

export interface ArenaStatusSnapshot {
  round: number;
  phase: 'active' | 'celebration' | 'countdown';
  aliveCount: number;
  totalFighters: number;
  timeLeftSec: number;
  arenaRadiusPct: number;
}

export interface ServerStatus {
  tiktok: TikTokStatus;
  settings: ArenaSettings;
  aiConfigured: boolean;
  aiProvider: 'nvidia' | 'gemini' | 'none';
  aiModel: string;
  overlayClients: number;
  adminClients: number;
  happyHour: boolean;
  arena: ArenaStatusSnapshot | null;
}

export interface EventLogEntry {
  id: string;
  kind: 'action' | 'commentary' | 'system' | 'round';
  label: string;
  detail: string;
  timestamp: number;
}

export type OverlayTelemetryEvent =
  | { type: 'round_start'; round: number; fighters: number; mode?: RoundMode; modifier?: RoundModifier }
  | { type: 'final_three'; round: number; survivors: string[] }
  | { type: 'elimination_streak'; round: number; killer: string; count: number }
  | { type: 'round_winner'; round: number; user: ViewerProfile; isBot: boolean; kills: number }
  | { type: 'arena_status'; snapshot: ArenaStatusSnapshot }
  | { type: 'kill_event'; killer: ViewerProfile; victimName: string; isBotKiller: boolean; wasBounty: boolean }
  | { type: 'bounty_set'; user: ViewerProfile; kills: number }
  | { type: 'boss_event'; phase: 'spawn' | 'defeated' | 'failed'; survivors?: ViewerProfile[] }
  | { type: 'chest_opened'; user: string; rewardLabel: string }
  | { type: 'team_winner'; team: 'sakura' | 'cielo'; round: number; survivors: ViewerProfile[] }
  | { type: 'modifier_chosen'; modifier: RoundModifier; round: number };

export type AdminCommand =
  | { type: 'sim_chat'; user?: Partial<ViewerProfile>; text?: string }
  | { type: 'sim_like'; user?: Partial<ViewerProfile>; count?: number }
  | { type: 'sim_follow'; user?: Partial<ViewerProfile> }
  | { type: 'sim_gift'; user?: Partial<ViewerProfile>; coins: number; giftName?: string; repeatCount?: number }
  | { type: 'connect_tiktok'; username: string }
  | { type: 'disconnect_tiktok' }
  | { type: 'reset_round' }
  | { type: 'update_settings'; settings: Partial<ArenaSettings> }
  | { type: 'test_voice'; text?: string }
  | { type: 'reset_leaderboard' }
  | { type: 'set_theme'; theme: SkyTheme }
  | { type: 'sim_chest'; user?: Partial<ViewerProfile> }
  | { type: 'sim_join'; user?: Partial<ViewerProfile> }
  | { type: 'toggle_happy_hour'; active?: boolean }
  | { type: 'force_mode'; mode: RoundMode; modifier?: RoundModifier };

export type ServerMessage =
  | {
      type: 'init';
      status: ServerStatus;
      leaderboard: LeaderboardSnapshot;
      goal: CommunityGoalState;
      happyHour: boolean;
      logs: EventLogEntry[];
    }
  | { type: 'status'; status: ServerStatus }
  | { type: 'leaderboard'; leaderboard: LeaderboardSnapshot }
  | { type: 'arena_action'; action: ArenaActionEvent }
  | { type: 'commentary'; commentary: CommentaryPayload }
  | { type: 'log'; entry: EventLogEntry }
  | { type: 'reset_round' }
  | { type: 'settings'; settings: ArenaSettings }
  | { type: 'set_theme'; theme: SkyTheme }
  | { type: 'goal'; goal: CommunityGoalState; triggered?: boolean }
  | { type: 'happy_hour'; active: boolean }
  | { type: 'force_mode'; mode: RoundMode; modifier?: RoundModifier }
  | { type: 'sim_chest'; user: ViewerProfile; progress?: PlayerProgress };
