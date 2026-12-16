import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  BookMarked,
  BookOpenText,
  Copy,
  FileText,
  Info,
  Loader2,
  MoreVertical,
  Pause,
  Play,
  X,
} from 'lucide-react';
import {
  ARABIC_FONT_PRESETS,
  type ActiveAudioState,
  type ArabicFontSize,
  type AyahItem,
  type CitationFormat,
} from '../types/quran';
import { toArabicDigits } from '../utils/quranHelpers';
import { CopyCitationControl } from './CopyCitationControl';

interface AyahCardProps {
  surahNumber: number;
  ayah: AyahItem;
  arabicFontSize: ArabicFontSize;
  showTransliteration: boolean;
  isTafsirSelected: boolean;
  hasSavedNote: boolean;
  isBookmarked: boolean;
  isLastRead: boolean;
  activeAudio: ActiveAudioState | null;
  onToggleAyahAudio: (ayah: AyahItem) => void;
  onOpenTafsir: (ayahNumber: number) => void;
  onCopyCitation: (ayah: AyahItem, format: CitationFormat) => void;
  onToggleBookmark: (ayah: AyahItem) => void;
  onMarkLastRead: (ayah: AyahItem) => void;
}

export const AyahCard: React.FC<AyahCardProps> = ({
  surahNumber,
  ayah,
  arabicFontSize,
  showTransliteration,
  isTafsirSelected,
  hasSavedNote,
  isBookmarked,
  isLastRead,
  activeAudio,
  onToggleAyahAudio,
  onOpenTafsir,
  onCopyCitation,
  onToggleBookmark,
  onMarkLastRead,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const fontPreset =
    ARABIC_FONT_PRESETS.find((preset) => preset.id === arabicFontSize) ??
    ARABIC_FONT_PRESETS[1];

  const isThisAudioActive =
    activeAudio?.type === 'ayah' &&
    activeAudio.surahNumber === surahNumber &&
    activeAudio.ayahNumber === ayah.nomorAyat;
  const isPlaying = isThisAudioActive && activeAudio.isPlaying;
  const isLoading = isThisAudioActive && activeAudio.isLoading;

  return (
    <article
      id={`ayat-${ayah.nomorAyat}`}
      data-testid={`ayah-card-${surahNumber}-${ayah.nomorAyat}`}
      className={`rounded-xl border px-3.5 py-4 transition-colors sm:p-6 ${
        isTafsirSelected
          ? 'border-[#065F46]/45 bg-[#065F46]/[0.035] dark:border-emerald-500/50 dark:bg-emerald-500/[0.07]'
          : isLastRead
            ? 'border-amber-600/45 bg-amber-50/40 dark:border-amber-500/45 dark:bg-amber-950/15'
            : 'border-stone-200/90 bg-white dark:border-emerald-950/70 dark:bg-[#131C19]'
      }`}
    >
      {/* Top Action & Reference Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 border-b border-stone-100 pb-3 sm:mb-5 sm:pb-3.5 dark:border-emerald-950/60">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-7 min-w-[2.25rem] items-center justify-center rounded-md bg-[#FAF8F5] px-2 text-xs font-semibold text-[#065F46] ring-1 ring-stone-200/90 tabular-nums sm:h-8 sm:min-w-[2.5rem] sm:px-2.5 dark:bg-[#0D1311] dark:text-emerald-300 dark:ring-emerald-900/60">
            {surahNumber}:{ayah.nomorAyat}
          </span>
          {hasSavedNote && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#065F46] dark:text-emerald-300">
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ada Catatan</span>
            </span>
          )}
          {isLastRead && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800 dark:text-amber-300">
              <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Terakhir Dibaca</span>
            </span>
          )}
          {isBookmarked && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 md:hidden dark:text-amber-300">
              <Bookmark className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>Tersimpan</span>
            </span>
          )}
        </div>

        {/* Desktop & Tablet Full Action Bar (>= 768px) */}
        <div className="hidden flex-wrap items-center gap-1.5 md:flex">
          <button
            type="button"
            onClick={() => onToggleBookmark(ayah)}
            aria-pressed={isBookmarked}
            aria-label={
              isBookmarked
                ? `Hapus bookmark ayat ${ayah.nomorAyat}`
                : `Simpan bookmark ayat ${ayah.nomorAyat}`
            }
            title={isBookmarked ? 'Hapus dari Bookmark' : 'Simpan Bookmark Ayat'}
            className={`inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors ${
              isBookmarked
                ? 'border-amber-600/40 bg-amber-50 text-amber-800 dark:border-amber-500/45 dark:bg-amber-500/15 dark:text-amber-300'
                : 'border-stone-200 bg-[#FAF8F5] text-stone-600 hover:border-stone-300 hover:bg-stone-100 dark:border-emerald-900/60 dark:bg-[#0D1311] dark:text-stone-300 dark:hover:bg-[#192420]'
            }`}
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => onMarkLastRead(ayah)}
            aria-pressed={isLastRead}
            aria-label={`Tandai ayat ${ayah.nomorAyat} sebagai terakhir dibaca`}
            className={`inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              isLastRead
                ? 'border-amber-600/45 bg-amber-50 text-amber-900 dark:border-amber-500/45 dark:bg-amber-500/15 dark:text-amber-200'
                : 'border-stone-200 bg-[#FAF8F5] text-stone-700 hover:border-stone-300 hover:bg-stone-100 dark:border-emerald-900/60 dark:bg-[#0D1311] dark:text-stone-200 dark:hover:bg-[#192420]'
            }`}
          >
            <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isLastRead ? 'Terakhir Dibaca' : 'Tandai Terakhir Dibaca'}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleAyahAudio(ayah)}
            disabled={isLoading}
            aria-label={
              isPlaying
                ? `Jeda audio ayat ${ayah.nomorAyat}`
                : `Putar audio ayat ${ayah.nomorAyat}`
            }
            className={`inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              isPlaying
                ? 'border-[#065F46] bg-[#065F46] text-white dark:border-emerald-500 dark:bg-emerald-600'
                : 'border-stone-200 bg-[#FAF8F5] text-stone-700 hover:border-stone-300 hover:bg-stone-100 dark:border-emerald-900/60 dark:bg-[#0D1311] dark:text-stone-200 dark:hover:bg-[#192420]'
            }`}
          >
            {isLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : isPlaying ? (
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isPlaying ? 'Jeda Ayat' : 'Putar Ayat'}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenTafsir(ayah.nomorAyat)}
            aria-expanded={isTafsirSelected}
            aria-label={`Buka Tafsir dan Catatan untuk ayat ${ayah.nomorAyat}`}
            className={`inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              isTafsirSelected
                ? 'border-[#065F46] bg-[#065F46]/10 text-[#065F46] dark:border-emerald-400 dark:bg-emerald-500/15 dark:text-emerald-200'
                : 'border-[#065F46]/30 bg-white text-[#065F46] hover:bg-[#065F46]/[0.06] dark:border-emerald-700/60 dark:bg-[#131C19] dark:text-emerald-300 dark:hover:bg-emerald-950/60'
            }`}
          >
            <BookOpenText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Buka Tafsir &amp; Catatan</span>
          </button>
        </div>
      </div>

      {/* Arabic Rasm Utsmani Verse */}
      <p
        dir="rtl"
        lang="ar"
        className={`font-arabic text-right text-stone-900 dark:text-[#F5F2EB] ${fontPreset.className}`}
      >
        {ayah.teksArab}{' '}
        <span
          className="inline-block px-1 text-[0.82em] text-[#065F46] dark:text-emerald-400"
          aria-hidden="true"
        >
          ﴿{toArabicDigits(ayah.nomorAyat)}﴾
        </span>
      </p>

      {/* Optional Latin Transliteration */}
      {showTransliteration && ayah.teksLatin && (
        <p className="mt-3.5 text-sm italic leading-relaxed text-[#065F46] sm:mt-4 dark:text-emerald-300/90">
          {ayah.teksLatin}
        </p>
      )}

      {/* Indonesian Translation */}
      <p className="mt-3.5 text-[15px] leading-relaxed text-stone-700 sm:mt-4 dark:text-stone-200">
        {ayah.teksIndonesia}
      </p>

      {/* Desktop Word-Friendly Academic Citation Strip (>= 768px) */}
      <div className="mt-4 hidden border-t border-stone-100 pt-3.5 md:block dark:border-emerald-950/60">
        <CopyCitationControl
          ayahNumber={ayah.nomorAyat}
          onCopy={(format) => onCopyCitation(ayah, format)}
        />
      </div>

      {/* Mobile Simplified 3-Button Thumb-Friendly Action Row (< 768px) */}
      <div
        data-testid={`mobile-ayah-actions-${surahNumber}-${ayah.nomorAyat}`}
        className="mt-4 flex items-center gap-2 border-t border-stone-100 pt-3 md:hidden dark:border-emerald-950/60"
      >
        <button
          type="button"
          onClick={() => onToggleAyahAudio(ayah)}
          disabled={isLoading}
          aria-label={
            isPlaying
              ? `Jeda audio ayat ${ayah.nomorAyat} mobile`
              : `Putar audio ayat ${ayah.nomorAyat} mobile`
          }
          className={`inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-xs font-medium transition-colors ${
            isPlaying
              ? 'border-[#065F46] bg-[#065F46] text-white dark:border-emerald-500 dark:bg-emerald-600'
              : 'border-stone-200 bg-[#FAF8F5] text-stone-700 active:bg-stone-100 dark:border-emerald-900/60 dark:bg-[#0D1311] dark:text-stone-200'
          }`}
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : isPlaying ? (
            <Pause className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Play className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{isPlaying ? 'Jeda' : 'Putar Ayat'}</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenTafsir(ayah.nomorAyat)}
          aria-expanded={isTafsirSelected}
          aria-label={`Buka Tafsir ayat ${ayah.nomorAyat} mobile`}
          className={`inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-xs font-semibold transition-colors ${
            isTafsirSelected
              ? 'border-[#065F46] bg-[#065F46]/12 text-[#065F46] dark:border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-200'
              : 'border-[#065F46]/35 bg-[#065F46]/[0.06] text-[#065F46] active:bg-[#065F46]/15 dark:border-emerald-700/60 dark:bg-emerald-950/50 dark:text-emerald-300'
          }`}
        >
          <BookOpenText className="h-4 w-4" aria-hidden="true" />
          <span>Buka Tafsir</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={mobileMenuOpen}
          aria-label={`Lainnya untuk ayat ${ayah.nomorAyat}`}
          className="inline-flex min-h-[42px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-[#FAF8F5] text-stone-700 active:bg-stone-100 dark:border-emerald-900/60 dark:bg-[#0D1311] dark:text-stone-200"
        >
          <MoreVertical className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {isThisAudioActive && activeAudio?.error && (
        <p className="mt-2 text-xs text-red-600 dark:text-red-400">
          {activeAudio.error}
        </p>
      )}

      {/* Mobile Overflow Action Sheet (< 768px) */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={`Opsi ayat ${surahNumber}:${ayah.nomorAyat}`}
        >
          <div
            className="fixed inset-0 bg-stone-950/60"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full rounded-t-2xl border-t border-stone-200 bg-white px-4 pt-3 pb-6 text-[#1C1917] shadow-2xl dark:border-emerald-900/70 dark:bg-[#131C19] dark:text-[#EDEAE2]">
            <div
              className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-stone-300 dark:bg-emerald-800"
              aria-hidden="true"
            />
            <div className="mb-3 flex items-center justify-between border-b border-stone-100 pb-2.5 dark:border-emerald-950/70">
              <div>
                <p className="text-xs font-semibold text-[#065F46] tabular-nums dark:text-emerald-300">
                  Aksi Ayat {surahNumber}:{ayah.nomorAyat}
                </p>
                <p className="text-[11px] text-stone-500 dark:text-stone-400">
                  Sitasi Microsoft Word &amp; penanda bacaan
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu opsi ayat"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-[#192420]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onCopyCitation(ayah, 'bodynote');
                }}
                className="flex min-h-[46px] w-full items-center gap-3 rounded-xl border border-stone-200 bg-[#FAF8F5] px-3.5 py-2.5 text-left text-sm font-medium text-stone-800 active:bg-stone-100 dark:border-emerald-900/60 dark:bg-[#0D1311] dark:text-stone-100"
              >
                <Copy
                  className="h-4 w-4 shrink-0 text-[#065F46] dark:text-emerald-400"
                  aria-hidden="true"
                />
                <span>Salin Bodynote</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onCopyCitation(ayah, 'footnote-ayah');
                }}
                className="flex min-h-[46px] w-full items-center gap-3 rounded-xl border border-stone-200 bg-[#FAF8F5] px-3.5 py-2.5 text-left text-sm font-medium text-stone-800 active:bg-stone-100 dark:border-emerald-900/60 dark:bg-[#0D1311] dark:text-stone-100"
              >
                <FileText
                  className="h-4 w-4 shrink-0 text-[#065F46] dark:text-emerald-400"
                  aria-hidden="true"
                />
                <span>Salin Ayat (Utk Footnote)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onCopyCitation(ayah, 'footnote-ref');
                }}
                className="flex min-h-[46px] w-full items-center gap-3 rounded-xl border border-[#065F46]/30 bg-[#065F46]/[0.06] px-3.5 py-2.5 text-left text-sm font-semibold text-[#065F46] active:bg-[#065F46]/15 dark:border-emerald-700/60 dark:bg-emerald-950/50 dark:text-emerald-300"
              >
                <BookMarked className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Salin Rujukan Footnote</span>
              </button>

              <p className="flex items-start gap-1.5 px-1 pt-0.5 text-[11px] leading-snug text-stone-500 dark:text-stone-400">
                <Info
                  className="mt-0.5 h-3 w-3 shrink-0 text-[#065F46]/70 dark:text-emerald-400/80"
                  aria-hidden="true"
                />
                <span>
                  Tip Word: Tempel Ayat -&gt; Tekan Ctrl+Alt+F -&gt; Tempel
                  Rujukan Footnote
                </span>
              </p>

              <div className="my-2 border-t border-stone-100 dark:border-emerald-950/70" />

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onToggleBookmark(ayah);
                }}
                className="flex min-h-[46px] w-full items-center gap-3 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-left text-sm font-medium text-stone-800 active:bg-stone-50 dark:border-emerald-900/60 dark:bg-[#0D1311] dark:text-stone-100"
              >
                <Bookmark
                  className={`h-4 w-4 shrink-0 ${
                    isBookmarked
                      ? 'fill-current text-amber-600 dark:text-amber-400'
                      : 'text-stone-500 dark:text-stone-400'
                  }`}
                  aria-hidden="true"
                />
                <span>
                  {isBookmarked ? 'Hapus dari Bookmark' : 'Bookmark Ayat Ini'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onMarkLastRead(ayah);
                }}
                className="flex min-h-[46px] w-full items-center gap-3 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-left text-sm font-medium text-stone-800 active:bg-stone-50 dark:border-emerald-900/60 dark:bg-[#0D1311] dark:text-stone-100"
              >
                <BookmarkCheck
                  className={`h-4 w-4 shrink-0 ${
                    isLastRead
                      ? 'text-amber-700 dark:text-amber-300'
                      : 'text-stone-500 dark:text-stone-400'
                  }`}
                  aria-hidden="true"
                />
                <span>
                  {isLastRead
                    ? 'Sudah Ditandai Terakhir Dibaca'
                    : 'Tandai Terakhir Dibaca'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
};
