import React, { useState } from 'react';
import { BookOpen, Speaker, X } from 'lucide-react';
import { AKSARA_ITEMS } from '../data/sundaneseScript';
import { WaveNumber } from '../types/game';
import { soundEngine } from '../utils/audio';

interface DictionaryModalProps {
  onClose: () => void;
}

export const DictionaryModal: React.FC<DictionaryModalProps> = ({ onClose }) => {
  const [waveFilter, setWaveFilter] = useState<WaveNumber>(1);

  const items = AKSARA_ITEMS.filter((item) => item.wave === waveFilter);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#07100B]/85 p-4">
      <div className="w-full max-w-3xl bg-[#112118] border border-[#C9A96E]/40 rounded-2xl p-6 shadow-2xl max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#C9A96E]/20">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-[#E5A93C]" />
            <h2 className="font-display text-xl font-bold text-[#F5F2EB]">
              Kamus Mini Aksara Sunda
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup kamus"
            className="w-9 h-9 rounded-lg bg-[#182E22] hover:bg-[#234131] flex items-center justify-center text-[#D6D3CD] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#0B1610] rounded-xl my-4">
          <button
            type="button"
            onClick={() => setWaveFilter(1)}
            className={`flex-1 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              waveFilter === 1
                ? 'bg-[#2D6A4F] text-[#F5F2EB]'
                : 'text-[#A7B5AC] hover:text-[#F5F2EB]'
            }`}
          >
            Swara &amp; Angka (0–39)
          </button>
          <button
            type="button"
            onClick={() => setWaveFilter(2)}
            className={`flex-1 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              waveFilter === 2
                ? 'bg-[#2D6A4F] text-[#F5F2EB]'
                : 'text-[#A7B5AC] hover:text-[#F5F2EB]'
            }`}
          >
            Ngalagena (40–69)
          </button>
          <button
            type="button"
            onClick={() => setWaveFilter(3)}
            className={`flex-1 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              waveFilter === 3
                ? 'bg-[#2D6A4F] text-[#F5F2EB]'
                : 'text-[#A7B5AC] hover:text-[#F5F2EB]'
            }`}
          >
            Rarangkén (70–100)
          </button>
        </div>

        <div className="flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pr-1">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-[#0B1610] border border-[#C9A96E]/20 rounded-xl p-3.5 flex items-center gap-3"
            >
              <div className="w-12 h-12 rounded-lg bg-[#FFFBEB] text-[#111827] flex items-center justify-center font-sundanese text-3xl font-bold shrink-0">
                {item.glyph}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-bold text-base text-[#E5A93C]">
                    {item.latin}
                  </span>
                  <button
                    type="button"
                    onClick={() => soundEngine.speakPronunciation(item.latin)}
                    aria-label={`Putar suara ${item.latin}`}
                    className="w-7 h-7 rounded-md bg-[#182E22] hover:bg-[#234131] flex items-center justify-center text-[#D6D3CD] cursor-pointer"
                  >
                    <Speaker className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="text-xs text-[#D6D3CD] truncate">
                  {item.exampleWord} ({item.exampleMeaning})
                </div>
                {item.rarangkenName && (
                  <div className="text-[11px] text-[#34D399] truncate">
                    {item.rarangkenName}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
