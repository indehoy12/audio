import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Copy, Loader2, Play, Search, Square } from 'lucide-react';
import {
  buildFull30CastScript,
  CastCategory,
  CharacterProfile,
  MYSTERY_CAST,
} from '../data/mysteryCast';
import {
  base64ToBlob,
  loadVoicePreviewFromDb,
  saveVoicePreviewToDb,
} from '../utils/audio';

interface CastDirectoryViewProps {
  onLoadFullCast?: (scriptText: string, title: string) => void;
}

const CATEGORY_TABS: Array<{ id: 'all' | CastCategory; label: string }> = [
  { id: 'all', label: 'Semua (31)' },
  { id: 'narrator', label: 'Narator' },
  { id: 'main', label: 'Utama (3)' },
  { id: 'student', label: 'Siswa (9)' },
  { id: 'staff', label: 'Guru & Staf (12)' },
  { id: 'family', label: 'Keluarga & Warga (6)' },
];

export const CastDirectoryView: React.FC<CastDirectoryViewProps> = ({
  onLoadFullCast,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | CastCategory>('all');
  const [copiedName, setCopiedName] = useState<string | null>(null);
  const [previewingName, setPreviewingName] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);
  const cacheRef = useRef<Map<string, { audioBase64: string; mimeType: string }>>(
    new Map()
  );

  const filteredCast = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MYSTERY_CAST.filter((ch) => {
      if (category !== 'all' && ch.category !== category) return false;
      if (!q) return true;
      return (
        ch.name.toLowerCase().includes(q) ||
        ch.traits.toLowerCase().includes(q) ||
        (ch.weakness?.toLowerCase().includes(q) ?? false) ||
        (ch.assetId?.toLowerCase().includes(q) ?? false) ||
        ch.voiceCharacteristics.toLowerCase().includes(q) ||
        (ch.intonation?.toLowerCase().includes(q) ?? false) ||
        ch.sampleLine.toLowerCase().includes(q) ||
        ch.baseVoice.toLowerCase().includes(q) ||
        (ch.aliases?.some((a) => a.toLowerCase().includes(q)) ?? false) ||
        String(ch.no) === q
      );
    });
  }, [query, category]);

  const stopPreview = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
    setPreviewingName(null);
  };

  const handlePreview = async (ch: CharacterProfile) => {
    if (previewingName === ch.name) {
      stopPreview();
      return;
    }
    stopPreview();
    setPreviewingName(ch.name);
    setPreviewError(null);

    try {
      const dbKey = `cast:${ch.name}`;
      let cached =
        cacheRef.current.get(ch.name) ?? (await loadVoicePreviewFromDb(dbKey));
      if (!cached) {
        const res = await fetch('/api/tts/single', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: ch.sampleLine,
            voiceName: ch.baseVoice,
            style: ch.stylePrompt,
            customVoiceDesign: false,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Gagal memuat pratinjau karakter.');
        }
        cached = {
          audioBase64: data.audioBase64,
          mimeType: data.mimeType || 'audio/wav',
        };
        await saveVoicePreviewToDb(dbKey, cached.audioBase64, cached.mimeType);
      }
      cacheRef.current.set(ch.name, cached);

      const blob = base64ToBlob(cached.audioBase64, cached.mimeType);
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => stopPreview();
      audio.onerror = () => {
        setPreviewError(`Tidak bisa memutar suara ${ch.name}.`);
        stopPreview();
      };
      await audio.play();
    } catch (err) {
      setPreviewError(
        err instanceof Error ? err.message : 'Gagal memutar pratinjau karakter.'
      );
      stopPreview();
    }
  };

  const handleCopyTag = async (ch: CharacterProfile) => {
    const preferredTag =
      ch.no === 0
        ? 'narator'
        : ch.assetId
          ? ch.assetId
          : (ch.aliases?.[0] ?? ch.name.toLowerCase());
    const tag = `${preferredTag} : `;
    try {
      await navigator.clipboard.writeText(tag);
      setCopiedName(ch.name);
      setTimeout(() => setCopiedName((prev) => (prev === ch.name ? null : prev)), 1500);
    } catch {
      setCopiedName(null);
    }
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Katalog Lengkap 30 Karakter + Narator
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Semua 30 suara sudah dimasukkan lengkap dengan sifat, intonasi, contoh dialog, dan aset{' '}
            <code className="font-mono text-[#2563EB]">pak_guru</code> (Pak Harun) &amp;{' '}
            <code className="font-mono text-[#2563EB]">bu_dokter</code> (Bu Anisa).
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <div className="relative w-full sm:w-64">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama, aset, sifat, suara..."
              aria-label="Cari karakter"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
            />
          </div>

          {onLoadFullCast && (
            <button
              type="button"
              onClick={() =>
                onLoadFullCast(
                  buildFull30CastScript(),
                  'Uji Lengkap 30 Karakter + Narator'
                )
              }
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>Muat Semua 30 ke Studio</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                category === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="text-xs text-slate-500 font-mono-tabular">
          Menampilkan {filteredCast.length} dari {MYSTERY_CAST.length} profil
        </span>
      </div>

      {previewError && (
        <div
          role="alert"
          className="px-4 py-2.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg"
        >
          {previewError}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-3 px-4 w-12">No</th>
                <th className="py-3 px-4 min-w-[200px]">Nama, Usia &amp; Aset</th>
                <th className="py-3 px-4 min-w-[190px]">Sifat &amp; Kelemahan</th>
                <th className="py-3 px-4 min-w-[250px]">Suara, Intonasi &amp; Contoh Dialog</th>
                <th className="py-3 px-4 w-28">Base Voice</th>
                <th className="py-3 px-4 text-right w-40">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {filteredCast.map((ch) => {
                const isPreviewing = previewingName === ch.name;
                const isCopied = copiedName === ch.name;
                return (
                  <tr
                    key={ch.name}
                    className="hover:bg-slate-50/70 transition-colors align-top"
                  >
                    <td className="py-3 px-4 font-mono-tabular text-slate-400">
                      {ch.no === 0 ? '—' : ch.no}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 text-sm">
                        {ch.name}
                        {ch.assetId && (
                          <code className="ml-2 text-[11px] font-mono font-semibold text-[#1D4ED8] bg-[#2563EB]/10 px-1.5 py-0.5 rounded">
                            {ch.assetId}
                          </code>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {ch.ageRange}
                        {ch.aliases && ch.aliases.length > 0 && ch.no > 0
                          ? ` · tag: ${ch.aliases.slice(0, 3).join(', ')}`
                          : ''}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-700 leading-relaxed">
                      <div>{ch.traits}</div>
                      {ch.weakness && (
                        <div className="text-[11px] text-slate-500 mt-1">
                          Kelemahan: {ch.weakness}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-700 leading-relaxed">
                      <div>{ch.voiceCharacteristics}</div>
                      {ch.intonation && (
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Intonasi: {ch.intonation}
                        </div>
                      )}
                      <div className="text-[11px] text-slate-500 italic mt-1">
                        &ldquo;{ch.sampleLine}&rdquo;
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-mono text-[11px] font-semibold text-slate-800 bg-slate-100 px-2 py-1 rounded">
                        {ch.baseVoice}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopyTag(ch)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
                          title="Salin tag nama :"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                              <span>Disalin</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" aria-hidden="true" />
                              <span>Tag</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePreview(ch)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#1D4ED8] bg-[#2563EB]/10 hover:bg-[#2563EB]/15 rounded-md transition-colors whitespace-nowrap"
                          title={`Uji suara ${ch.name}`}
                        >
                          {isPreviewing ? (
                            <>
                              {audioRef.current ? (
                                <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                              ) : (
                                <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                              )}
                              <span>Stop</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                              <span>Uji</span>
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredCast.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-slate-500">
                    Tidak ada karakter yang cocok dengan pencarian &ldquo;{query}&rdquo;.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
