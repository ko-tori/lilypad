import type { PassageAttachment, PassageVerse } from '../types';

export interface BibleBook {
  name: string;
  abbr: string;
  usfm: string;
  testament: 'OT' | 'NT';
  chapters: number;
}

export const BIBLE_TRANSLATIONS = [
  { id: 'web', label: 'WEB', name: 'World English Bible' },
  { id: 'bsb', label: 'BSB', name: 'Berean Standard Bible' },
  { id: 'kjv', label: 'KJV', name: 'King James Version' },
  { id: 'asv', label: 'ASV', name: 'American Standard Version' },
  { id: 'bbe', label: 'BBE', name: 'Bible in Basic English' },
  { id: 'cmn_cu1', label: '和合本(简)', name: '新标点和合本 (Chinese Union Simplified)' },
  { id: 'cmn_cuv', label: '和合本(繁)', name: '新標點和合本 (Chinese Union Traditional)' },
  { id: 'cmn_cbs', label: '当代译本(简)', name: '圣经当代译本 (Chinese Contemporary Simplified)' },
  { id: 'cmn_cbt', label: '當代譯本(繁)', name: '聖經當代譯本 (Chinese Contemporary Traditional)' },
] as const;

export const READER_QUICK_TRANSLATIONS = [
  { id: 'web', label: 'WEB' },
  { id: 'bsb', label: 'BSB' },
  { id: 'kjv', label: 'KJV' },
  { id: 'cmn_cu1', label: '和合本简' },
  { id: 'cmn_cuv', label: '和合本繁' },
  { id: 'cmn_cbs', label: '当代简' },
  { id: 'cmn_cbt', label: '當代繁' },
] as const;

const HELLOAO_TRANSLATIONS: Record<string, { apiId: string; label: string; name: string; isCjk?: boolean }> = {
  bsb: { apiId: 'BSB', label: 'BSB', name: 'Berean Standard Bible' },
  cmn_cu1: { apiId: 'cmn_cu1', label: '和合本(简)', name: '新标点和合本', isCjk: true },
  cmn_cuv: { apiId: 'cmn_cuv', label: '和合本(繁)', name: '新標點和合本', isCjk: true },
  cmn_cbs: { apiId: 'cmn_cbs', label: '当代译本(简)', name: '圣经当代译本', isCjk: true },
  cmn_cbt: { apiId: 'cmn_cbt', label: '當代譯本(繁)', name: '聖經當代譯本', isCjk: true },
};

export const BIBLE_BOOKS: BibleBook[] = [
  // Old Testament (39)
  { name: 'Genesis', abbr: 'Gen', usfm: 'GEN', testament: 'OT', chapters: 50 },
  { name: 'Exodus', abbr: 'Exod', usfm: 'EXO', testament: 'OT', chapters: 40 },
  { name: 'Leviticus', abbr: 'Lev', usfm: 'LEV', testament: 'OT', chapters: 27 },
  { name: 'Numbers', abbr: 'Num', usfm: 'NUM', testament: 'OT', chapters: 36 },
  { name: 'Deuteronomy', abbr: 'Deut', usfm: 'DEU', testament: 'OT', chapters: 34 },
  { name: 'Joshua', abbr: 'Josh', usfm: 'JOS', testament: 'OT', chapters: 24 },
  { name: 'Judges', abbr: 'Judg', usfm: 'JDG', testament: 'OT', chapters: 21 },
  { name: 'Ruth', abbr: 'Ruth', usfm: 'RUT', testament: 'OT', chapters: 4 },
  { name: '1 Samuel', abbr: '1 Sam', usfm: '1SA', testament: 'OT', chapters: 31 },
  { name: '2 Samuel', abbr: '2 Sam', usfm: '2SA', testament: 'OT', chapters: 24 },
  { name: '1 Kings', abbr: '1 Kgs', usfm: '1KI', testament: 'OT', chapters: 22 },
  { name: '2 Kings', abbr: '2 Kgs', usfm: '2KI', testament: 'OT', chapters: 25 },
  { name: '1 Chronicles', abbr: '1 Chr', usfm: '1CH', testament: 'OT', chapters: 29 },
  { name: '2 Chronicles', abbr: '2 Chr', usfm: '2CH', testament: 'OT', chapters: 36 },
  { name: 'Ezra', abbr: 'Ezra', usfm: 'EZR', testament: 'OT', chapters: 10 },
  { name: 'Nehemiah', abbr: 'Neh', usfm: 'NEH', testament: 'OT', chapters: 13 },
  { name: 'Esther', abbr: 'Esth', usfm: 'EST', testament: 'OT', chapters: 10 },
  { name: 'Job', abbr: 'Job', usfm: 'JOB', testament: 'OT', chapters: 42 },
  { name: 'Psalms', abbr: 'Ps', usfm: 'PSA', testament: 'OT', chapters: 150 },
  { name: 'Proverbs', abbr: 'Prov', usfm: 'PRO', testament: 'OT', chapters: 31 },
  { name: 'Ecclesiastes', abbr: 'Eccl', usfm: 'ECC', testament: 'OT', chapters: 12 },
  { name: 'Song of Solomon', abbr: 'Song', usfm: 'SNG', testament: 'OT', chapters: 8 },
  { name: 'Isaiah', abbr: 'Isa', usfm: 'ISA', testament: 'OT', chapters: 66 },
  { name: 'Jeremiah', abbr: 'Jer', usfm: 'JER', testament: 'OT', chapters: 52 },
  { name: 'Lamentations', abbr: 'Lam', usfm: 'LAM', testament: 'OT', chapters: 5 },
  { name: 'Ezekiel', abbr: 'Ezek', usfm: 'EZK', testament: 'OT', chapters: 48 },
  { name: 'Daniel', abbr: 'Dan', usfm: 'DAN', testament: 'OT', chapters: 12 },
  { name: 'Hosea', abbr: 'Hos', usfm: 'HOS', testament: 'OT', chapters: 14 },
  { name: 'Joel', abbr: 'Joel', usfm: 'JOL', testament: 'OT', chapters: 3 },
  { name: 'Amos', abbr: 'Amos', usfm: 'AMO', testament: 'OT', chapters: 9 },
  { name: 'Obadiah', abbr: 'Obad', usfm: 'OBA', testament: 'OT', chapters: 1 },
  { name: 'Jonah', abbr: 'Jonah', usfm: 'JON', testament: 'OT', chapters: 4 },
  { name: 'Micah', abbr: 'Mic', usfm: 'MIC', testament: 'OT', chapters: 7 },
  { name: 'Nahum', abbr: 'Nah', usfm: 'NAM', testament: 'OT', chapters: 3 },
  { name: 'Habakkuk', abbr: 'Hab', usfm: 'HAB', testament: 'OT', chapters: 3 },
  { name: 'Zephaniah', abbr: 'Zeph', usfm: 'ZEP', testament: 'OT', chapters: 3 },
  { name: 'Haggai', abbr: 'Hag', usfm: 'HAG', testament: 'OT', chapters: 2 },
  { name: 'Zechariah', abbr: 'Zech', usfm: 'ZEC', testament: 'OT', chapters: 14 },
  { name: 'Malachi', abbr: 'Mal', usfm: 'MAL', testament: 'OT', chapters: 4 },
  // New Testament (27)
  { name: 'Matthew', abbr: 'Matt', usfm: 'MAT', testament: 'NT', chapters: 28 },
  { name: 'Mark', abbr: 'Mark', usfm: 'MRK', testament: 'NT', chapters: 16 },
  { name: 'Luke', abbr: 'Luke', usfm: 'LUK', testament: 'NT', chapters: 24 },
  { name: 'John', abbr: 'John', usfm: 'JHN', testament: 'NT', chapters: 21 },
  { name: 'Acts', abbr: 'Acts', usfm: 'ACT', testament: 'NT', chapters: 28 },
  { name: 'Romans', abbr: 'Rom', usfm: 'ROM', testament: 'NT', chapters: 16 },
  { name: '1 Corinthians', abbr: '1 Cor', usfm: '1CO', testament: 'NT', chapters: 16 },
  { name: '2 Corinthians', abbr: '2 Cor', usfm: '2CO', testament: 'NT', chapters: 13 },
  { name: 'Galatians', abbr: 'Gal', usfm: 'GAL', testament: 'NT', chapters: 6 },
  { name: 'Ephesians', abbr: 'Eph', usfm: 'EPH', testament: 'NT', chapters: 6 },
  { name: 'Philippians', abbr: 'Phil', usfm: 'PHP', testament: 'NT', chapters: 4 },
  { name: 'Colossians', abbr: 'Col', usfm: 'COL', testament: 'NT', chapters: 4 },
  { name: '1 Thessalonians', abbr: '1 Thess', usfm: '1TH', testament: 'NT', chapters: 5 },
  { name: '2 Thessalonians', abbr: '2 Thess', usfm: '2TH', testament: 'NT', chapters: 3 },
  { name: '1 Timothy', abbr: '1 Tim', usfm: '1TI', testament: 'NT', chapters: 6 },
  { name: '2 Timothy', abbr: '2 Tim', usfm: '2TI', testament: 'NT', chapters: 4 },
  { name: 'Titus', abbr: 'Titus', usfm: 'TIT', testament: 'NT', chapters: 3 },
  { name: 'Philemon', abbr: 'Phlm', usfm: 'PHM', testament: 'NT', chapters: 1 },
  { name: 'Hebrews', abbr: 'Heb', usfm: 'HEB', testament: 'NT', chapters: 13 },
  { name: 'James', abbr: 'Jas', usfm: 'JAS', testament: 'NT', chapters: 5 },
  { name: '1 Peter', abbr: '1 Pet', usfm: '1PE', testament: 'NT', chapters: 5 },
  { name: '2 Peter', abbr: '2 Pet', usfm: '2PE', testament: 'NT', chapters: 3 },
  { name: '1 John', abbr: '1 John', usfm: '1JN', testament: 'NT', chapters: 5 },
  { name: '2 John', abbr: '2 John', usfm: '2JN', testament: 'NT', chapters: 1 },
  { name: '3 John', abbr: '3 John', usfm: '3JN', testament: 'NT', chapters: 1 },
  { name: 'Jude', abbr: 'Jude', usfm: 'JUD', testament: 'NT', chapters: 1 },
  { name: 'Revelation', abbr: 'Rev', usfm: 'REV', testament: 'NT', chapters: 22 },
];

export function formatReference(
  book: string,
  chapter: number,
  verseStart?: number,
  verseEnd?: number
): string {
  if (!verseStart) return `${book} ${chapter}`;
  if (!verseEnd || verseEnd <= verseStart) return `${book} ${chapter}:${verseStart}`;
  return `${book} ${chapter}:${verseStart}-${verseEnd}`;
}

export interface ParsedBibleReference {
  book: BibleBook;
  chapter: number;
  verseStart?: number;
  verseEnd?: number;
}

const BOOK_ALIASES: Record<string, string> = {
  psalm: 'Psalms',
  psalms: 'Psalms',
  ps: 'Psalms',
  psa: 'Psalms',
  'song of songs': 'Song of Solomon',
  sos: 'Song of Solomon',
  canticles: 'Song of Solomon',
  '1 cor': '1 Corinthians',
  '2 cor': '2 Corinthians',
  '1 thess': '1 Thessalonians',
  '2 thess': '2 Thessalonians',
  '1 tim': '1 Timothy',
  '2 tim': '2 Timothy',
  '1 pet': '1 Peter',
  '2 pet': '2 Peter',
  '1 jn': '1 John',
  '2 jn': '2 John',
  '3 jn': '3 John',
  jn: 'John',
  mt: 'Matthew',
  mk: 'Mark',
  lk: 'Luke',
  rm: 'Romans',
  rom: 'Romans',
  php: 'Philippians',
  phil: 'Philippians',
  rev: 'Revelation',
  revelations: 'Revelation',
};

function findBookByQuery(rawBook: string): BibleBook | null {
  const cleaned = rawBook
    .trim()
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/^([1-3])(?:st|nd|rd)?\s*/, '$1 ')
    .replace(/\s+/g, ' ');

  if (!cleaned) return null;

  const aliasTarget = BOOK_ALIASES[cleaned];
  if (aliasTarget) {
    return BIBLE_BOOKS.find((b) => b.name === aliasTarget) || null;
  }

  // Exact name or abbreviation match
  const exact = BIBLE_BOOKS.find(
    (b) => b.name.toLowerCase() === cleaned || b.abbr.toLowerCase() === cleaned
  );
  if (exact) return exact;

  // Prefix match (e.g. "rom" -> Romans, "gen" -> Genesis, "1 sam" -> 1 Samuel)
  const prefix = BIBLE_BOOKS.find(
    (b) =>
      b.name.toLowerCase().startsWith(cleaned) ||
      b.abbr.toLowerCase().startsWith(cleaned)
  );
  return prefix || null;
}

/**
 * Parses a human-entered reference like "Psalm 25:7-8", "1 Cor 13:4–7", "John 3:16", or "Rom 8".
 */
export function parseBibleReference(input: string): ParsedBibleReference | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Match: <book name> <chapter> (optional :<start> (optional -<end>))
  const match = trimmed.match(
    /^((?:[1-3](?:st|nd|rd)?\s*)?[a-zA-Z][a-zA-Z.\s]*?)\s+(\d+)(?:\s*[:.]\s*(\d+)(?:\s*[-–—]\s*(\d+))?)?$/
  );
  if (!match) return null;

  const [, rawBook, rawChapter, rawStart, rawEnd] = match;
  const book = findBookByQuery(rawBook);
  if (!book) return null;

  const chapterNum = Math.min(Math.max(1, Number(rawChapter)), book.chapters);
  const verseStart = rawStart ? Math.max(1, Number(rawStart)) : undefined;
  const verseEnd = rawEnd ? Math.max(verseStart || 1, Number(rawEnd)) : undefined;

  return {
    book,
    chapter: chapterNum,
    verseStart,
    verseEnd,
  };
}

interface BibleApiResponse {
  reference: string;
  verses: Array<{
    book_name: string;
    chapter: number;
    verse: number;
    text: string;
  }>;
  text: string;
  translation_id: string;
  translation_name: string;
}

interface HelloAoChapterResponse {
  translation: { id: string; name: string };
  chapter: {
    number: number;
    content: Array<{
      type: string;
      number?: number;
      content?: Array<string | { text?: string; noteId?: number; lineBreak?: boolean }>;
    }>;
  };
}

function extractHelloAoVerseText(
  parts: Array<string | { text?: string; noteId?: number; lineBreak?: boolean }> = [],
  isCjk = false
): string {
  const chunks: string[] = [];
  for (const part of parts) {
    if (typeof part === 'string') {
      chunks.push(part);
    } else if (part && typeof part.text === 'string') {
      chunks.push(part.text);
    }
  }
  if (isCjk) {
    return chunks.join('').replace(/\s+/g, '').trim();
  }
  return chunks
    .join(' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchHelloAoPassage(params: {
  book: string;
  chapter: number;
  verseStart?: number;
  verseEnd?: number;
  translationKey: string;
}): Promise<PassageAttachment> {
  const { book, chapter, verseStart, verseEnd, translationKey } = params;
  const meta = HELLOAO_TRANSLATIONS[translationKey];
  const bookInfo = BIBLE_BOOKS.find((b) => b.name === book);
  if (!bookInfo || !meta) {
    throw new Error(`Unknown book "${book}" or translation.`);
  }

  const url = `https://bible.helloao.org/api/${meta.apiId}/${bookInfo.usfm}/${chapter}.json`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Could not find ${book} ${chapter} in ${meta.label}.`);
  }

  const data = (await res.json()) as HelloAoChapterResponse;
  const allVerses: PassageVerse[] = (data.chapter?.content || [])
    .filter((item) => item.type === 'verse' && typeof item.number === 'number')
    .map((item) => ({
      verse: item.number!,
      text: extractHelloAoVerseText(item.content, meta.isCjk),
    }))
    .filter((v) => v.text.length > 0);

  let selected = allVerses;
  if (verseStart !== undefined) {
    const end = verseEnd !== undefined && verseEnd >= verseStart ? verseEnd : verseStart;
    selected = allVerses.filter((v) => v.verse >= verseStart && v.verse <= end);
  }

  if (selected.length === 0) {
    const ref = formatReference(book, chapter, verseStart, verseEnd);
    throw new Error(`Could not find "${ref}" in ${meta.label}. Check the verse numbers.`);
  }

  const reference = formatReference(
    book,
    chapter,
    verseStart ? selected[0].verse : undefined,
    verseStart && selected.length > 1 ? selected[selected.length - 1].verse : undefined
  );

  return {
    id: crypto.randomUUID(),
    reference,
    book,
    chapter,
    verseStart: selected[0].verse,
    verseEnd: selected[selected.length - 1].verse,
    translation: meta.label,
    translationName: meta.name,
    text: selected.map((v) => v.text).join(meta.isCjk ? '' : ' '),
    verses: selected,
  };
}

export async function fetchBiblePassage(params: {
  book: string;
  chapter: number;
  verseStart?: number;
  verseEnd?: number;
  translation?: string;
}): Promise<PassageAttachment> {
  const { book, chapter, verseStart, verseEnd, translation = 'web' } = params;
  const key = translation.toLowerCase();

  if (HELLOAO_TRANSLATIONS[key]) {
    return fetchHelloAoPassage({ book, chapter, verseStart, verseEnd, translationKey: key });
  }

  const reference = formatReference(book, chapter, verseStart, verseEnd);
  const query = encodeURIComponent(reference);
  const url = `https://bible-api.com/${query}?translation=${encodeURIComponent(translation)}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(
      `Could not find "${reference}" in ${translation.toUpperCase()}. Check the chapter and verse numbers.`
    );
  }

  const data = (await res.json()) as BibleApiResponse;
  if (!data.verses || data.verses.length === 0) {
    throw new Error(`No verses returned for "${reference}".`);
  }

  const verses: PassageVerse[] = data.verses.map((v) => ({
    verse: v.verse,
    text: v.text.replace(/\s+/g, ' ').trim(),
  }));

  return {
    id: crypto.randomUUID(),
    reference: data.reference || reference,
    book,
    chapter,
    verseStart: verseStart || verses[0]?.verse,
    verseEnd: verseEnd || verses[verses.length - 1]?.verse,
    translation: (data.translation_id || translation).toUpperCase(),
    translationName: data.translation_name,
    text: verses.map((v) => v.text).join(' '),
    verses,
  };
}
