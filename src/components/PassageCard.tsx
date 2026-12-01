import { BookOpen, X } from 'lucide-react';
import type { PassageAttachment } from '../types';

export function PassageCard({
  passage,
  onRemove,
  compact = false,
}: {
  passage: PassageAttachment;
  onRemove?: () => void;
  compact?: boolean;
}) {
  return (
    <div
      className={`relative rounded-2xl border border-[#d6e4da] bg-gradient-to-br from-[#f6faf7] to-[#eef5f0] ${
        compact ? 'p-4' : 'p-5 sm:p-6'
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-scripture text-base font-semibold text-[#1d4432]">
            <BookOpen className="h-4 w-4 text-[#316950] shrink-0" />
            {passage.reference}
          </span>
          <span className="rounded-full bg-[#dcebe1] px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#25523d]">
            {passage.translation}
          </span>
        </div>

        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="rounded-lg p-1 text-[#64796e] hover:bg-[#dcebe1] hover:text-[#1b362b] transition-colors cursor-pointer"
            title="Remove passage"
            aria-label="Remove passage"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div
        className={`font-scripture leading-relaxed text-[#22352c] ${
          compact ? 'text-[0.98rem]' : 'text-[1.08rem]'
        }`}
      >
        {passage.verses && passage.verses.length > 0 ? (
          <p className="space-x-1">
            {passage.verses.map((v) => (
              <span key={v.verse}>
                <sup className="mr-0.5 font-sans text-[0.68em] font-semibold text-[#4b8167]">
                  {v.verse}
                </sup>
                <span>{v.text} </span>
              </span>
            ))}
          </p>
        ) : (
          <p className="whitespace-pre-line">{passage.text}</p>
        )}
      </div>
    </div>
  );
}
