import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Loader2,
  Search,
  Square,
  X,
} from 'lucide-react';
import { getOrFetchSurahTranslations } from '../services/equranApi';
import type { KeywordSearchResult } from '../types/quran';
import {
  buildHighlightedSnippet,
  loadCachedSurahTranslations,
  searchSurahTranslations,
} from '../utils/quranHelpers';

interface KeywordSearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectResult: (surahNumber: number, ayahNumber: number) => void;
}

const TOTAL_SURAHS = 114;
const SUGGESTED_TOPICS = ['sabar', 'ilmu', 'amanah', 'taqwa'];

export const KeywordSearchModal: React.FC<KeywordSearchModalProps> = ({
  open,
  onClose,
  onSelectResult,
}) => {
  const [queryInput, setQueryInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scannedCount, setScannedCount] = useState(0);
  const [cachedHitsCount, setCachedHitsCount] = useState(0);
  const [results, setResults] = useState<KeywordSearchResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const initialCachedCount = useMemo(() => {
    if (!open || typeof window === 'undefined') return 0;
    let count = 0;
    for (let i = 1; i <= TOTAL_SURAHS; i += 1) {
      if (loadCachedSurahTranslations(window.localStorage, i)) {
        count += 1;
      }
    }
    return count;
  }, [open, scannedCount]);

  useEffect(() => {
    if (!open) {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      setIsScanning(false);
      return;
    }

    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 40);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      abortControllerRef.current?.abort();
    };
  }, [open, onClose]);

  const stopScan = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsScanning(false);
  };

  const runSearch = async (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    if (trimmed.length < 3) {
      setValidationError(
        'Masukkan minimal 3 huruf untuk mencari terjemahan ayat (mis. sabar, ilmu, amanah).',
      );
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setValidationError(null);
    setScanError(null);
    setActiveQuery(trimmed);
    setHasSearched(true);
    setResults([]);
    setScannedCount(0);
    setCachedHitsCount(0);

    const collected: KeywordSearchResult[] = [];
    const uncachedNumbers: number[] = [];
    let completed = 0;
    let cachedCount = 0;

    // Step 1: Instantly scan all surahs already cached in localStorage
    for (let num = 1; num <= TOTAL_SURAHS; num += 1) {
      const cached =
        typeof window !== 'undefined'
          ? loadCachedSurahTranslations(window.localStorage, num)
          : null;
      if (cached) {
        cachedCount += 1;
        completed += 1;
        const hits = searchSurahTranslations(cached, trimmed);
        if (hits.length > 0) {
          collected.push(...hits);
        }
      } else {
        uncachedNumbers.push(num);
      }
    }

    setCachedHitsCount(cachedCount);
    setScannedCount(completed);
    setResults([...collected]);

    if (uncachedNumbers.length === 0) {
      setIsScanning(false);
      return;
    }

    // Step 2: Progressively fetch & cache uncached surahs in small batches
    setIsScanning(true);
    const BATCH_SIZE = 4;
    let failedSurahs = 0;

    try {
      for (let idx = 0; idx < uncachedNumbers.length; idx += BATCH_SIZE) {
        if (controller.signal.aborted) break;

        const batch = uncachedNumbers.slice(idx, idx + BATCH_SIZE);
        const batchResults = await Promise.all(
          batch.map(async (surahNum) => {
            try {
              const { data } = await getOrFetchSurahTranslations(
                surahNum,
                controller.signal,
              );
              return searchSurahTranslations(data, trimmed);
            } catch (err) {
              if ((err as Error).name === 'AbortError') {
                throw err;
              }
              failedSurahs += 1;
              return [] as KeywordSearchResult[];
            }
          }),
        );

        if (controller.signal.aborted) break;

        completed += batch.length;
        for (const hits of batchResults) {
          if (hits.length > 0) {
            collected.push(...hits);
          }
        }

        collected.sort((a, b) =>
          a.surahNumber !== b.surahNumber
            ? a.surahNumber - b.surahNumber
            : a.ayahNumber - b.ayahNumber,
        );
        setScannedCount(completed);
        setResults([...collected]);
      }

      if (!controller.signal.aborted && failedSurahs > 0) {
        setScanError(
          `${failedSurahs} surah gagal dimuat saat pemindaian. Hasil lainnya tetap ditampilkan.`,
        );
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setScanError('Terjadi gangguan jaringan saat memindai terjemahan surah.');
      }
    } finally {
      if (abortControllerRef.current === controller) {
        setIsScanning(false);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch(queryInput);
  };

  if (!open) return null;

  const progressPercent = Math.round((scannedCount / TOTAL_SURAHS) * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-3 pt-10 sm:p-6 sm:pt-16"
      role="dialog"
      aria-modal="true"
      aria-label="Cari Kata Kunci Ayat"
    >
      <div
        className="fixed inset-0 bg-stone-950/60"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-stone-200 bg-[#FAF8F5] text-[#1C1917] shadow-2xl dark:border-emerald-900/70 dark:bg-[#111916] dark:text-[#EDEAE2]">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-stone-200/90 bg-white px-4 py-3.5 sm:px-5 dark:border-emerald-950/70 dark:bg-[#131C19]">
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-stone-900 sm:text-lg dark:text-stone-50">
              Cari Kata Kunci Ayat
            </h2>
            <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
              Pencarian tematik pada terjemahan bahasa Indonesia ({initialCachedCount}/114 surah tersimpan di cache lokal)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pencarian kata kunci ayat"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-[#192420] dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search Form & Quick Topics */}
        <div className="border-b border-stone-200/90 bg-white px-4 py-3.5 sm:px-5 dark:border-emerald-950/70 dark:bg-[#131C19]">
          <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <label htmlFor="keyword-search-input" className="sr-only">
                Kata kunci terjemahan bahasa Indonesia
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400 dark:text-stone-500"
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                id="keyword-search-input"
                type="search"
                value={queryInput}
                onChange={(e) => {
                  setQueryInput(e.target.value);
                  if (validationError && e.target.value.trim().length >= 3) {
                    setValidationError(null);
                  }
                }}
                placeholder="Ketik kata kunci (min. 3 huruf, mis. sabar, ilmu, amanah)..."
                className="h-11 w-full rounded-lg border border-stone-300/90 bg-[#FAF8F5] pl-9 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#065F46] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#065F46]/15 dark:border-emerald-900/70 dark:bg-[#0D1311] dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-emerald-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#065F46] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#054D39] sm:flex-none dark:bg-emerald-600 dark:hover:bg-emerald-500"
              >
                {isScanning ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Search className="h-4 w-4" aria-hidden="true" />
                )}
                <span>Cari Ayat</span>
              </button>

              {isScanning && (
                <button
                  type="button"
                  onClick={stopScan}
                  aria-label="Hentikan pemindaian"
                  className="inline-flex h-11 items-center gap-1.5 whitespace-nowrap rounded-lg border border-stone-300 bg-white px-3 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-emerald-800 dark:bg-[#0D1311] dark:text-stone-200 dark:hover:bg-[#192420]"
                >
                  <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>Hentikan</span>
                </button>
              )}
            </div>
          </form>

          {validationError && (
            <p
              role="alert"
              className="mt-2 text-xs font-medium text-amber-800 dark:text-amber-300"
            >
              {validationError}
            </p>
          )}

          {/* Topic Suggestions */}
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-stone-500 dark:text-stone-400">
              Topik cepat:
            </span>
            {SUGGESTED_TOPICS.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => {
                  setQueryInput(topic);
                  void runSearch(topic);
                }}
                className="rounded-md border border-stone-200 bg-[#FAF8F5] px-2.5 py-1 text-xs font-medium text-[#065F46] transition-colors hover:border-[#065F46]/40 hover:bg-[#065F46]/[0.06] dark:border-emerald-900/70 dark:bg-[#0D1311] dark:text-emerald-300 dark:hover:bg-emerald-950/60"
              >
                {topic}
              </button>
            ))}
          </div>

          {/* Scan Progress Bar */}
          {(isScanning || (hasSearched && scannedCount > 0 && scannedCount < TOTAL_SURAHS)) && (
            <div className="mt-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] text-stone-600 tabular-nums dark:text-stone-300">
                <span>
                  {isScanning
                    ? `Memindai surah belum ter-cache (${scannedCount} / ${TOTAL_SURAHS} surah)...`
                    : `Pemindaian dihentikan pada ${scannedCount} / ${TOTAL_SURAHS} surah`}
                </span>
                <span className="font-semibold text-[#065F46] dark:text-emerald-300">
                  {progressPercent}%
                </span>
              </div>
              <progress
                value={scannedCount}
                max={TOTAL_SURAHS}
                aria-label="Progres pemindaian terjemahan surah"
                className="h-2 w-full overflow-hidden rounded-full bg-stone-200 accent-[#065F46] dark:bg-emerald-950/60 [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-stone-200 dark:[&::-webkit-progress-bar]:bg-emerald-950/60 [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-[#065F46] dark:[&::-webkit-progress-value]:bg-emerald-500 [&::-moz-progress-bar]:bg-[#065F46]"
              />
            </div>
          )}

          {scanError && (
            <p className="mt-2 text-xs text-red-700 dark:text-red-300">
              {scanError}
            </p>
          )}
        </div>

        {/* Results Workspace */}
        <div className="scholar-scroll flex-1 overflow-y-auto p-4 sm:p-5">
          {!hasSearched ? (
            <div className="rounded-lg border border-dashed border-stone-300 bg-white/70 p-6 text-center text-xs text-stone-500 dark:border-emerald-900/60 dark:bg-[#131C19]/60 dark:text-stone-400">
              <p className="text-sm font-medium text-stone-700 dark:text-stone-200">
                Telusuri tema ayat di seluruh Al-Qur'an
              </p>
              <p className="mt-1.5 leading-relaxed">
                Ketik minimal 3 huruf kata kunci bahasa Indonesia. Surah yang
                pernah dibuka dibaca langsung dari cache lokal, sedangkan surah
                lainnya dipindai progresif dari API equran.id.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600 dark:text-stone-300">
                <span>
                  Ditemukan{' '}
                  <strong className="font-semibold text-[#065F46] tabular-nums dark:text-emerald-300">
                    {results.length} ayat
                  </strong>{' '}
                  untuk kata kunci &ldquo;{activeQuery}&rdquo;
                </span>
                {!isScanning && scannedCount === TOTAL_SURAHS && (
                  <span className="text-[11px] text-stone-500 tabular-nums dark:text-stone-400">
                    {cachedHitsCount === TOTAL_SURAHS
                      ? 'Dari cache lokal (114/114 surah)'
                      : 'Selesai memindai 114/114 surah'}
                  </span>
                )}
              </div>

              {!isScanning && results.length === 0 && (
                <div className="rounded-lg border border-stone-200 bg-white p-6 text-center text-xs text-stone-500 dark:border-emerald-950/70 dark:bg-[#131C19] dark:text-stone-400">
                  Tidak ada terjemahan ayat yang memuat kata kunci &ldquo;{activeQuery}&rdquo;.
                  Coba kata dasar lain (mis. &ldquo;sabar&rdquo;, &ldquo;adil&rdquo;, &ldquo;doa&rdquo;).
                </div>
              )}

              {results.length > 0 && (
                <ul className="space-y-2.5">
                  {results.map((item) => {
                    const snippetParts = buildHighlightedSnippet(
                      item.teksIndonesia,
                      activeQuery,
                    );
                    return (
                      <li key={item.key}>
                        <button
                          type="button"
                          onClick={() => {
                            stopScan();
                            onSelectResult(item.surahNumber, item.ayahNumber);
                            onClose();
                          }}
                          className="group w-full rounded-lg border border-stone-200/90 bg-white p-3.5 text-left transition-colors hover:border-[#065F46]/45 hover:bg-[#065F46]/[0.03] dark:border-emerald-950/70 dark:bg-[#131C19] dark:hover:border-emerald-500/45 dark:hover:bg-emerald-500/[0.06]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#065F46] tabular-nums dark:text-emerald-300">
                              QS. {item.surahNameLatin} ({item.surahNumber}:
                              {item.ayahNumber})
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-400 transition-colors group-hover:text-[#065F46] dark:text-stone-500 dark:group-hover:text-emerald-300">
                              <span>Buka Ayat</span>
                              <ArrowRight className="h-3 w-3" aria-hidden="true" />
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-stone-700 dark:text-stone-200">
                            {snippetParts.map((part, idx) =>
                              part.highlight ? (
                                <mark
                                  key={idx}
                                  className="rounded-xs bg-amber-200/85 px-0.5 font-semibold text-stone-950 dark:bg-amber-500/35 dark:text-amber-100"
                                >
                                  {part.text}
                                </mark>
                              ) : (
                                <React.Fragment key={idx}>
                                  {part.text}
                                </React.Fragment>
                              ),
                            )}
                          </p>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
