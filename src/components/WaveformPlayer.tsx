import React, { useEffect, useRef, useState } from 'react';
import { Download, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { AudioTake } from '../types/audio';
import { base64ToBlob, downloadWavFile, formatTimecode } from '../utils/audio';

interface WaveformPlayerProps {
  take: AudioTake | null;
  isGenerating: boolean;
  onRateLimitOrError?: string | null;
}

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5] as const;

export const WaveformPlayer: React.FC<WaveformPlayerProps> = ({
  take,
  isGenerating,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    if (!take) {
      setAudioUrl(null);
      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(0);
      return;
    }

    const blob = base64ToBlob(take.audioBase64, take.mimeType || 'audio/wav');
    const url = URL.createObjectURL(blob);
    setAudioUrl(url);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(take.durationSec || 0);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [take]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = playbackRate;
  }, [playbackRate, audioUrl]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = isMuted;
  }, [isMuted, audioUrl]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  const handleRestart = async () => {
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;
    audio.currentTime = 0;
    setCurrentTime(0);
    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const targetTime = ratio * duration;
    audio.currentTime = targetTime;
    setCurrentTime(targetTime);
  };

  const cycleRate = () => {
    const idx = PLAYBACK_RATES.indexOf(playbackRate as (typeof PLAYBACK_RATES)[number]);
    const next = PLAYBACK_RATES[(idx + 1) % PLAYBACK_RATES.length];
    setPlaybackRate(next);
  };

  const progressRatio = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  return (
    <section
      aria-label="Pemutar Hasil Suara"
      className="bg-white border border-slate-200 rounded-xl p-5"
    >
      <div className="flex items-center justify-between gap-4 mb-4">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900">
            Pemutar Audio
          </h2>
          <p className="text-xs text-slate-500 truncate mt-0.5">
            {take
              ? `${take.voiceSummary} · 24kHz WAV`
              : 'Hasil audio multi-karakter akan tampil di sini'}
          </p>
        </div>

        {take && !isGenerating && (
          <button
            type="button"
            onClick={() => downloadWavFile(take.audioBase64, take.title)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Unduh WAV</span>
          </button>
        )}
      </div>

      {isGenerating ? (
        <div className="py-7 px-4 bg-slate-50 border border-slate-200/80 rounded-lg flex flex-col items-center justify-center text-center">
          <div className="flex items-end gap-1 h-8 mb-3" aria-hidden="true">
            {[0.4, 0.8, 0.55, 0.95, 0.65, 0.85, 0.45, 0.7].map((h, i) => (
              <span
                key={i}
                className="w-1 bg-[#2563EB] rounded-full animate-pulse"
                style={{
                  height: `${Math.round(h * 28)}px`,
                  animationDelay: `${i * 90}ms`,
                }}
              />
            ))}
          </div>
          <p className="text-sm font-medium text-slate-800">
            Menyusun suara dari skrip...
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Memproses intonasi, jeda napas, dan audio WAV 24kHz
          </p>
        </div>
      ) : !take ? (
        <div className="py-8 px-4 bg-slate-50 border border-dashed border-slate-200 rounded-lg text-center">
          <p className="text-sm font-medium text-slate-700">
            Belum ada audio aktif
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
            Tempel naskah di sebelah kiri, lalu klik Buat Suara untuk langsung mendengarkan hasilnya.
          </p>
        </div>
      ) : (
        <div>
          {audioUrl && (
            <audio
              ref={audioRef}
              src={audioUrl}
              onLoadedMetadata={(e) => {
                const dur = e.currentTarget.duration;
                if (Number.isFinite(dur) && dur > 0) {
                  setDuration(dur);
                }
              }}
              onTimeUpdate={(e) => {
                setCurrentTime(e.currentTarget.currentTime);
              }}
              onEnded={() => {
                setIsPlaying(false);
                setCurrentTime(duration);
              }}
            />
          )}

          <div className="mb-3">
            <p className="text-sm font-medium text-slate-900 truncate">
              {take.title}
            </p>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              {take.styleSummary || 'Gaya penyampaian standar'}
            </p>
          </div>

          {/* Interactive Waveform Scrubber */}
          <div
            role="slider"
            tabIndex={0}
            aria-label="Posisi pemutaran audio"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration || 100)}
            aria-valuenow={Math.round(currentTime)}
            onClick={handleSeek}
            onKeyDown={(e) => {
              const audio = audioRef.current;
              if (!audio || !duration) return;
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                audio.currentTime = Math.min(duration, audio.currentTime + 2);
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                audio.currentTime = Math.max(0, audio.currentTime - 2);
              }
            }}
            className="h-14 px-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-[3px] cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            {take.peaks.map((peak, index) => {
              const barRatio = index / take.peaks.length;
              const isPassed = barRatio <= progressRatio;
              return (
                <div
                  key={index}
                  className="flex-1 flex items-center justify-center h-full"
                >
                  <div
                    className={`w-full rounded-full transition-colors duration-100 ${
                      isPassed ? 'bg-[#2563EB]' : 'bg-slate-300'
                    }`}
                    style={{ height: `${Math.max(14, Math.round(peak * 82))}%` }}
                  />
                </div>
              );
            })}
          </div>

          {/* Transport Controls */}
          <div className="flex items-center justify-between gap-3 mt-3.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Jeda audio' : 'Putar audio'}
                className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={handleRestart}
                aria-label="Putar ulang dari awal"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
              </button>

              <span className="font-mono-tabular text-xs text-slate-600 ml-1 whitespace-nowrap">
                {formatTimecode(currentTime)} / {formatTimecode(duration)}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={cycleRate}
                aria-label="Ubah kecepatan putar"
                className="px-2.5 py-1.5 text-xs font-mono-tabular font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
              >
                {playbackRate}x
              </button>

              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                aria-label={isMuted ? 'Nyalakan suara' : 'Bisukan suara'}
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
              >
                {isMuted ? (
                  <VolumeX className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
