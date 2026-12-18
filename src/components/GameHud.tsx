import React from 'react';
import { Gamepad2, Pause, Speaker, Trophy, Volume2, VolumeX } from 'lucide-react';
import { FlashcardData, HudSnapshot } from '../types/game';
import { soundEngine } from '../utils/audio';
import { formatDuration } from '../utils/storage';

interface GameHudProps {
  hud: HudSnapshot;
  flashcard: FlashcardData | null;
  isMuted: boolean;
  showTouchControls: boolean;
  onToggleTouchControls: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenLeaderboard: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  flashcard,
  isMuted,
  showTouchControls,
  onToggleTouchControls,
  onToggleMute,
  onPause,
  onOpenLeaderboard,
}) => {
  const progressPct = Math.min(100, Math.round((hud.score / hud.targetScore) * 100));

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Perimeter HUD Bar — 3 Clean Clusters, <= 12% height */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: Lives (3 Shield-Hearts) + Score Bar toward 100 */}
        <div className="bg-[#0F1F16]/95 border border-[#C9A96E]/30 rounded-xl px-3.5 py-2.5 shadow-lg min-w-[205px] sm:min-w-[240px]">
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-1.5" aria-label={`Nyawa tersisa ${hud.lives} dari ${hud.maxLives}`}>
              {Array.from({ length: hud.maxLives }).map((_, idx) => {
                const alive = idx < hud.lives;
                return (
                  <svg
                    key={idx}
                    viewBox="0 0 24 24"
                    className={`w-6 h-6 transition-transform duration-150 ${
                      alive ? 'text-[#EF4444] scale-100' : 'text-[#3A4A40] scale-90'
                    }`}
                    fill={alive ? 'currentColor' : 'none'}
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-hidden="true"
                  >
                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                  </svg>
                );
              })}
              <span className="ml-1 text-xs font-mono-tabular text-[#D6D3CD]">
                {hud.lives}/{hud.maxLives}
              </span>
            </div>

            <div className="text-xs font-mono-tabular text-[#A7B5AC]">
              {formatDuration(hud.elapsedSeconds)}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-[#C9A96E] font-medium truncate max-w-[145px]">
              {hud.waveTitle}
            </span>
            <span className="font-mono-tabular font-bold text-[#F5F2EB]">
              {hud.score} / {hud.targetScore}
            </span>
          </div>

          <div className="w-full h-2 bg-[#1D3527] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#E5A93C] transition-[width] duration-200 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Top-Center: Target Aksara Prompt */}
        <div className="pointer-events-auto bg-[#0F1F16]/95 border border-[#E5A93C]/50 rounded-xl px-4 py-2 shadow-lg flex items-center gap-3">
          <div className="text-center">
            <div className="text-[11px] font-medium text-[#C8C3B8] leading-tight">
              Tembak aksara
              {hud.isMiniBossActive ? ' · Panglima +20' : ''}
            </div>
            <div className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[#E5A93C] leading-tight">
              {hud.currentTarget.promptLabel}
            </div>
          </div>

          <button
            type="button"
            onClick={() => soundEngine.speakPronunciation(hud.currentTarget.latin)}
            title="Dengarkan pelafalan"
            aria-label={`Dengarkan pelafalan ${hud.currentTarget.latin}`}
            className="w-10 h-10 rounded-lg bg-[#1C3627] hover:bg-[#274A36] border border-[#C9A96E]/30 flex items-center justify-center text-[#F5F2EB] transition-colors cursor-pointer shrink-0"
          >
            <Speaker className="w-4 h-4 text-[#E5A93C]" />
          </button>
        </div>

        {/* Top-Right: Touch Toggle, Audio, Pause, Leaderboard */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onToggleTouchControls}
            aria-label={showTouchControls ? 'Sembunyikan tombol sentuh' : 'Tampilkan tombol sentuh'}
            title={showTouchControls ? 'Sembunyikan tombol sentuh' : 'Tampilkan tombol sentuh'}
            className={`h-10 px-2.5 sm:px-3 rounded-xl border flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              showTouchControls
                ? 'bg-[#1D3B2B] border-[#E5A93C]/60 text-[#E5A93C]'
                : 'bg-[#0F1F16]/95 hover:bg-[#1C3627] border-[#C9A96E]/30 text-[#D6D3CD]'
            }`}
          >
            <Gamepad2 className="w-4 h-4" />
            <span className="hidden md:inline">Sentuh</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Aktifkan audio' : 'Bisukan audio'}
            title={isMuted ? 'Aktifkan audio' : 'Bisukan audio'}
            className="h-10 px-2.5 sm:px-3 rounded-xl bg-[#0F1F16]/95 hover:bg-[#1C3627] border border-[#C9A96E]/30 text-[#F5F2EB] flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-[#FCA5A5]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#34D399]" />
            )}
            <span className="hidden sm:inline">{isMuted ? 'Senyap' : 'Audio'}</span>
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Jeda permainan"
            className="h-10 px-2.5 sm:px-3 rounded-xl bg-[#0F1F16]/95 hover:bg-[#1C3627] border border-[#C9A96E]/30 text-[#F5F2EB] flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Pause className="w-4 h-4 text-[#E5A93C]" />
            <span className="hidden sm:inline">Jeda</span>
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            aria-label="Buka papan peringkat"
            className="h-10 px-2.5 sm:px-3 rounded-xl bg-[#0F1F16]/95 hover:bg-[#1C3627] border border-[#C9A96E]/30 text-[#F5F2EB] flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Trophy className="w-4 h-4 text-[#E5A93C]" />
            <span className="hidden sm:inline">Peringkat</span>
          </button>
        </div>
      </div>

      {/* Transient Wave Banner (non-blocking) */}
      {hud.statusBanner && (
        <div className="mx-auto mt-2 bg-[#13291D]/95 border border-[#E5A93C]/45 rounded-lg px-4 py-1.5 text-xs sm:text-sm font-semibold text-[#F5F2EB] shadow-md">
          {hud.statusBanner}
        </div>
      )}

      {/* Bottom Area: Anti-frustration 1.5s Mini Flashcard */}
      <div className={`flex items-end justify-center ${showTouchControls ? 'pb-28 sm:pb-3' : 'pb-1'}`}>
        {flashcard && (
          <div className="bg-[#0F1F16]/95 border border-[#34D399]/55 rounded-xl px-4 py-2.5 shadow-xl flex items-center gap-4 max-w-md transition-opacity duration-150">
            <div className="w-12 h-12 rounded-lg bg-[#FFFBEB] text-[#111827] flex items-center justify-center font-sundanese text-3xl font-bold shrink-0 border border-[#C9A96E]">
              {flashcard.item.glyph}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#34D399] font-semibold">
                <span>+{flashcard.pointsEarned} Poin</span>
                <span aria-hidden="true">·</span>
                <span>{flashcard.item.category}</span>
                {flashcard.item.rarangkenName && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#E5A93C]">{flashcard.item.rarangkenName}</span>
                  </>
                )}
              </div>
              <div className="text-sm font-bold text-[#F5F2EB] truncate">
                {flashcard.item.latin} — Contoh: {flashcard.item.exampleWord} ({flashcard.item.exampleMeaning})
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
