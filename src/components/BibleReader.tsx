import { useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Loader2,
  Search,
  Share2,
  X,
} from 'lucide-react';
import { CHURCH_PROFILE } from '../data/ndolaCentralData';

type BibleVersion = 'WEB' | 'KJV';

interface BibleBook {
  id: number;
  name: string;
  testament: 'Old Testament' | 'New Testament';
  chapters: number;
}

interface BibleVerse {
  verse: number;
  text: string;
}

interface SearchHit {
  book: number;
  chapter: number;
  verse: number;
  text: string;
}

const BIBLE_BOOKS: BibleBook[] = [
  // Old Testament (1–39)
  { id: 1, name: 'Genesis', testament: 'Old Testament', chapters: 50 },
  { id: 2, name: 'Exodus', testament: 'Old Testament', chapters: 40 },
  { id: 3, name: 'Leviticus', testament: 'Old Testament', chapters: 27 },
  { id: 4, name: 'Numbers', testament: 'Old Testament', chapters: 36 },
  { id: 5, name: 'Deuteronomy', testament: 'Old Testament', chapters: 34 },
  { id: 6, name: 'Joshua', testament: 'Old Testament', chapters: 24 },
  { id: 7, name: 'Judges', testament: 'Old Testament', chapters: 21 },
  { id: 8, name: 'Ruth', testament: 'Old Testament', chapters: 4 },
  { id: 9, name: '1 Samuel', testament: 'Old Testament', chapters: 31 },
  { id: 10, name: '2 Samuel', testament: 'Old Testament', chapters: 24 },
  { id: 11, name: '1 Kings', testament: 'Old Testament', chapters: 22 },
  { id: 12, name: '2 Kings', testament: 'Old Testament', chapters: 25 },
  { id: 13, name: '1 Chronicles', testament: 'Old Testament', chapters: 29 },
  { id: 14, name: '2 Chronicles', testament: 'Old Testament', chapters: 36 },
  { id: 15, name: 'Ezra', testament: 'Old Testament', chapters: 10 },
  { id: 16, name: 'Nehemiah', testament: 'Old Testament', chapters: 13 },
  { id: 17, name: 'Esther', testament: 'Old Testament', chapters: 10 },
  { id: 18, name: 'Job', testament: 'Old Testament', chapters: 42 },
  { id: 19, name: 'Psalms', testament: 'Old Testament', chapters: 150 },
  { id: 20, name: 'Proverbs', testament: 'Old Testament', chapters: 31 },
  { id: 21, name: 'Ecclesiastes', testament: 'Old Testament', chapters: 12 },
  { id: 22, name: 'Song of Solomon', testament: 'Old Testament', chapters: 8 },
  { id: 23, name: 'Isaiah', testament: 'Old Testament', chapters: 66 },
  { id: 24, name: 'Jeremiah', testament: 'Old Testament', chapters: 52 },
  { id: 25, name: 'Lamentations', testament: 'Old Testament', chapters: 5 },
  { id: 26, name: 'Ezekiel', testament: 'Old Testament', chapters: 48 },
  { id: 27, name: 'Daniel', testament: 'Old Testament', chapters: 12 },
  { id: 28, name: 'Hosea', testament: 'Old Testament', chapters: 14 },
  { id: 29, name: 'Joel', testament: 'Old Testament', chapters: 3 },
  { id: 30, name: 'Amos', testament: 'Old Testament', chapters: 9 },
  { id: 31, name: 'Obadiah', testament: 'Old Testament', chapters: 1 },
  { id: 32, name: 'Jonah', testament: 'Old Testament', chapters: 4 },
  { id: 33, name: 'Micah', testament: 'Old Testament', chapters: 7 },
  { id: 34, name: 'Nahum', testament: 'Old Testament', chapters: 3 },
  { id: 35, name: 'Habakkuk', testament: 'Old Testament', chapters: 3 },
  { id: 36, name: 'Zephaniah', testament: 'Old Testament', chapters: 3 },
  { id: 37, name: 'Haggai', testament: 'Old Testament', chapters: 2 },
  { id: 38, name: 'Zechariah', testament: 'Old Testament', chapters: 14 },
  { id: 39, name: 'Malachi', testament: 'Old Testament', chapters: 4 },
  // New Testament (40–66)
  { id: 40, name: 'Matthew', testament: 'New Testament', chapters: 28 },
  { id: 41, name: 'Mark', testament: 'New Testament', chapters: 16 },
  { id: 42, name: 'Luke', testament: 'New Testament', chapters: 24 },
  { id: 43, name: 'John', testament: 'New Testament', chapters: 21 },
  { id: 44, name: 'Acts', testament: 'New Testament', chapters: 28 },
  { id: 45, name: 'Romans', testament: 'New Testament', chapters: 16 },
  { id: 46, name: '1 Corinthians', testament: 'New Testament', chapters: 16 },
  { id: 47, name: '2 Corinthians', testament: 'New Testament', chapters: 13 },
  { id: 48, name: 'Galatians', testament: 'New Testament', chapters: 6 },
  { id: 49, name: 'Ephesians', testament: 'New Testament', chapters: 6 },
  { id: 50, name: 'Philippians', testament: 'New Testament', chapters: 4 },
  { id: 51, name: 'Colossians', testament: 'New Testament', chapters: 4 },
  { id: 52, name: '1 Thessalonians', testament: 'New Testament', chapters: 5 },
  { id: 53, name: '2 Thessalonians', testament: 'New Testament', chapters: 3 },
  { id: 54, name: '1 Timothy', testament: 'New Testament', chapters: 6 },
  { id: 55, name: '2 Timothy', testament: 'New Testament', chapters: 4 },
  { id: 56, name: 'Titus', testament: 'New Testament', chapters: 3 },
  { id: 57, name: 'Philemon', testament: 'New Testament', chapters: 1 },
  { id: 58, name: 'Hebrews', testament: 'New Testament', chapters: 13 },
  { id: 59, name: 'James', testament: 'New Testament', chapters: 5 },
  { id: 60, name: '1 Peter', testament: 'New Testament', chapters: 5 },
  { id: 61, name: '2 Peter', testament: 'New Testament', chapters: 3 },
  { id: 62, name: '1 John', testament: 'New Testament', chapters: 5 },
  { id: 63, name: '2 John', testament: 'New Testament', chapters: 1 },
  { id: 64, name: '3 John', testament: 'New Testament', chapters: 1 },
  { id: 65, name: 'Jude', testament: 'New Testament', chapters: 1 },
  { id: 66, name: 'Revelation', testament: 'New Testament', chapters: 22 },
];

function cleanScriptureText(raw: string): string {
  return raw
    .replace(/<S>\d+<\/S>/gi, '') // Strip Strong's Concordance reference numbers (e.g. <S>7225</S>)
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+([,.;:?!])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function BibleReader() {
  const [selectedVersion, setSelectedVersion] = useState<BibleVersion | null>(null);
  const [bookId, setBookId] = useState<number>(1);
  const [chapter, setChapter] = useState<number>(1);
  const [verses, setVerses] = useState<BibleVerse[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [fontSize, setFontSize] = useState<'base' | 'lg' | 'xl'>('base');
  const [selectedVerse, setSelectedVerse] = useState<number | null>(null);
  const [copiedVerse, setCopiedVerse] = useState<number | null>(null);

  // Scripture keyword search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [showSearchPanel, setShowSearchPanel] = useState(false);

  const currentBook = BIBLE_BOOKS.find((b) => b.id === bookId) || BIBLE_BOOKS[0];

  useEffect(() => {
    if (!selectedVersion) return;

    let cancelled = false;
    const loadChapter = async () => {
      setLoading(true);
      setErrorMsg('');
      setSelectedVerse(null);

      try {
        const res = await fetch(
          `https://bolls.life/get-text/${selectedVersion}/${bookId}/${chapter}/`
        );
        if (!res.ok) throw new Error('Primary Bible service unavailable');
        const data = (await res.json()) as { verse: number; text: string }[];
        if (!cancelled && Array.isArray(data) && data.length > 0) {
          setVerses(
            data.map((v) => ({
              verse: v.verse,
              text: cleanScriptureText(v.text),
            }))
          );
          setLoading(false);
          return;
        }
        throw new Error('Empty scripture response');
      } catch {
        // Backup public-domain Bible API (supports both WEB and KJV)
        try {
          const fallbackRes = await fetch(
            `https://bible-api.com/${encodeURIComponent(
              currentBook.name
            )}+${chapter}?translation=${selectedVersion.toLowerCase()}`
          );
          if (fallbackRes.ok) {
            const fallbackJson = (await fallbackRes.json()) as {
              verses?: { verse: number; text: string }[];
            };
            if (!cancelled && fallbackJson.verses?.length) {
              setVerses(
                fallbackJson.verses.map((v) => ({
                  verse: v.verse,
                  text: v.text.replace(/\s+/g, ' ').trim(),
                }))
              );
              setLoading(false);
              return;
            }
          }
        } catch {
          // Fall through to friendly offline message
        }

        if (!cancelled) {
          setVerses([]);
          setErrorMsg(
            `Could not load ${currentBook.name} ${chapter} (${selectedVersion}) right now. Please check your internet connection or open it on BibleGateway below.`
          );
          setLoading(false);
        }
      }
    };

    loadChapter();
    return () => {
      cancelled = true;
    };
  }, [selectedVersion, bookId, chapter, currentBook.name]);

  const handleBookChange = (newBookId: number) => {
    setBookId(newBookId);
    setChapter(1);
  };

  const handlePrevChapter = () => {
    if (chapter > 1) {
      setChapter(chapter - 1);
    } else if (bookId > 1) {
      const prevBook = BIBLE_BOOKS.find((b) => b.id === bookId - 1);
      if (prevBook) {
        setBookId(prevBook.id);
        setChapter(prevBook.chapters);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNextChapter = () => {
    if (chapter < currentBook.chapters) {
      setChapter(chapter + 1);
    } else if (bookId < 66) {
      setBookId(bookId + 1);
      setChapter(1);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchScripture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim() || !selectedVersion) return;
    setSearching(true);
    setShowSearchPanel(true);

    try {
      const res = await fetch(
        `https://bolls.life/v2/find/${selectedVersion}?search=${encodeURIComponent(
          searchQuery.trim()
        )}&match_case=false&match_whole=false`
      );
      if (res.ok) {
        const data = (await res.json()) as { results?: SearchHit[] };
        setSearchResults(
          (data.results || []).slice(0, 25).map((hit) => ({
            ...hit,
            text: cleanScriptureText(hit.text),
          }))
        );
      } else {
        setSearchResults([]);
      }
    } catch {
      setSearchResults([]);
    }
    setSearching(false);
  };

  const handleCopyVerse = (v: BibleVerse) => {
    const formatted = `${currentBook.name} ${chapter}:${v.verse} (${selectedVersion}) — "${v.text}"`;
    navigator.clipboard.writeText(formatted);
    setCopiedVerse(v.verse);
    window.setTimeout(() => setCopiedVerse(null), 2000);
  };

  const handleShareVerseWhatsApp = (v: BibleVerse) => {
    const message = `*${currentBook.name} ${chapter}:${v.verse} (${selectedVersion})*\n"${v.text}"\n\n— Shared from ${CHURCH_PROFILE.shortName}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
  };

  // Step 1 Prompt: Ask whether the user wants Modern English (WEB) or King James Version (KJV)
  if (!selectedVersion) {
    return (
      <section className="py-14 px-4 max-w-4xl mx-auto">
        <div className="rounded-3xl border-2 border-sda-gold bg-gradient-to-br from-sda-green-dark via-sda-green to-sda-green-dark text-white p-8 sm:p-12 shadow-xl text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-sda-gold/20 border border-sda-gold flex items-center justify-center mx-auto">
            <BookOpen className="w-8 h-8 text-sda-gold-light" />
          </div>
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-sda-gold-light">
              Holy Scriptures • 66 Books
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold">
              Which Bible Version Would You Like to Read?
            </h1>
            <p className="text-emerald-100 text-sm sm:text-base max-w-xl mx-auto">
              Both <strong>Modern English (World English Bible — WEB)</strong> and the{' '}
              <strong>King James Version (KJV)</strong> are available in full. Choose your
              preferred translation below—you can switch anytime while reading.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 max-w-2xl mx-auto pt-2 text-left">
            <button
              onClick={() => setSelectedVersion('WEB')}
              className="p-6 rounded-2xl bg-white text-slate-800 hover:ring-4 hover:ring-sda-gold transition shadow-md cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="px-3 py-1 rounded-full bg-sda-mint text-sda-green-dark font-bold text-xs">
                  MODERN ENGLISH • WEB
                </span>
                <span className="text-xs font-bold text-sda-gold group-hover:translate-x-0.5 transition">
                  Read WEB →
                </span>
              </div>
              <h2 className="font-serif text-xl font-bold text-sda-green-dark">
                World English Bible
              </h2>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Clear, contemporary English translation (free from copyright restrictions), ideal
                for Sabbath School study, youth fellowship, and daily devotion.
              </p>
            </button>

            <button
              onClick={() => setSelectedVersion('KJV')}
              className="p-6 rounded-2xl bg-white text-slate-800 hover:ring-4 hover:ring-sda-gold transition shadow-md cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="px-3 py-1 rounded-full bg-sda-gold-pale text-sda-gold font-bold text-xs">
                  CLASSIC • KJV
                </span>
                <span className="text-xs font-bold text-sda-green-dark group-hover:translate-x-0.5 transition">
                  Read KJV →
                </span>
              </div>
              <h2 className="font-serif text-xl font-bold text-sda-green-dark">
                King James Version
              </h2>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Classic, time-honored English translation widely used in Adventist preaching,
                memorization, and doctrinal study.
              </p>
            </button>
          </div>
        </div>
      </section>
    );
  }

  const fontSizeClass =
    fontSize === 'xl'
      ? 'text-lg sm:text-xl leading-relaxed'
      : fontSize === 'lg'
        ? 'text-base sm:text-lg leading-relaxed'
        : 'text-sm sm:text-base leading-relaxed';

  return (
    <section className="py-10 px-4 max-w-5xl mx-auto">
      {/* Header & Instant WEB / KJV Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-sda-gold">
            Holy Scriptures • Full Bible
          </span>
          <h1 className="font-serif text-3xl font-bold text-sda-green-dark">
            {currentBook.name} {chapter}
          </h1>
        </div>

        {/* Version Switcher Pill + Text Size */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-sda-mint p-1 border border-emerald-200">
            <button
              onClick={() => setSelectedVersion('WEB')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                selectedVersion === 'WEB'
                  ? 'bg-sda-green-dark text-white shadow-xs'
                  : 'text-sda-green-dark hover:bg-white/60'
              }`}
              title="World English Bible (Modern English)"
            >
              Modern (WEB)
            </button>
            <button
              onClick={() => setSelectedVersion('KJV')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                selectedVersion === 'KJV'
                  ? 'bg-sda-green-dark text-white shadow-xs'
                  : 'text-sda-green-dark hover:bg-white/60'
              }`}
              title="King James Version"
            >
              KJV
            </button>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-bold">
            <button
              onClick={() => setFontSize('base')}
              className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                fontSize === 'base' ? 'bg-sda-gold-pale text-sda-green-dark' : 'text-slate-600'
              }`}
              title="Standard text size"
            >
              A
            </button>
            <button
              onClick={() => setFontSize('lg')}
              className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                fontSize === 'lg' ? 'bg-sda-gold-pale text-sda-green-dark' : 'text-slate-600'
              }`}
              title="Large text size"
            >
              A+
            </button>
            <button
              onClick={() => setFontSize('xl')}
              className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                fontSize === 'xl' ? 'bg-sda-gold-pale text-sda-green-dark' : 'text-slate-600'
              }`}
              title="Extra-large text size"
            >
              A++
            </button>
          </div>
        </div>
      </div>

      {/* Book, Chapter & Keyword Search Bar */}
      <div className="p-4 rounded-2xl bg-sda-mint/60 border border-emerald-100 mb-6 space-y-3">
        <div className="grid sm:grid-cols-12 gap-3">
          {/* Book Selector */}
          <div className="sm:col-span-5">
            <label className="block text-[11px] font-bold uppercase text-sda-green-dark mb-1">
              Book (66 Books)
            </label>
            <select
              value={bookId}
              onChange={(e) => handleBookChange(Number(e.target.value))}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-sda-green-dark"
            >
              <optgroup label="Old Testament (39 Books)">
                {BIBLE_BOOKS.filter((b) => b.testament === 'Old Testament').map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="New Testament (27 Books)">
                {BIBLE_BOOKS.filter((b) => b.testament === 'New Testament').map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          {/* Chapter Selector */}
          <div className="sm:col-span-3">
            <label className="block text-[11px] font-bold uppercase text-sda-green-dark mb-1">
              Chapter
            </label>
            <select
              value={chapter}
              onChange={(e) => setChapter(Number(e.target.value))}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-sda-green-dark"
            >
              {Array.from({ length: currentBook.chapters }, (_, i) => i + 1).map((ch) => (
                <option key={ch} value={ch}>
                  Chapter {ch}
                </option>
              ))}
            </select>
          </div>

          {/* Scripture Search Input */}
          <form onSubmit={handleSearchScripture} className="sm:col-span-4">
            <label className="block text-[11px] font-bold uppercase text-sda-green-dark mb-1">
              Search {selectedVersion}
            </label>
            <div className="flex gap-1.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="e.g. Sabbath, grace..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="px-3.5 py-2.5 rounded-xl bg-sda-green-dark text-white text-xs font-bold cursor-pointer"
              >
                {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Find'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Scripture Search Results Drawer */}
      {showSearchPanel && (
        <div className="mb-6 p-5 rounded-2xl bg-sda-gold-pale/60 border border-sda-gold space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-sda-green-dark">
              Search Results for “{searchQuery}” ({selectedVersion})
            </h2>
            <button
              onClick={() => setShowSearchPanel(false)}
              className="p-1 rounded hover:bg-black/5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {searching ? (
            <p className="text-xs text-slate-600 flex items-center gap-2 py-3">
              <Loader2 className="w-4 h-4 animate-spin" /> Searching scriptures...
            </p>
          ) : searchResults.length === 0 ? (
            <p className="text-xs text-slate-600 py-2">
              No matching verses found. Try another keyword.
            </p>
          ) : (
            <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
              {searchResults.map((hit, idx) => {
                const hitBook = BIBLE_BOOKS.find((b) => b.id === hit.book);
                return (
                  <button
                    key={idx}
                    onClick={() => {
                      setBookId(hit.book);
                      setChapter(hit.chapter);
                      setSelectedVerse(hit.verse);
                      setShowSearchPanel(false);
                    }}
                    className="w-full text-left p-3 rounded-xl bg-white hover:border-sda-gold border border-slate-200 transition cursor-pointer"
                  >
                    <p className="text-xs font-bold text-sda-green-dark">
                      {hitBook?.name} {hit.chapter}:{hit.verse}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{hit.text}</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Scripture Reading Canvas */}
      <div className="p-6 sm:p-8 rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 mb-5">
          <div>
            <span className="text-xs font-bold text-sda-gold">{currentBook.testament}</span>
            <h2 className="font-serif text-2xl font-bold text-sda-green-dark">
              {currentBook.name} — Chapter {chapter}{' '}
              <span className="text-sm font-sans font-bold text-sda-green">
                ({selectedVersion === 'WEB' ? 'World English Bible' : 'King James Version'})
              </span>
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <a
              href={`https://www.biblegateway.com/passage/?search=${encodeURIComponent(
                `${currentBook.name} ${chapter}`
              )}&version=NIV`}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-sda-green-dark hover:underline inline-flex items-center gap-1"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Read in NIV
            </a>
            <span className="text-xs text-slate-400 hidden sm:inline">
              • Tap any verse to share
            </span>
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-sda-green" />
            Loading {currentBook.name} {chapter} ({selectedVersion})...
          </div>
        ) : errorMsg ? (
          <div className="py-10 text-center space-y-4">
            <p className="text-sm text-slate-600 max-w-md mx-auto">{errorMsg}</p>
            <a
              href={`https://www.biblegateway.com/passage/?search=${encodeURIComponent(
                `${currentBook.name} ${chapter}`
              )}&version=${selectedVersion}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sda-green-dark text-white text-xs font-bold"
            >
              <ExternalLink className="w-4 h-4" /> Open {currentBook.name} {chapter} on
              BibleGateway
            </a>
          </div>
        ) : (
          <div className={`space-y-3 text-slate-800 ${fontSizeClass}`}>
            {verses.map((v) => {
              const isHighlighted = selectedVerse === v.verse;
              return (
                <div
                  key={v.verse}
                  onClick={() => setSelectedVerse(isHighlighted ? null : v.verse)}
                  className={`p-2.5 rounded-xl transition cursor-pointer ${
                    isHighlighted
                      ? 'bg-sda-gold-pale/60 border border-sda-gold/50'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <p>
                    <sup className="font-bold text-sda-gold mr-2 text-xs select-none">
                      {v.verse}
                    </sup>
                    <span>{v.text}</span>
                  </p>
                  {isHighlighted && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex flex-wrap items-center gap-2 mt-2 pt-2 border-t border-sda-gold/30"
                    >
                      <button
                        onClick={() => handleCopyVerse(v)}
                        className="px-3 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedVerse === v.verse ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> Copy Verse
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => handleShareVerseWhatsApp(v)}
                        className="px-3 py-1 rounded-lg bg-sda-green-dark text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" /> Share to WhatsApp
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Bottom Previous / Next Chapter Navigation */}
        <div className="flex items-center justify-between pt-6 mt-6 border-t border-slate-100">
          <button
            onClick={handlePrevChapter}
            disabled={bookId === 1 && chapter === 1}
            className="px-4 py-2.5 rounded-xl bg-sda-mint hover:bg-emerald-100 text-sda-green-dark font-bold text-xs inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Previous Chapter
          </button>
          <span className="text-xs font-semibold text-slate-500">
            {currentBook.name} {chapter} of {currentBook.chapters}
          </span>
          <button
            onClick={handleNextChapter}
            disabled={bookId === 66 && chapter === 22}
            className="px-4 py-2.5 rounded-xl bg-sda-green-dark hover:bg-sda-green text-white font-bold text-xs inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            Next Chapter <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}