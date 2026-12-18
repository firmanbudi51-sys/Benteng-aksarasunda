import React from 'react';
import { BookOpen, Home, Play, RotateCcw } from 'lucide-react';

interface PauseModalProps {
  onResume: () => void;
  onRestartRound: () => void;
  onOpenDictionary: () => void;
  onBackToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onRestartRound,
  onOpenDictionary,
  onBackToTitle,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#07100B]/80 p-4">
      <div className="w-full max-w-sm bg-[#112118] border border-[#C9A96E]/40 rounded-2xl p-6 shadow-2xl">
        <h2 className="font-display text-2xl font-bold text-[#F5F2EB] mb-1">
          Permainan Dijeda
        </h2>
        <p className="text-xs text-[#A7B5AC] mb-5">
          Tekan Esc atau Lanjutkan untuk kembali ke medan laga.
        </p>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full px-4 py-3 rounded-xl bg-[#E5A93C] hover:bg-[#F0B84D] text-[#111A14] font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Lanjutkan</span>
          </button>

          <button
            type="button"
            onClick={onOpenDictionary}
            className="w-full px-4 py-3 rounded-xl bg-[#182E22] hover:bg-[#234131] border border-[#C9A96E]/30 text-[#F5F2EB] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[#E5A93C]" />
            <span>Lihat Kamus Aksara</span>
          </button>

          <button
            type="button"
            onClick={onRestartRound}
            className="w-full px-4 py-3 rounded-xl bg-[#182E22] hover:bg-[#234131] border border-[#C9A96E]/30 text-[#F5F2EB] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-[#34D399]" />
            <span>Reset Ronde</span>
          </button>

          <button
            type="button"
            onClick={onBackToTitle}
            className="w-full px-4 py-2.5 rounded-xl text-[#A7B5AC] hover:text-[#F5F2EB] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Kembali ke Beranda</span>
          </button>
        </div>
      </div>
    </div>
  );
};
