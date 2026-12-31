import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import type {
  LeaderboardSnapshot,
  LeaderboardWinner,
  LeaderboardGifter,
  PlayerProgress,
  ViewerProfile,
} from './types.js';

interface PersistedStats {
  winners: Record<string, LeaderboardWinner>;
  gifters: Record<string, LeaderboardGifter>;
  profiles: Record<string, PlayerProgress>;
  totalRounds: number;
  totalCoins: number;
  totalGifts: number;
  updatedAt: number;
}

export function levelFromXp(xp: number): number {
  return 1 + Math.floor(Math.sqrt(Math.max(0, xp) / 40));
}

const DEFAULT_PATH = resolve(process.cwd(), 'data', 'stats.json');

export class LeaderboardStore {
  private readonly filePath: string;
  private data: PersistedStats;
  private saveTimer: NodeJS.Timeout | null = null;
  private lastBackupDate = '';

  constructor(filePath: string = DEFAULT_PATH) {
    this.filePath = filePath;
    this.data = this.load();
  }

  private emptyData(): PersistedStats {
    return {
      winners: {},
      gifters: {},
      profiles: {},
      totalRounds: 0,
      totalCoins: 0,
      totalGifts: 0,
      updatedAt: Date.now(),
    };
  }

  private parseFile(path: string): PersistedStats | null {
    try {
      if (!existsSync(path)) return null;
      const raw = readFileSync(path, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PersistedStats>;
      if (!parsed || typeof parsed !== 'object') return null;
      return {
        winners: parsed.winners && typeof parsed.winners === 'object' ? parsed.winners : {},
        gifters: parsed.gifters && typeof parsed.gifters === 'object' ? parsed.gifters : {},
        profiles: parsed.profiles && typeof parsed.profiles === 'object' ? parsed.profiles : {},
        totalRounds: typeof parsed.totalRounds === 'number' ? parsed.totalRounds : 0,
        totalCoins: typeof parsed.totalCoins === 'number' ? parsed.totalCoins : 0,
        totalGifts: typeof parsed.totalGifts === 'number' ? parsed.totalGifts : 0,
        updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
      };
    } catch {
      return null;
    }
  }

  private load(): PersistedStats {
    const primary = this.parseFile(this.filePath);
    if (primary) return primary;

    const bakPath = `${this.filePath}.bak`;
    const backup = this.parseFile(bakPath);
    if (backup) {
      console.warn(`[leaderboard] ${this.filePath} no válido; recuperando desde ${bakPath}.`);
      return backup;
    }

    return this.emptyData();
  }

  private scheduleSave(): void {
    this.data.updatedAt = Date.now();
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.flush();
    }, 300);
  }

  public flush(): void {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    try {
      const dir = dirname(this.filePath);
      mkdirSync(dir, { recursive: true });
      const json = JSON.stringify(this.data, null, 2);

      if (existsSync(this.filePath)) {
        try {
          copyFileSync(this.filePath, `${this.filePath}.bak`);
        } catch (bakErr) {
          console.warn('[leaderboard] No se pudo actualizar backup .bak:', bakErr);
        }
      }

      const tmpPath = `${this.filePath}.tmp`;
      writeFileSync(tmpPath, json, 'utf-8');
      try {
        renameSync(tmpPath, this.filePath);
      } catch {
        writeFileSync(this.filePath, json, 'utf-8');
        try {
          if (existsSync(tmpPath)) unlinkSync(tmpPath);
        } catch {
          // ignore cleanup failure
        }
      }

      const today = new Date().toISOString().slice(0, 10);
      if (today !== this.lastBackupDate) {
        const backupDir = join(dir, 'backups');
        mkdirSync(backupDir, { recursive: true });
        writeFileSync(join(backupDir, `stats-${today}.json`), json, 'utf-8');
        this.lastBackupDate = today;

        const backupFiles = readdirSync(backupDir)
          .filter((name) => /^stats-\d{4}-\d{2}-\d{2}\.json$/.test(name))
          .sort();
        while (backupFiles.length > 7) {
          const oldest = backupFiles.shift();
          if (oldest) {
            try {
              unlinkSync(join(backupDir, oldest));
            } catch {
              // ignore prune failure
            }
          }
        }
      }
    } catch (err) {
      console.warn('[leaderboard] Error guardando stats:', err);
    }
  }

  public recordWin(user: ViewerProfile, isBot: boolean): LeaderboardSnapshot {
    this.data.totalRounds += 1;
    if (!isBot) {
      // Clear winStreak on others when a new champion takes the crown
      for (const p of Object.values(this.data.profiles)) {
        if (p.userId !== user.userId) p.winStreak = 0;
      }
      const existing = this.data.winners[user.userId];
      if (existing) {
        existing.wins += 1;
        existing.nickname = user.nickname;
        if (user.avatarUrl) existing.avatarUrl = user.avatarUrl;
      } else {
        this.data.winners[user.userId] = {
          userId: user.userId,
          username: user.username,
          nickname: user.nickname,
          avatarUrl: user.avatarUrl,
          wins: 1,
        };
      }
    }
    this.scheduleSave();
    return this.getSnapshot();
  }

  public recordGift(user: ViewerProfile, coins: number): LeaderboardSnapshot {
    const safeCoins = Math.max(0, Math.round(coins));
    this.data.totalCoins += safeCoins;
    this.data.totalGifts += 1;

    const existing = this.data.gifters[user.userId];
    if (existing) {
      existing.coins += safeCoins;
      existing.nickname = user.nickname;
      if (user.avatarUrl) existing.avatarUrl = user.avatarUrl;
    } else {
      this.data.gifters[user.userId] = {
        userId: user.userId,
        username: user.username,
        nickname: user.nickname,
        avatarUrl: user.avatarUrl,
        coins: safeCoins,
      };
    }

    this.scheduleSave();
    return this.getSnapshot();
  }

  public getSnapshot(): LeaderboardSnapshot {
    const winners = Object.values(this.data.winners)
      .sort((a, b) => b.wins - a.wins)
      .slice(0, 10);

    const gifters = Object.values(this.data.gifters)
      .sort((a, b) => b.coins - a.coins)
      .slice(0, 10);

    return {
      winners,
      gifters,
      totalRounds: this.data.totalRounds,
      totalCoins: this.data.totalCoins,
      totalGifts: this.data.totalGifts,
      updatedAt: this.data.updatedAt,
    };
  }

  public getProgress(userId: string): PlayerProgress | undefined {
    const p = this.data.profiles[userId];
    return p ? { ...p } : undefined;
  }

  public addXp(
    user: ViewerProfile,
    amount: number,
    extra?: { kill?: boolean; win?: boolean; coins?: number },
  ): PlayerProgress {
    let p = this.data.profiles[user.userId];
    if (!p) {
      p = {
        userId: user.userId,
        xp: 0,
        level: 1,
        wins: 0,
        kills: 0,
        coins: 0,
        winStreak: 0,
      };
      this.data.profiles[user.userId] = p;
    }
    p.xp += Math.max(0, Math.round(amount));
    p.level = levelFromXp(p.xp);
    if (extra?.kill) p.kills += 1;
    if (extra?.win) {
      p.wins += 1;
      p.winStreak += 1;
    }
    if (extra?.coins) p.coins += Math.max(0, Math.round(extra.coins));
    this.scheduleSave();
    return { ...p };
  }

  public reset(): LeaderboardSnapshot {
    this.data = this.emptyData();
    this.flush();
    return this.getSnapshot();
  }
}
