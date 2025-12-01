'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  ArrowLeft,
  FileText,
  Clock,
  Calendar,
  ChevronRight,
  Loader2,
  BookOpen,
  X
} from 'lucide-react';

interface Shiur {
  id: string;
  title: string;
  date: string;
  duration_seconds: number;
  series: string;
  categories: string[];
  transcript_status: string;
  audio_url: string;
  page_url: string;
}

interface Transcript {
  shiur_id: string;
  title: string;
  text: string;
  segments: Array<{
    start: number;
    end: number;
    text: string;
  }>;
}

interface SearchResult {
  shiur: Shiur;
  matches: Array<{
    text: string;
    timestamp: number;
    context: string;
  }>;
  matchCount: number;
}

function formatDuration(seconds: number): string {
  if (!seconds) return '';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}m`;
}

function formatTimestamp(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  try {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  } catch {
    return dateStr;
  }
}

export default function SearchClient() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [shiurim, setShiurim] = useState<Shiur[]>([]);
  const [transcripts, setTranscripts] = useState<Map<string, Transcript>>(new Map());
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);

  // Load catalog and transcripts
  useEffect(() => {
    async function loadData() {
      try {
        const catalogRes = await fetch('/data/catalog.json');
        const catalog = await catalogRes.json();
        setShiurim(catalog.shiurim);

        // Load all transcripts
        const transcribedShiurim = catalog.shiurim.filter(
          (s: Shiur) => s.transcript_status === 'completed'
        );

        const transcriptPromises = transcribedShiurim.map(async (shiur: Shiur) => {
          try {
            const res = await fetch(`/data/transcripts/${shiur.id}_transcript.json`);
            if (res.ok) {
              const data = await res.json();
              return { id: shiur.id, data };
            }
          } catch (e) {
            console.error(`Error loading transcript ${shiur.id}:`, e);
          }
          return null;
        });

        const loadedTranscripts = await Promise.all(transcriptPromises);
        const transcriptMap = new Map<string, Transcript>();
        loadedTranscripts.forEach(item => {
          if (item) {
            transcriptMap.set(item.id, item.data);
          }
        });
        setTranscripts(transcriptMap);
        setLoading(false);
      } catch (e) {
        console.error('Error loading data:', e);
        setLoading(false);
      }
    }

    loadData();
  }, []);

  // Perform search
  const performSearch = useCallback((searchQuery: string) => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    setSearching(true);
    const queryLower = searchQuery.toLowerCase();
    const results: SearchResult[] = [];

    // Search in transcripts
    transcripts.forEach((transcript, shiurId) => {
      const shiur = shiurim.find(s => s.id === shiurId);
      if (!shiur) return;

      const matches: SearchResult['matches'] = [];

      // Search in segments for context
      transcript.segments.forEach(segment => {
        if (segment.text.toLowerCase().includes(queryLower)) {
          // Get surrounding context
          const segmentIndex = transcript.segments.indexOf(segment);
          const prevSegment = transcript.segments[segmentIndex - 1];
          const nextSegment = transcript.segments[segmentIndex + 1];

          let context = '';
          if (prevSegment) context += prevSegment.text + ' ';
          context += segment.text;
          if (nextSegment) context += ' ' + nextSegment.text;

          matches.push({
            text: segment.text,
            timestamp: segment.start,
            context: context.slice(0, 300) + (context.length > 300 ? '...' : '')
          });
        }
      });

      if (matches.length > 0) {
        results.push({
          shiur,
          matches: matches.slice(0, 5), // Limit to 5 matches per shiur
          matchCount: matches.length
        });
      }
    });

    // Also search in shiur titles/series (for non-transcribed shiurim)
    shiurim.forEach(shiur => {
      // Skip if already in results
      if (results.find(r => r.shiur.id === shiur.id)) return;

      const titleMatch = shiur.title.toLowerCase().includes(queryLower);
      const seriesMatch = shiur.series?.toLowerCase().includes(queryLower);
      const categoryMatch = shiur.categories?.some(c => c.toLowerCase().includes(queryLower));

      if (titleMatch || seriesMatch || categoryMatch) {
        results.push({
          shiur,
          matches: [],
          matchCount: 0
        });
      }
    });

    // Sort by match count (transcript matches first)
    results.sort((a, b) => b.matchCount - a.matchCount);

    setSearchResults(results);
    setSearching(false);
  }, [transcripts, shiurim]);

  // Initial search from URL and search on query change
  useEffect(() => {
    // Get query from URL on initial load
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const urlQuery = urlParams.get('q');
      if (urlQuery && !query && !loading) {
        setQuery(urlQuery);
      }
    }
  }, [loading, query]);

  useEffect(() => {
    if (query) {
      performSearch(query);
      // Update URL without triggering a re-render
      if (typeof window !== 'undefined') {
        const newUrl = `/search?q=${encodeURIComponent(query)}`;
        window.history.replaceState({}, '', newUrl);
      }
    } else {
      setSearchResults([]);
      if (typeof window !== 'undefined' && window.location.search) {
        window.history.replaceState({}, '', '/search');
      }
    }
  }, [query, performSearch]);

  // Highlight search term in text
  const highlightText = useCallback((text: string, searchTerm: string) => {
    if (!searchTerm.trim()) return text;
    const parts = text.split(new RegExp(`(${searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
    return parts.map((part, i) =>
      part.toLowerCase() === searchTerm.toLowerCase()
        ? <mark key={i} className="bg-yellow-200 px-0.5 rounded">{part}</mark>
        : part
    );
  }, []);

  const transcribedCount = useMemo(() => transcripts.size, [transcripts]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-torah-cream">
        <div className="text-center">
          <div className="relative w-20 h-20 mx-auto mb-6">
            <div className="absolute inset-0 rounded-full border-4 border-torah-gold/20"></div>
            <div className="absolute inset-0 rounded-full border-4 border-torah-gold border-t-transparent animate-spin"></div>
            <BookOpen className="absolute inset-0 m-auto text-torah-gold" size={32} />
          </div>
          <p className="text-torah-navy font-medium">Loading search index...</p>
          <p className="text-gray-500 text-sm mt-2">Indexing {shiurim.length} shiurim</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-torah-cream">
      {/* Header */}
      <header className="bg-hero-pattern text-white py-12">
        <div className="container mx-auto px-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-gray-300 hover:text-white transition-colors mb-6"
          >
            <ArrowLeft size={18} />
            Back to Home
          </Link>

          <h1 className="text-3xl md:text-4xl font-bold mb-4">Search Transcripts</h1>
          <p className="text-gray-300 mb-8">
            Search across {transcribedCount} transcribed shiurim
          </p>

          {/* Search Input */}
          <div className="max-w-2xl">
            <div className="relative">
              <input
                type="text"
                placeholder="Search for topics, concepts, or phrases..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-12 pr-12 py-4 rounded-xl text-torah-navy text-lg outline-none focus:ring-4 focus:ring-torah-gold/30"
                autoFocus
              />
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={22} />
              {query && (
                <button
                  onClick={() => setQuery('')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X size={20} />
                </button>
              )}
            </div>

            {/* Search suggestions */}
            {!query && (
              <div className="flex flex-wrap gap-2 mt-4">
                {['Shabbos', 'Teshuva', 'Mussar', 'Tefillah', 'Chanukah'].map(suggestion => (
                  <button
                    key={suggestion}
                    onClick={() => setQuery(suggestion)}
                    className="px-4 py-1.5 bg-white/10 hover:bg-white/20 rounded-full text-sm transition-colors"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Results */}
      <main className="container mx-auto px-4 py-8">
        {searching && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="animate-spin text-torah-gold mr-3" size={24} />
            <span className="text-gray-600">Searching...</span>
          </div>
        )}

        {!searching && query && searchResults.length === 0 && (
          <div className="text-center py-16">
            <Search className="mx-auto text-gray-300 mb-4" size={48} />
            <h2 className="text-xl font-semibold text-torah-navy mb-2">No results found</h2>
            <p className="text-gray-500">
              No shiurim match "{query}". Try a different search term.
            </p>
          </div>
        )}

        {!searching && searchResults.length > 0 && (
          <>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-torah-navy">
                {searchResults.length} result{searchResults.length !== 1 ? 's' : ''} for "{query}"
              </h2>
            </div>

            <div className="space-y-6">
              {searchResults.map((result) => (
                <div
                  key={result.shiur.id}
                  className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden hover:shadow-lg transition-shadow"
                >
                  <div className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <Link
                          href={`/shiur/${result.shiur.id}`}
                          className="text-xl font-semibold text-torah-navy hover:text-torah-gold transition-colors"
                        >
                          {highlightText(result.shiur.title, query)}
                        </Link>

                        <div className="flex items-center gap-3 mt-2 text-sm text-gray-500 flex-wrap">
                          {result.shiur.date && (
                            <span className="flex items-center gap-1">
                              <Calendar size={14} />
                              {formatDate(result.shiur.date)}
                            </span>
                          )}
                          {result.shiur.duration_seconds > 0 && (
                            <span className="flex items-center gap-1">
                              <Clock size={14} />
                              {formatDuration(result.shiur.duration_seconds)}
                            </span>
                          )}
                          {result.shiur.series && (
                            <span className="px-2 py-0.5 bg-torah-navy/10 text-torah-navy rounded">
                              {result.shiur.series}
                            </span>
                          )}
                          {result.matchCount > 0 && (
                            <span className="flex items-center gap-1 text-accent-emerald">
                              <FileText size={14} />
                              {result.matchCount} match{result.matchCount !== 1 ? 'es' : ''} in transcript
                            </span>
                          )}
                        </div>
                      </div>

                      <Link
                        href={`/shiur/${result.shiur.id}`}
                        className="flex-shrink-0 p-2 text-torah-gold hover:bg-torah-gold/10 rounded-lg transition-colors"
                      >
                        <ChevronRight size={24} />
                      </Link>
                    </div>

                    {/* Transcript matches */}
                    {result.matches.length > 0 && (
                      <div className="mt-4 space-y-3">
                        {result.matches.slice(0, 3).map((match, idx) => (
                          <Link
                            key={idx}
                            href={`/shiur/${result.shiur.id}?t=${Math.floor(match.timestamp)}`}
                            className="block p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
                          >
                            <div className="flex items-start gap-3">
                              <span className="flex-shrink-0 px-2 py-1 bg-torah-gold/10 text-torah-gold text-xs font-mono rounded">
                                {formatTimestamp(match.timestamp)}
                              </span>
                              <p className="text-sm text-gray-700 line-clamp-2">
                                {highlightText(match.context, query)}
                              </p>
                            </div>
                          </Link>
                        ))}

                        {result.matchCount > 3 && (
                          <Link
                            href={`/shiur/${result.shiur.id}?search=${encodeURIComponent(query)}`}
                            className="block text-sm text-torah-gold hover:text-torah-gold-dark text-center py-2"
                          >
                            View all {result.matchCount} matches in transcript
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Empty state when no query */}
        {!query && (
          <div className="text-center py-16">
            <Search className="mx-auto text-gray-300 mb-4" size={64} />
            <h2 className="text-2xl font-bold text-torah-navy mb-3">Full-Text Transcript Search</h2>
            <p className="text-gray-500 max-w-md mx-auto mb-8">
              Search across all transcribed shiurim to find specific topics,
              concepts, or phrases. Click on a result to jump directly to that
              moment in the audio.
            </p>

            <div className="bg-white rounded-xl shadow-md border border-gray-100 p-6 max-w-md mx-auto">
              <h3 className="font-semibold text-torah-navy mb-3">Search Tips</h3>
              <ul className="text-left text-sm text-gray-600 space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-torah-gold mt-0.5">•</span>
                  Search for Hebrew terms transliterated in English
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-torah-gold mt-0.5">•</span>
                  Try topic names like "Shabbos", "Teshuva", "Tefillah"
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-torah-gold mt-0.5">•</span>
                  Search for seforim names or Torah sources
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-torah-gold mt-0.5">•</span>
                  Click timestamps to jump to that moment in the shiur
                </li>
              </ul>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
