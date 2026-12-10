import { useEffect, useState } from 'react';
import { BookOpen, Loader2, X } from 'lucide-react';
import { fetchBiblePassage } from '../data/bibleBooks';
import type { PassageAttachment } from '../types';

const passageCache = new Map<string, PassageAttachment>();

export function PassageCard({
  passage,
  onRemove,
  compact = false,
}: {
  passage: PassageAttachment;
  onRemove?: () => void;
  compact?: boolean;
}) {
  const [loaded, setLoaded] = useState<PassageAttachment>(passage);
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    setLoaded(passage);
    const hasText = Boolean(
      (passage.verses && passage.verses.length > 0) || (passage.text && passage.text.trim())
    );
    if (hasText || !passage.book || !passage.chapter) return;

    const cacheKey = `${passage.book}|${passage.chapter}|${passage.verseStart ?? ''}|${passage.verseEnd ?? ''}|${passage.translation || 'web'}`;
    const cached = passageCache.get(cacheKey);
    if (cached) {
      setLoaded({ ...passage, text: cached.text, verses: cached.verses });
      return;
    }

    let active = true;
    setFetching(true);
    fetchBiblePassage({
      book: passage.book,
      chapter: passage.chapter,
      verseStart: passage.verseStart,
      verseEnd: passage.verseEnd,
      translation: (passage.translation || 'web').toLowerCase(),
    })
      .then((res) => {
        passageCache.set(cacheKey, res);
        if (active) {
          setLoaded({ ...passage, text: res.text, verses: res.verses });
        }
      })
      .catch(() => {
        // Keep reference visible even if external Bible API is temporarily unavailable
      })
      .finally(() => {
        if (active) setFetching(false);
      });

    return () => {
      active = false;
    };
  }, [passage]);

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
            {loaded.reference}
          </span>
          <span className="rounded-full bg-[#dcebe1] px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#25523d]">
            {loaded.translation}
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
        {fetching ? (
          <span className="inline-flex items-center gap-2 font-sans text-xs text-[#5c7266]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Loading Scripture passage...
          </span>
        ) : loaded.verses && loaded.verses.length > 0 ? (
          <p className="space-x-1">
            {loaded.verses.map((v) => (
              <span key={v.verse}>
                <sup className="mr-0.5 font-sans text-[0.68em] font-semibold text-[#4b8167]">
                  {v.verse}
                </sup>
                <span>{v.text} </span>
              </span>
            ))}
          </p>
        ) : loaded.text ? (
          <p className="whitespace-pre-line">{loaded.text}</p>
        ) : null}
      </div>
    </div>
  );
}
