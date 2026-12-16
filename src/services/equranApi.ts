import type {
  CachedSurahTranslations,
  SurahDetail,
  SurahSummary,
  TafsirResponseData,
} from '../types/quran';
import {
  loadCachedSurahTranslations,
  saveCachedSurahTranslations,
} from '../utils/quranHelpers';

const API_BASE = 'https://equran.id/api/v2';

interface EquranEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

let surahListCache: SurahSummary[] | null = null;
const surahDetailCache = new Map<number, SurahDetail>();
const tafsirCache = new Map<number, TafsirResponseData>();

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!response.ok) {
    throw new Error(`Gagal memuat data dari server (${response.status})`);
  }

  const payload = (await response.json()) as EquranEnvelope<T>;
  if (payload.code !== 200 || !payload.data) {
    throw new Error(payload.message || 'Respons API tidak valid');
  }

  return payload.data;
}

export async function fetchSurahList(
  signal?: AbortSignal,
): Promise<SurahSummary[]> {
  if (surahListCache) {
    return surahListCache;
  }
  const data = await fetchJson<SurahSummary[]>(`${API_BASE}/surat`, signal);
  surahListCache = data;
  return data;
}

export async function fetchSurahDetail(
  surahNumber: number,
  signal?: AbortSignal,
): Promise<SurahDetail> {
  const cached = surahDetailCache.get(surahNumber);
  if (cached) {
    if (typeof window !== 'undefined' && window.localStorage) {
      saveCachedSurahTranslations(window.localStorage, cached);
    }
    return cached;
  }
  const data = await fetchJson<SurahDetail>(
    `${API_BASE}/surat/${surahNumber}`,
    signal,
  );
  surahDetailCache.set(surahNumber, data);
  if (typeof window !== 'undefined' && window.localStorage) {
    saveCachedSurahTranslations(window.localStorage, data);
  }
  return data;
}

export async function fetchSurahTafsir(
  surahNumber: number,
  signal?: AbortSignal,
): Promise<TafsirResponseData> {
  const cached = tafsirCache.get(surahNumber);
  if (cached) {
    return cached;
  }
  const data = await fetchJson<TafsirResponseData>(
    `${API_BASE}/tafsir/${surahNumber}`,
    signal,
  );
  tafsirCache.set(surahNumber, data);
  return data;
}

export async function getOrFetchSurahTranslations(
  surahNumber: number,
  signal?: AbortSignal,
): Promise<{ data: CachedSurahTranslations; fromCache: boolean }> {
  if (typeof window !== 'undefined' && window.localStorage) {
    const localCached = loadCachedSurahTranslations(
      window.localStorage,
      surahNumber,
    );
    if (localCached) {
      return { data: localCached, fromCache: true };
    }
  }

  const memCached = surahDetailCache.get(surahNumber);
  if (memCached) {
    const compact: CachedSurahTranslations = {
      nomor: memCached.nomor,
      namaLatin: memCached.namaLatin,
      ayat: memCached.ayat.map((a) => ({
        nomorAyat: a.nomorAyat,
        teksIndonesia: a.teksIndonesia,
      })),
    };
    if (typeof window !== 'undefined' && window.localStorage) {
      saveCachedSurahTranslations(window.localStorage, compact);
    }
    return { data: compact, fromCache: true };
  }

  const detail = await fetchSurahDetail(surahNumber, signal);
  return {
    data: {
      nomor: detail.nomor,
      namaLatin: detail.namaLatin,
      ayat: detail.ayat.map((a) => ({
        nomorAyat: a.nomorAyat,
        teksIndonesia: a.teksIndonesia,
      })),
    },
    fromCache: false,
  };
}
