export type GameStatus =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'VICTORY'
  | 'GAME_OVER';

export type AksaraCategory = 'Swara' | 'Angka Sunda' | 'Ngalagena' | 'Rarangkén';

export type WaveNumber = 1 | 2 | 3;

export interface AksaraItem {
  id: string;
  glyph: string;
  latin: string;
  promptLabel: string;
  category: AksaraCategory;
  wave: WaveNumber;
  rarangkenName?: string;
  exampleWord: string;
  exampleMeaning: string;
  confusableIds?: string[];
}

export interface FlashcardData {
  item: AksaraItem;
  pointsEarned: number;
  wasMiniBoss: boolean;
}

export interface HudSnapshot {
  score: number;
  targetScore: number;
  lives: number;
  maxLives: number;
  wave: WaveNumber;
  waveTitle: string;
  currentTarget: AksaraItem;
  isMiniBossActive: boolean;
  correctShots: number;
  totalShots: number;
  elapsedSeconds: number;
  statusBanner: string | null;
}

export interface RoundResult {
  score: number;
  livesRemaining: number;
  accuracyPct: number;
  elapsedSeconds: number;
  status: 'Tuntas' | 'Gagal';
  correctShots: number;
  totalShots: number;
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  score: number;
  livesRemaining: number;
  accuracyPct: number;
  elapsedSeconds: number;
  status: 'Tuntas' | 'Gagal';
  completedAt: string;
}
