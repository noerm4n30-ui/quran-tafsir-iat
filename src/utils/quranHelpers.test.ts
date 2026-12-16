import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHighlightedSnippet,
  cleanHtml,
  collectSavedNotes,
  filterSurahs,
  formatAcademicCitation,
  formatClassification,
  formatNotesForExport,
  getNoteStorageKey,
  loadBookmarks,
  loadCachedSurahTranslations,
  loadLastRead,
  parseNoteStorageKey,
  sanitizeSurahDescription,
  saveBookmarks,
  saveCachedSurahTranslations,
  saveLastRead,
  searchSurahTranslations,
  splitTafsirParagraphs,
  toArabicDigits,
  toggleBookmarkItem,
  type StorageLike,
} from './quranHelpers';
import type { SurahSummary } from '../types/quran';

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
    removeItem(key: string) {
      map.delete(key);
    },
  };
}

const sampleSurahs: SurahSummary[] = [
  {
    nomor: 1,
    nama: 'الفاتحة',
    namaLatin: 'Al-Fatihah',
    jumlahAyat: 7,
    tempatTurun: 'Mekah',
    arti: 'Pembukaan',
    deskripsi: '',
    audioFull: {},
  },
  {
    nomor: 2,
    nama: 'البقرة',
    namaLatin: 'Al-Baqarah',
    jumlahAyat: 286,
    tempatTurun: 'Madinah',
    arti: 'Sapi Betina',
    deskripsi: '',
    audioFull: {},
  },
  {
    nomor: 36,
    nama: 'يس',
    namaLatin: 'Yasin',
    jumlahAyat: 83,
    tempatTurun: 'Mekah',
    arti: 'Yasin',
    deskripsi: '',
    audioFull: {},
  },
];

test('formatClassification maps Mekah/Madinah accurately', () => {
  assert.equal(formatClassification('Mekah'), 'Makkiyah');
  assert.equal(formatClassification('Madinah'), 'Madaniyah');
  assert.equal(formatClassification('madaniyah'), 'Madaniyah');
});

test('sanitizeSurahDescription strips HTML tags and preserves paragraphs', () => {
  const raw =
    'Surat <i>Al Faatihah</i> diturunkan di Mekah.<br> Dinamakan pula <i>Ummul Quran</i>.';
  const result = sanitizeSurahDescription(raw);
  assert.deepEqual(result, [
    'Surat Al Faatihah diturunkan di Mekah.',
    'Dinamakan pula Ummul Quran.',
  ]);
});

test('filterSurahs matches by surah number, Latin name without hyphens, and meaning', () => {
  assert.deepEqual(
    filterSurahs(sampleSurahs, '36').map((s) => s.nomor),
    [36],
  );
  assert.deepEqual(
    filterSurahs(sampleSurahs, 'al fatihah').map((s) => s.nomor),
    [1],
  );
  assert.deepEqual(
    filterSurahs(sampleSurahs, 'sapi').map((s) => s.nomor),
    [2],
  );
  assert.deepEqual(
    filterSurahs(sampleSurahs, 'madaniyah').map((s) => s.nomor),
    [2],
  );
});

test('note storage key generation and parsing enforce surah:ayat format', () => {
  assert.equal(getNoteStorageKey(36, 82), '36:82');
  assert.deepEqual(parseNoteStorageKey('36:82'), {
    surahNumber: 36,
    ayahNumber: 82,
  });
  assert.equal(parseNoteStorageKey('theme-mode'), null);
  assert.equal(parseNoteStorageKey('200:1'), null);
  assert.equal(parseNoteStorageKey('1:0'), null);
});

test('collectSavedNotes sorts notes numerically by surah and ayah and skips empty/unrelated keys', () => {
  const store = createMemoryStorage({
    theme: 'dark',
    '36:82': 'Analisis Kun Fayakun.',
    '1:5': 'Munasabah ayat ibadah dan istianah.',
    '1:1': '   ',
    '2:255': 'Ayat Kursi: tauhid uluhiyah.',
  });

  const collected = collectSavedNotes(store);
  assert.deepEqual(
    collected.map((n) => n.key),
    ['1:5', '2:255', '36:82'],
  );
});

test('formatNotesForExport formats academic export text cleanly', () => {
  const notes = [
    {
      key: '1:5',
      surahNumber: 1,
      ayahNumber: 5,
      content: 'Asbabun nuzul & munasabah dengan ayat 1-4.',
    },
  ];
  const output = formatNotesForExport(
    notes,
    { 1: 'Al-Fatihah' },
    new Date('2026-12-16T08:00:00Z'),
  );
  assert.match(output, /\[1:5\] QS\. Al-Fatihah \(1:5\)/);
  assert.match(output, /Asbabun nuzul & munasabah dengan ayat 1-4\./);
  assert.match(output, /Total Catatan: 1/);
});

test('splitTafsirParagraphs and toArabicDigits format properly', () => {
  assert.deepEqual(splitTafsirParagraphs('Paragraf 1.\n\nParagraf 2.\nLanjutan.'), [
    'Paragraf 1.',
    'Paragraf 2. Lanjutan.',
  ]);
  assert.equal(toArabicDigits(127), '١٢٧');
});

test('cleanHtml strips HTML tags and decodes HTML entities cleanly', () => {
  const dirty =
    'Sesungguhnya bersama <i>kesulitan</i><br>ada <b>kemudahan</b> &amp; rahmat &quot;Allah&quot; &#8217;azza wa jalla&nbsp;.';
  assert.equal(
    cleanHtml(dirty),
    'Sesungguhnya bersama kesulitan ada kemudahan & rahmat "Allah" ’azza wa jalla .',
  );
});

test('formatAcademicCitation builds Word-ready Bodynote, Ayah for Footnote, and Rich Text Footnote Reference', () => {
  const baseParams = {
    teksArab: 'اِيَّاكَ نَعْبُدُ وَاِيَّاكَ نَسْتَعِيْنُۗ',
    teksIndonesia:
      'Hanya kepada <i>Engkaulah</i> kami menyembah<br>dan hanya kepada Engkaulah kami mohon &quot;pertolongan&quot;.',
    surahNameLatin: 'Al-Fatihah',
    surahNumber: 1,
    ayahNumber: 5,
  };

  const bodynote = formatAcademicCitation({ ...baseParams, format: 'bodynote' });
  assert.equal(
    bodynote.plain,
    'اِيَّاكَ نَعْبُدُ وَاِيَّاكَ نَسْتَعِيْنُۗ ۝٥\n"Hanya kepada Engkaulah kami menyembah dan hanya kepada Engkaulah kami mohon "pertolongan"." (QS. Al-Fatihah [1]: 5).',
  );
  assert.equal(bodynote.plain.includes('<i>'), false);
  assert.equal(bodynote.plain.includes('<br>'), false);
  assert.equal(bodynote.plain.includes('Artinya:'), false);

  const footnoteAyah = formatAcademicCitation({
    ...baseParams,
    format: 'footnote-ayah',
  });
  assert.equal(
    footnoteAyah.plain,
    'اِيَّاكَ نَعْبُدُ وَاِيَّاكَ نَسْتَعِيْنُۗ ۝٥\n"Hanya kepada Engkaulah kami menyembah dan hanya kepada Engkaulah kami mohon "pertolongan"."',
  );
  assert.equal(footnoteAyah.html, undefined);

  const footnoteRef = formatAcademicCitation({
    ...baseParams,
    format: 'footnote-ref',
  });
  assert.equal(
    footnoteRef.plain,
    'QS. Al-Fatihah [1]: 5. Lihat Kementerian Agama RI, Al-Qur’an dan Terjemahannya: Edisi Penyempurnaan 2019 (Jakarta: Lajnah Pentashihan Mushaf Al-Qur’an, 2019).',
  );
  assert.equal(
    footnoteRef.html,
    'QS. Al-Fatihah [1]: 5. Lihat Kementerian Agama RI, <i>Al-Qur’an dan Terjemahannya: Edisi Penyempurnaan 2019</i> (Jakarta: Lajnah Pentashihan Mushaf Al-Qur’an, 2019).',
  );
});

test('last read marker and bookmark persistence work cleanly without colliding with notes', () => {
  const store = createMemoryStorage({ '2:153': 'Catatan sabar dan salat' });

  saveLastRead(store, {
    surahNumber: 2,
    surahNameLatin: 'Al-Baqarah',
    ayahNumber: 153,
    updatedAt: '2026-12-16T09:00:00.000Z',
  });
  const loadedMarker = loadLastRead(store);
  assert.equal(loadedMarker?.surahNumber, 2);
  assert.equal(loadedMarker?.ayahNumber, 153);

  const firstToggle = toggleBookmarkItem(
    [],
    {
      surahNumber: 2,
      surahNameLatin: 'Al-Baqarah',
      ayahNumber: 153,
      teksArab: 'Arabic sample',
      teksIndonesia: 'Wahai orang-orang yang beriman! Mohonlah pertolongan (kepada Allah) dengan sabar dan salat.',
    },
    '2026-12-16T09:01:00.000Z',
  );
  assert.equal(firstToggle.added, true);
  assert.equal(firstToggle.next.length, 1);

  saveBookmarks(store, firstToggle.next);
  const reloadedBookmarks = loadBookmarks(store);
  assert.equal(reloadedBookmarks.length, 1);
  assert.equal(reloadedBookmarks[0].key, '2:153');

  // Ensure collectSavedNotes still sees only the "2:153" note and ignores bookmark/last-read keys
  assert.equal(collectSavedNotes(store).length, 1);

  const secondToggle = toggleBookmarkItem(reloadedBookmarks, {
    surahNumber: 2,
    surahNameLatin: 'Al-Baqarah',
    ayahNumber: 153,
    teksArab: 'Arabic sample',
    teksIndonesia: '...',
  });
  assert.equal(secondToggle.added, false);
  assert.equal(secondToggle.next.length, 0);
});

test('translation cache and keyword search enforce min 3 chars and highlight matches', () => {
  const store = createMemoryStorage();
  saveCachedSurahTranslations(store, {
    nomor: 2,
    namaLatin: 'Al-Baqarah',
    ayat: [
      {
        nomorAyat: 153,
        teksIndonesia:
          'Wahai orang-orang yang beriman! Mohonlah pertolongan (kepada Allah) dengan sabar dan salat.',
      },
      {
        nomorAyat: 154,
        teksIndonesia: 'Dan janganlah kamu mengatakan...',
      },
    ],
  });

  const cached = loadCachedSurahTranslations(store, 2);
  assert.ok(cached);
  assert.equal(searchSurahTranslations(cached, 'sa').length, 0);

  const matches = searchSurahTranslations(cached, 'sabar');
  assert.equal(matches.length, 1);
  assert.equal(matches[0].key, '2:153');

  const segments = buildHighlightedSnippet(matches[0].teksIndonesia, 'sabar');
  assert.equal(
    segments.some((s) => s.highlight && s.text.toLowerCase() === 'sabar'),
    true,
  );
});
