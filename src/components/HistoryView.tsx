import React, { useMemo, useState } from 'react';
import { Download, Play, Search, Trash2 } from 'lucide-react';
import { AudioTake, StudioMode } from '../types/audio';
import { downloadWavFile, formatTimecode } from '../utils/audio';

interface HistoryViewProps {
  takes: AudioTake[];
  activeTakeId: string | null;
  onSelectTake: (take: AudioTake) => void;
  onDeleteTake: (id: string) => void;
  onClearAll: () => void;
  onGoToStudio: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  takes,
  activeTakeId,
  onSelectTake,
  onDeleteTake,
  onClearAll,
  onGoToStudio,
}) => {
  const [query, setQuery] = useState('');
  const [modeFilter, setModeFilter] = useState<'all' | StudioMode>('all');

  const filteredTakes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return takes.filter((t) => {
      if (modeFilter !== 'all' && t.mode !== modeFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.textPreview.toLowerCase().includes(q) ||
        t.voiceSummary.toLowerCase().includes(q)
      );
    });
  }, [takes, query, modeFilter]);

  const formatDate = (ts: number) => {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  };

  return (
    <div className="max-w-[1160px] mx-auto px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Riwayat Audio Tersimpan
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Semua hasil suara disimpan secara lokal di peramban Anda untuk diputar ulang atau diunduh kapan saja.
          </p>
        </div>

        {takes.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Hapus Semua Riwayat</span>
          </button>
        )}
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-5">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul, isi skrip, atau nama suara..."
            aria-label="Cari riwayat audio"
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
          />
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'single', label: 'Narasi' },
              { id: 'dialogue', label: 'Dialog' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setModeFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                modeFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {takes.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <h2 className="text-base font-semibold text-slate-900">
            Belum ada rekaman suara
          </h2>
          <p className="text-sm text-slate-500 mt-1.5 max-w-md mx-auto">
            Setiap skrip yang Anda ubah menjadi suara akan otomatis tercatat di sini lengkap dengan gelombang audio dan file WAV.
          </p>
          <button
            type="button"
            onClick={onGoToStudio}
            className="mt-5 px-4 py-2 text-sm font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Buka Studio Suara
          </button>
        </div>
      ) : filteredTakes.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            Tidak ditemukan hasil yang cocok dengan pencarian Anda.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
          {filteredTakes.map((take) => {
            const isActive = take.id === activeTakeId;
            return (
              <div
                key={take.id}
                className={`p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
                  isActive ? 'bg-[#2563EB]/[0.03]' : 'hover:bg-slate-50/80'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 truncate">
                      {take.title}
                    </h3>
                    {isActive && (
                      <span className="text-xs font-medium text-[#2563EB] whitespace-nowrap shrink-0">
                        · Sedang Diputar
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-1 mt-1">
                    {take.textPreview}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1.5">
                    <span>{take.mode === 'dialogue' ? 'Dialog 2 Pembicara' : 'Narasi Tunggal'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{take.voiceSummary}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {formatTimecode(take.durationSec)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatDate(take.createdAt)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectTake(take)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Putar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => downloadWavFile(take.audioBase64, take.title)}
                    aria-label={`Unduh ${take.title}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 bg-white hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>WAV</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteTake(take.id)}
                    aria-label={`Hapus ${take.title}`}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
