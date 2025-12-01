'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Play,
  Book,
  Search,
  FileText,
  Clock,
  Calendar,
  ChevronRight,
  ExternalLink,
  Sparkles,
  BookOpen,
  GraduationCap,
  Heart,
  X,
  Volume2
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

interface Catalog {
  shiurim: Shiur[];
  statistics: {
    total_shiurim: number;
    total_duration_hours: number;
    downloaded: number;
    transcribed: number;
    by_category: Record<string, number>;
    by_series: Record<string, number>;
  };
}

function formatDuration(seconds: number): string {
  if (!seconds) return '';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}m`;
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

// Animated counter component
function AnimatedNumber({ value, suffix = '' }: { value: number; suffix?: string }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const duration = 1500;
    const steps = 60;
    const stepDuration = duration / steps;
    const increment = value / steps;
    let current = 0;

    const timer = setInterval(() => {
      current += increment;
      if (current >= value) {
        setDisplayValue(value);
        clearInterval(timer);
      } else {
        setDisplayValue(Math.floor(current));
      }
    }, stepDuration);

    return () => clearInterval(timer);
  }, [value]);

  return <span>{displayValue.toLocaleString()}{suffix}</span>;
}

export default function HomeClient() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<string | null>(null);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  useEffect(() => {
    fetch('/data/catalog.json')
      .then(res => res.json())
      .then(data => {
        setCatalog(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Error loading catalog:', err);
        setLoading(false);
      });
  }, []);

  const filteredShiurim = useMemo(() => {
    if (!catalog) return [];

    let filtered = catalog.shiurim;

    // Apply search
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(s =>
        s.title.toLowerCase().includes(query) ||
        s.series?.toLowerCase().includes(query) ||
        s.categories?.some(c => c.toLowerCase().includes(query))
      );
    }

    // Apply category/series filter
    if (activeFilter) {
      filtered = filtered.filter(s =>
        s.series === activeFilter ||
        s.categories?.includes(activeFilter)
      );
    }

    return filtered;
  }, [catalog, searchQuery, activeFilter]);

  const displayedShiurim = useMemo(() => {
    return filteredShiurim.slice(0, searchQuery || activeFilter ? 30 : 12);
  }, [filteredShiurim, searchQuery, activeFilter]);

  const transcribedShiurim = useMemo(() => {
    return catalog?.shiurim.filter(s => s.transcript_status === 'completed') || [];
  }, [catalog]);

  const stats = catalog?.statistics || {
    total_shiurim: 1736,
    total_duration_hours: 5,
    downloaded: 32,
    transcribed: 4
  };

  const seriesCounts = catalog?.statistics?.by_series || {};
  const featuredSeries = useMemo(() => {
    return Object.entries(seriesCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, count]) => ({ name, count }));
  }, [seriesCounts]);

  const categoryCounts = catalog?.statistics?.by_category || {};
  const categories = useMemo(() => {
    return Object.entries(categoryCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, count]) => ({ name, count }));
  }, [categoryCounts]);

  const clearFilters = () => {
    setSearchQuery('');
    setActiveFilter(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-torah-cream">
        <div className="text-center">
          <div className="relative w-20 h-20 mx-auto mb-6">
            <div className="absolute inset-0 rounded-full border-4 border-torah-gold/20"></div>
            <div className="absolute inset-0 rounded-full border-4 border-torah-gold border-t-transparent animate-spin"></div>
            <BookOpen className="absolute inset-0 m-auto text-torah-gold" size={32} />
          </div>
          <p className="text-torah-navy font-medium">Loading Torah teachings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-hero-pattern text-white">
        {/* Decorative elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-torah-gold/10 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-torah-gold/5 rounded-full blur-3xl"></div>
        </div>

        <div className="relative container mx-auto px-4 py-16 md:py-24">
          {/* Header */}
          <div className="text-center mb-12 animate-fade-in-down">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full mb-6">
              <Sparkles className="text-torah-gold" size={16} />
              <span className="text-sm font-medium text-gray-200">Digital Torah Archive</span>
            </div>

            <h1 className="text-4xl md:text-6xl font-bold mb-4 tracking-tight">
              Rabbi Dovid Gottlieb
            </h1>
            <p className="text-xl md:text-2xl text-torah-gold font-serif mb-2">
              Torah Teachings
            </p>
            <p className="text-gray-300 max-w-2xl mx-auto">
              Ra"M at Yeshivat Har Etzion | Rabbi of Kehillat HaEla | Author of Ateret Yaakov
            </p>
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="max-w-2xl mx-auto mb-12 animate-fade-in-up">
            <div className="relative">
              <input
                type="text"
                placeholder="Search shiurim by title, topic, or series..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="search-input text-lg"
              />
              <button type="submit" className="search-btn">
                <Search size={22} />
              </button>
            </div>

            {/* Quick filters */}
            <div className="flex flex-wrap justify-center gap-2 mt-4">
              {['Chanukah', 'Parsha', 'Mussar'].map(topic => (
                <button
                  type="button"
                  key={topic}
                  onClick={() => router.push(`/search?q=${encodeURIComponent(topic)}`)}
                  className="px-4 py-1.5 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-full text-sm font-medium transition-all duration-200"
                >
                  {topic}
                </button>
              ))}
              <Link
                href="/search"
                className="px-4 py-1.5 bg-torah-gold/20 hover:bg-torah-gold/30 text-torah-gold border border-torah-gold/30 backdrop-blur-sm rounded-full text-sm font-medium transition-all duration-200"
              >
                Advanced Search
              </Link>
            </div>
          </form>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto animate-fade-in">
            <div className="stat-card">
              <div className="stat-number">
                <AnimatedNumber value={1736} />
              </div>
              <div className="stat-label">Total Shiurim</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">
                <AnimatedNumber value={stats.downloaded} />
              </div>
              <div className="stat-label">Downloaded</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">
                <AnimatedNumber value={stats.transcribed} />
              </div>
              <div className="stat-label">Transcribed</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">
                <AnimatedNumber value={stats.total_duration_hours} suffix="+" />
              </div>
              <div className="stat-label">Hours of Audio</div>
            </div>
          </div>
        </div>

        {/* Wave divider */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M0 120L60 110C120 100 240 80 360 75C480 70 600 80 720 85C840 90 960 90 1080 85C1200 80 1320 70 1380 65L1440 60V120H1380C1320 120 1200 120 1080 120C960 120 840 120 720 120C600 120 480 120 360 120C240 120 120 120 60 120H0Z"
              fill="#f5f0e6"
            />
          </svg>
        </div>
      </section>

      {/* Transcribed Shiurim - Featured */}
      {transcribedShiurim.length > 0 && (
        <section className="py-16 bg-torah-cream">
          <div className="container mx-auto px-4">
            <div className="section-header">
              <div className="section-icon bg-accent-emerald/10">
                <FileText className="text-accent-emerald" size={24} />
              </div>
              <div>
                <h2 className="section-title">Transcribed Shiurim</h2>
                <p className="text-gray-500 text-sm">Full text available for reading and study</p>
              </div>
              <span className="ml-auto badge badge-emerald">
                {transcribedShiurim.length} Available
              </span>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {transcribedShiurim.map((shiur, index) => (
                <Link
                  href={`/shiur/${shiur.id}`}
                  key={shiur.id}
                  className="shiur-card shiur-card-transcribed animate-fade-in-up block hover:shadow-xl transition-shadow"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="flex gap-4">
                    <div className="play-btn bg-gradient-to-br from-accent-emerald to-accent-emerald-light">
                      <Play size={20} className="ml-0.5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-lg text-torah-navy mb-2 line-clamp-2">
                        {shiur.title}
                      </h3>
                      <div className="flex items-center gap-3 text-sm text-gray-500 flex-wrap">
                        {shiur.date && (
                          <span className="flex items-center gap-1">
                            <Calendar size={14} />
                            {formatDate(shiur.date)}
                          </span>
                        )}
                        {shiur.duration_seconds > 0 && (
                          <span className="flex items-center gap-1">
                            <Clock size={14} />
                            {formatDuration(shiur.duration_seconds)}
                          </span>
                        )}
                      </div>
                      {shiur.series && (
                        <span className="inline-block mt-2 badge badge-navy">
                          {shiur.series}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-3 mt-4 pt-4 border-t border-gray-100">
                    <span className="flex items-center gap-1.5 text-sm font-medium text-accent-emerald">
                      <FileText size={14} /> Read Transcript
                    </span>
                    <span className="flex items-center gap-1.5 text-sm font-medium text-gray-500">
                      <Volume2 size={14} /> Listen with Audio Sync
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Browse by Series */}
      {featuredSeries.length > 0 && (
        <section className="py-16 bg-white">
          <div className="container mx-auto px-4">
            <div className="section-header">
              <div className="section-icon bg-torah-gold/10">
                <BookOpen className="text-torah-gold" size={24} />
              </div>
              <div>
                <h2 className="section-title">Browse by Series</h2>
                <p className="text-gray-500 text-sm">Explore organized lecture series</p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredSeries.map((series, index) => (
                <button
                  key={series.name}
                  onClick={() => {
                    setActiveFilter(series.name);
                    setSearchQuery('');
                  }}
                  className="series-card text-left p-6 cursor-pointer animate-fade-in-up"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-xl font-bold text-white mb-2">{series.name}</h3>
                      <p className="text-gray-300 text-sm">{series.count} shiurim</p>
                    </div>
                    <ChevronRight className="text-torah-gold" size={24} />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Categories */}
      {categories.length > 0 && (
        <section className="py-16 bg-torah-cream">
          <div className="container mx-auto px-4">
            <div className="text-center mb-10">
              <h2 className="section-title">Browse by Topic</h2>
              <p className="text-gray-500 mt-2">Find shiurim by subject matter</p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
              {categories.map((category, index) => (
                <button
                  key={category.name}
                  onClick={() => {
                    setActiveFilter(category.name);
                    setSearchQuery('');
                  }}
                  className="category-btn animate-fade-in-up"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <Book className="category-icon" size={32} />
                  <h3 className="font-semibold text-torah-navy">{category.name}</h3>
                  <p className="text-sm text-gray-500">{category.count} shiurim</p>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* All Shiurim / Search Results */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
            <div className="section-header mb-0">
              <div className="section-icon bg-torah-navy/10">
                <GraduationCap className="text-torah-navy" size={24} />
              </div>
              <div>
                <h2 className="section-title">
                  {searchQuery || activeFilter ? 'Search Results' : 'Recent Shiurim'}
                </h2>
                <p className="text-gray-500 text-sm">
                  {filteredShiurim.length} shiurim found
                </p>
              </div>
            </div>

            {(searchQuery || activeFilter) && (
              <button
                onClick={clearFilters}
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition-colors"
              >
                <X size={16} />
                Clear filters
              </button>
            )}
          </div>

          {/* Active filter indicator */}
          {activeFilter && (
            <div className="mb-6 flex items-center gap-2">
              <span className="text-sm text-gray-500">Filtering by:</span>
              <span className="badge badge-gold flex items-center gap-1">
                {activeFilter}
                <button onClick={() => setActiveFilter(null)} className="ml-1 hover:text-red-500">
                  <X size={12} />
                </button>
              </span>
            </div>
          )}

          {displayedShiurim.length === 0 ? (
            <div className="text-center py-16">
              <Search className="mx-auto text-gray-300 mb-4" size={48} />
              <p className="text-gray-500 text-lg">No shiurim found matching your search.</p>
              <button
                onClick={clearFilters}
                className="mt-4 btn-secondary"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayedShiurim.map((shiur, index) => {
                const isTranscribed = shiur.transcript_status === 'completed';
                const cardContent = (
                  <>
                    <div className="flex gap-4">
                      {isTranscribed ? (
                        <div className="play-btn bg-gradient-to-br from-accent-emerald to-accent-emerald-light">
                          <Play size={18} className="ml-0.5" />
                        </div>
                      ) : (
                        <a
                          href={shiur.audio_url || shiur.page_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="play-btn"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Play size={18} className="ml-0.5" />
                        </a>
                      )}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-torah-navy mb-2 line-clamp-2">
                          {shiur.title}
                        </h3>
                        <div className="flex items-center gap-3 text-sm text-gray-500 flex-wrap">
                          {shiur.date && (
                            <span className="flex items-center gap-1">
                              <Calendar size={12} />
                              {formatDate(shiur.date)}
                            </span>
                          )}
                          {shiur.duration_seconds > 0 && (
                            <span className="flex items-center gap-1">
                              <Clock size={12} />
                              {formatDuration(shiur.duration_seconds)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-3 flex-wrap">
                      {shiur.series && (
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setActiveFilter(shiur.series);
                          }}
                          className="badge badge-navy hover:bg-torah-navy/20 transition-colors"
                        >
                          {shiur.series}
                        </button>
                      )}
                      {isTranscribed && (
                        <span className="badge badge-emerald">
                          <FileText size={10} className="mr-1" />
                          Transcribed
                        </span>
                      )}
                    </div>
                  </>
                );

                if (isTranscribed) {
                  return (
                    <Link
                      key={shiur.id}
                      href={`/shiur/${shiur.id}`}
                      className="shiur-card shiur-card-transcribed cursor-pointer hover:shadow-xl animate-fade-in-up block"
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      {cardContent}
                    </Link>
                  );
                }

                return (
                  <div
                    key={shiur.id}
                    className="shiur-card animate-fade-in-up block"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    {cardContent}
                  </div>
                );
              })}
            </div>
          )}

          {filteredShiurim.length > displayedShiurim.length && (
            <div className="text-center mt-10">
              <p className="text-gray-500 mb-4">
                Showing {displayedShiurim.length} of {filteredShiurim.length} shiurim
              </p>
              <button className="btn-secondary">
                Load More Shiurim
              </button>
            </div>
          )}
        </div>
      </section>

      {/* About Section */}
      <section className="py-20 bg-hero-pattern text-white">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-10">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">About Rabbi Dovid Gottlieb</h2>
              <div className="w-20 h-1 bg-torah-gold mx-auto rounded-full"></div>
            </div>

            <div className="prose prose-lg prose-invert mx-auto">
              <p className="text-gray-200 leading-relaxed">
                Rabbi Dovid Gottlieb is a Ra"M (senior lecturer) at <strong className="text-white">Yeshivat Har Etzion</strong> and the
                rabbi and co-founder of <strong className="text-white">Kehillat HaEla</strong> in Ganei Ha'ela, near Ramat Beit Shemesh.
              </p>
              <p className="text-gray-200 leading-relaxed">
                Prior to making aliyah in August 2010, Rabbi Gottlieb served as rabbi of
                Congregation Shomrei Emunah in Baltimore, MD. He received his rabbinic ordination
                from <strong className="text-white">RIETS (Yeshiva University)</strong> and was a member of their prestigious Wexner Kollel Elyon.
              </p>
              <p className="text-gray-200 leading-relaxed">
                Rabbi Gottlieb is the author of <em className="text-torah-gold">Ateret Yaakov</em>, a collection of in-depth essays
                on halachic topics, and <em className="text-torah-gold">Ve-Ha'Er Einenu</em>, inspiring essays on the weekly
                Torah portion distributed to IDF soldiers. He also serves as director of <strong className="text-white">Tzalash</strong>,
                an organization supporting soldiers' religious observance.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 bg-torah-navy-dark text-white">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Heart className="text-torah-gold" size={16} />
              <span className="text-sm text-gray-400">
                Built with care for the dissemination of Torah
              </span>
            </div>
            <div className="text-sm text-gray-500">
              Audio content hosted on{' '}
              <a
                href="https://www.yutorah.org"
                target="_blank"
                rel="noopener noreferrer"
                className="text-torah-gold hover:text-torah-gold-light transition-colors"
              >
                YUTorah.org
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
