import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BookmarkedAyah,
  LastReadMarker,
  SurahSummary,
} from '../types/quran';
import { filterSurahs, formatClassification } from '../utils/quranHelpers';

interface SurahSidebarProps {
  surahs: SurahSummary[];
  selectedSurahNumber: number;
  isLoading: boolean;
  error: string | null;
  lastRead: LastReadMarker | null;
  bookmarks: BookmarkedAyah[];
  onRetry: () => void;
  onSelectSurah: (surahNumber: number) => void;
  onJumpToAyah: (
    surahNumber: number,
    ayahNumber: number,
    openTafsir?: boolean,
  ) => void;
  onRemoveBookmark: (bookmark: BookmarkedAyah) => void;
  onOpenKeywordSearch: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

type OriginFilter = 'all' | 'Makkiyah' | 'Madaniyah';
type SidebarTab = 'surahs' | 'bookmarks';

export const SurahSidebar: React.FC<SurahSidebarProps> = ({
  surahs,
  selectedSurahNumber,
  isLoading,
  error,
  lastRead,
  bookmarks,
  onRetry,
  onSelectSurah,
  onJumpToAyah,
  onRemoveBookmark,
  onOpenKeywordSearch,
  mobileOpen,
  onCloseMobile,
}) => {
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('surahs');
  const [searchQuery, setSearchQuery] = useState('');
  const [originFilter, setOriginFilter] = useState<OriginFilter>('all');

  const filteredSurahs = useMemo(() => {
    const byQuery = filterSurahs(surahs, searchQuery);
    if (originFilter === 'all') return byQuery;
    return byQuery.filter(
      (s) => formatClassification(s.tempatTurun) === originFilter,
    );
  }, [surahs, searchQuery, originFilter]);

  const sidebarBody = (
    <div className="flex h-full flex-col bg-[#F5F1EA] text-[#1C1917] dark:bg-[#111916] dark:text-[#EDEAE2]">
      {/* Sidebar Header, Last Read Card & Tabs */}
      <div className="border-b border-stone-200/90 p-3.5 sm:p-4 dark:border-emerald-950/70">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen
              className="h-4 w-4 text-[#065F46] dark:text-emerald-400"
              aria-hidden="true"
            />
            <h2 className="text-sm font-semibold tracking-tight text-stone-900 dark:text-stone-100">
              Navigasi &amp; Penanda
            </h2>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                onOpenKeywordSearch();
              }}
              aria-label="Cari Kata Kunci Ayat dari Sidebar"
              className="inline-flex min-h-[32px] items-center gap-1.5 whitespace-nowrap rounded-md border border-[#065F46]/30 bg-white px-2 py-1 text-[11px] font-semibold text-[#065F46] transition-colors hover:bg-[#065F46]/[0.06] dark:border-emerald-700/60 dark:bg-[#0D1311] dark:text-emerald-300 dark:hover:bg-[#192420]"
            >
              <Search className="h-3 w-3" aria-hidden="true" />
              <span>Cari Ayat</span>
            </button>
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Tutup daftar surah"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-200/60 hover:text-stone-900 lg:hidden dark:text-stone-300 dark:hover:bg-emerald-950/70 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Compact "Terakhir Dibaca" Card */}
        {lastRead ? (
          <button
            type="button"
            data-testid="last-read-card"
            onClick={() => {
              onJumpToAyah(lastRead.surahNumber, lastRead.ayahNumber, false);
              onCloseMobile();
            }}
            className="mb-3 flex w-full items-center justify-between gap-2.5 rounded-lg border border-amber-700/25 bg-white px-3 py-2.5 text-left transition-colors hover:border-amber-700/45 hover:bg-amber-50/40 dark:border-amber-500/30 dark:bg-[#0D1311] dark:hover:border-amber-400/50 dark:hover:bg-[#17221E]"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                <BookmarkCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Terakhir Dibaca</span>
              </div>
              <p className="mt-0.5 truncate text-xs font-semibold text-stone-900 tabular-nums dark:text-stone-100">
                QS. {lastRead.surahNameLatin} · Ayat {lastRead.ayahNumber}
              </p>
            </div>
            <ArrowRight
              className="h-4 w-4 shrink-0 text-amber-800 dark:text-amber-300"
              aria-hidden="true"
            />
          </button>
        ) : (
          <div
            data-testid="last-read-empty"
            className="mb-3 rounded-lg border border-dashed border-stone-300/90 bg-white/60 px-3 py-2 text-[11px] text-stone-500 dark:border-emerald-900/60 dark:bg-[#0D1311]/50 dark:text-stone-400"
          >
            <span className="font-semibold text-stone-700 dark:text-stone-300">
              Terakhir Dibaca:
            </span>{' '}
            Tandai ayat untuk melanjutkan bacaan nanti.
          </div>
        )}

        {/* Sidebar Mode Tabs: Daftar Surah vs Ayat Tersimpan (Bookmark) */}
        <div
          role="tablist"
          aria-label="Tab navigasi sidebar"
          className="grid grid-cols-2 gap-1 rounded-lg bg-stone-200/75 p-1 dark:bg-[#0D1311]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={sidebarTab === 'surahs'}
            onClick={() => setSidebarTab('surahs')}
            className={`whitespace-nowrap rounded-md px-2 py-1.5 text-xs font-semibold transition-colors ${
              sidebarTab === 'surahs'
                ? 'bg-white text-[#065F46] shadow-xs dark:bg-[#192420] dark:text-emerald-300'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200'
            }`}
          >
            Daftar Surah
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sidebarTab === 'bookmarks'}
            onClick={() => setSidebarTab('bookmarks')}
            className={`whitespace-nowrap rounded-md px-2 py-1.5 text-xs font-semibold transition-colors tabular-nums ${
              sidebarTab === 'bookmarks'
                ? 'bg-white text-[#065F46] shadow-xs dark:bg-[#192420] dark:text-emerald-300'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200'
            }`}
          >
            Bookmark ({bookmarks.length})
          </button>
        </div>

        {/* Surah Search & Origin Filters (only on Surah List Tab) */}
        {sidebarTab === 'surahs' && (
          <>
            <div className="relative mt-3">
              <label htmlFor="surah-search-input" className="sr-only">
                Cari nama atau nomor surah
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400 dark:text-stone-500"
                aria-hidden="true"
              />
              <input
                id="surah-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari surah atau nomor (mis. 36)..."
                className="h-10 w-full rounded-lg border border-stone-300/80 bg-white pl-9 pr-8 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#065F46] focus:outline-none focus:ring-2 focus:ring-[#065F46]/15 dark:border-emerald-900/60 dark:bg-[#0D1311] dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-emerald-500 dark:focus:ring-emerald-500/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian surah"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div
              className="mt-2.5 grid grid-cols-3 gap-1 rounded-lg bg-stone-200/70 p-1 dark:bg-[#0D1311]"
              role="group"
              aria-label="Filter kategori surah"
            >
              {(['all', 'Makkiyah', 'Madaniyah'] as OriginFilter[]).map((tab) => {
                const active = originFilter === tab;
                const label = tab === 'all' ? 'Semua' : tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setOriginFilter(tab)}
                    aria-pressed={active}
                    className={`whitespace-nowrap rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-white text-[#065F46] shadow-xs dark:bg-[#192420] dark:text-emerald-300'
                        : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Scrollable Tab Content */}
      {sidebarTab === 'surahs' ? (
        <nav
          aria-label="Navigasi Surah Al-Qur'an"
          className="scholar-scroll flex-1 overflow-y-auto p-2.5"
        >
          {isLoading && (
            <div className="space-y-2 p-1" aria-busy="true">
              {Array.from({ length: 10 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-16 animate-pulse rounded-lg bg-stone-200/70 dark:bg-emerald-950/40"
                />
              ))}
            </div>
          )}

          {!isLoading && error && (
            <div className="m-2 rounded-lg border border-red-200 bg-red-50/70 p-4 text-center text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
              <p className="mb-2.5 font-medium">{error}</p>
              <button
                type="button"
                onClick={onRetry}
                className="rounded-md bg-red-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-800"
              >
                Muat Ulang
              </button>
            </div>
          )}

          {!isLoading && !error && filteredSurahs.length === 0 && (
            <div className="px-4 py-10 text-center text-sm text-stone-500 dark:text-stone-400">
              <p className="font-medium text-stone-700 dark:text-stone-300">
                Surah tidak ditemukan
              </p>
              <p className="mt-1 text-xs">
                Coba kata kunci lain atau masukkan nomor surah 1–114.
              </p>
            </div>
          )}

          {!isLoading && !error && filteredSurahs.length > 0 && (
            <ul className="space-y-1">
              {filteredSurahs.map((surah) => {
                const isSelected = surah.nomor === selectedSurahNumber;
                const classification = formatClassification(surah.tempatTurun);
                return (
                  <li key={surah.nomor}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSurah(surah.nomor);
                        onCloseMobile();
                      }}
                      aria-current={isSelected ? 'page' : undefined}
                      className={`group flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                        isSelected
                          ? 'border-[#065F46]/35 bg-[#065F46]/[0.08] text-stone-900 dark:border-emerald-500/40 dark:bg-emerald-500/12 dark:text-white'
                          : 'border-transparent hover:border-stone-200 hover:bg-white/75 dark:hover:border-emerald-950/80 dark:hover:bg-[#17221E]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-xs font-semibold tabular-nums transition-colors ${
                            isSelected
                              ? 'bg-[#065F46] text-white dark:bg-emerald-600 dark:text-white'
                              : 'bg-stone-200/80 text-stone-700 group-hover:bg-stone-300/70 dark:bg-[#192420] dark:text-stone-300'
                          }`}
                        >
                          {surah.nomor}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-semibold text-stone-900 dark:text-stone-100">
                              {surah.namaLatin}
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 overflow-hidden text-[11px] text-stone-500 dark:text-stone-400">
                            <span className="truncate">{surah.arti}</span>
                            <span aria-hidden="true" className="shrink-0">
                              ·
                            </span>
                            <span className="shrink-0 whitespace-nowrap tabular-nums">
                              {surah.jumlahAyat} Ayat
                            </span>
                            <span aria-hidden="true" className="shrink-0">
                              ·
                            </span>
                            <span
                              className={`shrink-0 rounded-sm border px-1 py-0 text-[10px] font-medium whitespace-nowrap ${
                                classification === 'Makkiyah'
                                  ? 'border-amber-700/25 bg-amber-50/70 text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200'
                                  : 'border-[#065F46]/25 bg-emerald-50/70 text-[#065F46] dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300'
                              }`}
                            >
                              {classification}
                            </span>
                          </div>
                        </div>
                      </div>

                      <span
                        dir="rtl"
                        lang="ar"
                        className="font-arabic shrink-0 text-lg font-bold text-stone-800 dark:text-emerald-100/90"
                      >
                        {surah.nama}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </nav>
      ) : (
        <div
          aria-label="Daftar Ayat Tersimpan (Bookmark)"
          className="scholar-scroll flex-1 overflow-y-auto p-3"
        >
          {bookmarks.length === 0 ? (
            <div className="rounded-lg border border-dashed border-stone-300 p-6 text-center text-xs text-stone-500 dark:border-emerald-900/60 dark:text-stone-400">
              <Bookmark
                className="mx-auto mb-2 h-5 w-5 text-stone-400 dark:text-stone-500"
                aria-hidden="true"
              />
              <p className="font-medium text-stone-700 dark:text-stone-300">
                Belum ada ayat yang di-bookmark
              </p>
              <p className="mt-1 leading-relaxed">
                Klik ikon Bookmark pada ayat atau di panel tafsir untuk menyimpan
                ayat penting kajian Anda.
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {bookmarks.map((item) => (
                <li
                  key={item.key}
                  className="flex items-start justify-between gap-2 rounded-lg border border-stone-200/90 bg-white p-2.5 transition-colors hover:border-[#065F46]/35 dark:border-emerald-950/70 dark:bg-[#0D1311] dark:hover:border-emerald-700/60"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onJumpToAyah(item.surahNumber, item.ayahNumber, false);
                      onCloseMobile();
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#065F46] tabular-nums dark:text-emerald-300">
                      <Bookmark
                        className="h-3.5 w-3.5 shrink-0 fill-current text-amber-600 dark:text-amber-400"
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        QS. {item.surahNameLatin} · Ayat {item.ayahNumber}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-stone-600 dark:text-stone-300">
                      {item.teksIndonesia}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(item)}
                    aria-label={`Hapus bookmark QS. ${item.surahNameLatin} ayat ${item.ayahNumber}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-stone-400 transition-colors hover:bg-red-50 hover:text-red-700 dark:text-stone-500 dark:hover:bg-red-950/30 dark:hover:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Permanent Sidebar */}
      <aside className="hidden h-full w-76 shrink-0 border-r border-stone-200/90 lg:block xl:w-84 dark:border-emerald-950/70">
        {sidebarBody}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Daftar Surah Al-Qur'an"
        >
          <div
            className="fixed inset-0 bg-stone-950/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[86%] max-w-sm border-r border-stone-200 shadow-xl dark:border-emerald-950">
            {sidebarBody}
          </aside>
        </div>
      )}
    </>
  );
};
