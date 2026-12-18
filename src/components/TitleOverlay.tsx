import React from 'react';
import { BookOpen, Play, Settings2, Trophy } from 'lucide-react';

interface TitleOverlayProps {
  onStart: () => void;
  onOpenDictionary: () => void;
  onOpenLeaderboard: () => void;
  onOpenTeacherMenu: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  onStart,
  onOpenDictionary,
  onOpenLeaderboard,
  onOpenTeacherMenu,
}) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between bg-gradient-to-r from-[#09140E]/95 via-[#0B1811]/80 to-[#0B1811]/35 p-6 sm:p-10 lg:p-14">
      {/* Top quiet utility bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="text-xs font-medium text-[#C8C3B8] flex items-center gap-2">
          <span>Edukasi Aksara Sunda</span>
          <span aria-hidden="true">·</span>
          <span>Target 100 Poin · 3 Nyawa</span>
        </div>

        <button
          type="button"
          onClick={onOpenTeacherMenu}
          className="px-3.5 py-2 rounded-lg bg-[#13241A]/90 hover:bg-[#1D3527] border border-[#C9A96E]/25 text-xs font-medium text-[#D6D3CD] flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Settings2 className="w-3.5 h-3.5 text-[#C9A96E]" />
          <span>Menu Guru</span>
        </button>
      </div>

      {/* Main Focal Lockup on Calm Left Negative Space */}
      <div className="max-w-xl my-auto">
        {/* Bespoke inline SVG Kujang & Tank Emblem */}
        <div className="mb-5 inline-flex items-center gap-3">
          <svg
            viewBox="0 0 56 56"
            className="w-12 h-12 shrink-0"
            aria-hidden="true"
          >
            <rect
              x="4"
              y="4"
              width="48"
              height="48"
              rx="12"
              fill="#173223"
              stroke="#E5A93C"
              strokeWidth="2.5"
            />
            <path
              d="M28 12 C34 17, 36 25, 31 32 C28 36, 26 40, 27 44 C22 40, 21 33, 25 27 C28 22, 27 17, 28 12 Z"
              fill="#E5A93C"
            />
            <circle cx="28" cy="24" r="2.2" fill="#173223" />
          </svg>
          <span className="font-sundanese text-2xl font-bold text-[#E5A93C]">
            ᮘᮦᮔ᮪ᮒᮦᮀ ᮃᮊ᮪ᮞᮛ
          </span>
        </div>

        <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#F5F2EB] leading-[1.08] mb-3 [text-wrap:balance]">
          Bénténg Aksara
        </h1>
        <p className="text-base sm:text-lg text-[#D6D3CD] font-medium mb-6 max-w-lg leading-relaxed">
          Petualangan Tank Sunda di lembah Tatar Sunda. Bidik tank bertanda Aksara Sunda yang sesuai dengan soal, lindungi benteng dari tembakan lawan, dan capai 100 poin.
        </p>

        {/* Wave Curriculum Summary (Clean Unboxed Metadata) */}
        <div className="space-y-1.5 text-sm text-[#B7C2BB] mb-8">
          <div className="flex items-center gap-2">
            <span className="font-mono-tabular text-[#E5A93C] font-bold">0–39</span>
            <span aria-hidden="true">·</span>
            <span>Gelombang 1: Vokal Swara &amp; Angka Dasar</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono-tabular text-[#E5A93C] font-bold">40–69</span>
            <span aria-hidden="true">·</span>
            <span>Gelombang 2: Konsonan Ngalagena &amp; Bentuk Mirip</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono-tabular text-[#E5A93C] font-bold">70–100</span>
            <span aria-hidden="true">·</span>
            <span>Gelombang 3: Rarangkén &amp; Tank Panglima (+20)</span>
          </div>
        </div>

        {/* Primary Start CTA & Secondary Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onStart}
            className="px-7 py-3.5 rounded-xl bg-[#E5A93C] hover:bg-[#F0B84D] text-[#111A14] font-display font-bold text-base flex items-center gap-2.5 shadow-lg transition-transform duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Mulai Bermain</span>
          </button>

          <button
            type="button"
            onClick={onOpenDictionary}
            className="px-5 py-3.5 rounded-xl bg-[#162C20]/95 hover:bg-[#1E3B2B] border border-[#C9A96E]/35 text-[#F5F2EB] font-semibold text-sm flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-4 h-4 text-[#E5A93C]" />
            <span>Kamus Aksara</span>
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="px-5 py-3.5 rounded-xl bg-[#162C20]/95 hover:bg-[#1E3B2B] border border-[#C9A96E]/35 text-[#F5F2EB] font-semibold text-sm flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Trophy className="w-4 h-4 text-[#E5A93C]" />
            <span>Papan Peringkat</span>
          </button>
        </div>
      </div>

      {/* Single Flat Control-Hint Line */}
      <div className="text-xs sm:text-sm text-[#B7C2BB] font-medium">
        WASD / Panah Gerak · Mouse / Spasi Tembak · Esc Jeda · Enter Mulai
      </div>
    </div>
  );
};
