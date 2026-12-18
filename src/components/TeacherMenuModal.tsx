import React, { useState } from 'react';
import { Download, Settings2, Trash2, X } from 'lucide-react';
import { LeaderboardEntry } from '../types/game';

interface TeacherMenuModalProps {
  entries: LeaderboardEntry[];
  onResetLeaderboard: () => void;
  onClose: () => void;
}

export const TeacherMenuModal: React.FC<TeacherMenuModalProps> = ({
  entries,
  onResetLeaderboard,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);

  const handleExportJson = () => {
    const payload = entries.map((e) => ({
      playerName: e.playerName,
      score: e.score,
      livesRemaining: e.livesRemaining,
      accuracyPct: e.accuracyPct,
      elapsedSeconds: e.elapsedSeconds,
      status: e.status,
      completedAt: e.completedAt,
    }));
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `peringkat-benteng-aksara-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirmReset = () => {
    onResetLeaderboard();
    setConfirmReset(false);
    setResetSuccess(true);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#07100B]/85 p-4">
      <div className="w-full max-w-md bg-[#112118] border border-[#C9A96E]/40 rounded-2xl p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#C9A96E]/20">
          <div className="flex items-center gap-2.5">
            <Settings2 className="w-5 h-5 text-[#E5A93C]" />
            <h2 className="font-display text-xl font-bold text-[#F5F2EB]">
              Menu Guru &amp; Admin
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup menu guru"
            className="w-9 h-9 rounded-lg bg-[#182E22] hover:bg-[#234131] flex items-center justify-center text-[#D6D3CD] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="py-5 space-y-5">
          <div className="text-sm text-[#D6D3CD] leading-relaxed">
            Tombol <strong className="text-[#F5F2EB]">Main Lagi</strong> di dalam permainan hanya mengulang ronde tanpa menghapus peringkat kelas. Gunakan kontrol di bawah ini khusus untuk pengelolaan data kelas.
          </div>

          <div className="flex items-center justify-between text-sm py-3 px-4 rounded-xl bg-[#0B1610] border border-[#C9A96E]/20">
            <span className="text-[#A7B5AC]">Total catatan tersimpan</span>
            <span className="font-mono-tabular font-bold text-[#F5F2EB]">
              {entries.length} entri
            </span>
          </div>

          {/* Export JSON */}
          <button
            type="button"
            onClick={handleExportJson}
            disabled={entries.length === 0}
            className="w-full px-4 py-3 rounded-xl bg-[#182E22] hover:bg-[#213F2E] disabled:opacity-40 disabled:cursor-not-allowed border border-[#C9A96E]/30 text-sm font-semibold text-[#F5F2EB] flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#E5A93C]" />
            <span>Unduh Data Peringkat (JSON)</span>
          </button>

          {/* Two-step Reset Leaderboard */}
          {resetSuccess ? (
            <div className="px-4 py-3 rounded-xl bg-[#34D399]/15 border border-[#34D399]/35 text-sm text-[#34D399] font-medium text-center">
              Papan peringkat kelas berhasil dikosongkan.
            </div>
          ) : !confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              disabled={entries.length === 0}
              className="w-full px-4 py-3 rounded-xl bg-[#7F1D1D]/40 hover:bg-[#991B1B]/60 disabled:opacity-40 disabled:cursor-not-allowed border border-[#EF4444]/40 text-sm font-semibold text-[#FCA5A5] flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Reset Peringkat Kelas</span>
            </button>
          ) : (
            <div className="p-4 rounded-xl bg-[#3F1214] border border-[#EF4444]/50 space-y-3">
              <p className="text-xs text-[#FECACA] leading-relaxed">
                Seluruh skor siswa pada perangkat ini akan dihapus permanen. Lanjutkan?
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="flex-1 px-3 py-2 rounded-lg bg-[#DC2626] hover:bg-[#EF4444] text-xs font-bold text-white cursor-pointer"
                >
                  Ya, Hapus Semua
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-2 rounded-lg bg-[#182E22] hover:bg-[#234131] text-xs font-semibold text-[#F5F2EB] cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
