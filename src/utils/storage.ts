import { LeaderboardEntry } from '../types/game';

const LEADERBOARD_KEY = 'benteng_aksara_leaderboard_v1';

export function sortLeaderboard(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.accuracyPct !== a.accuracyPct) return b.accuracyPct - a.accuracyPct;
    return a.elapsedSeconds - b.elapsedSeconds;
  });
}

export function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sortLeaderboard(parsed);
  } catch {
    return [];
  }
}

export function saveLeaderboardEntry(
  entry: Omit<LeaderboardEntry, 'id' | 'completedAt'>,
): LeaderboardEntry[] {
  const existing = loadLeaderboard();
  const sanitizedName = entry.playerName.trim().slice(0, 16) || 'Siswa';
  const now = new Date();
  const record: LeaderboardEntry = {
    id: `${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
    playerName: sanitizedName,
    score: entry.score,
    livesRemaining: entry.livesRemaining,
    accuracyPct: entry.accuracyPct,
    elapsedSeconds: entry.elapsedSeconds,
    status: entry.status,
    completedAt: now.toISOString(),
  };
  const updated = sortLeaderboard([...existing, record]).slice(0, 50);
  try {
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors cleanly
  }
  return updated;
}

export function clearLeaderboard(): LeaderboardEntry[] {
  try {
    localStorage.removeItem(LEADERBOARD_KEY);
  } catch {
    // Ignore storage errors
  }
  return [];
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
