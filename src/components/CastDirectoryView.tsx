import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Info,
  Loader2,
  Play,
  Search,
  Square,
} from 'lucide-react';
import {
  buildFull48CastScript,
  CastCategory,
  CharacterProfile,
  DUNIA_NAYA_CAST,
} from '../data/duniaNayaCast';
import {
  buildSrtCore30Script,
  SRT_130_CAST,
  SRT_CHECKPOINT_NOTES,
  SrtCastGroup,
  SrtCharacterProfile,
} from '../data/srt130Cast';
import {
  base64ToBlob,
  loadVoicePreviewFromDb,
  saveVoicePreviewToDb,
} from '../utils/audio';
import { MultiProjectId } from '../utils/scriptParser';

interface CastDirectoryViewProps {
  initialProject?: MultiProjectId;
  onLoadFullCast?: (
    scriptText: string,
    title: string,
    project: MultiProjectId
  ) => void;
}

const NAYA_TABS: Array<{ id: 'all' | CastCategory; label: string }> = [
  { id: 'all', label: 'Semua (48)' },
  { id: 'narrator', label: 'Narator (1)' },
  { id: 'girl', label: 'Siswa P (16)' },
  { id: 'boy', label: 'Siswa L (16)' },
  { id: 'family', label: 'Keluarga (3)' },
  { id: 'staff', label: 'Sekolah & Warga (4)' },
  { id: 'season2', label: 'Season 2 (8)' },
];

const SRT_TABS: Array<{ id: 'all' | SrtCastGroup; label: string }> = [
  { id: 'all', label: 'Semua (131)' },
  { id: 'narrator', label: 'Narator (1)' },
  { id: 'core', label: 'Inti (30)' },
  { id: 'wedding_guest', label: 'Tamu Resepsi (6)' },
  { id: 'festival', label: 'Festival (6)' },
  { id: 'committee', label: 'Panitia (6)' },
  { id: 'vendor', label: 'Vendor (6)' },
  { id: 'student', label: 'Siswa (6)' },
  { id: 'sports', label: 'Olahraga (6)' },
  { id: 'gamer', label: 'Game (6)' },
  { id: 'citizen', label: 'Warga (6)' },
  { id: 'wedding', label: 'Pernikahan (12)' },
  { id: 'event', label: 'Event (12)' },
  { id: 'youth', label: 'Anak & Remaja (12)' },
  { id: 'senior', label: 'Lansia (8)' },
  { id: 'profession', label: 'Profesi (8)' },
];

export const CastDirectoryView: React.FC<CastDirectoryViewProps> = ({
  initialProject = 'srt',
  onLoadFullCast,
}) => {
  const [project, setProject] = useState<MultiProjectId>(initialProject);
  const [query, setQuery] = useState('');
  const [nayaCat, setNayaCat] = useState<'all' | CastCategory>('all');
  const [srtCat, setSrtCat] = useState<'all' | SrtCastGroup>('all');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [previewingKey, setPreviewingKey] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);
  const cacheRef = useRef<Map<string, { audioBase64: string; mimeType: string }>>(
    new Map()
  );

  const filteredNaya = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DUNIA_NAYA_CAST.filter((ch) => {
      if (nayaCat !== 'all' && ch.category !== nayaCat) return false;
      if (!q) return true;
      return (
        ch.name.toLowerCase().includes(q) ||
        ch.traits.toLowerCase().includes(q) ||
        ch.age.toLowerCase().includes(q) ||
        (ch.roleLabel?.toLowerCase().includes(q) ?? false) ||
        ch.voiceCharacteristics.toLowerCase().includes(q) ||
        ch.sampleLine.toLowerCase().includes(q) ||
        ch.baseVoice.toLowerCase().includes(q) ||
        (ch.season === 2 && ('season 2'.includes(q) || 'v9'.includes(q))) ||
        (ch.aliases?.some((a) => a.toLowerCase().includes(q)) ?? false) ||
        String(ch.no) === q
      );
    });
  }, [query, nayaCat]);

  const filteredSrt = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SRT_130_CAST.filter((ch) => {
      if (srtCat !== 'all' && ch.group !== srtCat) return false;
      if (!q) return true;
      return (
        ch.name.toLowerCase().includes(q) ||
        ch.assetId.toLowerCase().includes(q) ||
        ch.role.toLowerCase().includes(q) ||
        ch.groupLabel.toLowerCase().includes(q) ||
        ch.traits.toLowerCase().includes(q) ||
        ch.movement.toLowerCase().includes(q) ||
        ch.age.toLowerCase().includes(q) ||
        ch.baseVoice.toLowerCase().includes(q) ||
        (ch.note?.toLowerCase().includes(q) ?? false) ||
        String(ch.no) === q
      );
    });
  }, [query, srtCat]);

  const stopPreview = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
    setPreviewingKey(null);
  };

  const playPreview = async (params: {
    key: string;
    label: string;
    text: string;
    voiceName: string;
    style: string;
  }) => {
    if (previewingKey === params.key) {
      stopPreview();
      return;
    }
    stopPreview();
    setPreviewingKey(params.key);
    setPreviewError(null);

    try {
      let cached =
        cacheRef.current.get(params.key) ??
        (await loadVoicePreviewFromDb(params.key));
      if (!cached) {
        const res = await fetch('/api/tts/single', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: params.text,
            voiceName: params.voiceName,
            style: params.style,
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
        await saveVoicePreviewToDb(
          params.key,
          cached.audioBase64,
          cached.mimeType
        );
      }
      cacheRef.current.set(params.key, cached);

      const blob = base64ToBlob(cached.audioBase64, cached.mimeType);
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => stopPreview();
      audio.onerror = () => {
        setPreviewError(`Tidak bisa memutar suara ${params.label}.`);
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

  const handleCopy = async (key: string, tagText: string) => {
    try {
      await navigator.clipboard.writeText(`${tagText} : `);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
    } catch {
      setCopiedKey(null);
    }
  };

  const switchProject = (next: MultiProjectId) => {
    stopPreview();
    setProject(next);
    setQuery('');
    setPreviewError(null);
  };

  const isSrt = project === 'srt';

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => switchProject('srt')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                isSrt
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Studio 2: SRT 130 (131)
            </button>
            <button
              type="button"
              onClick={() => switchProject('naya')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                !isSrt
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Studio 1: Dunia Naya (48)
            </button>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {isSrt
              ? 'Master Profil 130 Karakter SRT Kacaurus V8.0'
              : 'Katalog Cerita Dunia Naya (47 Karakter + 1 Narator)'}
          </h1>
          <p className="text-sm text-slate-600">
            {isSrt
              ? 'Checkpoint Tahap 7.3: 30 karakter inti + 100 NPC (usia diketahui 7–77 th) + 1 Narator. Nama, ID, peran, sifat, dan gerakan mengikuti data asli.'
              : 'Total 48 suara lengkap: 16 siswa perempuan, 16 siswa laki-laki, 3 keluarga Naya, 4 guru & warga, serta 8 karakter Season 2 (aset V9.0).'}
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
              placeholder={
                isSrt
                  ? 'Cari nama, ID, peran, umur...'
                  : 'Cari nama, umur, sifat, season...'
              }
              aria-label="Cari karakter"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
            />
          </div>

          {onLoadFullCast && (
            <button
              type="button"
              onClick={() =>
                isSrt
                  ? onLoadFullCast(
                      buildSrtCore30Script(),
                      'Uji 30 Karakter Inti SRT + Narator',
                      'srt'
                    )
                  : onLoadFullCast(
                      buildFull48CastScript(),
                      'Uji Lengkap 47 Karakter + Narator (Dunia Naya)',
                      'naya'
                    )
              }
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>
                {isSrt ? 'Muat 30 Inti ke Studio 2' : 'Muat 48 ke Studio 1'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {isSrt && (
        <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl p-4">
          <div className="flex items-start gap-2.5 text-xs text-amber-900">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <div className="font-semibold">
                Catatan Asli Checkpoint Tahap 7.3 (Kacaurus V8.0)
              </div>
              <ul className="list-disc pl-4 space-y-0.5 text-amber-900/90">
                {SRT_CHECKPOINT_NOTES.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {isSrt
            ? SRT_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSrtCat(tab.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    srtCat === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))
            : NAYA_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setNayaCat(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    nayaCat === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
        </div>

        <span className="text-xs text-slate-500 font-mono-tabular">
          Menampilkan {isSrt ? filteredSrt.length : filteredNaya.length} dari{' '}
          {isSrt ? SRT_130_CAST.length : DUNIA_NAYA_CAST.length} suara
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
                <th className="py-3 px-4 min-w-[210px]">
                  {isSrt ? 'Nama, ID & Umur' : 'Nama & Umur'}
                </th>
                <th className="py-3 px-4 min-w-[200px]">
                  {isSrt ? 'Kelompok, Peran & Sifat' : 'Peran & Sifat'}
                </th>
                <th className="py-3 px-4 min-w-[250px]">
                  {isSrt ? 'Gerakan, Suara & Catatan' : 'Karakteristik Suara & Contoh Dialog'}
                </th>
                <th className="py-3 px-4 w-28">Base Voice</th>
                <th className="py-3 px-4 text-right w-40">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {isSrt
                ? filteredSrt.map((ch: SrtCharacterProfile) => {
                    const key = `srt_cast_v2:${ch.assetId}:${ch.baseVoice}`;
                    const isPreviewing = previewingKey === key;
                    const isCopied = copiedKey === key;
                    return (
                      <tr
                        key={ch.assetId}
                        className="hover:bg-slate-50/70 transition-colors align-top"
                      >
                        <td className="py-3 px-4 font-mono-tabular text-slate-400">
                          {ch.no === 0 ? '—' : String(ch.no).padStart(3, '0')}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900 text-sm">
                            {ch.name}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <code className="text-[10px] font-mono font-semibold text-[#1D4ED8] bg-[#2563EB]/10 px-1.5 py-0.5 rounded">
                              {ch.assetId}
                            </code>
                            <span className="text-[11px] text-slate-500">
                              {ch.age}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-700 leading-relaxed">
                          <div className="font-medium text-slate-800">
                            {ch.role}
                            <span className="ml-1.5 text-[11px] font-normal text-slate-400">
                              · {ch.groupLabel}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600 mt-0.5">
                            Sifat: {ch.traits}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-700 leading-relaxed">
                          <div>
                            Gerakan: <span className="font-medium">{ch.movement}</span>
                            <span className="text-slate-400"> · </span>
                            <span className="text-slate-600">
                              {ch.gender === 'female' ? 'Perempuan' : 'Laki-laki'}
                            </span>
                          </div>
                          {ch.note && (
                            <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200/70 rounded px-2 py-1 mt-1">
                              {ch.note}
                            </div>
                          )}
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
                              onClick={() =>
                                handleCopy(key, ch.no === 0 ? 'narator' : ch.assetId)
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
                              title={`Salin tag ${ch.assetId} :`}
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
                              onClick={() =>
                                playPreview({
                                  key,
                                  label: ch.name,
                                  text: ch.sampleLine,
                                  voiceName: ch.baseVoice,
                                  style: ch.stylePrompt,
                                })
                              }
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
                  })
                : filteredNaya.map((ch: CharacterProfile) => {
                    const key = `naya_cast_v2:${ch.name}:${ch.baseVoice}`;
                    const isPreviewing = previewingKey === key;
                    const isCopied = copiedKey === key;
                    return (
                      <tr
                        key={`${ch.no}_${ch.name}`}
                        className="hover:bg-slate-50/70 transition-colors align-top"
                      >
                        <td className="py-3 px-4 font-mono-tabular text-slate-400">
                          {ch.no === 0 ? '—' : ch.no}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900 text-sm">
                            {ch.name}
                            {ch.season === 2 && (
                              <span className="ml-2 text-[10px] font-semibold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">
                                Season 2 · V9.0
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {ch.age}
                            {ch.roleLabel ? ` · ${ch.roleLabel}` : ''}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-700 leading-relaxed">
                          <div>{ch.traits}</div>
                          {ch.aliases && ch.aliases.length > 1 && ch.no > 0 && (
                            <div className="text-[11px] text-slate-400 mt-1">
                              Tag: {ch.aliases.slice(0, 3).join(', ')}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-700 leading-relaxed">
                          <div className="font-medium text-slate-800">
                            {ch.voiceCharacteristics}
                          </div>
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
                              onClick={() =>
                                handleCopy(key, ch.no === 0 ? 'narator' : ch.name.toLowerCase())
                              }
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
                              onClick={() =>
                                playPreview({
                                  key,
                                  label: ch.name,
                                  text: ch.sampleLine,
                                  voiceName: ch.baseVoice,
                                  style: ch.stylePrompt,
                                })
                              }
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
              {((isSrt && filteredSrt.length === 0) ||
                (!isSrt && filteredNaya.length === 0)) && (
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
