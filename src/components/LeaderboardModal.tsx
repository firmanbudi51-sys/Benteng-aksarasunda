import React from 'react';
import { CheckCircle2, Trophy, X, XCircle } from 'lucide-react';
import { LeaderboardEntry } from '../types/game';
import { formatDuration } from '../utils/storage';

interface LeaderboardModalProps {
  entries: LeaderboardEntry[];
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  entries,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#07100B]/85 p-4">
      <div className="w-full max-w-2xl bg-[#112118] border border-[#C9A96E]/40 rounded-2xl p-6 shadow-2xl max-h-[86vh] flex flex-col">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#C9A96E]/20">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-[#E5A93C]" />
            <h2 className="font-display text-xl font-bold text-[#F5F2EB]">
              Papan Peringkat Kelas
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup papan peringkat"
            className="w-9 h-9 rounded-lg bg-[#182E22] hover:bg-[#234131] flex items-center justify-center text-[#D6D3CD] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="text-xs text-[#A7B5AC] py-2.5">
          Urutan berdasarkan skor tertinggi, akurasi jawaban, lalu waktu tercepat.
        </div>

        <div className="flex-1 overflow-y-auto pr-1">
          {entries.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#A7B5AC]">
              Belum ada catatan skor. Selesaikan satu ronde untuk mencatat nama ke papan peringkat.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-xs text-[#A7B5AC] border-b border-[#C9A96E]/20">
                  <th className="py-2.5 pr-3 font-medium">#</th>
                  <th className="py-2.5 pr-3 font-medium">Nama</th>
                  <th className="py-2.5 pr-3 font-medium">Status</th>
                  <th className="py-2.5 pr-3 font-medium text-right">Poin</th>
                  <th className="py-2.5 pr-3 font-medium text-right">Akurasi</th>
                  <th className="py-2.5 font-medium text-right">Waktu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C9A96E]/10 text-sm">
                {entries.map((entry, idx) => (
                  <tr key={entry.id} className="hover:bg-[#162C20]/60">
                    <td className="py-2.5 pr-3 font-mono-tabular text-xs text-[#C9A96E]">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-[#F5F2EB]">
                      {entry.playerName}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-medium ${
                          entry.status === 'Tuntas'
                            ? 'text-[#34D399]'
                            : 'text-[#FCA5A5]'
                        }`}
                      >
                        {entry.status === 'Tuntas' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        <span>{entry.status}</span>
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono-tabular font-bold text-[#E5A93C]">
                      {entry.score}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono-tabular text-[#D6D3CD]">
                      {entry.accuracyPct}%
                    </td>
                    <td className="py-2.5 text-right font-mono-tabular text-[#A7B5AC]">
                      {formatDuration(entry.elapsedSeconds)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="pt-4 mt-2 border-t border-[#C9A96E]/20 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#182E22] hover:bg-[#234131] text-sm font-semibold text-[#F5F2EB] cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
