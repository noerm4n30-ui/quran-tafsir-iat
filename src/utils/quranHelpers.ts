import type {
  BookmarkedAyah,
  CachedSurahTranslations,
  CitationFormat,
  CitationPayload,
  KeywordSearchResult,
  LastReadMarker,
  SavedStudyNote,
  SnippetSegment,
  SurahSummary,
} from '../types/quran';

export interface StorageLike {
  length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * Maps equran.id `tempatTurun` ("Mekah" | "Madinah") to standard IAT terminology.
 */
export function formatClassification(tempatTurun: string): 'Makkiyah' | 'Madaniyah' {
  const normalized = tempatTurun.trim().toLowerCase();
  if (normalized === 'madinah' || normalized === 'madaniyah') {
    return 'Madaniyah';
  }
  return 'Makkiyah';
}

/**
 * Safely converts equran.id HTML description strings (containing <br> and <i>)
 * into clean plain-text paragraphs without using dangerouslySetInnerHTML.
 */
export function sanitizeSurahDescription(rawHtml: string): string[] {
  if (!rawHtml) return [];
  const withBreaks = rawHtml
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n');
  const stripped = withBreaks
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>');

  return stripped
    .split(/\n+/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

/**
 * Splits Tafsir Kemenag text into clean paragraphs.
 */
export function splitTafsirParagraphs(teks: string): string[] {
  if (!teks) return [];
  return teks
    .split(/\n\s*\n|\r\n\r\n/)
    .map((p) => p.replace(/\s*\n\s*/g, ' ').trim())
    .filter(Boolean);
}

/**
 * Normalizes a surah query string so "al fatihah", "Al-Fatihah", and "alfatihah" match seamlessly.
 */
function normalizeSearchToken(value: string): string {
  return value
    .toLowerCase()
    .replace(/['’`-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function filterSurahs(surahs: SurahSummary[], query: string): SurahSummary[] {
  const trimmed = query.trim();
  if (!trimmed) return surahs;

  const numericQuery = Number(trimmed);
  const isPureNumber = /^\d+$/.test(trimmed) && Number.isFinite(numericQuery);
  const normalizedQuery = normalizeSearchToken(trimmed);
  const compactQuery = normalizedQuery.replace(/\s+/g, '');

  return surahs.filter((surah) => {
    if (isPureNumber && surah.nomor === numericQuery) {
      return true;
    }
    if (String(surah.nomor).includes(trimmed)) {
      return true;
    }
    const latinNorm = normalizeSearchToken(surah.namaLatin);
    const latinCompact = latinNorm.replace(/\s+/g, '');
    const artiNorm = normalizeSearchToken(surah.arti);
    const classification = formatClassification(surah.tempatTurun).toLowerCase();

    return (
      latinNorm.includes(normalizedQuery) ||
      latinCompact.includes(compactQuery) ||
      artiNorm.includes(normalizedQuery) ||
      surah.nama.includes(trimmed) ||
      classification.includes(normalizedQuery)
    );
  });
}

/**
 * Builds the exact localStorage key requested: "surah:ayat" (e.g., "1:1", "36:82").
 */
export function getNoteStorageKey(surahNumber: number, ayahNumber: number): string {
  return `${surahNumber}:${ayahNumber}`;
}

/**
 * Parses a "surah:ayat" key strictly; ignores unrelated localStorage entries.
 */
export function parseNoteStorageKey(
  key: string,
): { surahNumber: number; ayahNumber: number } | null {
  const match = /^(\d+):(\d+)$/.exec(key.trim());
  if (!match) return null;
  const surahNumber = Number(match[1]);
  const ayahNumber = Number(match[2]);
  if (
    !Number.isInteger(surahNumber) ||
    !Number.isInteger(ayahNumber) ||
    surahNumber < 1 ||
    surahNumber > 114 ||
    ayahNumber < 1
  ) {
    return null;
  }
  return { surahNumber, ayahNumber };
}

/**
 * Reads all non-empty academic notes from a Storage-compatible store sorted by Surah then Ayah.
 */
export function collectSavedNotes(storage: StorageLike): SavedStudyNote[] {
  const notes: SavedStudyNote[] = [];
  for (let i = 0; i < storage.length; i += 1) {
    const key = storage.key(i);
    if (!key) continue;
    const parsed = parseNoteStorageKey(key);
    if (!parsed) continue;
    const raw = storage.getItem(key);
    if (!raw || !raw.trim()) continue;
    notes.push({
      key,
      surahNumber: parsed.surahNumber,
      ayahNumber: parsed.ayahNumber,
      content: raw,
    });
  }

  notes.sort((a, b) => {
    if (a.surahNumber !== b.surahNumber) {
      return a.surahNumber - b.surahNumber;
    }
    return a.ayahNumber - b.ayahNumber;
  });

  return notes;
}

/**
 * Formats all saved academic notes into a clean plain-text (.txt) export document.
 */
export function formatNotesForExport(
  notes: SavedStudyNote[],
  surahNames: Record<number, string>,
  exportedAt: Date = new Date(),
): string {
  const headerLines = [
    '====================================================================',
    "ARSIP CATATAN ANALISIS TAFSIR — STUDI ILMU AL-QUR'AN & TAFSIR (IAT)",
    `Diekspor pada: ${exportedAt.toLocaleString('id-ID', {
      dateStyle: 'full',
      timeStyle: 'short',
    })}`,
    `Total Catatan: ${notes.length}`,
    '====================================================================',
    '',
  ];

  if (notes.length === 0) {
    return [
      ...headerLines,
      'Belum ada catatan analisis yang tersimpan.',
    ].join('\n');
  }

  const bodyLines = notes.flatMap((note) => {
    const surahTitle = surahNames[note.surahNumber]
      ? `QS. ${surahNames[note.surahNumber]} (${note.surahNumber}:${note.ayahNumber})`
      : `QS. Surah ke-${note.surahNumber} (${note.surahNumber}:${note.ayahNumber})`;

    return [
      `[${note.key}] ${surahTitle}`,
      '--------------------------------------------------------------------',
      note.content.trim(),
      '',
      '',
    ];
  });

  return [...headerLines, ...bodyLines].join('\n').trimEnd() + '\n';
}

/**
 * Converts Western digits into Arabic-Indic digits for verse markers.
 */
export function toArabicDigits(num: number): string {
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num)
    .split('')
    .map((ch) => arabicDigits[Number(ch)] ?? ch)
    .join('');
}

/**
 * Strips all HTML tags (e.g. <i>, <b>, <br>) and decodes HTML entities into clean plain text.
 */
export function cleanHtml(text: string): string {
  if (!text) return '';

  const withSpacing = text
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|div|li|blockquote|h[1-6])>/gi, ' ');

  const withoutTags = withSpacing.replace(/<[^>]*>/g, '');

  const namedEntities: Record<string, string> = {
    '&nbsp;': ' ',
    '&amp;': '&',
    '&quot;': '"',
    '&#39;': "'",
    '&apos;': "'",
    '&lt;': '<',
    '&gt;': '>',
    '&lsquo;': '‘',
    '&rsquo;': '’',
    '&ldquo;': '“',
    '&rdquo;': '”',
    '&ndash;': '–',
    '&mdash;': '—',
    '&hellip;': '…',
  };

  const decoded = withoutTags
    .replace(
      /&(nbsp|amp|quot|apos|lt|gt|lsquo|rsquo|ldquo|rdquo|ndash|mdash|hellip|#39);/gi,
      (entity) => namedEntities[entity.toLowerCase()] ?? entity,
    )
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : '';
    });

  return decoded.replace(/\s+/g, ' ').trim();
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Formats an ayah for academic citation & Microsoft Word workflows:
 * - bodynote: Arabic + verse marker + quoted clean translation + (QS. Surah [N]: Ayah).
 * - footnote-ayah: Arabic + verse marker + quoted clean translation (ready to paste before Ctrl+Alt+F).
 * - footnote-ref: Plain & Rich Text (text/html) footnote reference with italicized book title.
 */
export function formatAcademicCitation(params: {
  teksArab: string;
  teksIndonesia: string;
  surahNameLatin: string;
  surahNumber: number;
  ayahNumber: number;
  format?: CitationFormat;
}): CitationPayload {
  const arabic = cleanHtml(params.teksArab);
  const translation = cleanHtml(params.teksIndonesia);
  const surahName = cleanHtml(params.surahNameLatin);
  const arabicMarker = `۝${toArabicDigits(params.ayahNumber)}`;
  const format = params.format ?? 'bodynote';

  if (format === 'footnote-ayah') {
    return {
      plain: [`${arabic} ${arabicMarker}`, `"${translation}"`].join('\n'),
    };
  }

  if (format === 'footnote-ref') {
    const plain = `QS. ${surahName} [${params.surahNumber}]: ${params.ayahNumber}. Lihat Kementerian Agama RI, Al-Qur’an dan Terjemahannya: Edisi Penyempurnaan 2019 (Jakarta: Lajnah Pentashihan Mushaf Al-Qur’an, 2019).`;
    const html = `QS. ${escapeHtml(surahName)} [${params.surahNumber}]: ${params.ayahNumber}. Lihat Kementerian Agama RI, <i>Al-Qur’an dan Terjemahannya: Edisi Penyempurnaan 2019</i> (Jakarta: Lajnah Pentashihan Mushaf Al-Qur’an, 2019).`;
    return { plain, html };
  }

  return {
    plain: [
      `${arabic} ${arabicMarker}`,
      `"${translation}" (QS. ${surahName} [${params.surahNumber}]: ${params.ayahNumber}).`,
    ].join('\n'),
  };
}

export const LAST_READ_STORAGE_KEY = 'iat_last_read';
export const BOOKMARKS_STORAGE_KEY = 'iat_bookmarks';
export const TRANSLATION_CACHE_PREFIX = 'iat_trans_cache_v1_';

export function loadLastRead(storage: StorageLike): LastReadMarker | null {
  try {
    const raw = storage.getItem(LAST_READ_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastReadMarker>;
    if (
      typeof parsed.surahNumber === 'number' &&
      Number.isInteger(parsed.surahNumber) &&
      parsed.surahNumber >= 1 &&
      parsed.surahNumber <= 114 &&
      typeof parsed.ayahNumber === 'number' &&
      Number.isInteger(parsed.ayahNumber) &&
      parsed.ayahNumber >= 1 &&
      typeof parsed.surahNameLatin === 'string'
    ) {
      return {
        surahNumber: parsed.surahNumber,
        surahNameLatin: parsed.surahNameLatin,
        ayahNumber: parsed.ayahNumber,
        updatedAt:
          typeof parsed.updatedAt === 'string'
            ? parsed.updatedAt
            : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveLastRead(
  storage: StorageLike,
  marker: LastReadMarker,
): void {
  try {
    storage.setItem(LAST_READ_STORAGE_KEY, JSON.stringify(marker));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadBookmarks(storage: StorageLike): BookmarkedAyah[] {
  try {
    const raw = storage.getItem(BOOKMARKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is BookmarkedAyah =>
        Boolean(item) &&
        typeof item.key === 'string' &&
        typeof item.surahNumber === 'number' &&
        typeof item.surahNameLatin === 'string' &&
        typeof item.ayahNumber === 'number' &&
        typeof item.teksIndonesia === 'string',
    );
  } catch {
    return [];
  }
}

export function toggleBookmarkItem(
  current: BookmarkedAyah[],
  candidate: Omit<BookmarkedAyah, 'key' | 'savedAt'>,
  nowIso: string = new Date().toISOString(),
): { next: BookmarkedAyah[]; added: boolean } {
  const key = getNoteStorageKey(candidate.surahNumber, candidate.ayahNumber);
  const exists = current.some((item) => item.key === key);
  if (exists) {
    return {
      next: current.filter((item) => item.key !== key),
      added: false,
    };
  }
  const entry: BookmarkedAyah = {
    ...candidate,
    key,
    savedAt: nowIso,
  };
  return {
    next: [entry, ...current],
    added: true,
  };
}

export function saveBookmarks(
  storage: StorageLike,
  bookmarks: BookmarkedAyah[],
): void {
  try {
    storage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(bookmarks));
  } catch {
    // Ignore storage quota errors
  }
}

export function getTranslationCacheKey(surahNumber: number): string {
  return `${TRANSLATION_CACHE_PREFIX}${surahNumber}`;
}

export function loadCachedSurahTranslations(
  storage: StorageLike,
  surahNumber: number,
): CachedSurahTranslations | null {
  try {
    const raw = storage.getItem(getTranslationCacheKey(surahNumber));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedSurahTranslations>;
    if (
      typeof parsed.nomor === 'number' &&
      typeof parsed.namaLatin === 'string' &&
      Array.isArray(parsed.ayat)
    ) {
      return parsed as CachedSurahTranslations;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCachedSurahTranslations(
  storage: StorageLike,
  data: CachedSurahTranslations,
): void {
  try {
    const compact: CachedSurahTranslations = {
      nomor: data.nomor,
      namaLatin: data.namaLatin,
      ayat: data.ayat.map((a) => ({
        nomorAyat: a.nomorAyat,
        teksIndonesia: a.teksIndonesia,
      })),
    };
    storage.setItem(
      getTranslationCacheKey(data.nomor),
      JSON.stringify(compact),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function searchSurahTranslations(
  surah: CachedSurahTranslations,
  query: string,
): KeywordSearchResult[] {
  const normalizedQuery = query.trim().toLowerCase();
  if (normalizedQuery.length < 3) return [];

  const matches: KeywordSearchResult[] = [];
  for (const ayah of surah.ayat) {
    if (ayah.teksIndonesia.toLowerCase().includes(normalizedQuery)) {
      matches.push({
        key: getNoteStorageKey(surah.nomor, ayah.nomorAyat),
        surahNumber: surah.nomor,
        surahNameLatin: surah.namaLatin,
        ayahNumber: ayah.nomorAyat,
        teksIndonesia: ayah.teksIndonesia,
      });
    }
  }
  return matches;
}

export function buildHighlightedSnippet(
  text: string,
  query: string,
  maxLength: number = 210,
): SnippetSegment[] {
  const trimmedQuery = query.trim();
  if (!trimmedQuery) {
    return [{ text, highlight: false }];
  }

  const lowerText = text.toLowerCase();
  const lowerQuery = trimmedQuery.toLowerCase();
  const firstIdx = lowerText.indexOf(lowerQuery);

  let slice = text;
  let prefix = '';
  let suffix = '';

  if (text.length > maxLength && firstIdx >= 0) {
    const halfWindow = Math.floor((maxLength - trimmedQuery.length) / 2);
    const start = Math.max(0, firstIdx - Math.max(40, halfWindow));
    const end = Math.min(text.length, start + maxLength);
    slice = text.slice(start, end);
    if (start > 0) prefix = '...';
    if (end < text.length) suffix = '...';
  } else if (text.length > maxLength) {
    slice = text.slice(0, maxLength);
    suffix = '...';
  }

  const segments: SnippetSegment[] = [];
  if (prefix) {
    segments.push({ text: prefix, highlight: false });
  }

  const lowerSlice = slice.toLowerCase();
  let cursor = 0;
  while (cursor < slice.length) {
    const matchIdx = lowerSlice.indexOf(lowerQuery, cursor);
    if (matchIdx === -1) {
      segments.push({ text: slice.slice(cursor), highlight: false });
      break;
    }
    if (matchIdx > cursor) {
      segments.push({
        text: slice.slice(cursor, matchIdx),
        highlight: false,
      });
    }
    segments.push({
      text: slice.slice(matchIdx, matchIdx + trimmedQuery.length),
      highlight: true,
    });
    cursor = matchIdx + trimmedQuery.length;
  }

  if (suffix) {
    segments.push({ text: suffix, highlight: false });
  }

  return segments;
}
