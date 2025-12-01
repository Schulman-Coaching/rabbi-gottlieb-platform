'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Search, X, ChevronUp, ChevronDown } from 'lucide-react';

interface Segment {
  start: number;
  end: number;
  text: string;
}

interface TranscriptViewerProps {
  segments: Segment[];
  currentTime: number;
  onSegmentClick: (time: number) => void;
  searchQuery?: string;
}

function formatTimestamp(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function TranscriptViewer({
  segments,
  currentTime,
  onSegmentClick,
  searchQuery: externalSearchQuery
}: TranscriptViewerProps) {
  const [internalSearchQuery, setInternalSearchQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const [autoScroll, setAutoScroll] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const segmentRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  const searchQuery = externalSearchQuery || internalSearchQuery;

  // Find current segment based on time
  const currentSegmentIndex = useMemo(() => {
    for (let i = segments.length - 1; i >= 0; i--) {
      if (currentTime >= segments[i].start) {
        return i;
      }
    }
    return 0;
  }, [segments, currentTime]);

  // Filter segments based on search
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const query = searchQuery.toLowerCase();
    return segments
      .map((seg, index) => ({ ...seg, index }))
      .filter(seg => seg.text.toLowerCase().includes(query));
  }, [segments, searchQuery]);

  // Navigate through search results
  const navigateSearch = useCallback((direction: 'next' | 'prev') => {
    if (searchResults.length === 0) return;

    let newIndex: number;
    if (highlightedIndex === -1) {
      newIndex = direction === 'next' ? 0 : searchResults.length - 1;
    } else {
      newIndex = direction === 'next'
        ? (highlightedIndex + 1) % searchResults.length
        : (highlightedIndex - 1 + searchResults.length) % searchResults.length;
    }

    setHighlightedIndex(newIndex);
    const segmentIndex = searchResults[newIndex].index;
    onSegmentClick(segments[segmentIndex].start);
  }, [searchResults, highlightedIndex, segments, onSegmentClick]);

  // Auto-scroll to current segment
  useEffect(() => {
    if (!autoScroll || searchQuery) return;

    const segmentEl = segmentRefs.current.get(currentSegmentIndex);
    if (segmentEl && containerRef.current) {
      const containerRect = containerRef.current.getBoundingClientRect();
      const segmentRect = segmentEl.getBoundingClientRect();

      const isVisible =
        segmentRect.top >= containerRect.top &&
        segmentRect.bottom <= containerRect.bottom;

      if (!isVisible) {
        segmentEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [currentSegmentIndex, autoScroll, searchQuery]);

  // Highlight search matches in text
  const highlightText = useCallback((text: string, query: string) => {
    if (!query.trim()) return text;

    const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
    return parts.map((part, i) =>
      part.toLowerCase() === query.toLowerCase()
        ? <mark key={i} className="bg-yellow-200 px-0.5 rounded">{part}</mark>
        : part
    );
  }, []);

  const clearSearch = useCallback(() => {
    setInternalSearchQuery('');
    setHighlightedIndex(-1);
  }, []);

  return (
    <div className="flex flex-col h-full">
      {/* Search Bar */}
      <div className="p-4 border-b border-gray-200 bg-gray-50">
        <div className="relative">
          <input
            type="text"
            placeholder="Search transcript..."
            value={internalSearchQuery}
            onChange={(e) => {
              setInternalSearchQuery(e.target.value);
              setHighlightedIndex(-1);
            }}
            className="w-full pl-10 pr-20 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-torah-gold focus:border-transparent outline-none text-sm"
          />
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />

          {searchQuery && (
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {searchResults.length > 0 && (
                <>
                  <span className="text-xs text-gray-500 mr-1">
                    {highlightedIndex >= 0 ? highlightedIndex + 1 : 0}/{searchResults.length}
                  </span>
                  <button
                    onClick={() => navigateSearch('prev')}
                    className="p-1 hover:bg-gray-200 rounded"
                    title="Previous match"
                  >
                    <ChevronUp size={16} />
                  </button>
                  <button
                    onClick={() => navigateSearch('next')}
                    className="p-1 hover:bg-gray-200 rounded"
                    title="Next match"
                  >
                    <ChevronDown size={16} />
                  </button>
                </>
              )}
              <button
                onClick={clearSearch}
                className="p-1 hover:bg-gray-200 rounded"
                title="Clear search"
              >
                <X size={16} />
              </button>
            </div>
          )}
        </div>

        {/* Auto-scroll toggle */}
        <div className="flex items-center justify-between mt-2">
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={autoScroll}
              onChange={(e) => setAutoScroll(e.target.checked)}
              className="rounded border-gray-300 text-torah-gold focus:ring-torah-gold"
            />
            Auto-scroll with audio
          </label>

          {searchQuery && searchResults.length === 0 && (
            <span className="text-sm text-gray-500">No matches found</span>
          )}
        </div>
      </div>

      {/* Transcript Content */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto p-4 space-y-1"
      >
        {segments.map((segment, index) => {
          const isCurrentSegment = index === currentSegmentIndex;
          const isSearchResult = searchQuery && segment.text.toLowerCase().includes(searchQuery.toLowerCase());
          const isHighlighted = highlightedIndex >= 0 && searchResults[highlightedIndex]?.index === index;

          return (
            <div
              key={index}
              ref={(el) => {
                if (el) segmentRefs.current.set(index, el);
              }}
              onClick={() => onSegmentClick(segment.start)}
              className={`
                group flex gap-3 p-3 rounded-lg cursor-pointer transition-all duration-200
                ${isCurrentSegment ? 'bg-torah-gold/10 border-l-4 border-torah-gold' : 'hover:bg-gray-50'}
                ${isHighlighted ? 'bg-yellow-100 border-l-4 border-yellow-400' : ''}
                ${isSearchResult && !isHighlighted ? 'bg-yellow-50' : ''}
              `}
            >
              <button
                className={`
                  flex-shrink-0 text-xs font-mono px-2 py-1 rounded transition-colors
                  ${isCurrentSegment
                    ? 'bg-torah-gold text-white'
                    : 'bg-gray-100 text-gray-500 group-hover:bg-torah-gold/20 group-hover:text-torah-navy'
                  }
                `}
              >
                {formatTimestamp(segment.start)}
              </button>
              <p className={`
                text-sm leading-relaxed
                ${isCurrentSegment ? 'text-torah-navy font-medium' : 'text-gray-700'}
              `}>
                {highlightText(segment.text, searchQuery)}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
