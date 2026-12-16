import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  Check,
  Download,
  Menu,
  Moon,
  Search,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { AyahCard } from './components/AyahCard';
import { KeywordSearchModal } from './components/KeywordSearchModal';
import { MushafView } from './components/MushafView';
import { SurahHeader } from './components/SurahHeader';
import { SurahSidebar } from './components/SurahSidebar';
import { TafsirPanel } from './components/TafsirPanel';
import {
  fetchSurahDetail,
  fetchSurahList,
  fetchSurahTafsir,
} from './services/equranApi';
import {
  ARABIC_FONT_PRESETS,
  type ActiveAudioState,
  type ArabicFontSize,
  type AyahItem,
  type BookmarkedAyah,
  type CitationFormat,
  type LastReadMarker,
  type QariCode,
  type ReadingMode,
  type SurahDetail,
  type SurahSummary,
  type TafsirResponseData,
} from './types/quran';
import {
  collectSavedNotes,
  formatAcademicCitation,
  formatNotesForExport,
  getNoteStorageKey,
  loadBookmarks,
  loadLastRead,
  saveBookmarks,
  saveLastRead,
  toggleBookmarkItem,
} from './utils/quranHelpers';

const PREF_THEME_KEY = 'iat_theme_dark';
const PREF_FONT_KEY = 'iat_arabic_font_size';
const PREF_TRANSLIT_KEY = 'iat_show_transliteration';
const PREF_QARI_KEY = 'iat_selected_qari';
const PREF_LAST_SURAH_KEY = 'iat_last_surah';
const PREF_READING_MODE_KEY = 'iat_reading_mode';

export default function App() {
  // Preferences
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PREF_THEME_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [arabicFontSize, setArabicFontSize] = useState<ArabicFontSize>(() => {
    try {
      const saved = localStorage.getItem(PREF_FONT_KEY) as ArabicFontSize | null;
      return saved && ['sm', 'md', 'lg', 'xl'].includes(saved) ? saved : 'md';
    } catch {
      return 'md';
    }
  });
  const [showTransliteration, setShowTransliteration] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(PREF_TRANSLIT_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [selectedQari, setSelectedQari] = useState<QariCode>(() => {
    try {
      const saved = localStorage.getItem(PREF_QARI_KEY) as QariCode | null;
      return saved ?? '05';
    } catch {
      return '05';
    }
  });
  const [readingMode, setReadingMode] = useState<ReadingMode>(() => {
    try {
      const saved = localStorage.getItem(PREF_READING_MODE_KEY);
      return saved === 'mushaf' ? 'mushaf' : 'per-ayat';
    } catch {
      return 'per-ayat';
    }
  });
  const [basmalahText, setBasmalahText] = useState<string | null>(null);

  // Surah List State
  const [surahs, setSurahs] = useState<SurahSummary[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [listFetchNonce, setListFetchNonce] = useState(0);

  // Active Surah Detail State
  const [selectedSurahNumber, setSelectedSurahNumber] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(PREF_LAST_SURAH_KEY));
      return Number.isInteger(saved) && saved >= 1 && saved <= 114 ? saved : 1;
    } catch {
      return 1;
    }
  });
  const [surahDetail, setSurahDetail] = useState<SurahDetail | null>(null);
  const [isLoadingSurah, setIsLoadingSurah] = useState(true);
  const [surahError, setSurahError] = useState<string | null>(null);
  const [surahFetchNonce, setSurahFetchNonce] = useState(0);

  // Tafsir & Split Panel State
  const [activeTafsirAyah, setActiveTafsirAyah] = useState<number | null>(null);
  const [pendingScrollAyah, setPendingScrollAyah] = useState<number | null>(
    null,
  );
  const [tafsirData, setTafsirData] = useState<TafsirResponseData | null>(null);
  const [isLoadingTafsir, setIsLoadingTafsir] = useState(false);
  const [tafsirError, setTafsirError] = useState<string | null>(null);
  const [tafsirFetchNonce, setTafsirFetchNonce] = useState(0);

  // Mobile Drawer, Auto-Hiding Header, Quick Tools Popover & Search Modal State
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [mobileHeaderVisible, setMobileHeaderVisible] = useState(true);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [keywordSearchOpen, setKeywordSearchOpen] = useState(false);

  // Academic Productivity: Last Read, Bookmarks & Toast
  const [lastRead, setLastRead] = useState<LastReadMarker | null>(() => {
    try {
      return loadLastRead(localStorage);
    } catch {
      return null;
    }
  });
  const [bookmarks, setBookmarks] = useState<BookmarkedAyah[]>(() => {
    try {
      return loadBookmarks(localStorage);
    } catch {
      return [];
    }
  });
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // LocalStorage Notes Revision Trigger
  const [notesRevision, setNotesRevision] = useState(0);
  const [activeNoteDraft, setActiveNoteDraft] = useState('');

  // Audio State (single active <audio> instance)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeAudio, setActiveAudio] = useState<ActiveAudioState | null>(null);

  const mainScrollRef = useRef<HTMLElement | null>(null);
  const lastScrollTopRef = useRef(0);
  const mobileToolsRef = useRef<HTMLDivElement | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2400);
  }, []);

  // Sync Dark Mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(PREF_THEME_KEY, String(darkMode));
    } catch {
      // Ignore storage quota errors
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(PREF_FONT_KEY, arabicFontSize);
    } catch {
      // Ignore
    }
  }, [arabicFontSize]);

  useEffect(() => {
    try {
      localStorage.setItem(PREF_TRANSLIT_KEY, String(showTransliteration));
    } catch {
      // Ignore
    }
  }, [showTransliteration]);

  useEffect(() => {
    try {
      localStorage.setItem(PREF_QARI_KEY, selectedQari);
    } catch {
      // Ignore
    }
  }, [selectedQari]);

  useEffect(() => {
    try {
      localStorage.setItem(PREF_LAST_SURAH_KEY, String(selectedSurahNumber));
    } catch {
      // Ignore
    }
  }, [selectedSurahNumber]);

  useEffect(() => {
    try {
      localStorage.setItem(PREF_READING_MODE_KEY, readingMode);
    } catch {
      // Ignore
    }
  }, [readingMode]);

  // Fetch 114 Surah Index
  useEffect(() => {
    const controller = new AbortController();
    setIsLoadingList(true);
    setListError(null);

    fetchSurahList(controller.signal)
      .then((data) => {
        setSurahs(data);
        setIsLoadingList(false);
      })
      .catch((err: unknown) => {
        if ((err as Error).name === 'AbortError') return;
        setListError('Gagal memuat daftar 114 surah. Periksa koneksi internet.');
        setIsLoadingList(false);
      });

    return () => controller.abort();
  }, [listFetchNonce]);

  // Fetch Selected Surah Detail
  useEffect(() => {
    const controller = new AbortController();
    setIsLoadingSurah(true);
    setSurahError(null);

    fetchSurahDetail(selectedSurahNumber, controller.signal)
      .then((detail) => {
        setSurahDetail(detail);
        if (detail.nomor === 1 && detail.ayat[0]?.teksArab) {
          setBasmalahText(detail.ayat[0].teksArab);
        }
        setIsLoadingSurah(false);
      })
      .catch((err: unknown) => {
        if ((err as Error).name === 'AbortError') return;
        setSurahError('Gagal memuat ayat surah ini. Silakan coba lagi.');
        setIsLoadingSurah(false);
      });

    return () => controller.abort();
  }, [selectedSurahNumber, surahFetchNonce]);

  // Ensure Basmalah string is fetched dynamically from Surah 1 Ayat 1 if user starts on another surah
  useEffect(() => {
    if (basmalahText) return;
    const controller = new AbortController();
    fetchSurahDetail(1, controller.signal)
      .then((surah1) => {
        if (surah1.ayat[0]?.teksArab) {
          setBasmalahText(surah1.ayat[0].teksArab);
        }
      })
      .catch(() => {
        // Non-fatal fallback: Mushaf view simply omits centered Basmalah if Surah 1 hasn't loaded
      });
    return () => controller.abort();
  }, [basmalahText]);

  // Fetch Tafsir Kemenag whenever Tafsir panel is open for a surah
  useEffect(() => {
    if (activeTafsirAyah === null) return;
    if (tafsirData && tafsirData.nomor === selectedSurahNumber) return;

    const controller = new AbortController();
    setIsLoadingTafsir(true);
    setTafsirError(null);

    fetchSurahTafsir(selectedSurahNumber, controller.signal)
      .then((data) => {
        setTafsirData(data);
        setIsLoadingTafsir(false);
      })
      .catch((err: unknown) => {
        if ((err as Error).name === 'AbortError') return;
        setTafsirError('Gagal memuat Tafsir Kemenag untuk surah ini.');
        setIsLoadingTafsir(false);
      });

    return () => controller.abort();
  }, [activeTafsirAyah, selectedSurahNumber, tafsirData, tafsirFetchNonce]);

  // Scroll to specific ayah after surah loads (when navigating from All Notes)
  useEffect(() => {
    if (!isLoadingSurah && surahDetail && pendingScrollAyah !== null) {
      const targetEl = document.getElementById(`ayat-${pendingScrollAyah}`);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      setPendingScrollAyah(null);
    }
  }, [isLoadingSurah, surahDetail, pendingScrollAyah]);

  // Load current note draft whenever surah or activeTafsirAyah changes
  useEffect(() => {
    if (activeTafsirAyah === null) {
      setActiveNoteDraft('');
      return;
    }
    const key = getNoteStorageKey(selectedSurahNumber, activeTafsirAyah);
    try {
      setActiveNoteDraft(localStorage.getItem(key) ?? '');
    } catch {
      setActiveNoteDraft('');
    }
  }, [selectedSurahNumber, activeTafsirAyah]);

  // Close mobile quick-tools popover on outside pointer down or Escape
  useEffect(() => {
    if (!mobileToolsOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        mobileToolsRef.current &&
        !mobileToolsRef.current.contains(e.target as Node)
      ) {
        setMobileToolsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileToolsOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileToolsOpen]);

  // Audio & toast timer cleanup on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handleMainScroll = useCallback(() => {
    const el = mainScrollRef.current;
    if (!el) return;
    const currentTop = el.scrollTop;
    const delta = currentTop - lastScrollTopRef.current;
    lastScrollTopRef.current = currentTop;

    if (currentTop <= 32) {
      setMobileHeaderVisible(true);
      return;
    }
    if (delta > 8 && currentTop > 56) {
      setMobileHeaderVisible(false);
      setMobileToolsOpen(false);
    } else if (delta < -6) {
      setMobileHeaderVisible(true);
    }
  }, []);

  const stopCurrentAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }
    setActiveAudio(null);
  }, []);

  const playAudioUrl = useCallback(
    (meta: Omit<ActiveAudioState, 'isPlaying' | 'isLoading' | 'error'>) => {
      // Toggle pause/resume if clicking the exact same track
      if (
        activeAudio &&
        activeAudio.url === meta.url &&
        activeAudio.type === meta.type &&
        activeAudio.surahNumber === meta.surahNumber &&
        activeAudio.ayahNumber === meta.ayahNumber &&
        audioRef.current
      ) {
        if (activeAudio.isPlaying) {
          audioRef.current.pause();
          setActiveAudio((prev) =>
            prev ? { ...prev, isPlaying: false } : null,
          );
        } else {
          audioRef.current.play().catch(() => {
            setActiveAudio((prev) =>
              prev
                ? {
                    ...prev,
                    isPlaying: false,
                    error: 'Pemutaran audio diblokir browser.',
                  }
                : null,
            );
          });
          setActiveAudio((prev) =>
            prev ? { ...prev, isPlaying: true, error: null } : null,
          );
        }
        return;
      }

      // Stop previous audio before starting a new track
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }

      const audio = new Audio(meta.url);
      audioRef.current = audio;

      setActiveAudio({
        ...meta,
        isPlaying: false,
        isLoading: true,
        error: null,
      });

      audio.addEventListener('canplay', () => {
        setActiveAudio((prev) =>
          prev && prev.url === meta.url
            ? { ...prev, isLoading: false }
            : prev,
        );
      });

      audio.addEventListener('playing', () => {
        setActiveAudio((prev) =>
          prev && prev.url === meta.url
            ? { ...prev, isPlaying: true, isLoading: false, error: null }
            : prev,
        );
      });

      audio.addEventListener('pause', () => {
        setActiveAudio((prev) =>
          prev && prev.url === meta.url
            ? { ...prev, isPlaying: false }
            : prev,
        );
      });

      audio.addEventListener('ended', () => {
        setActiveAudio((prev) =>
          prev && prev.url === meta.url
            ? { ...prev, isPlaying: false, isLoading: false }
            : prev,
        );
      });

      audio.addEventListener('error', () => {
        setActiveAudio((prev) =>
          prev && prev.url === meta.url
            ? {
                ...prev,
                isPlaying: false,
                isLoading: false,
                error: 'Gagal memutar file audio murottal.',
              }
            : prev,
        );
      });

      audio.play().catch(() => {
        setActiveAudio((prev) =>
          prev && prev.url === meta.url
            ? {
                ...prev,
                isPlaying: false,
                isLoading: false,
                error: 'Audio tidak dapat diputar otomatis.',
              }
            : prev,
        );
      });
    },
    [activeAudio],
  );

  const handleToggleFullSurahAudio = useCallback(() => {
    if (!surahDetail) return;
    const url =
      surahDetail.audioFull[selectedQari] ??
      Object.values(surahDetail.audioFull)[0];
    if (!url) return;
    playAudioUrl({
      type: 'surah',
      surahNumber: surahDetail.nomor,
      url,
    });
  }, [surahDetail, selectedQari, playAudioUrl]);

  const handleToggleAyahAudio = useCallback(
    (ayah: AyahItem) => {
      if (!surahDetail) return;
      const url = ayah.audio[selectedQari] ?? Object.values(ayah.audio)[0];
      if (!url) return;
      playAudioUrl({
        type: 'ayah',
        surahNumber: surahDetail.nomor,
        ayahNumber: ayah.nomorAyat,
        url,
      });
    },
    [surahDetail, selectedQari, playAudioUrl],
  );

  const handleSelectSurah = useCallback(
    (surahNumber: number) => {
      if (surahNumber === selectedSurahNumber) return;
      stopCurrentAudio();
      setSelectedSurahNumber(surahNumber);
      setActiveTafsirAyah(null);
      setTafsirData(null);
      setTafsirError(null);
      setMobileHeaderVisible(true);
      lastScrollTopRef.current = 0;
      if (mainScrollRef.current) {
        mainScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [selectedSurahNumber, stopCurrentAudio],
  );

  const handleNavigateAyah = useCallback(
    (targetSurah: number, targetAyah: number, openTafsir: boolean = true) => {
      if (targetSurah !== selectedSurahNumber) {
        stopCurrentAudio();
        setSelectedSurahNumber(targetSurah);
        setTafsirData(null);
        setTafsirError(null);
        setPendingScrollAyah(targetAyah);
      } else {
        const targetEl = document.getElementById(`ayat-${targetAyah}`);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
      if (openTafsir) {
        setActiveTafsirAyah(targetAyah);
      } else {
        setActiveTafsirAyah(null);
      }
    },
    [selectedSurahNumber, stopCurrentAudio],
  );

  const handleCopyCitation = useCallback(
    async (ayah: AyahItem, format: CitationFormat) => {
      if (!surahDetail) return;
      const citation = formatAcademicCitation({
        teksArab: ayah.teksArab,
        teksIndonesia: ayah.teksIndonesia,
        surahNameLatin: surahDetail.namaLatin,
        surahNumber: surahDetail.nomor,
        ayahNumber: ayah.nomorAyat,
        format,
      });

      let copied = false;

      if (citation.html) {
        try {
          if (
            navigator.clipboard &&
            typeof navigator.clipboard.write === 'function' &&
            typeof ClipboardItem !== 'undefined'
          ) {
            const clipboardItem = new ClipboardItem({
              'text/plain': new Blob([citation.plain], { type: 'text/plain' }),
              'text/html': new Blob([citation.html], { type: 'text/html' }),
            });
            await navigator.clipboard.write([clipboardItem]);
            copied = true;
          }
        } catch {
          copied = false;
        }

        if (!copied) {
          try {
            const container = document.createElement('div');
            container.setAttribute('contenteditable', 'true');
            container.className = 'fixed -left-[9999px] top-0 opacity-0';
            container.innerHTML = citation.html;
            document.body.appendChild(container);
            const range = document.createRange();
            range.selectNodeContents(container);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
            copied = document.execCommand('copy');
            selection?.removeAllRanges();
            document.body.removeChild(container);
          } catch {
            copied = false;
          }
        }
      }

      if (!copied) {
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(citation.plain);
            copied = true;
          }
        } catch {
          copied = false;
        }
      }

      if (!copied) {
        try {
          const textarea = document.createElement('textarea');
          textarea.value = citation.plain;
          textarea.setAttribute('readonly', 'true');
          textarea.className = 'fixed -left-[9999px] top-0 opacity-0';
          document.body.appendChild(textarea);
          textarea.select();
          copied = document.execCommand('copy');
          document.body.removeChild(textarea);
        } catch {
          copied = false;
        }
      }

      const toastLabels: Record<CitationFormat, string> = {
        bodynote: 'Kutipan Bodynote berhasil disalin',
        'footnote-ayah': 'Ayat (utk Footnote) berhasil disalin',
        'footnote-ref': 'Rujukan Footnote (Rich Text) berhasil disalin',
      };

      showToast(
        copied ? toastLabels[format] : 'Gagal menyalin ke clipboard browser',
      );
    },
    [surahDetail, showToast],
  );

  const handleToggleBookmark = useCallback(
    (ayah: AyahItem) => {
      if (!surahDetail) return;
      const result = toggleBookmarkItem(bookmarks, {
        surahNumber: surahDetail.nomor,
        surahNameLatin: surahDetail.namaLatin,
        ayahNumber: ayah.nomorAyat,
        teksArab: ayah.teksArab,
        teksIndonesia: ayah.teksIndonesia,
      });
      setBookmarks(result.next);
      saveBookmarks(localStorage, result.next);
      showToast(
        result.added
          ? `QS. ${surahDetail.namaLatin}:${ayah.nomorAyat} disimpan ke Bookmark`
          : `Bookmark QS. ${surahDetail.namaLatin}:${ayah.nomorAyat} dihapus`,
      );
    },
    [surahDetail, bookmarks, showToast],
  );

  const handleRemoveBookmark = useCallback(
    (bookmark: BookmarkedAyah) => {
      const next = bookmarks.filter((item) => item.key !== bookmark.key);
      setBookmarks(next);
      saveBookmarks(localStorage, next);
      showToast(
        `Bookmark QS. ${bookmark.surahNameLatin}:${bookmark.ayahNumber} dihapus`,
      );
    },
    [bookmarks, showToast],
  );

  const handleMarkLastRead = useCallback(
    (ayah: AyahItem) => {
      if (!surahDetail) return;
      const marker: LastReadMarker = {
        surahNumber: surahDetail.nomor,
        surahNameLatin: surahDetail.namaLatin,
        ayahNumber: ayah.nomorAyat,
        updatedAt: new Date().toISOString(),
      };
      setLastRead(marker);
      saveLastRead(localStorage, marker);
      showToast(
        `QS. ${surahDetail.namaLatin}:${ayah.nomorAyat} ditandai Terakhir Dibaca`,
      );
    },
    [surahDetail, showToast],
  );

  const handleChangeNote = useCallback(
    (surahNum: number, ayahNum: number, value: string) => {
      const key = getNoteStorageKey(surahNum, ayahNum);
      setActiveNoteDraft(value);
      try {
        if (value.trim() === '') {
          localStorage.removeItem(key);
        } else {
          localStorage.setItem(key, value);
        }
      } catch {
        // Ignore storage errors
      }
      setNotesRevision((r) => r + 1);
    },
    [],
  );

  const surahNamesMap = useMemo(() => {
    const map: Record<number, string> = {};
    for (const s of surahs) {
      map[s.nomor] = s.namaLatin;
    }
    if (surahDetail) {
      map[surahDetail.nomor] = surahDetail.namaLatin;
    }
    return map;
  }, [surahs, surahDetail]);

  const allSavedNotes = useMemo(() => {
    void notesRevision;
    try {
      return collectSavedNotes(localStorage);
    } catch {
      return [];
    }
  }, [notesRevision]);

  const savedNoteKeysSet = useMemo(() => {
    return new Set(allSavedNotes.map((n) => n.key));
  }, [allSavedNotes]);

  const handleExportNotes = useCallback(() => {
    const notes = collectSavedNotes(localStorage);
    const content = formatNotesForExport(notes, surahNamesMap, new Date());
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `catatan-tafsir-iat-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, [surahNamesMap]);

  const bookmarkedKeysSet = useMemo(() => {
    return new Set(bookmarks.map((b) => b.key));
  }, [bookmarks]);

  const activeAyahObj = useMemo(() => {
    if (!surahDetail || activeTafsirAyah === null) return undefined;
    return surahDetail.ayat.find((a) => a.nomorAyat === activeTafsirAyah);
  }, [surahDetail, activeTafsirAyah]);

  return (
    <div className="flex h-dvh flex-col overflow-hidden overflow-x-hidden bg-[#FAF8F5] text-[#1C1917] dark:bg-[#0D1311] dark:text-[#EDEAE2]">
      {/* Top Workspace Bar: Compact Auto-Hiding 2-Row Header on Mobile (< md), Single Row on Desktop */}
      <header
        data-testid="app-header"
        data-mobile-visible={mobileHeaderVisible ? 'true' : 'false'}
        className={`fixed inset-x-0 top-0 z-30 shrink-0 border-b border-stone-200/90 bg-white/95 transition-transform duration-200 md:static md:translate-y-0 dark:border-emerald-950/70 dark:bg-[#111916]/95 ${
          mobileHeaderVisible ? 'translate-y-0' : '-translate-y-full'
        }`}
      >
        {/* Row 1: Primary Brand, Mobile Drawer Trigger & Compact Actions */}
        <div className="flex h-13 items-center justify-between gap-2 px-3 sm:px-5 md:h-14">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileToolsOpen(false);
                setMobileSidebarOpen(true);
              }}
              aria-label="Buka daftar surah"
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#065F46]/30 bg-[#065F46]/[0.06] px-2.5 text-xs font-semibold text-[#065F46] transition-colors hover:bg-[#065F46]/12 lg:hidden dark:border-emerald-700/60 dark:bg-emerald-950/50 dark:text-emerald-300"
            >
              <Menu className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Daftar Surah</span>
            </button>

            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex min-w-0 items-center gap-2 whitespace-nowrap text-stone-900 dark:text-stone-50"
            >
              <BookMarked
                className="hidden h-5 w-5 shrink-0 text-[#065F46] sm:block dark:text-emerald-400"
                aria-hidden="true"
              />
              <span className="font-display text-sm font-semibold tracking-tight sm:text-base md:text-lg">
                <span className="sm:hidden">Mushaf</span>
                <span className="hidden sm:inline">
                  Mushaf &amp; Tafsir
                  <span className="hidden md:inline"> Digital</span>
                </span>
              </span>
            </a>
          </div>

          {/* Mobile Compact Top-Right Action Icons (< 768px) */}
          <div
            ref={mobileToolsRef}
            className="relative flex shrink-0 items-center gap-1.5 md:hidden"
          >
            <button
              type="button"
              onClick={() => {
                setMobileToolsOpen(false);
                setKeywordSearchOpen(true);
              }}
              aria-label="Cari Kata Kunci Ayat"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#065F46]/30 bg-white text-[#065F46] active:bg-[#065F46]/10 dark:border-emerald-700/60 dark:bg-[#131C19] dark:text-emerald-300"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setMobileToolsOpen((prev) => !prev)}
              aria-expanded={mobileToolsOpen}
              aria-haspopup="menu"
              aria-label="Pengaturan font dan alat bacaan"
              className={`inline-flex h-9 items-center gap-1 rounded-lg border px-2 text-xs font-semibold transition-colors ${
                mobileToolsOpen
                  ? 'border-[#065F46] bg-[#065F46] text-white dark:border-emerald-500 dark:bg-emerald-600'
                  : 'border-stone-200 bg-white text-stone-700 active:bg-stone-100 dark:border-emerald-900/60 dark:bg-[#131C19] dark:text-stone-200'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="text-[11px]">Aa</span>
            </button>

            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={
                darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'
              }
              aria-pressed={darkMode}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 active:bg-stone-100 dark:border-emerald-900/60 dark:bg-[#131C19] dark:text-stone-200"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-amber-300" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {mobileToolsOpen && (
              <div
                role="menu"
                aria-label="Pengaturan bacaan mobile"
                className="absolute top-full right-0 z-40 mt-2 w-64 rounded-xl border border-stone-200 bg-white p-3 shadow-xl dark:border-emerald-900/70 dark:bg-[#131C19]"
              >
                <div className="mb-3">
                  <p className="mb-1.5 text-[11px] font-semibold text-stone-500 dark:text-stone-400">
                    Ukuran Huruf Arab
                  </p>
                  <div
                    role="group"
                    aria-label="Ukuran huruf Arab mobile"
                    className="grid grid-cols-4 gap-1 rounded-lg bg-[#FAF8F5] p-1 dark:bg-[#0D1311]"
                  >
                    {ARABIC_FONT_PRESETS.map((preset) => {
                      const active = arabicFontSize === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setArabicFontSize(preset.id)}
                          aria-pressed={active}
                          aria-label={`Ukuran huruf Arab ${preset.label} mobile`}
                          className={`min-h-[36px] rounded-md text-xs font-semibold transition-colors ${
                            active
                              ? 'bg-[#065F46] text-white dark:bg-emerald-600'
                              : 'text-stone-600 hover:text-stone-900 dark:text-stone-300'
                          }`}
                        >
                          {preset.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {readingMode === 'per-ayat' && (
                  <button
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={showTransliteration}
                    onClick={() => setShowTransliteration((prev) => !prev)}
                    className="mb-2 flex min-h-[40px] w-full items-center justify-between rounded-lg border border-stone-200 bg-[#FAF8F5] px-3 text-xs font-medium text-stone-700 dark:border-emerald-900/60 dark:bg-[#0D1311] dark:text-stone-200"
                  >
                    <span>Transliterasi Latin</span>
                    <span
                      className={`text-[11px] font-semibold ${
                        showTransliteration
                          ? 'text-[#065F46] dark:text-emerald-300'
                          : 'text-stone-400'
                      }`}
                    >
                      {showTransliteration ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </button>
                )}

                <div className="space-y-1.5 border-t border-stone-100 pt-2 dark:border-emerald-950/70">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMobileToolsOpen(false);
                      setKeywordSearchOpen(true);
                    }}
                    className="flex min-h-[40px] w-full items-center gap-2 rounded-lg px-2.5 text-left text-xs font-semibold text-[#065F46] hover:bg-[#065F46]/[0.07] dark:text-emerald-300 dark:hover:bg-emerald-500/15"
                  >
                    <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Cari Kata Kunci Ayat</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMobileToolsOpen(false);
                      handleExportNotes();
                    }}
                    className="flex min-h-[40px] w-full items-center gap-2 rounded-lg px-2.5 text-left text-xs font-medium text-stone-700 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-[#192420]"
                  >
                    <Download
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Export Catatan ({allSavedNotes.length}) .txt</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Desktop & Tablet Reading Controls (>= 768px) */}
          <div className="hidden shrink-0 items-center gap-2 md:flex lg:gap-2.5">
            {/* Reading Mode Toggle: Mode Per Ayat vs Mode Mushaf */}
            <div
              role="group"
              aria-label="Mode tampilan bacaan"
              className="flex items-center gap-0.5 rounded-lg border border-stone-200/90 bg-[#FAF8F5] p-0.5 dark:border-emerald-900/60 dark:bg-[#0D1311]"
            >
              <button
                type="button"
                onClick={() => setReadingMode('per-ayat')}
                aria-pressed={readingMode === 'per-ayat'}
                className={`min-h-[32px] whitespace-nowrap rounded-md px-2.5 text-xs font-semibold transition-colors ${
                  readingMode === 'per-ayat'
                    ? 'bg-[#065F46] text-white dark:bg-emerald-600'
                    : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white'
                }`}
              >
                Mode Per Ayat
              </button>
              <button
                type="button"
                onClick={() => setReadingMode('mushaf')}
                aria-pressed={readingMode === 'mushaf'}
                className={`min-h-[32px] whitespace-nowrap rounded-md px-2.5 text-xs font-semibold transition-colors ${
                  readingMode === 'mushaf'
                    ? 'bg-[#065F46] text-white dark:bg-emerald-600'
                    : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white'
                }`}
              >
                Mode Mushaf
              </button>
            </div>

            {/* Arabic Font Size Segmented Control */}
            <div
              role="group"
              aria-label="Ukuran huruf Arab"
              className="flex items-center gap-0.5 rounded-lg border border-stone-200/90 bg-[#FAF8F5] p-0.5 dark:border-emerald-900/60 dark:bg-[#0D1311]"
            >
              {ARABIC_FONT_PRESETS.map((preset) => {
                const active = arabicFontSize === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setArabicFontSize(preset.id)}
                    aria-pressed={active}
                    aria-label={`Ukuran huruf Arab ${preset.label}`}
                    className={`min-h-[32px] min-w-[32px] whitespace-nowrap rounded-md px-2 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#065F46] text-white dark:bg-emerald-600'
                        : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white'
                    }`}
                  >
                    {preset.shortLabel}
                  </button>
                );
              })}
            </div>

            {/* Transliteration Toggle */}
            {readingMode === 'per-ayat' && (
              <button
                type="button"
                onClick={() => setShowTransliteration((prev) => !prev)}
                aria-pressed={showTransliteration}
                className={`inline-flex min-h-[38px] items-center whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors lg:px-3 ${
                  showTransliteration
                    ? 'border-[#065F46]/40 bg-[#065F46]/10 text-[#065F46] dark:border-emerald-500/45 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50 dark:border-emerald-900/60 dark:bg-[#131C19] dark:text-stone-300'
                }`}
              >
                Transliterasi
              </button>
            )}

            {/* Keyword Search Modal Trigger */}
            <button
              type="button"
              onClick={() => setKeywordSearchOpen(true)}
              aria-label="Cari Kata Kunci Ayat"
              className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#065F46]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#065F46] transition-colors hover:bg-[#065F46]/[0.06] dark:border-emerald-700/60 dark:bg-[#131C19] dark:text-emerald-300 dark:hover:bg-[#192420]"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cari Kata Kunci</span>
            </button>

            {/* Export Notes Quick Action */}
            <button
              type="button"
              onClick={handleExportNotes}
              aria-label="Export Catatan (.txt)"
              className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-50 dark:border-emerald-900/60 dark:bg-[#131C19] dark:text-stone-200 dark:hover:bg-[#192420]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export ({allSavedNotes.length})</span>
            </button>

            {/* Dark Mode Toggle */}
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={
                darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'
              }
              aria-pressed={darkMode}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 transition-colors hover:bg-stone-100 dark:border-emerald-900/60 dark:bg-[#131C19] dark:text-stone-200 dark:hover:bg-[#192420]"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-amber-300" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Row 2 (Mobile Only): Compact Mode Switcher & Current Surah Context */}
        <div className="flex items-center justify-between gap-2 border-t border-stone-100 px-3 py-1.5 md:hidden dark:border-emerald-950/60">
          <div
            role="group"
            aria-label="Mode tampilan bacaan mobile"
            className="flex items-center gap-0.5 rounded-md bg-[#FAF8F5] p-0.5 dark:bg-[#0D1311]"
          >
            <button
              type="button"
              onClick={() => setReadingMode('per-ayat')}
              aria-pressed={readingMode === 'per-ayat'}
              className={`min-h-[30px] whitespace-nowrap rounded px-2.5 text-[11px] font-semibold ${
                readingMode === 'per-ayat'
                  ? 'bg-[#065F46] text-white dark:bg-emerald-600'
                  : 'text-stone-600 dark:text-stone-300'
              }`}
            >
              Mode Per Ayat
            </button>
            <button
              type="button"
              onClick={() => setReadingMode('mushaf')}
              aria-pressed={readingMode === 'mushaf'}
              className={`min-h-[30px] whitespace-nowrap rounded px-2.5 text-[11px] font-semibold ${
                readingMode === 'mushaf'
                  ? 'bg-[#065F46] text-white dark:bg-emerald-600'
                  : 'text-stone-600 dark:text-stone-300'
              }`}
            >
              Mode Mushaf
            </button>
          </div>

          {surahDetail && (
            <span className="truncate text-[11px] font-medium text-stone-500 tabular-nums dark:text-stone-400">
              QS. {surahDetail.namaLatin} ({surahDetail.nomor})
            </span>
          )}
        </div>
      </header>

      {/* Main 3-Pane Academic Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Sidebar: 114 Surah Index, Terakhir Dibaca & Bookmark */}
        <SurahSidebar
          surahs={surahs}
          selectedSurahNumber={selectedSurahNumber}
          isLoading={isLoadingList}
          error={listError}
          lastRead={lastRead}
          bookmarks={bookmarks}
          onRetry={() => setListFetchNonce((n) => n + 1)}
          onSelectSurah={handleSelectSurah}
          onJumpToAyah={handleNavigateAyah}
          onRemoveBookmark={handleRemoveBookmark}
          onOpenKeywordSearch={() => setKeywordSearchOpen(true)}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        {/* Center Main Reading & Analysis Workspace */}
        <main
          ref={mainScrollRef}
          onScroll={handleMainScroll}
          className="scholar-scroll min-w-0 flex-1 overflow-y-auto overflow-x-hidden px-3 pt-[102px] pb-6 sm:px-5 md:px-7 md:py-7"
        >
          <div className="mx-auto max-w-3xl space-y-4 sm:space-y-5">

            {isLoadingSurah && (
              <div className="space-y-4" aria-busy="true">
                <div className="h-48 animate-pulse rounded-xl border border-stone-200 bg-white/80 dark:border-emerald-950/70 dark:bg-[#131C19]/80" />
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-44 animate-pulse rounded-xl border border-stone-200 bg-white/80 dark:border-emerald-950/70 dark:bg-[#131C19]/80"
                  />
                ))}
              </div>
            )}

            {!isLoadingSurah && surahError && (
              <div className="rounded-xl border border-red-200 bg-red-50/70 p-8 text-center dark:border-red-900/50 dark:bg-red-950/30">
                <p className="text-sm font-medium text-red-800 dark:text-red-200">
                  {surahError}
                </p>
                <button
                  type="button"
                  onClick={() => setSurahFetchNonce((n) => n + 1)}
                  className="mt-4 rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
                >
                  Muat Ulang Surah
                </button>
              </div>
            )}

            {!isLoadingSurah && !surahError && surahDetail && (
              <>
                <SurahHeader
                  surah={surahDetail}
                  selectedQari={selectedQari}
                  onChangeQari={setSelectedQari}
                  activeAudio={activeAudio}
                  onToggleFullSurahAudio={handleToggleFullSurahAudio}
                />

                {/* Reading View: Mode Per Ayat vs Mode Mushaf */}
                {readingMode === 'mushaf' ? (
                  <MushafView
                    surahNumber={surahDetail.nomor}
                    surahNameLatin={surahDetail.namaLatin}
                    surahNameArabic={surahDetail.nama}
                    ayat={surahDetail.ayat}
                    basmalahText={basmalahText}
                    arabicFontSize={arabicFontSize}
                    activeTafsirAyah={activeTafsirAyah}
                    savedNoteKeys={savedNoteKeysSet}
                    onSelectAyah={(ayahNum) => setActiveTafsirAyah(ayahNum)}
                  />
                ) : (
                  <div className="space-y-4">
                    {surahDetail.ayat.map((ayah) => {
                      const key = getNoteStorageKey(
                        surahDetail.nomor,
                        ayah.nomorAyat,
                      );
                      return (
                        <AyahCard
                          key={ayah.nomorAyat}
                          surahNumber={surahDetail.nomor}
                          ayah={ayah}
                          arabicFontSize={arabicFontSize}
                          showTransliteration={showTransliteration}
                          isTafsirSelected={activeTafsirAyah === ayah.nomorAyat}
                          hasSavedNote={savedNoteKeysSet.has(key)}
                          isBookmarked={bookmarkedKeysSet.has(key)}
                          isLastRead={
                            lastRead?.surahNumber === surahDetail.nomor &&
                            lastRead?.ayahNumber === ayah.nomorAyat
                          }
                          activeAudio={activeAudio}
                          onToggleAyahAudio={handleToggleAyahAudio}
                          onOpenTafsir={(ayahNum) => setActiveTafsirAyah(ayahNum)}
                          onCopyCitation={handleCopyCitation}
                          onToggleBookmark={handleToggleBookmark}
                          onMarkLastRead={handleMarkLastRead}
                        />
                      );
                    })}
                  </div>
                )}

                {/* Prev / Next Surah Footer Navigation */}
                <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200/90 pt-5 pb-6 dark:border-emerald-950/70">
                  {surahDetail.suratSebelumnya ? (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelectSurah(
                          surahDetail.suratSebelumnya
                            ? surahDetail.suratSebelumnya.nomor
                            : 1,
                        )
                      }
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-stone-700 transition-colors hover:border-stone-300 hover:bg-stone-50 dark:border-emerald-900/60 dark:bg-[#131C19] dark:text-stone-200 dark:hover:bg-[#192420]"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      <span>
                        Sebelumnya: {surahDetail.suratSebelumnya.namaLatin}
                      </span>
                    </button>
                  ) : (
                    <span />
                  )}

                  {surahDetail.suratSelanjutnya ? (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelectSurah(
                          surahDetail.suratSelanjutnya
                            ? surahDetail.suratSelanjutnya.nomor
                            : 114,
                        )
                      }
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#065F46]/30 bg-white px-4 py-2 text-xs font-semibold text-[#065F46] transition-colors hover:bg-[#065F46]/[0.06] dark:border-emerald-700/60 dark:bg-[#131C19] dark:text-emerald-300 dark:hover:bg-emerald-950/60"
                    >
                      <span>
                        Berikutnya: {surahDetail.suratSelanjutnya.namaLatin}
                      </span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ) : (
                    <span />
                  )}
                </footer>
              </>
            )}
          </div>
        </main>

        {/* Right Split Panel / Mobile Drawer: Tafsir Kemenag & Academic Notes */}
        {activeTafsirAyah !== null && surahDetail && (
          <TafsirPanel
            surahNumber={surahDetail.nomor}
            surahNameLatin={surahDetail.namaLatin}
            totalAyat={surahDetail.jumlahAyat}
            ayahNumber={activeTafsirAyah}
            ayah={activeAyahObj}
            tafsirData={tafsirData}
            isLoadingTafsir={isLoadingTafsir}
            tafsirError={tafsirError}
            onRetryTafsir={() => {
              setTafsirData(null);
              setTafsirFetchNonce((n) => n + 1);
            }}
            noteText={activeNoteDraft}
            allSavedNotes={allSavedNotes}
            surahNamesMap={surahNamesMap}
            activeAudio={activeAudio}
            isBookmarked={bookmarkedKeysSet.has(
              getNoteStorageKey(surahDetail.nomor, activeTafsirAyah),
            )}
            isLastRead={
              lastRead?.surahNumber === surahDetail.nomor &&
              lastRead?.ayahNumber === activeTafsirAyah
            }
            onToggleAyahAudio={handleToggleAyahAudio}
            onCopyCitation={handleCopyCitation}
            onToggleBookmark={handleToggleBookmark}
            onMarkLastRead={handleMarkLastRead}
            onChangeNote={handleChangeNote}
            onExportNotes={handleExportNotes}
            onNavigateAyah={(targetSurah, targetAyah) =>
              handleNavigateAyah(targetSurah, targetAyah, true)
            }
            onClose={() => setActiveTafsirAyah(null)}
          />
        )}
      </div>

      {/* Keyword Translation Search Modal */}
      <KeywordSearchModal
        open={keywordSearchOpen}
        onClose={() => setKeywordSearchOpen(false)}
        onSelectResult={(surahNum, ayahNum) =>
          handleNavigateAyah(surahNum, ayahNum, true)
        }
      />

      {/* Brief Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4"
        >
          <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-700/40 bg-[#065F46] px-4 py-2.5 text-xs font-semibold text-white shadow-lg dark:border-emerald-500/40 dark:bg-emerald-700">
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}
    </div>
  );
}
