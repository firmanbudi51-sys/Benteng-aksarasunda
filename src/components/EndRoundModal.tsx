import React, { useState } from 'react';
import { Award, RotateCcw, ShieldAlert, Trophy } from 'lucide-react';
import { RoundResult } from '../types/game';
import { formatDuration } from '../utils/storage';

interface EndRoundModalProps {
  result: RoundResult;
  onSaveScore: (playerName: string) => void;
  onPlayAgain: () => void;
  onOpenLeaderboard: () => void;
  onBackToTitle: () => void;
}

export const EndRoundModal: React.FC<EndRoundModalProps> = ({
  result,
  onSaveScore,
  onPlayAgain,
  onOpenLeaderboard,
  onBackToTitle,
}) => {
  const [playerName, setPlayerName] = useState('');
  const [saved, setSaved] = useState(false);

  const isVictory = result.status === 'Tuntas';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (saved) return;
    const trimmed = playerName.trim();
    if (!trimmed) return;
    onSaveScore(trimmed.slice(0, 16));
    setSaved(true);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#07100B]/85 p-4">
      <div className="w-full max-w-md bg-[#112118] border border-[#C9A96E]/40 rounded-2xl p-6 sm:p-7 shadow-2xl">
        <div className="flex items-center gap-3 mb-4">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              isVictory
                ? 'bg-[#34D399]/15 text-[#34D399]'
                : 'bg-[#EF4444]/15 text-[#FCA5A5]'
            }`}
          >
            {isVictory ? (
              <Award className="w-6 h-6" />
            ) : (
              <ShieldAlert className="w-6 h-6" />
            )}
          </div>
          <div>
            <div className="text-xs font-semibold text-[#C9A96E]">
              {isVictory ? 'Misi Tuntas · 100 Poin Tercapai' : 'Ronde Selesai · Nyawa Habis'}
            </div>
            <h2 className="font-display text-2xl font-extrabold text-[#F5F2EB]">
              {isVictory ? 'Benteng Aksara Terjaga!' : 'Game Over'}
            </h2>
          </div>
        </div>

        {/* Score Summary Grid */}
        <div className="grid grid-cols-3 gap-3 py-4 my-4 border-y border-[#C9A96E]/20">
          <div>
            <div className="text-xs text-[#A7B5AC]">Skor Akhir</div>
            <div className="font-mono-tabular text-xl font-bold text-[#E5A93C]">
              {result.score}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#A7B5AC]">Akurasi</div>
            <div className="font-mono-tabular text-xl font-bold text-[#F5F2EB]">
              {result.accuracyPct}%
            </div>
          </div>
          <div>
            <div className="text-xs text-[#A7B5AC]">Waktu</div>
            <div className="font-mono-tabular text-xl font-bold text-[#F5F2EB]">
              {formatDuration(result.elapsedSeconds)}
            </div>
          </div>
        </div>

        <div className="text-xs text-[#B7C2BB] mb-5 flex items-center gap-2">
          <span>Status: {result.status}</span>
          <span aria-hidden="true">·</span>
          <span>Sisa Nyawa: {result.livesRemaining}/3</span>
          <span aria-hidden="true">·</span>
          <span>
            Tepat: {result.correctShots}/{result.totalShots}
          </span>
        </div>

        {/* Nickname Input Form */}
        {!saved ? (
          <form onSubmit={handleSubmit} className="mb-5">
            <label
              htmlFor="player-nickname"
              className="block text-sm font-medium text-[#F5F2EB] mb-1.5"
            >
              Simpan ke Papan Peringkat
            </label>
            <div className="flex gap-2">
              <input
                id="player-nickname"
                type="text"
                maxLength={16}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Nama panggilan (maks. 16)"
                autoFocus
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-[#0A140E] border border-[#C9A96E]/35 text-sm text-[#F5F2EB] placeholder:text-[#6E7D73] focus:outline-none focus:border-[#E5A93C]"
              />
              <button
                type="submit"
                disabled={!playerName.trim()}
                className="px-4 py-2.5 rounded-xl bg-[#E5A93C] hover:bg-[#F0B84D] disabled:opacity-40 disabled:cursor-not-allowed text-[#111A14] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Simpan
              </button>
            </div>
          </form>
        ) : (
          <div className="mb-5 px-3.5 py-2.5 rounded-xl bg-[#34D399]/15 border border-[#34D399]/35 text-sm text-[#34D399] font-medium flex items-center justify-between gap-2">
            <span>Skor tersimpan untuk {playerName.trim()}</span>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="text-xs underline font-semibold text-[#F5F2EB] cursor-pointer whitespace-nowrap"
            >
              Lihat Peringkat
            </button>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onPlayAgain}
            className="flex-1 px-4 py-3 rounded-xl bg-[#2D6A4F] hover:bg-[#388060] text-[#F5F2EB] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Main Lagi</span>
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="px-4 py-3 rounded-xl bg-[#182E22] hover:bg-[#213F2E] border border-[#C9A96E]/30 text-[#F5F2EB] font-medium text-sm flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trophy className="w-4 h-4 text-[#E5A93C]" />
            <span>Peringkat</span>
          </button>

          <button
            type="button"
            onClick={onBackToTitle}
            className="w-full py-2 text-xs font-medium text-[#A7B5AC] hover:text-[#F5F2EB] transition-colors cursor-pointer"
          >
            Kembali ke Layar Utama
          </button>
        </div>
      </div>
    </div>
  );
};
