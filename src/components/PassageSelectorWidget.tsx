import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Search, Plus, Loader2, PenLine, AlertTriangle } from 'lucide-react';
import {
  BIBLE_BOOKS,
  BIBLE_TRANSLATIONS,
  fetchBiblePassage,
  formatReference,
  parseBibleReference,
} from '../data/bibleBooks';
import type { PassageAttachment } from '../types';
import { PassageCard } from './PassageCard';

export interface PendingPassageState {
  hasPending: boolean;
  label: string;
  preview: PassageAttachment | null;
}

export function PassageSelectorWidget({
  onAddPassage,
  onPendingChange,
  compact = false,
}: {
  onAddPassage: (passage: PassageAttachment) => void;
  onPendingChange?: (state: PendingPassageState) => void;
  compact?: boolean;
}) {
  const [tab, setTab] = useState<'lookup' | 'manual'>('lookup');
  const [testament, setTestament] = useState<'ALL' | 'OT' | 'NT'>('ALL');
  const [bookSearch, setBookSearch] = useState('');
  const [selectedBookName, setSelectedBookName] = useState('John');
  const [chapter, setChapter] = useState(1);
  const [verseStart, setVerseStart] = useState('1');
  const [verseEnd, setVerseEnd] = useState('5');
  const [translation, setTranslation] = useState('bsb');
  const [lookupTouched, setLookupTouched] = useState(false);

  const [preview, setPreview] = useState<PassageAttachment | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Manual entry state
  const [manualRef, setManualRef] = useState('');
  const [manualTranslation, setManualTranslation] = useState('ESV');
  const [manualText, setManualText] = useState('');

  const parsedQuickRef = useMemo(() => parseBibleReference(bookSearch), [bookSearch]);

  const filteredBooks = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    return BIBLE_BOOKS.filter((b) => {
      if (testament !== 'ALL' && b.testament !== testament) return false;
      if (!q || parsedQuickRef) return true;
      return b.name.toLowerCase().includes(q) || b.abbr.toLowerCase().includes(q);
    });
  }, [testament, bookSearch, parsedQuickRef]);

  const selectedBook = useMemo(
    () => BIBLE_BOOKS.find((b) => b.name === selectedBookName) || BIBLE_BOOKS[0],
    [selectedBookName]
  );

  const liveRefPreview = formatReference(
    selectedBook.name,
    chapter,
    verseStart.trim() ? Number(verseStart) || undefined : undefined,
    verseEnd.trim() ? Number(verseEnd) || undefined : undefined
  );

  const hasManualDraft = Boolean(manualRef.trim() || manualText.trim());
  const hasPending = Boolean(preview) || lookupTouched || hasManualDraft;
  const pendingLabel = preview
    ? `${preview.reference} (${preview.translation})`
    : tab === 'manual' && hasManualDraft
      ? manualRef.trim() || 'your custom passage'
      : `${liveRefPreview} (${translation.toUpperCase()})`;

  useEffect(() => {
    onPendingChange?.({
      hasPending,
      label: pendingLabel,
      preview,
    });
  }, [hasPending, pendingLabel, preview, onPendingChange]);

  const handleSearchInputChange = (value: string) => {
    setBookSearch(value);
    const parsed = parseBibleReference(value);
    if (parsed) {
      setSelectedBookName(parsed.book.name);
      setChapter(parsed.chapter);
      setVerseStart(parsed.verseStart ? String(parsed.verseStart) : '');
      setVerseEnd(parsed.verseEnd ? String(parsed.verseEnd) : '');
      setTestament('ALL');
      setLookupTouched(true);
      setPreview(null);
      setError(null);
    }
  };

  const handleBookChange = (nextName: string) => {
    setSelectedBookName(nextName);
    const nextBook = BIBLE_BOOKS.find((b) => b.name === nextName);
    if (nextBook && chapter > nextBook.chapters) {
      setChapter(1);
    }
    setLookupTouched(true);
    setPreview(null);
    setError(null);
  };

  const handleLookup = async () => {
    setError(null);
    setLoading(true);
    try {
      const startNum = verseStart.trim() ? Number(verseStart.trim()) : undefined;
      const endNum = verseEnd.trim() ? Number(verseEnd.trim()) : undefined;
      if (startNum !== undefined && (Number.isNaN(startNum) || startNum < 1)) {
        throw new Error('Start verse must be a positive number.');
      }
      if (endNum !== undefined && (Number.isNaN(endNum) || endNum < 1)) {
        throw new Error('End verse must be a positive number.');
      }
      const passage = await fetchBiblePassage({
        book: selectedBook.name,
        chapter,
        verseStart: startNum,
        verseEnd: endNum,
        translation,
      });
      setPreview(passage);
      setLookupTouched(true);
    } catch (err) {
      setPreview(null);
      setError(err instanceof Error ? err.message : 'Failed to fetch passage.');
    } finally {
      setLoading(false);
    }
  };

  const handleAttachPreview = () => {
    if (!preview) return;
    onAddPassage(preview);
    setPreview(null);
    setLookupTouched(false);
    setBookSearch('');
  };

  const handleAttachManual = () => {
    if (!manualRef.trim() || !manualText.trim()) {
      setError('Please enter both a reference and the passage text.');
      return;
    }
    setError(null);
    onAddPassage({
      id: crypto.randomUUID(),
      reference: manualRef.trim(),
      book: manualRef.trim().split(/\s+/)[0] || 'Scripture',
      chapter: 1,
      translation: manualTranslation.trim().toUpperCase() || 'CUSTOM',
      text: manualText.trim(),
    });
    setManualRef('');
    setManualText('');
    setLookupTouched(false);
  };

  return (
    <div className="rounded-2xl border border-[#ded8c9] bg-white p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#e3efe7] text-[#275340]">
            <BookOpen className="h-4 w-4" />
          </span>
          <span className="text-sm font-semibold text-[#1b362b]">
            Scripture Passage Selector
          </span>
        </div>

        <div className="inline-flex rounded-lg bg-[#f2efe8] p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setTab('lookup');
              setError(null);
            }}
            className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
              tab === 'lookup'
                ? 'bg-white text-[#1b362b] shadow-2xs'
                : 'text-[#617269] hover:text-[#1b362b]'
            }`}
          >
            Bible Lookup
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('manual');
              setError(null);
            }}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
              tab === 'manual'
                ? 'bg-white text-[#1b362b] shadow-2xs'
                : 'text-[#617269] hover:text-[#1b362b]'
            }`}
          >
            <PenLine className="h-3 w-3" />
            Custom / Paste
          </button>
        </div>
      </div>

      {tab === 'lookup' ? (
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7c8c84]" />
              <input
                type="text"
                value={bookSearch}
                onChange={(e) => handleSearchInputChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && parsedQuickRef) {
                    e.preventDefault();
                    void handleLookup();
                  }
                }}
                placeholder="Type a book or paste a reference (e.g. Psalm 25:7-8)..."
                className="w-full rounded-xl border border-[#e0d9ca] bg-[#fbfaf7] pl-8 pr-3 py-1.5 text-xs text-[#1d2b24] focus:border-[#438466] focus:outline-none"
              />
            </div>
            {!compact && (
              <div className="inline-flex rounded-xl border border-[#e0d9ca] bg-[#fbfaf7] p-0.5 text-xs">
                {(['ALL', 'OT', 'NT'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTestament(t)}
                    className={`rounded-lg px-2.5 py-1 font-medium cursor-pointer ${
                      testament === t
                        ? 'bg-[#275340] text-white'
                        : 'text-[#5c6e64] hover:text-[#1b362b]'
                    }`}
                  >
                    {t === 'ALL' ? 'All 66' : t}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5">
            {/* Book select */}
            <div className="col-span-2 sm:col-span-4">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#64756c] mb-1">
                Book
              </label>
              <select
                value={selectedBook.name}
                onChange={(e) => handleBookChange(e.target.value)}
                className="w-full rounded-xl border border-[#dad3c4] bg-[#fbfaf7] px-3 py-2 text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none"
              >
                {filteredBooks.length === 0 ? (
                  <option value={selectedBook.name}>{selectedBook.name}</option>
                ) : (
                  filteredBooks.map((b) => (
                    <option key={b.name} value={b.name}>
                      {b.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Chapter */}
            <div className="col-span-1 sm:col-span-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#64756c] mb-1">
                Chapter
              </label>
              <select
                value={chapter}
                onChange={(e) => {
                  setChapter(Number(e.target.value));
                  setLookupTouched(true);
                  setPreview(null);
                }}
                className="w-full rounded-xl border border-[#dad3c4] bg-[#fbfaf7] px-3 py-2 text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none"
              >
                {Array.from({ length: selectedBook.chapters }, (_, i) => i + 1).map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
            </div>

            {/* Start Verse */}
            <div className="col-span-1 sm:col-span-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#64756c] mb-1">
                From v.
              </label>
              <input
                type="number"
                min={1}
                placeholder="All"
                value={verseStart}
                onChange={(e) => {
                  setVerseStart(e.target.value);
                  setLookupTouched(true);
                  setPreview(null);
                }}
                className="w-full rounded-xl border border-[#dad3c4] bg-[#fbfaf7] px-3 py-2 text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none"
              />
            </div>

            {/* End Verse */}
            <div className="col-span-1 sm:col-span-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#64756c] mb-1">
                To v.
              </label>
              <input
                type="number"
                min={1}
                placeholder="End"
                value={verseEnd}
                onChange={(e) => {
                  setVerseEnd(e.target.value);
                  setLookupTouched(true);
                  setPreview(null);
                }}
                className="w-full rounded-xl border border-[#dad3c4] bg-[#fbfaf7] px-3 py-2 text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none"
              />
            </div>

            {/* Translation */}
            <div className="col-span-1 sm:col-span-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#64756c] mb-1">
                Version
              </label>
              <select
                value={translation}
                onChange={(e) => {
                  setTranslation(e.target.value);
                  setLookupTouched(true);
                  setPreview(null);
                }}
                className="w-full rounded-xl border border-[#dad3c4] bg-[#fbfaf7] px-2.5 py-2 text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none"
              >
                {BIBLE_TRANSLATIONS.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-xs text-[#64756c]">
              Selected: <strong className="text-[#1b362b]">{liveRefPreview}</strong>{' '}
              ({translation.toUpperCase()})
            </span>
            <button
              type="button"
              onClick={handleLookup}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#e3efe7] px-3.5 py-2 text-xs font-semibold text-[#1f4736] hover:bg-[#d2e6d9] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Looking up...
                </>
              ) : (
                <>
                  <Search className="h-3.5 w-3.5" />
                  Fetch Passage
                </>
              )}
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-[#e7c2be] bg-[#fdf2f1] px-3.5 py-2.5 text-xs text-[#99322a]">
              {error}
            </div>
          )}

          {preview && (
            <div className="space-y-3 pt-1">
              <div className="flex items-center gap-2 rounded-xl border border-[#e8d5a8] bg-[#fef9ec] px-3.5 py-2 text-xs text-[#7c5819]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#b78122]" />
                <span>
                  Preview ready — click <strong>Attach Passage</strong> below so it’s included when
                  you post.
                </span>
              </div>
              <PassageCard passage={preview} compact />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleAttachPreview}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#275340] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e4233] transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Attach Passage
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#64756c] mb-1">
                Passage Reference
              </label>
              <input
                type="text"
                value={manualRef}
                onChange={(e) => setManualRef(e.target.value)}
                placeholder="e.g. Romans 8:28-30"
                className="w-full rounded-xl border border-[#dad3c4] bg-[#fbfaf7] px-3 py-2 text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#64756c] mb-1">
                Translation
              </label>
              <input
                type="text"
                value={manualTranslation}
                onChange={(e) => setManualTranslation(e.target.value)}
                placeholder="ESV, NIV, NLT..."
                className="w-full rounded-xl border border-[#dad3c4] bg-[#fbfaf7] px-3 py-2 text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#64756c] mb-1">
              Scripture Text
            </label>
            <textarea
              rows={3}
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder="Paste or type the passage text here..."
              className="w-full rounded-xl border border-[#dad3c4] bg-[#fbfaf7] px-3 py-2 font-scripture text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none resize-y"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-[#e7c2be] bg-[#fdf2f1] px-3.5 py-2.5 text-xs text-[#99322a]">
              {error}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleAttachManual}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#275340] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e4233] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Attach Custom Passage
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
