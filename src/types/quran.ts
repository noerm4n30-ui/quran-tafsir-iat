export type QariCode = '01' | '02' | '03' | '04' | '05' | '06';

export type ArabicFontSize = 'sm' | 'md' | 'lg' | 'xl';

export type ReadingMode = 'per-ayat' | 'mushaf';

export type CitationFormat = 'bodynote' | 'footnote-ayah' | 'footnote-ref';

export interface CitationPayload {
  plain: string;
  html?: string;
}

export type AudioMap = Record<string, string>;

export interface SurahSummary {
  nomor: number;
  nama: string;
  namaLatin: string;
  jumlahAyat: number;
  tempatTurun: string;
  arti: string;
  deskripsi: string;
  audioFull: AudioMap;
}

export interface AyahItem {
  nomorAyat: number;
  teksArab: string;
  teksLatin: string;
  teksIndonesia: string;
  audio: AudioMap;
}

export interface SurahReference {
  nomor: number;
  nama: string;
  namaLatin: string;
  jumlahAyat: number;
}

export interface SurahDetail extends SurahSummary {
  ayat: AyahItem[];
  suratSelanjutnya: SurahReference | false;
  suratSebelumnya: SurahReference | false;
}

export interface TafsirItem {
  ayat: number;
  teks: string;
}

export interface TafsirResponseData extends SurahSummary {
  tafsir: TafsirItem[];
}

export interface SavedStudyNote {
  key: string;
  surahNumber: number;
  ayahNumber: number;
  content: string;
}

export interface ActiveAudioState {
  type: 'surah' | 'ayah';
  surahNumber: number;
  ayahNumber?: number;
  url: string;
  isPlaying: boolean;
  isLoading: boolean;
  error?: string | null;
}

export interface LastReadMarker {
  surahNumber: number;
  surahNameLatin: string;
  ayahNumber: number;
  updatedAt: string;
}

export interface BookmarkedAyah {
  key: string;
  surahNumber: number;
  surahNameLatin: string;
  ayahNumber: number;
  teksArab: string;
  teksIndonesia: string;
  savedAt: string;
}

export interface CachedSurahTranslations {
  nomor: number;
  namaLatin: string;
  ayat: Array<{
    nomorAyat: number;
    teksIndonesia: string;
  }>;
}

export interface KeywordSearchResult {
  key: string;
  surahNumber: number;
  surahNameLatin: string;
  ayahNumber: number;
  teksIndonesia: string;
}

export interface SnippetSegment {
  text: string;
  highlight: boolean;
}

export const QARI_OPTIONS: { code: QariCode; name: string }[] = [
  { code: '05', name: 'Misyari Rasyid Al-Afasi' },
  { code: '01', name: 'Abdullah Al-Juhany' },
  { code: '02', name: 'Abdul Muhsin Al-Qasim' },
  { code: '03', name: 'Abdurrahman As-Sudais' },
  { code: '04', name: 'Ibrahim Al-Dossari' },
  { code: '06', name: 'Yasser Al-Dosari' },
];

export const ARABIC_FONT_PRESETS: {
  id: ArabicFontSize;
  label: string;
  shortLabel: string;
  className: string;
}[] = [
  {
    id: 'sm',
    label: 'Small',
    shortLabel: 'S',
    className: 'text-[1.4rem] sm:text-[1.65rem] leading-[2.3]',
  },
  {
    id: 'md',
    label: 'Medium',
    shortLabel: 'M',
    className: 'text-[1.68rem] sm:text-[2.1rem] leading-[2.35]',
  },
  {
    id: 'lg',
    label: 'Large',
    shortLabel: 'L',
    className: 'text-[2.05rem] sm:text-[2.55rem] leading-[2.4]',
  },
  {
    id: 'xl',
    label: 'XL',
    shortLabel: 'XL',
    className: 'text-[2.4rem] sm:text-[3.05rem] leading-[2.45]',
  },
];
