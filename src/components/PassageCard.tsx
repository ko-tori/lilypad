import { useEffect, useState } from 'react';
import { BookOpen, Loader2, Quote, X } from 'lucide-react';
import {
  BIBLE_BOOKS,
  READER_QUICK_TRANSLATIONS,
  fetchBiblePassage,
} from '../data/bibleBooks';
import type { PassageAttachment } from '../types';

const passageCache = new Map<string, PassageAttachment>();
const READER_PREF_KEY = 'lilypad_reader_translation';

function getSavedReaderTranslation(): string {
  try {
    return localStorage.getItem(READER_PREF_KEY) || '';
  } catch {
    return '';
  }
}

export function PassageCard({
  passage,
  onRemove,
  onQuoteVerse,
  compact = false,
  allowTranslationSwitch = false,
}: {
  passage: PassageAttachment;
  onRemove?: () => void;
  onQuoteVerse?: (quoteMarkdown: string) => void;
  compact?: boolean;
  allowTranslationSwitch?: boolean;
}) {
  const isKnownBook = Boolean(BIBLE_BOOKS.some((b) => b.name === passage.book) && passage.chapter);
  const canSwitch = allowTranslationSwitch && isKnownBook;

  const [activeTranslation, setActiveTranslation] = useState<string>(() => {
    if (canSwitch) {
      const saved = getSavedReaderTranslation();
      if (saved) return saved;
    }
    return '';
  });
  const [loaded, setLoaded] = useState<PassageAttachment>(passage);
  const [fetching, setFetching] = useState(false);
  const [flashedVerse, setFlashedVerse] = useState<number | 'all' | null>(null);

  useEffect(() => {
    const targetTrans = activeTranslation || (passage.translation || 'web').toLowerCase();
    const isOriginal = !activeTranslation;
    const hasEmbeddedText = Boolean(
      (passage.verses && passage.verses.length > 0) || (passage.text && passage.text.trim())
    );

    // If showing original passage and it already has text (and we don't need verse splitting for quoting)
    if (isOriginal && hasEmbeddedText) {
      setLoaded(passage);
      return;
    }

    if (!isKnownBook) {
      setLoaded(passage);
      return;
    }

    const cacheKey = `${passage.book}|${passage.chapter}|${passage.verseStart ?? ''}|${passage.verseEnd ?? ''}|${targetTrans}`;
    const cached = passageCache.get(cacheKey);
    if (cached) {
      setLoaded({
        ...passage,
        translation: cached.translation,
        text: cached.text,
        verses: cached.verses,
      });
      return;
    }

    let active = true;
    setFetching(true);
    fetchBiblePassage({
      book: passage.book,
      chapter: passage.chapter,
      verseStart: passage.verseStart,
      verseEnd: passage.verseEnd,
      translation: targetTrans,
    })
      .then((res) => {
        passageCache.set(cacheKey, res);
        if (active) {
          setLoaded({
            ...passage,
            translation: res.translation,
            text: res.text,
            verses: res.verses,
          });
        }
      })
      .catch(() => {
        if (active) setLoaded(passage);
      })
      .finally(() => {
        if (active) setFetching(false);
      });

    return () => {
      active = false;
    };
  }, [passage, activeTranslation, isKnownBook]);

  const handleTranslationSelect = (nextId: string) => {
    setActiveTranslation(nextId);
    try {
      if (nextId) {
        localStorage.setItem(READER_PREF_KEY, nextId);
      } else {
        localStorage.removeItem(READER_PREF_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleQuoteSingleVerse = (verseNum: number, text: string) => {
    if (!onQuoteVerse) return;
    const ref = `${loaded.book} ${loaded.chapter}:${verseNum}`;
    onQuoteVerse(`> *"${text.trim()}"*\n> — **${ref}** (${loaded.translation})\n\n`);
  };

  const handleQuoteWholePassage = () => {
    if (!onQuoteVerse || !loaded.text) return;
    onQuoteVerse(
      `> *"${loaded.text.trim()}"*\n> — **${loaded.reference}** (${loaded.translation})\n\n`
    );
  };

  return (
    <div
      className={`lp-passage relative rounded-2xl border border-[#d6e4da] bg-gradient-to-br from-[#f6faf7] to-[#eef5f0] ${
        compact ? 'p-4' : 'p-5 sm:p-6'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-scripture text-base font-semibold text-[#1d4432]">
            <BookOpen className="h-4 w-4 text-[#316950] shrink-0" />
            {loaded.reference}
          </span>
          <span className="rounded-full bg-[#dcebe1] px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#25523d]">
            {loaded.translation}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {canSwitch && (
            <select
              aria-label="Switch reading translation"
              value={activeTranslation}
              onChange={(e) => handleTranslationSelect(e.target.value)}
              className="rounded-lg border border-[#c8dfd0] bg-white/90 px-2 py-1 text-[11px] font-semibold text-[#234a38] focus:border-[#438466] focus:outline-none cursor-pointer"
              title="Switch translation just for you"
            >
              <option value="">Original ({passage.translation})</option>
              {READER_QUICK_TRANSLATIONS.map((tr) => (
                <option key={tr.id} value={tr.id}>
                  {tr.label}
                </option>
              ))}
            </select>
          )}

          {onQuoteVerse && (
            <button
              type="button"
              onClick={handleQuoteWholePassage}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-[#2c664b] hover:bg-[#dcebe1] transition-colors cursor-pointer"
              title="Quote this passage in your reflection"
            >
              <Quote className="h-3 w-3" />
              <span className="hidden sm:inline">Quote</span>
            </button>
          )}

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
            {loaded.verses.map((v) =>
              onQuoteVerse ? (
                <span
                  key={v.verse}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setFlashedVerse(v.verse);
                    window.setTimeout(() => setFlashedVerse(null), 650);
                    handleQuoteSingleVerse(v.verse, v.text);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setFlashedVerse(v.verse);
                      window.setTimeout(() => setFlashedVerse(null), 650);
                      handleQuoteSingleVerse(v.verse, v.text);
                    }
                  }}
                  title={`Click to quote ${loaded.book} ${loaded.chapter}:${v.verse} in your reflection`}
                  className={`rounded px-0.5 transition-colors hover:bg-[#d7ebde] cursor-pointer ${
                    flashedVerse === v.verse ? 'lp-verse-flash' : ''
                  }`}
                >
                  <sup className="mr-0.5 font-sans text-[0.68em] font-semibold text-[#4b8167]">
                    {v.verse}
                  </sup>
                  <span>{v.text} </span>
                </span>
              ) : (
                <span key={v.verse}>
                  <sup className="mr-0.5 font-sans text-[0.68em] font-semibold text-[#4b8167]">
                    {v.verse}
                  </sup>
                  <span>{v.text} </span>
                </span>
              )
            )}
          </p>
        ) : loaded.text ? (
          onQuoteVerse ? (
            <p
              role="button"
              tabIndex={0}
              onClick={() => {
                setFlashedVerse('all');
                window.setTimeout(() => setFlashedVerse(null), 650);
                handleQuoteWholePassage();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setFlashedVerse('all');
                  window.setTimeout(() => setFlashedVerse(null), 650);
                  handleQuoteWholePassage();
                }
              }}
              title="Click to quote this passage in your reflection"
              className={`whitespace-pre-line rounded px-1 -mx-1 transition-colors hover:bg-[#d7ebde] cursor-pointer ${
                flashedVerse === 'all' ? 'lp-verse-flash' : ''
              }`}
            >
              {loaded.text}
            </p>
          ) : (
            <p className="whitespace-pre-line">{loaded.text}</p>
          )
        ) : null}
      </div>

      {onQuoteVerse && !fetching && (
        <p className="mt-1.5 sm:mt-2.5 text-[11px] font-sans text-[#637a6e]">
          Tip: Click any verse to quote it directly into your reflection.
        </p>
      )}
    </div>
  );
}
