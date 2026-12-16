import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Loader2,
  Pause,
  Play,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ActiveAudioState,
  AyahItem,
  CitationFormat,
  SavedStudyNote,
  TafsirResponseData,
} from '../types/quran';
import {
  getNoteStorageKey,
  splitTafsirParagraphs,
} from '../utils/quranHelpers';
import { CopyCitationControl } from './CopyCitationControl';

interface TafsirPanelProps {
  surahNumber: number;
  surahNameLatin: string;
  totalAyat: number;
  ayahNumber: number;
  ayah: AyahItem | undefined;
  tafsirData: TafsirResponseData | null;
  isLoadingTafsir: boolean;
  tafsirError: string | null;
  onRetryTafsir: () => void;
  noteText: string;
  allSavedNotes: SavedStudyNote[];
  surahNamesMap: Record<number, string>;
  activeAudio: ActiveAudioState | null;
  isBookmarked: boolean;
  isLastRead: boolean;
  onToggleAyahAudio: (ayah: AyahItem) => void;
  onCopyCitation: (ayah: AyahItem, format: CitationFormat) => void;
  onToggleBookmark: (ayah: AyahItem) => void;
  onMarkLastRead: (ayah: AyahItem) => void;
  onChangeNote: (surahNumber: number, ayahNumber: number, value: string) => void;
  onExportNotes: () => void;
  onNavigateAyah: (targetSurah: number, targetAyah: number) => void;
  onClose: () => void;
}

type PanelTab = 'note' | 'archive';

export const TafsirPanel: React.FC<TafsirPanelProps> = ({
  surahNumber,
  surahNameLatin,
  totalAyat,
  ayahNumber,
  ayah,
  tafsirData,
  isLoadingTafsir,
  tafsirError,
  onRetryTafsir,
  noteText,
  allSavedNotes,
  surahNamesMap,
  activeAudio,
  isBookmarked,
  isLastRead,
  onToggleAyahAudio,
  onCopyCitation,
  onToggleBookmark,
  onMarkLastRead,
  onChangeNote,
  onExportNotes,
  onNavigateAyah,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<PanelTab>('note');
  const [justSaved, setJustSaved] = useState(false);
  const notesSectionRef = useRef<HTMLElement | null>(null);

  const storageKey = getNoteStorageKey(surahNumber, ayahNumber);
  const isThisAyahAudioActive =
    activeAudio?.type === 'ayah' &&
    activeAudio.surahNumber === surahNumber &&
    activeAudio.ayahNumber === ayahNumber;
  const isAyahPlaying = Boolean(isThisAyahAudioActive && activeAudio?.isPlaying);
  const isAyahLoading = Boolean(isThisAyahAudioActive && activeAudio?.isLoading);
  const tafsirEntry = tafsirData?.tafsir.find(
    (item) => item.ayat === ayahNumber,
  );
  const tafsirParagraphs = tafsirEntry
    ? splitTafsirParagraphs(tafsirEntry.teks)
    : [];

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChangeNote(surahNumber, ayahNumber, e.target.value);
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 1200);
  };

  const handleJumpToNotes = () => {
    setActiveTab('note');
    notesSectionRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const panelContent = (
    <div className="flex h-full flex-col bg-white text-[#1C1917] dark:bg-[#131C19] dark:text-[#EDEAE2]">
      {/* Mobile Bottom Sheet Drag Handle (< md) */}
      <div
        className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-stone-300 md:hidden dark:bg-emerald-800"
        aria-hidden="true"
      />

      {/* Panel Header */}
      <div className="flex items-center justify-between gap-2.5 border-b border-stone-200/90 px-3.5 py-3 sm:px-5 sm:py-3.5 dark:border-emerald-950/70">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#065F46] dark:text-emerald-400">
            <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Panel Komparasi Tafsir</span>
          </div>
          <h2 className="font-display truncate text-base font-semibold text-stone-900 dark:text-stone-50">
            QS. {surahNameLatin} · Ayat {ayahNumber}
          </h2>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            disabled={ayahNumber <= 1}
            onClick={() => onNavigateAyah(surahNumber, ayahNumber - 1)}
            aria-label="Ayat sebelumnya"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-stone-200 text-stone-600 transition-colors hover:bg-stone-100 disabled:opacity-40 md:h-9 md:w-9 dark:border-emerald-900/60 dark:text-stone-300 dark:hover:bg-[#192420]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={ayahNumber >= totalAyat}
            onClick={() => onNavigateAyah(surahNumber, ayahNumber + 1)}
            aria-label="Ayat berikutnya"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-stone-200 text-stone-600 transition-colors hover:bg-stone-100 disabled:opacity-40 md:h-9 md:w-9 dark:border-emerald-900/60 dark:text-stone-300 dark:hover:bg-[#192420]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel tafsir dan catatan"
            className="ml-1 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-stone-100 text-stone-700 transition-colors hover:bg-stone-200 hover:text-stone-900 md:h-9 md:w-9 md:rounded-lg md:bg-transparent dark:bg-[#192420] dark:text-stone-200 dark:hover:bg-[#22312B] dark:hover:text-white md:dark:bg-transparent"
          >
            <X className="h-5 w-5 md:h-4 md:w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Tafsir + Notes Workspace */}
      <div className="scholar-scroll flex-1 overflow-y-auto scroll-pb-28 px-3.5 py-4 pb-8 sm:px-5 sm:py-5">
        {/* Selected Ayah Reference Box with Audio, Citation, Bookmark, Last-Read & Translation */}
        {ayah && (
          <div className="mb-5 rounded-lg border border-stone-200/80 bg-[#FAF8F5] p-3 sm:p-3.5 dark:border-emerald-950/70 dark:bg-[#0D1311]">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[#065F46] tabular-nums dark:text-emerald-300">
                Ayat {surahNumber}:{ayah.nomorAyat}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onToggleBookmark(ayah)}
                  aria-pressed={isBookmarked}
                  aria-label={
                    isBookmarked
                      ? `Hapus bookmark ayat ${ayah.nomorAyat} dari panel tafsir`
                      : `Simpan bookmark ayat ${ayah.nomorAyat} dari panel tafsir`
                  }
                  title={isBookmarked ? 'Hapus dari Bookmark' : 'Simpan Bookmark Ayat'}
                  className={`inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-md border px-2 py-1 text-xs font-medium transition-colors ${
                    isBookmarked
                      ? 'border-amber-600/40 bg-amber-50 text-amber-800 dark:border-amber-500/45 dark:bg-amber-500/15 dark:text-amber-300'
                      : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-100 dark:border-emerald-900/60 dark:bg-[#131C19] dark:text-stone-300 dark:hover:bg-[#192420]'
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
                  aria-label={`Tandai ayat ${ayah.nomorAyat} sebagai terakhir dibaca dari panel tafsir`}
                  className={`inline-flex min-h-[34px] items-center gap-1 whitespace-nowrap rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    isLastRead
                      ? 'border-amber-600/45 bg-amber-50 text-amber-900 dark:border-amber-500/45 dark:bg-amber-500/15 dark:text-amber-200'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-emerald-900/60 dark:bg-[#131C19] dark:text-stone-200 dark:hover:bg-[#192420]'
                  }`}
                >
                  <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isLastRead ? 'Terakhir Dibaca' : 'Tandai Dibaca'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleAyahAudio(ayah)}
                  disabled={isAyahLoading}
                  aria-label={
                    isAyahPlaying
                      ? `Jeda audio ayat ${ayah.nomorAyat}`
                      : `Putar audio ayat ${ayah.nomorAyat}`
                  }
                  className={`inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    isAyahPlaying
                      ? 'border-[#065F46] bg-[#065F46] text-white dark:border-emerald-500 dark:bg-emerald-600'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-emerald-900/60 dark:bg-[#131C19] dark:text-stone-200 dark:hover:bg-[#192420]'
                  }`}
                >
                  {isAyahLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : isAyahPlaying ? (
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{isAyahPlaying ? 'Jeda Ayat' : 'Putar Ayat'}</span>
                </button>
              </div>
            </div>
            <p
              dir="rtl"
              lang="ar"
              className="font-arabic text-right text-xl leading-[2.3] text-stone-900 dark:text-stone-100"
            >
              {ayah.teksArab}
            </p>
            <p className="mt-2.5 border-t border-stone-200/70 pt-2.5 text-xs leading-relaxed text-stone-600 dark:border-emerald-950/70 dark:text-stone-300">
              {ayah.teksIndonesia}
            </p>
            <div className="mt-3 border-t border-stone-200/70 pt-3 dark:border-emerald-950/70">
              <CopyCitationControl
                ayahNumber={ayah.nomorAyat}
                compact
                onCopy={(format) => onCopyCitation(ayah, format)}
              />
            </div>
            {isThisAyahAudioActive && activeAudio?.error && (
              <p className="mt-2 text-xs text-red-600 dark:text-red-400">
                {activeAudio.error}
              </p>
            )}
          </div>
        )}

        {/* Official Tafsir Kemenag Section */}
        <section aria-label="Tafsir Resmi Kementerian Agama RI">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold tracking-wide text-stone-700 dark:text-stone-200">
              Tafsir Kemenag RI (Ayat {ayahNumber})
            </h3>
            <button
              type="button"
              onClick={handleJumpToNotes}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-[#065F46]/25 bg-[#065F46]/[0.06] px-2.5 py-1 text-[11px] font-semibold text-[#065F46] transition-colors hover:bg-[#065F46]/12 dark:border-emerald-500/35 dark:bg-emerald-500/10 dark:text-emerald-300"
            >
              <span>Ke Catatan</span>
              <ArrowDown className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>

          {isLoadingTafsir && (
            <div className="space-y-2.5 py-2" aria-busy="true">
              <div className="h-4 w-full animate-pulse rounded bg-stone-200/80 dark:bg-emerald-950/50" />
              <div className="h-4 w-11/12 animate-pulse rounded bg-stone-200/80 dark:bg-emerald-950/50" />
              <div className="h-4 w-4/5 animate-pulse rounded bg-stone-200/80 dark:bg-emerald-950/50" />
              <div className="h-4 w-full animate-pulse rounded bg-stone-200/80 dark:bg-emerald-950/50" />
            </div>
          )}

          {!isLoadingTafsir && tafsirError && (
            <div className="rounded-lg border border-red-200 bg-red-50/70 p-3.5 text-xs text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
              <p className="mb-2 font-medium">{tafsirError}</p>
              <button
                type="button"
                onClick={onRetryTafsir}
                className="rounded-md bg-red-700 px-3 py-1.5 font-medium text-white hover:bg-red-800"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {!isLoadingTafsir && !tafsirError && tafsirParagraphs.length === 0 && (
            <p className="text-sm text-stone-500 dark:text-stone-400">
              Teks tafsir untuk ayat ini belum tersedia.
            </p>
          )}

          {!isLoadingTafsir && !tafsirError && tafsirParagraphs.length > 0 && (
            <div className="space-y-3 text-sm leading-[1.75] text-stone-700 dark:text-stone-200">
              {tafsirParagraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          )}
        </section>

        {/* Divider */}
        <hr className="my-6 border-stone-200/90 dark:border-emerald-950/70" />

        {/* Academic Notes Tabbed Section Below Tafsir */}
        <section ref={notesSectionRef} aria-label="Catatan Analisis Pribadi">
          <div
            role="tablist"
            aria-label="Mode catatan akademik"
            className="mb-3.5 flex items-center gap-1 rounded-lg bg-stone-100 p-1 dark:bg-[#0D1311]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'note'}
              onClick={() => setActiveTab('note')}
              className={`flex-1 whitespace-nowrap rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                activeTab === 'note'
                  ? 'bg-white text-[#065F46] shadow-xs dark:bg-[#192420] dark:text-emerald-300'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200'
              }`}
            >
              Catatan Analisis Pribadi
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'archive'}
              onClick={() => setActiveTab('archive')}
              className={`flex-1 whitespace-nowrap rounded-md px-3 py-2 text-xs font-semibold transition-colors tabular-nums ${
                activeTab === 'archive'
                  ? 'bg-white text-[#065F46] shadow-xs dark:bg-[#192420] dark:text-emerald-300'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200'
              }`}
            >
              Semua Catatan ({allSavedNotes.length})
            </button>
          </div>

          {activeTab === 'note' ? (
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <label
                  htmlFor={`academic-note-${storageKey}`}
                  className="text-xs font-medium text-stone-600 dark:text-stone-300"
                >
                  Catatan untuk{' '}
                  <span className="font-semibold text-[#065F46] tabular-nums dark:text-emerald-300">
                    {storageKey}
                  </span>
                </label>
                <span className="inline-flex items-center gap-1 text-[11px] text-stone-400 dark:text-stone-500">
                  {justSaved ? (
                    <>
                      <Check
                        className="h-3 w-3 text-[#065F46] dark:text-emerald-400"
                        aria-hidden="true"
                      />
                      <span className="text-[#065F46] dark:text-emerald-400">
                        Tersimpan
                      </span>
                    </>
                  ) : (
                    <span>Auto-save lokal</span>
                  )}
                </span>
              </div>

              <textarea
                id={`academic-note-${storageKey}`}
                rows={7}
                value={noteText}
                onChange={handleTextareaChange}
                onFocus={(e) => {
                  const target = e.currentTarget;
                  target.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  window.setTimeout(() => {
                    target.scrollIntoView({
                      behavior: 'smooth',
                      block: 'center',
                    });
                  }, 240);
                }}
                placeholder="Tulis analisis Asbabun Nuzul, munasabah antarayat, atau komparasi kitab tafsir (mis. Tafsir Ibnu Katsir, Al-Misbah, At-Tabari)..."
                className="w-full rounded-lg border border-stone-300/90 bg-[#FAF8F5] p-3 text-sm leading-relaxed text-stone-900 placeholder:text-stone-400 focus:border-[#065F46] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#065F46]/15 dark:border-emerald-900/70 dark:bg-[#0D1311] dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-emerald-500 dark:focus:bg-[#0D1311] dark:focus:ring-emerald-500/20"
              />

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={onExportNotes}
                  className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg bg-[#065F46] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#054D39] dark:bg-emerald-600 dark:hover:bg-emerald-500"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Export Catatan (.txt)</span>
                </button>

                {noteText.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => onChangeNote(surahNumber, ayahNumber, '')}
                    className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-stone-200 px-3 py-2 text-xs font-medium text-stone-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-emerald-900/60 dark:text-stone-300 dark:hover:border-red-900/60 dark:hover:bg-red-950/30 dark:hover:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hapus Catatan</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {allSavedNotes.length === 0 ? (
                <div className="rounded-lg border border-dashed border-stone-300 p-5 text-center text-xs text-stone-500 dark:border-emerald-900/60 dark:text-stone-400">
                  Belum ada catatan analisis yang tersimpan. Mulai tulis catatan
                  di tab Catatan Analisis Pribadi.
                </div>
              ) : (
                <ul className="space-y-2">
                  {allSavedNotes.map((item) => {
                    const labelSurah =
                      surahNamesMap[item.surahNumber] ??
                      `Surah ${item.surahNumber}`;
                    const isCurrent = item.key === storageKey;
                    return (
                      <li key={item.key}>
                        <button
                          type="button"
                          onClick={() => {
                            onNavigateAyah(item.surahNumber, item.ayahNumber);
                            setActiveTab('note');
                          }}
                          className={`w-full rounded-lg border p-3 text-left transition-colors ${
                            isCurrent
                              ? 'border-[#065F46]/45 bg-[#065F46]/[0.06] dark:border-emerald-500/45 dark:bg-emerald-500/10'
                              : 'border-stone-200/80 bg-[#FAF8F5] hover:border-stone-300 dark:border-emerald-950/70 dark:bg-[#0D1311] dark:hover:border-emerald-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#065F46] dark:text-emerald-300">
                              <FileText
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>
                                QS. {labelSurah} ({item.key})
                              </span>
                            </span>
                            <span className="text-[11px] text-stone-400 dark:text-stone-500">
                              Buka
                            </span>
                          </div>
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                            {item.content}
                          </p>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              <button
                type="button"
                onClick={onExportNotes}
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#065F46] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#054D39] dark:bg-emerald-600 dark:hover:bg-emerald-500"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export Catatan (.txt)</span>
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Split View */}
      <aside
        aria-label="Panel Tafsir Kemenag dan Catatan Akademik"
        className="hidden h-full w-[420px] shrink-0 border-l border-stone-200/90 lg:block xl:w-[470px] dark:border-emerald-950/70"
      >
        {panelContent}
      </aside>

      {/* Mobile Bottom Sheet (< 768px) / Tablet Slide-Over Drawer (768px - 1023px) */}
      <div
        className="fixed inset-0 z-50 flex items-end justify-center md:items-stretch md:justify-end lg:hidden"
        role="dialog"
        aria-modal="true"
        aria-label={`Tafsir dan Catatan QS. ${surahNameLatin} ayat ${ayahNumber}`}
        data-testid="tafsir-mobile-sheet"
      >
        <div
          className="fixed inset-0 bg-stone-950/60"
          onClick={onClose}
          aria-hidden="true"
        />
        <div className="relative z-10 flex h-[80dvh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-stone-200 bg-white shadow-2xl md:h-full md:max-w-lg md:rounded-none md:border-t-0 md:border-l dark:border-emerald-900/70 dark:bg-[#131C19]">
          {panelContent}
        </div>
      </div>
    </>
  );
};
