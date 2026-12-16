import React from 'react';
import {
  ARABIC_FONT_PRESETS,
  type ArabicFontSize,
  type AyahItem,
} from '../types/quran';
import { getNoteStorageKey, toArabicDigits } from '../utils/quranHelpers';

interface MushafViewProps {
  surahNumber: number;
  surahNameLatin: string;
  surahNameArabic: string;
  ayat: AyahItem[];
  basmalahText: string | null;
  arabicFontSize: ArabicFontSize;
  activeTafsirAyah: number | null;
  savedNoteKeys: Set<string>;
  onSelectAyah: (ayahNumber: number) => void;
}

export const MushafView: React.FC<MushafViewProps> = ({
  surahNumber,
  surahNameLatin,
  surahNameArabic,
  ayat,
  basmalahText,
  arabicFontSize,
  activeTafsirAyah,
  savedNoteKeys,
  onSelectAyah,
}) => {
  const fontPreset =
    ARABIC_FONT_PRESETS.find((preset) => preset.id === arabicFontSize) ??
    ARABIC_FONT_PRESETS[1];

  // Show centered Basmalah banner for all surahs except Al-Fatihah (1) and At-Taubah (9)
  const shouldShowBasmalah =
    surahNumber !== 1 && surahNumber !== 9 && Boolean(basmalahText);

  return (
    <section
      aria-label={`Tampilan Mushaf Surah ${surahNameLatin}`}
      data-testid="mushaf-page"
      className="rounded-xl border border-[#065F46]/30 bg-[#F7F3EA] p-1.5 shadow-xs sm:p-3 dark:border-emerald-500/25 dark:bg-[#0F1714]"
    >
      {/* Inner Classical Gold/Emerald Double Frame */}
      <div className="relative rounded-lg border border-[#B0893E]/45 bg-[#FCFBF7] px-3.5 py-5 sm:px-8 sm:py-9 md:px-10 md:py-10 dark:border-amber-500/25 dark:bg-[#131C19]">
        {/* Classical Surah Banner Header inside Mushaf Page */}
        <div className="mb-6 flex items-center justify-between gap-4 border-b border-[#B0893E]/30 pb-4 dark:border-amber-500/20">
          <span className="text-xs font-medium text-stone-500 tabular-nums dark:text-stone-400">
            QS. {surahNameLatin} ({surahNumber})
          </span>
          <span
            dir="rtl"
            lang="ar"
            className="font-arabic text-2xl font-bold text-[#065F46] dark:text-emerald-300"
          >
            {surahNameArabic}
          </span>
          <span className="text-xs font-medium text-stone-500 tabular-nums dark:text-stone-400">
            {ayat.length} Ayat
          </span>
        </div>

        {/* Centered Basmalah (sourced dynamically from API, except Al-Fatihah & At-Taubah) */}
        {shouldShowBasmalah && (
          <div className="mb-7 text-center">
            <p
              dir="rtl"
              lang="ar"
              data-testid="mushaf-basmalah"
              className="font-arabic inline-block text-2xl leading-[2.2] font-normal text-[#065F46] sm:text-3xl dark:text-emerald-300"
            >
              {basmalahText}
            </p>
          </div>
        )}

        {/* Continuous Justified RTL Quranic Paragraph */}
        <p
          dir="rtl"
          lang="ar"
          className={`font-arabic text-justify [text-align-last:right] text-stone-900 dark:text-[#F5F2EB] ${fontPreset.className}`}
        >
          {ayat.map((ayah) => {
            const isSelected = activeTafsirAyah === ayah.nomorAyat;
            const hasNote = savedNoteKeys.has(
              getNoteStorageKey(surahNumber, ayah.nomorAyat),
            );
            return (
              <React.Fragment key={ayah.nomorAyat}>
                <a
                  href={`#ayat-${ayah.nomorAyat}`}
                  id={`ayat-${ayah.nomorAyat}`}
                  data-testid={`mushaf-ayah-${surahNumber}-${ayah.nomorAyat}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onSelectAyah(ayah.nomorAyat);
                  }}
                  aria-current={isSelected ? 'true' : undefined}
                  aria-label={`Ayat ${ayah.nomorAyat}, klik untuk buka tafsir dan catatan`}
                  className={`inline cursor-pointer rounded-sm px-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#065F46] ${
                    isSelected
                      ? 'bg-[#065F46]/15 text-stone-950 dark:bg-emerald-500/25 dark:text-white'
                      : 'hover:bg-amber-200/45 dark:hover:bg-emerald-500/15'
                  }`}
                >
                  {ayah.teksArab}{' '}
                  <span
                    className={`inline-block whitespace-nowrap px-0.5 text-[0.8em] select-none ${
                      hasNote
                        ? 'font-bold text-amber-700 underline decoration-amber-600/60 underline-offset-4 dark:text-amber-300 dark:decoration-amber-400/60'
                        : 'text-[#065F46] dark:text-emerald-400'
                    }`}
                  >
                    ﴿{toArabicDigits(ayah.nomorAyat)}﴾
                  </span>
                </a>{' '}
              </React.Fragment>
            );
          })}
        </p>

        {/* Quiet Academic Hint Footer */}
        <p className="mt-8 border-t border-[#B0893E]/25 pt-4 text-center text-xs text-stone-500 dark:border-amber-500/20 dark:text-stone-400">
          Klik pada ayat mana saja di halaman mushaf untuk membuka terjemahan,
          audio murottal, Tafsir Kemenag, dan catatan pribadi.
        </p>
      </div>
    </section>
  );
};
