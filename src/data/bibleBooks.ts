import type { PassageAttachment, PassageVerse } from '../types';

export interface BibleBook {
  name: string;
  abbr: string;
  testament: 'OT' | 'NT';
  chapters: number;
}

export const BIBLE_TRANSLATIONS = [
  { id: 'web', label: 'WEB', name: 'World English Bible' },
  { id: 'kjv', label: 'KJV', name: 'King James Version' },
  { id: 'asv', label: 'ASV', name: 'American Standard Version' },
  { id: 'bbe', label: 'BBE', name: 'Bible in Basic English' },
  { id: 'ylt', label: 'YLT', name: "Young's Literal Translation" },
] as const;

export const BIBLE_BOOKS: BibleBook[] = [
  // Old Testament (39)
  { name: 'Genesis', abbr: 'Gen', testament: 'OT', chapters: 50 },
  { name: 'Exodus', abbr: 'Exod', testament: 'OT', chapters: 40 },
  { name: 'Leviticus', abbr: 'Lev', testament: 'OT', chapters: 27 },
  { name: 'Numbers', abbr: 'Num', testament: 'OT', chapters: 36 },
  { name: 'Deuteronomy', abbr: 'Deut', testament: 'OT', chapters: 34 },
  { name: 'Joshua', abbr: 'Josh', testament: 'OT', chapters: 24 },
  { name: 'Judges', abbr: 'Judg', testament: 'OT', chapters: 21 },
  { name: 'Ruth', abbr: 'Ruth', testament: 'OT', chapters: 4 },
  { name: '1 Samuel', abbr: '1 Sam', testament: 'OT', chapters: 31 },
  { name: '2 Samuel', abbr: '2 Sam', testament: 'OT', chapters: 24 },
  { name: '1 Kings', abbr: '1 Kgs', testament: 'OT', chapters: 22 },
  { name: '2 Kings', abbr: '2 Kgs', testament: 'OT', chapters: 25 },
  { name: '1 Chronicles', abbr: '1 Chr', testament: 'OT', chapters: 29 },
  { name: '2 Chronicles', abbr: '2 Chr', testament: 'OT', chapters: 36 },
  { name: 'Ezra', abbr: 'Ezra', testament: 'OT', chapters: 10 },
  { name: 'Nehemiah', abbr: 'Neh', testament: 'OT', chapters: 13 },
  { name: 'Esther', abbr: 'Esth', testament: 'OT', chapters: 10 },
  { name: 'Job', abbr: 'Job', testament: 'OT', chapters: 42 },
  { name: 'Psalms', abbr: 'Ps', testament: 'OT', chapters: 150 },
  { name: 'Proverbs', abbr: 'Prov', testament: 'OT', chapters: 31 },
  { name: 'Ecclesiastes', abbr: 'Eccl', testament: 'OT', chapters: 12 },
  { name: 'Song of Solomon', abbr: 'Song', testament: 'OT', chapters: 8 },
  { name: 'Isaiah', abbr: 'Isa', testament: 'OT', chapters: 66 },
  { name: 'Jeremiah', abbr: 'Jer', testament: 'OT', chapters: 52 },
  { name: 'Lamentations', abbr: 'Lam', testament: 'OT', chapters: 5 },
  { name: 'Ezekiel', abbr: 'Ezek', testament: 'OT', chapters: 48 },
  { name: 'Daniel', abbr: 'Dan', testament: 'OT', chapters: 12 },
  { name: 'Hosea', abbr: 'Hos', testament: 'OT', chapters: 14 },
  { name: 'Joel', abbr: 'Joel', testament: 'OT', chapters: 3 },
  { name: 'Amos', abbr: 'Amos', testament: 'OT', chapters: 9 },
  { name: 'Obadiah', abbr: 'Obad', testament: 'OT', chapters: 1 },
  { name: 'Jonah', abbr: 'Jonah', testament: 'OT', chapters: 4 },
  { name: 'Micah', abbr: 'Mic', testament: 'OT', chapters: 7 },
  { name: 'Nahum', abbr: 'Nah', testament: 'OT', chapters: 3 },
  { name: 'Habakkuk', abbr: 'Hab', testament: 'OT', chapters: 3 },
  { name: 'Zephaniah', abbr: 'Zeph', testament: 'OT', chapters: 3 },
  { name: 'Haggai', abbr: 'Hag', testament: 'OT', chapters: 2 },
  { name: 'Zechariah', abbr: 'Zech', testament: 'OT', chapters: 14 },
  { name: 'Malachi', abbr: 'Mal', testament: 'OT', chapters: 4 },
  // New Testament (27)
  { name: 'Matthew', abbr: 'Matt', testament: 'NT', chapters: 28 },
  { name: 'Mark', abbr: 'Mark', testament: 'NT', chapters: 16 },
  { name: 'Luke', abbr: 'Luke', testament: 'NT', chapters: 24 },
  { name: 'John', abbr: 'John', testament: 'NT', chapters: 21 },
  { name: 'Acts', abbr: 'Acts', testament: 'NT', chapters: 28 },
  { name: 'Romans', abbr: 'Rom', testament: 'NT', chapters: 16 },
  { name: '1 Corinthians', abbr: '1 Cor', testament: 'NT', chapters: 16 },
  { name: '2 Corinthians', abbr: '2 Cor', testament: 'NT', chapters: 13 },
  { name: 'Galatians', abbr: 'Gal', testament: 'NT', chapters: 6 },
  { name: 'Ephesians', abbr: 'Eph', testament: 'NT', chapters: 6 },
  { name: 'Philippians', abbr: 'Phil', testament: 'NT', chapters: 4 },
  { name: 'Colossians', abbr: 'Col', testament: 'NT', chapters: 4 },
  { name: '1 Thessalonians', abbr: '1 Thess', testament: 'NT', chapters: 5 },
  { name: '2 Thessalonians', abbr: '2 Thess', testament: 'NT', chapters: 3 },
  { name: '1 Timothy', abbr: '1 Tim', testament: 'NT', chapters: 6 },
  { name: '2 Timothy', abbr: '2 Tim', testament: 'NT', chapters: 4 },
  { name: 'Titus', abbr: 'Titus', testament: 'NT', chapters: 3 },
  { name: 'Philemon', abbr: 'Phlm', testament: 'NT', chapters: 1 },
  { name: 'Hebrews', abbr: 'Heb', testament: 'NT', chapters: 13 },
  { name: 'James', abbr: 'Jas', testament: 'NT', chapters: 5 },
  { name: '1 Peter', abbr: '1 Pet', testament: 'NT', chapters: 5 },
  { name: '2 Peter', abbr: '2 Pet', testament: 'NT', chapters: 3 },
  { name: '1 John', abbr: '1 John', testament: 'NT', chapters: 5 },
  { name: '2 John', abbr: '2 John', testament: 'NT', chapters: 1 },
  { name: '3 John', abbr: '3 John', testament: 'NT', chapters: 1 },
  { name: 'Jude', abbr: 'Jude', testament: 'NT', chapters: 1 },
  { name: 'Revelation', abbr: 'Rev', testament: 'NT', chapters: 22 },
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

export async function fetchBiblePassage(params: {
  book: string;
  chapter: number;
  verseStart?: number;
  verseEnd?: number;
  translation?: string;
}): Promise<PassageAttachment> {
  const { book, chapter, verseStart, verseEnd, translation = 'web' } = params;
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
