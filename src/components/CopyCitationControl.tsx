import React from 'react';
import { BookMarked, Copy, FileText, Info } from 'lucide-react';
import type { CitationFormat } from '../types/quran';

interface CopyCitationControlProps {
  ayahNumber: number;
  compact?: boolean;
  onCopy: (format: CitationFormat) => void;
}

export const CopyCitationControl: React.FC<CopyCitationControlProps> = ({
  ayahNumber,
  compact = false,
  onCopy,
}) => {
  const buttonBase = compact
    ? 'inline-flex min-h-[32px] items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors'
    : 'inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors';

  const neutralSurface = compact
    ? 'border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:bg-stone-100 dark:border-emerald-900/60 dark:bg-[#131C19] dark:text-stone-200 dark:hover:bg-[#192420]'
    : 'border-stone-200 bg-[#FAF8F5] text-stone-700 hover:border-stone-300 hover:bg-stone-100 dark:border-emerald-900/60 dark:bg-[#0D1311] dark:text-stone-200 dark:hover:bg-[#192420]';

  const accentSurface = compact
    ? 'border-[#065F46]/30 bg-[#065F46]/[0.06] text-[#065F46] hover:bg-[#065F46]/[0.12] dark:border-emerald-700/60 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-950/80'
    : 'border-[#065F46]/30 bg-[#065F46]/[0.05] text-[#065F46] hover:bg-[#065F46]/[0.1] dark:border-emerald-700/60 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70';

  return (
    <div
      className="space-y-2"
      data-testid={`citation-controls-ayah-${ayahNumber}`}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onCopy('bodynote')}
          aria-label={`Salin Bodynote ayat ${ayahNumber}`}
          title="Salin ayat + terjemahan dengan rujukan bodynote (QS. ...)"
          className={`${buttonBase} ${neutralSurface}`}
        >
          <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Salin Bodynote</span>
        </button>

        <button
          type="button"
          onClick={() => onCopy('footnote-ayah')}
          aria-label={`Salin Ayat (Utk Footnote) ayat ${ayahNumber}`}
          title="Salin teks Arab & terjemahan bersih untuk ditempel ke paragraf Word sebelum menekan Ctrl+Alt+F"
          className={`${buttonBase} ${neutralSurface}`}
        >
          <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Salin Ayat (Utk Footnote)</span>
        </button>

        <button
          type="button"
          onClick={() => onCopy('footnote-ref')}
          aria-label={`Salin Rujukan Footnote ayat ${ayahNumber}`}
          title="Salin rujukan catatan kaki format Rich Text (judul buku otomatis miring di Word)"
          className={`${buttonBase} ${accentSurface}`}
        >
          <BookMarked className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Salin Rujukan Footnote</span>
        </button>
      </div>

      <p
        className="flex items-start gap-1.5 text-[11px] leading-snug text-stone-500 dark:text-stone-400"
        title="Tip Word: Tempel Ayat -> Tekan Ctrl+Alt+F -> Tempel Rujukan Footnote"
      >
        <Info
          className="mt-0.5 h-3 w-3 shrink-0 text-[#065F46]/70 dark:text-emerald-400/80"
          aria-hidden="true"
        />
        <span>
          Tip Word: Tempel Ayat -&gt; Tekan{' '}
          <kbd className="rounded border border-stone-300/90 bg-stone-100 px-1 py-0.2 font-mono text-[10px] text-stone-700 dark:border-emerald-900/70 dark:bg-[#0D1311] dark:text-stone-300">
            Ctrl+Alt+F
          </kbd>{' '}
          -&gt; Tempel Rujukan Footnote
        </span>
      </p>
    </div>
  );
};
