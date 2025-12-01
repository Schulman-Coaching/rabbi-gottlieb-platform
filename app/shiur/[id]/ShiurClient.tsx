'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Calendar,
  Clock,
  ExternalLink,
  FileText,
  BookOpen,
  Download,
  Share2,
  MessageCircle,
  Copy,
  Check
} from 'lucide-react';
import AudioPlayer from '../../components/AudioPlayer';
import TranscriptViewer from '../../components/TranscriptViewer';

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
  language: string;
  duration: number;
  segments: Array<{
    start: number;
    end: number;
    text: string;
  }>;
}

interface ShiurClientProps {
  shiurId: string;
}

function formatDuration(seconds: number): string {
  if (!seconds) return '';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minutes`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}m`;
}

function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  try {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  } catch {
    return dateStr;
  }
}

export default function ShiurClient({ shiurId }: ShiurClientProps) {
  const [shiur, setShiur] = useState<Shiur | null>(null);
  const [transcript, setTranscript] = useState<Transcript | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [seekTo, setSeekTo] = useState<number | undefined>(undefined);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        // Load catalog
        const catalogRes = await fetch('/data/catalog.json');
        const catalog = await catalogRes.json();

        // Find shiur
        const foundShiur = catalog.shiurim.find((s: Shiur) => s.id === shiurId);
        if (!foundShiur) {
          setError('Shiur not found');
          setLoading(false);
          return;
        }
        setShiur(foundShiur);

        // Load transcript if available
        if (foundShiur.transcript_status === 'completed') {
          try {
            const transcriptRes = await fetch(`/data/transcripts/${shiurId}_transcript.json`);
            if (transcriptRes.ok) {
              const transcriptData = await transcriptRes.json();
              setTranscript(transcriptData);
            }
          } catch (e) {
            console.error('Error loading transcript:', e);
          }
        }

        setLoading(false);
      } catch (e) {
        console.error('Error loading shiur:', e);
        setError('Failed to load shiur');
        setLoading(false);
      }
    }

    loadData();
  }, [shiurId]);

  const handleTimeUpdate = useCallback((time: number) => {
    setCurrentTime(time);
  }, []);

  const handleSegmentClick = useCallback((time: number) => {
    setSeekTo(time);
  }, []);

  const handleShare = useCallback(async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: shiur?.title,
          text: `Listen to "${shiur?.title}" by Rabbi Dovid Gottlieb`,
          url: url
        });
      } catch (e) {
        // User cancelled or error
      }
    } else {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [shiur]);

  const handleWhatsAppShare = useCallback(() => {
    const url = window.location.href;
    const text = encodeURIComponent(`Listen to "${shiur?.title}" by Rabbi Dovid Gottlieb\n\n${url}`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
  }, [shiur]);

  const handleCopyLink = useCallback(async () => {
    const url = window.location.href;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-torah-cream">
        <div className="text-center">
          <div className="relative w-20 h-20 mx-auto mb-6">
            <div className="absolute inset-0 rounded-full border-4 border-torah-gold/20"></div>
            <div className="absolute inset-0 rounded-full border-4 border-torah-gold border-t-transparent animate-spin"></div>
            <BookOpen className="absolute inset-0 m-auto text-torah-gold" size={32} />
          </div>
          <p className="text-torah-navy font-medium">Loading shiur...</p>
        </div>
      </div>
    );
  }

  if (error || !shiur) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-torah-cream">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-torah-navy mb-4">Shiur Not Found</h1>
          <p className="text-gray-600 mb-6">{error || 'The shiur you are looking for does not exist.'}</p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-torah-gold text-white rounded-lg hover:bg-torah-gold-dark transition-colors"
          >
            <ArrowLeft size={18} />
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-torah-cream">
      {/* Header */}
      <header className="bg-hero-pattern text-white py-8">
        <div className="container mx-auto px-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-gray-300 hover:text-white transition-colors mb-6"
          >
            <ArrowLeft size={18} />
            Back to All Shiurim
          </Link>

          <h1 className="text-2xl md:text-3xl font-bold mb-4">{shiur.title}</h1>

          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-300">
            {shiur.date && (
              <span className="flex items-center gap-1.5">
                <Calendar size={16} />
                {formatDate(shiur.date)}
              </span>
            )}
            {shiur.duration_seconds > 0 && (
              <span className="flex items-center gap-1.5">
                <Clock size={16} />
                {formatDuration(shiur.duration_seconds)}
              </span>
            )}
            {shiur.series && (
              <span className="px-3 py-1 bg-white/10 rounded-full">
                {shiur.series}
              </span>
            )}
            {transcript && (
              <span className="flex items-center gap-1.5 px-3 py-1 bg-accent-emerald/20 text-accent-emerald rounded-full">
                <FileText size={14} />
                Transcript Available
              </span>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap gap-2 sm:gap-3 mt-6">
            <button
              onClick={handleWhatsAppShare}
              className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 bg-green-500 hover:bg-green-600 rounded-lg transition-colors text-sm font-medium"
            >
              <MessageCircle size={16} />
              <span className="hidden xs:inline">WhatsApp</span>
            </button>
            <button
              onClick={handleCopyLink}
              className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors text-sm"
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              <span className="hidden sm:inline">{copied ? 'Copied!' : 'Copy Link'}</span>
            </button>
            <button
              onClick={handleShare}
              className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors text-sm sm:hidden"
            >
              <Share2 size={16} />
            </button>
            <a
              href={shiur.page_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors text-sm"
            >
              <ExternalLink size={16} />
              <span className="hidden sm:inline">YUTorah</span>
            </a>
            <a
              href={shiur.audio_url}
              download
              className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors text-sm"
            >
              <Download size={16} />
              <span className="hidden sm:inline">Download</span>
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-3 sm:px-4 py-4 sm:py-8">
        <div className="grid lg:grid-cols-2 gap-4 sm:gap-8">
          {/* Audio Player - Sticky on desktop */}
          <div className="lg:sticky lg:top-4 lg:self-start">
            <AudioPlayer
              audioUrl={shiur.audio_url}
              title={shiur.title}
              onTimeUpdate={handleTimeUpdate}
              seekTo={seekTo}
            />

            {/* Shiur Info Card - Hidden on mobile to save space */}
            <div className="hidden sm:block mt-4 sm:mt-6 bg-white rounded-xl shadow-lg border border-gray-100 p-4 sm:p-6">
              <h3 className="font-semibold text-torah-navy mb-4">About This Shiur</h3>

              <div className="space-y-3 text-sm">
                {shiur.categories && shiur.categories.length > 0 && (
                  <div>
                    <span className="text-gray-500">Categories:</span>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {shiur.categories.map((cat, i) => (
                        <span key={i} className="px-2 py-1 bg-gray-100 rounded text-gray-700">
                          {cat}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {shiur.series && (
                  <div>
                    <span className="text-gray-500">Series:</span>
                    <span className="ml-2 text-torah-navy font-medium">{shiur.series}</span>
                  </div>
                )}

                <div>
                  <span className="text-gray-500">Shiur ID:</span>
                  <span className="ml-2 font-mono text-gray-700">{shiur.id}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Transcript Viewer */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
            {transcript && transcript.segments.length > 0 ? (
              <div className="h-[400px] sm:h-[500px] md:h-[600px] lg:h-[700px]">
                <TranscriptViewer
                  segments={transcript.segments}
                  currentTime={currentTime}
                  onSegmentClick={handleSegmentClick}
                />
              </div>
            ) : (
              <div className="h-[400px] flex items-center justify-center">
                <div className="text-center p-8">
                  <FileText className="mx-auto text-gray-300 mb-4" size={48} />
                  <h3 className="font-semibold text-torah-navy mb-2">Transcript Not Available</h3>
                  <p className="text-gray-500 text-sm max-w-sm">
                    This shiur has not been transcribed yet. You can still listen to the audio using the player above.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Full Text (for search engines and accessibility) */}
        {transcript && (
          <details className="mt-8 bg-white rounded-xl shadow-lg border border-gray-100 p-6">
            <summary className="cursor-pointer font-semibold text-torah-navy">
              Full Transcript Text
            </summary>
            <div className="mt-4 prose prose-sm max-w-none text-gray-700 whitespace-pre-wrap">
              {transcript.text}
            </div>
          </details>
        )}
      </main>
    </div>
  );
}
