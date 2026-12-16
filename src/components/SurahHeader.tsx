import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Loader2,
  Pause,
  Play,
  Volume2,
} from 'lucide-react';
import {
  QARI_OPTIONS,
  type ActiveAudioState,
  type QariCode,
  type SurahDetail,
} from '../types/quran';
import {
  formatClassification,
  sanitizeSurahDescription,
} from '../utils/quranHelpers';

interface SurahHeaderProps {
  surah: SurahDetail;
  selectedQari: QariCode;
  onChangeQari: (qari: QariCode) => void;
  activeAudio: ActiveAudioState | null;
  onToggleFullSurahAudio: () => void;
}

export const SurahHeader: React.FC<SurahHeaderProps> = ({
  surah,
  selectedQari,
  onChangeQari,
  activeAudio,
  onToggleFullSurahAudio,
}) => {
  const [showFullDesc, setShowFullDesc] = useState(false);

  const classification = formatClassification(surah.tempatTurun);
  const paragraphs = sanitizeSurahDescription(surah.deskripsi);
  const leadParagraph = paragraphs[0] ?? '';
  const hasMoreParagraphs = paragraphs.length > 1 || leadParagraph.length > 260;

  const isSurahAudioActive =
    activeAudio?.type === 'surah' && activeAudio.surahNumber === surah.nomor;
  const isPlaying = isSurahAudioActive && activeAudio.isPlaying;
  const isLoading = isSurahAudioActive && activeAudio.isLoading;

  return (
    <section
      aria-label={`Informasi Surah ${surah.namaLatin}`}
      className="rounded-xl border border-stone-200/90 bg-white p-3.5 sm:p-6 md:p-7 dark:border-emerald-950/70 dark:bg-[#131C19]"
    >
      {/* Top Surah Title & Metadata Row */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
            <span className="font-semibold text-[#065F46] tabular-nums dark:text-emerald-400">
              Surah ke-{surah.nomor}
            </span>
            <span aria-hidden="true">·</span>
            <span
              className={`rounded-sm border px-1.5 py-0.5 text-[11px] font-medium ${
                classification === 'Makkiyah'
                  ? 'border-amber-700/25 bg-amber-50/80 text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200'
                  : 'border-[#065F46]/25 bg-emerald-50/80 text-[#065F46] dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300'
              }`}
            >
              {classification}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{surah.jumlahAyat} Ayat</span>
          </div>

          <h1 className="font-display mt-2 text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl dark:text-stone-50">
            {surah.namaLatin}
          </h1>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
            Arti: <span className="font-medium">{surah.arti}</span>
          </p>
        </div>

        {/* Arabic Calligraphy Name */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-t border-stone-100 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0 dark:border-emerald-950/60">
          <div
            dir="rtl"
            lang="ar"
            className="font-arabic text-3xl font-bold text-[#065F46] sm:text-4xl dark:text-emerald-300"
          >
            {surah.nama}
          </div>
          <span className="text-[11px] text-stone-400 dark:text-stone-500">
            Rasm Utsmani
          </span>
        </div>
      </div>

      {/* Surah Description */}
      {paragraphs.length > 0 && (
        <div className="mt-5 border-t border-stone-200/80 pt-4 dark:border-emerald-950/60">
          <div className="space-y-2.5 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
            {showFullDesc ? (
              paragraphs.map((para, index) => <p key={index}>{para}</p>)
            ) : (
              <p>
                {leadParagraph.length > 260
                  ? `${leadParagraph.slice(0, 260).trimEnd()}...`
                  : leadParagraph}
              </p>
            )}
          </div>
          {hasMoreParagraphs && (
            <button
              type="button"
              onClick={() => setShowFullDesc((prev) => !prev)}
              aria-expanded={showFullDesc}
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#065F46] hover:underline dark:text-emerald-400"
            >
              {showFullDesc ? (
                <>
                  Ringkas Deskripsi <ChevronUp className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  Baca Deskripsi Lengkap <ChevronDown className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          )}
        </div>
      )}

      {/* Full Surah Audio Bar & Qari Selector */}
      <div className="mt-5 flex flex-col gap-3 rounded-lg border border-stone-200/80 bg-[#FAF8F5] p-3 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-950/80 dark:bg-[#0D1311]">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onToggleFullSurahAudio}
            disabled={isLoading}
            className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg bg-[#065F46] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#054D39] disabled:opacity-70 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : isPlaying ? (
              <Pause className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {isLoading
                ? 'Memuat Murottal...'
                : isPlaying
                  ? 'Jeda Murottal Surah'
                  : 'Putar Full Surah'}
            </span>
          </button>

          {isSurahAudioActive && activeAudio?.error && (
            <span className="text-xs text-red-600 dark:text-red-400">
              {activeAudio.error}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Volume2
            className="h-4 w-4 shrink-0 text-stone-400 dark:text-stone-500"
            aria-hidden="true"
          />
          <label htmlFor="qari-selector" className="sr-only">
            Pilih Qari Murottal
          </label>
          <select
            id="qari-selector"
            value={selectedQari}
            onChange={(e) => onChangeQari(e.target.value as QariCode)}
            className="h-10 min-w-0 flex-1 rounded-lg border border-stone-300/80 bg-white px-2.5 text-xs font-medium text-stone-700 focus:border-[#065F46] focus:outline-none sm:flex-none dark:border-emerald-900/60 dark:bg-[#131C19] dark:text-stone-200"
          >
            {QARI_OPTIONS.map((qari) => (
              <option key={qari.code} value={qari.code}>
                Qari: {qari.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
};
