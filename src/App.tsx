import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  AudioLines,
  ChevronDown,
  ChevronUp,
  Loader2,
  RotateCcw,
  X,
} from 'lucide-react';
import { CastDirectoryView } from './components/CastDirectoryView';
import { GuideView } from './components/GuideView';
import { HistoryView } from './components/HistoryView';
import { VoiceSelector } from './components/VoiceSelector';
import { WaveformPlayer } from './components/WaveformPlayer';
import {
  SCRIPT_TEMPLATES,
  STYLE_PRESETS,
  VOCAL_CUES,
  VOICE_PROFILES,
} from './data/presets';
import { buildFull30CastScript, findMysteryCharacter } from './data/mysteryCast';
import {
  AppView,
  AudioTake,
  DialogueLine,
  DialogueSpeaker,
  ScriptTemplate,
  StorytellerVoiceKey,
  StudioMode,
  VoiceGender,
} from './types/audio';
import {
  analyzeAudioBuffer,
  base64ToBlob,
  clearAudioTakesFromDb,
  deleteAudioTakeFromDb,
  estimateReadingSeconds,
  loadAudioTakesFromDb,
  loadVoicePreviewFromDb,
  saveAudioTakeToDb,
  saveVoicePreviewToDb,
} from './utils/audio';
import {
  formatDialogueToScript,
  hasExplicitSpeakerLabels,
  MultiNarratorKey,
  parseScreenplayText,
} from './utils/scriptParser';

const SINGLE_TEMPLATES = SCRIPT_TEMPLATES.filter((t) => t.mode === 'single');
const MULTI_TEMPLATES = SCRIPT_TEMPLATES.filter(
  (t) => t.mode === 'dialogue' && t.category === 'Misteri Sekolah'
);
const DEFAULT_SINGLE_TEMPLATE = SINGLE_TEMPLATES[0];
const DEFAULT_MYSTERY_TEMPLATE = MULTI_TEMPLATES[0];

const DEFAULT_SCRIPT_TEXT = `narator : Sore itu koridor sekolah mulai sepi, tapi pintu loker nomor tujuh di dekat ruang arsip justru terbuka sendiri.
bimo : Tunggu. Ada satu hal yang belum kita periksa.
lani : Mo, coba lihat dari sisi yang lain. Di engselnya ada bekas cat biru yang masih baru.
dito : Kalau ini misteri, kenapa aku yang lapar?
pak_guru : Selama Bapak mengajar di sini, ruang arsip itu selalu menyimpan cerita menarik.
bu_dokter : Tenang, jangan terlalu tegang. Duduk sebentar dan minum air hangat dulu, ya.
mbak koki : <laugh> Nah, kalau Dito sudah mampir ke kantin, berarti misterinya lagi istirahat makan siang!`;

function ensureSpeakerStyle(
  rawStyle: string,
  fallbackStyle: string,
  gender: VoiceGender
): string {
  const trimmed = rawStyle.trim();
  if (!trimmed) return fallbackStyle;
  if (gender === 'female') {
    if (/female|woman|girl|mother|perempuan|wanita|siswi|anak/i.test(trimmed)) {
      return trimmed;
    }
    return `Indonesian female voice, ${trimmed}`;
  }
  if (/male|man|boy|father|pria|lelaki|laki-laki/i.test(trimmed)) {
    return trimmed;
  }
  return `Indonesian male voice, ${trimmed}`;
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('studio');
  const [mode, setMode] = useState<StudioMode>('dialogue');

  // Shared title
  const [scriptTitle, setScriptTitle] = useState<string>(
    DEFAULT_MYSTERY_TEMPLATE?.title ?? 'Misteri Loker Nomor Tujuh'
  );

  // Single-speaker storyteller state (Arga, Sari, Nadia 5 SD, etc.)
  const [singleText, setSingleText] = useState<string>(
    DEFAULT_SINGLE_TEMPLATE?.singleConfig?.text ?? ''
  );
  const [selectedVoiceKey, setSelectedVoiceKey] = useState<StorytellerVoiceKey>(
    DEFAULT_SINGLE_TEMPLATE?.singleConfig?.voiceProfileId ?? 'puck_jenaka'
  );
  const [styleDirection, setStyleDirection] = useState<string>(
    DEFAULT_SINGLE_TEMPLATE?.singleConfig?.style ?? VOICE_PROFILES[0].defaultStyle
  );
  const singleTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Voice preview playback & memory cache state for single mode
  const [previewingVoice, setPreviewingVoice] =
    useState<StorytellerVoiceKey | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const previewCacheRef = useRef<
    Map<StorytellerVoiceKey, { audioBase64: string; mimeType: string }>
  >(new Map());

  // Simple Multi-Karakter (30 Karakter Misteri Sekolah) state
  const [rawScript, setRawScript] = useState<string>(DEFAULT_SCRIPT_TEXT);
  const [narratorVoice, setNarratorVoice] =
    useState<MultiNarratorKey>('sedang_tenang');
  const [lastAiCast, setLastAiCast] = useState<{
    scriptSnapshot: string;
    narratorSnapshot: MultiNarratorKey;
    speakers: DialogueSpeaker[];
    lines: DialogueLine[];
  } | null>(null);
  const [showParsedLines, setShowParsedLines] = useState<boolean>(false);

  // Audio playback & history state
  const [takes, setTakes] = useState<AudioTake[]>([]);
  const [activeTakeId, setActiveTakeId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generationLabel, setGenerationLabel] = useState<string>('Membuat Suara...');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    loadAudioTakesFromDb().then((saved) => {
      if (!mounted) return;
      if (saved.length > 0) {
        setTakes(saved);
        setActiveTakeId(saved[0].id);
      }
    });
    return () => {
      mounted = false;
      if (previewAudioRef.current) previewAudioRef.current.pause();
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  const selectedProfile = useMemo(
    () =>
      VOICE_PROFILES.find((v) => v.id === selectedVoiceKey) ?? VOICE_PROFILES[0],
    [selectedVoiceKey]
  );

  const activeTake = useMemo(
    () => takes.find((t) => t.id === activeTakeId) ?? null,
    [takes, activeTakeId]
  );

  const isLabeled = useMemo(() => hasExplicitSpeakerLabels(rawScript), [rawScript]);

  const liveParsed = useMemo(() => {
    if (!rawScript.trim() || !isLabeled) return null;
    return parseScreenplayText(rawScript, narratorVoice);
  }, [rawScript, isLabeled, narratorVoice]);

  const activeCastPreview = useMemo(() => {
    if (liveParsed && liveParsed.speakers.length > 0) {
      return {
        source: 'instant' as const,
        speakers: liveParsed.speakers,
        lines: liveParsed.lines,
      };
    }
    if (
      lastAiCast &&
      lastAiCast.scriptSnapshot === rawScript.trim() &&
      lastAiCast.narratorSnapshot === narratorVoice
    ) {
      return {
        source: 'ai' as const,
        speakers: lastAiCast.speakers,
        lines: lastAiCast.lines,
      };
    }
    return null;
  }, [liveParsed, lastAiCast, rawScript, narratorVoice]);

  const estimatedSegments = useMemo(() => {
    if (mode !== 'dialogue' || !activeCastPreview || activeCastPreview.lines.length === 0) {
      return 0;
    }
    const speakerVoiceMap = new Map<string, string>();
    for (const sp of activeCastPreview.speakers) {
      const base =
        sp.baseVoiceOverride ??
        VOICE_PROFILES.find((v) => v.id === sp.voiceProfileId)?.baseVoice ??
        'Puck';
      speakerVoiceMap.set(sp.id, base);
    }

    let chunks = 0;
    let currentVoices = new Set<string>();
    let currentChars = 0;
    let hasLines = false;

    for (const line of activeCastPreview.lines) {
      const voice = speakerVoiceMap.get(line.speakerId) ?? 'Puck';
      const nextCount = currentVoices.has(voice)
        ? currentVoices.size
        : currentVoices.size + 1;
      if (hasLines && (nextCount > 2 || currentChars + line.text.length > 2600)) {
        chunks += 1;
        currentVoices = new Set<string>();
        currentChars = 0;
        hasLines = false;
      }
      currentVoices.add(voice);
      currentChars += line.text.length;
      hasLines = true;
    }

    if (hasLines) chunks += 1;
    return chunks;
  }, [mode, activeCastPreview]);

  const scriptMetrics = useMemo(() => {
    const trimmed = (mode === 'single' ? singleText : rawScript).trim();
    const chars = trimmed.length;
    const words = trimmed
      .replace(/<[^>]+>|\|[^|]+\|/g, ' ')
      .split(/\s+/)
      .filter(Boolean).length;
    const estSeconds = estimateReadingSeconds(trimmed);
    return { chars, words, estSeconds };
  }, [mode, singleText, rawScript]);

  const visibleTemplates = mode === 'single' ? SINGLE_TEMPLATES : MULTI_TEMPLATES;

  const handleInsertSingleCue = (token: string) => {
    const el = singleTextareaRef.current;
    if (el) {
      const start = el.selectionStart ?? singleText.length;
      const end = el.selectionEnd ?? singleText.length;
      const before = singleText.slice(0, start);
      const after = singleText.slice(end);
      const padBefore = before && !before.endsWith(' ') ? ' ' : '';
      const padAfter = after && !after.startsWith(' ') ? ' ' : '';
      const updated = `${before}${padBefore}${token}${padAfter}${after}`;
      setSingleText(updated);
      requestAnimationFrame(() => {
        el.focus();
        const cursor = start + padBefore.length + token.length + padAfter.length;
        el.setSelectionRange(cursor, cursor);
      });
    } else {
      const pad = singleText && !singleText.endsWith(' ') ? ' ' : '';
      setSingleText(`${singleText}${pad}${token} `);
    }
  };

  const handleApplyTemplate = (tpl: ScriptTemplate) => {
    setErrorMsg(null);
    setScriptTitle(tpl.title);
    if (tpl.mode === 'single' && tpl.singleConfig) {
      setMode('single');
      setSingleText(tpl.singleConfig.text);
      setSelectedVoiceKey(tpl.singleConfig.voiceProfileId);
      setStyleDirection(tpl.singleConfig.style);
    } else if (tpl.dialogueConfig) {
      setMode('dialogue');
      const narrator = tpl.dialogueConfig.speakers.find((s) => s.role === 'narrator');
      setNarratorVoice(
        narrator?.voiceProfileId === 'zephyr_ringan'
          ? 'zephyr_ringan'
          : narrator?.baseVoiceOverride === 'Charon'
            ? 'hangat_rendah'
            : 'sedang_tenang'
      );
      const formattedLines = tpl.dialogueConfig.lines.map((l, idx) => ({
        id: `tpl_${idx}`,
        speakerId: l.speakerId,
        text: l.text,
      }));
      setRawScript(
        formatDialogueToScript(tpl.dialogueConfig.speakers, formattedLines)
      );
      setLastAiCast(null);
      setShowParsedLines(false);
    }
    setActiveView('studio');
  };

  const handleResetScript = () => {
    setErrorMsg(null);
    if (mode === 'single') {
      setScriptTitle('Cerita Baru');
      setSingleText('');
      setStyleDirection(selectedProfile.defaultStyle);
    } else {
      setScriptTitle('Episode Misteri Baru');
      setRawScript('');
      setLastAiCast(null);
      setShowParsedLines(false);
    }
    setActiveView('studio');
  };

  const handlePreviewVoice = async (voiceKey: StorytellerVoiceKey) => {
    const profile = VOICE_PROFILES.find((v) => v.id === voiceKey);
    if (!profile) return;

    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }

    setPreviewingVoice(voiceKey);
    setErrorMsg(null);

    try {
      let cached =
        previewCacheRef.current.get(voiceKey) ??
        (await loadVoicePreviewFromDb(voiceKey));

      if (!cached) {
        const res = await fetch('/api/tts/single', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: profile.sampleText,
            voiceName: profile.baseVoice,
            style: profile.defaultStyle,
            customVoiceDesign: false,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Gagal memuat pratinjau suara.');
        }
        cached = {
          audioBase64: data.audioBase64,
          mimeType: data.mimeType || 'audio/wav',
        };
        await saveVoicePreviewToDb(voiceKey, cached.audioBase64, cached.mimeType);
      }

      previewCacheRef.current.set(voiceKey, cached);

      const blob = base64ToBlob(cached.audioBase64, cached.mimeType);
      const url = URL.createObjectURL(blob);
      previewUrlRef.current = url;

      const audio = new Audio(url);
      previewAudioRef.current = audio;
      audio.onended = () => setPreviewingVoice(null);
      audio.onerror = () => setPreviewingVoice(null);
      await audio.play();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal memutar pratinjau suara.'
      );
      setPreviewingVoice(null);
    }
  };

  const handleGenerateSpeech = async () => {
    setErrorMsg(null);

    if (mode === 'single') {
      if (!singleText.trim()) {
        setErrorMsg('Tuliskan naskah cerita terlebih dahulu.');
        return;
      }

      setIsGenerating(true);
      setGenerationLabel('Membuat suara...');

      try {
        const resolvedStyle = ensureSpeakerStyle(
          styleDirection,
          selectedProfile.defaultStyle,
          selectedProfile.gender
        );
        const res = await fetch('/api/tts/single', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: singleText.trim(),
            voiceName: selectedProfile.baseVoice,
            style: resolvedStyle,
            customVoiceDesign: false,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Sintesis suara gagal diproses.');
        }

        const analysis = await analyzeAudioBuffer(data.audioBase64, 60);
        const textPreview = singleText.trim();
        const fallbackTitle =
          textPreview.slice(0, 42) + (textPreview.length > 42 ? '...' : '');

        const newTake: AudioTake = {
          id: `take_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          title: scriptTitle.trim() || fallbackTitle,
          mode: 'single',
          textPreview,
          voiceSummary: selectedProfile.name,
          styleSummary: resolvedStyle,
          model: data.model || 'gemini-3.8-flash-tts',
          audioBase64: data.audioBase64,
          mimeType: data.mimeType || 'audio/wav',
          durationSec: analysis.durationSec,
          peaks: analysis.peaks,
          createdAt: Date.now(),
        };

        setTakes((prev) => [newTake, ...prev]);
        setActiveTakeId(newTake.id);
        await saveAudioTakeToDb(newTake);
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Terjadi gangguan jaringan saat membuat suara.'
        );
      } finally {
        setIsGenerating(false);
        setGenerationLabel('Membuat Suara...');
      }
      return;
    }

    // Multi-Karakter (Bimo, Lani & Dito — 30 Karakter)
    const trimmedScript = rawScript.trim();
    if (!trimmedScript) {
      setErrorMsg('Tempelkan naskah cerita terlebih dahulu.');
      return;
    }

    setIsGenerating(true);
    setGenerationLabel(
      isLabeled ? 'Membuat suara...' : 'Mengenali 30 karakter...'
    );

    try {
      let mappedSpeakers: DialogueSpeaker[];
      let mappedLines: DialogueLine[];
      let speakerPayloads: Array<{
        name: string;
        voiceName: 'Puck' | 'Zephyr' | 'Kore' | 'Charon' | 'Fenrir';
        style: string;
      }>;
      let linePayloads: Array<{ speaker: string; text: string }>;
      let resolvedTitle = scriptTitle.trim();

      if (isLabeled) {
        const parsed = parseScreenplayText(trimmedScript, narratorVoice);
        if (parsed.lines.length === 0) {
          throw new Error('Tidak ada kalimat dialog yang bisa dibaca.');
        }
        mappedSpeakers = parsed.speakers;
        mappedLines = parsed.lines;
        speakerPayloads = mappedSpeakers.map((sp) => {
          const profile =
            VOICE_PROFILES.find((v) => v.id === sp.voiceProfileId) ??
            VOICE_PROFILES[0];
          const resolvedVoice = sp.baseVoiceOverride ?? profile.baseVoice;
          const resolvedGender = sp.genderOverride ?? profile.gender;
          return {
            name: sp.name.trim(),
            voiceName: resolvedVoice,
            style: ensureSpeakerStyle(sp.style, profile.defaultStyle, resolvedGender),
          };
        });
        linePayloads = mappedLines.map((l) => {
          const found =
            mappedSpeakers.find((s) => s.id === l.speakerId) ?? mappedSpeakers[0];
          return { speaker: found.name.trim(), text: l.text.trim() };
        });
      } else {
        const autoRes = await fetch('/api/script/auto-cast', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: trimmedScript,
            narratorVoice,
          }),
        });
        const autoData = await autoRes.json();
        if (!autoRes.ok) {
          throw new Error(autoData.error || 'Gagal mengenali karakter dari naskah.');
        }

        const detectedSpeakers: Array<{
          name: string;
          role: 'narrator' | 'character';
          voiceName: 'Puck' | 'Zephyr' | 'Kore' | 'Charon' | 'Fenrir';
          gender: 'male' | 'female';
          style: string;
        }> = autoData.speakers ?? [];
        linePayloads = autoData.lines ?? [];

        mappedSpeakers = detectedSpeakers.map((sp, idx) => {
          const isNarrator = sp.role === 'narrator';
          const mappedProfile: StorytellerVoiceKey = isNarrator
            ? narratorVoice === 'zephyr_ringan'
              ? 'zephyr_ringan'
              : 'puck_tenang'
            : sp.voiceName === 'Zephyr'
              ? 'zephyr_ringan'
              : sp.voiceName === 'Kore'
                ? 'kore_ringan'
                : 'puck_jenaka';
          return {
            id: `speaker_auto_${idx + 1}`,
            name: sp.name,
            voiceProfileId: mappedProfile,
            baseVoiceOverride:
              sp.voiceName === 'Charon' || sp.voiceName === 'Fenrir'
                ? sp.voiceName
                : undefined,
            genderOverride: sp.gender,
            role: sp.role,
            style: sp.style,
          };
        });

        mappedLines = linePayloads.map((l, idx) => {
          const found =
            mappedSpeakers.find(
              (s) => s.name.toLowerCase() === l.speaker.toLowerCase()
            ) ?? mappedSpeakers[0];
          return {
            id: `line_auto_${Date.now()}_${idx}`,
            speakerId: found.id,
            text: l.text,
          };
        });

        speakerPayloads = detectedSpeakers.map((sp) => ({
          name: sp.name,
          voiceName: sp.voiceName,
          style: sp.style,
        }));

        setLastAiCast({
          scriptSnapshot: trimmedScript,
          narratorSnapshot: narratorVoice,
          speakers: mappedSpeakers,
          lines: mappedLines,
        });

        if (autoData.title) {
          resolvedTitle = autoData.title;
          setScriptTitle(autoData.title);
        }
      }

      setGenerationLabel('Membuat suara...');

      let res: Response;
      if (speakerPayloads.length === 1) {
        const only = speakerPayloads[0];
        res = await fetch('/api/tts/single', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: linePayloads.map((l) => l.text).join(' '),
            voiceName: only.voiceName,
            style: only.style,
            customVoiceDesign: false,
          }),
        });
      } else {
        res = await fetch('/api/tts/dialogue', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            speakers: speakerPayloads,
            lines: linePayloads,
          }),
        });
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Sintesis suara gagal diproses.');
      }

      const analysis = await analyzeAudioBuffer(data.audioBase64, 60);
      const voiceSummary = mappedSpeakers.map((s) => s.name).join(', ');
      const textPreview = linePayloads
        .map((l) => `${l.speaker}: ${l.text}`)
        .join(' / ');

      const newTake: AudioTake = {
        id: `take_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: resolvedTitle || `Misteri ${voiceSummary}`,
        mode: speakerPayloads.length === 1 ? 'single' : 'dialogue',
        textPreview,
        voiceSummary,
        styleSummary: `${mappedSpeakers.length} suara · Misteri Sekolah`,
        model: data.model || 'gemini-3.8-flash-tts',
        audioBase64: data.audioBase64,
        mimeType: data.mimeType || 'audio/wav',
        durationSec: analysis.durationSec,
        peaks: analysis.peaks,
        createdAt: Date.now(),
      };

      setTakes((prev) => [newTake, ...prev]);
      setActiveTakeId(newTake.id);
      await saveAudioTakeToDb(newTake);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Terjadi gangguan jaringan saat membuat suara.'
      );
    } finally {
      setIsGenerating(false);
      setGenerationLabel('Membuat Suara...');
    }
  };

  const handleDeleteTake = async (id: string) => {
    setTakes((prev) => {
      const next = prev.filter((t) => t.id !== id);
      if (activeTakeId === id) {
        setActiveTakeId(next[0]?.id ?? null);
      }
      return next;
    });
    await deleteAudioTakeFromDb(id);
  };

  const handleClearHistory = async () => {
    setTakes([]);
    setActiveTakeId(null);
    await clearAudioTakesFromDb();
  };

  const getSpeakerBaseVoice = (sp: DialogueSpeaker) => {
    if (sp.baseVoiceOverride) return sp.baseVoiceOverride;
    return (
      VOICE_PROFILES.find((v) => v.id === sp.voiceProfileId)?.baseVoice ?? 'Puck'
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => setActiveView('studio')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#2563EB] rounded"
          >
            SuaraNaskah
          </button>

          <nav
            aria-label="Navigasi utama"
            className="flex items-center gap-5 sm:gap-7 overflow-x-auto"
          >
            {(
              [
                { id: 'studio', label: 'Studio' },
                { id: 'cast', label: 'Karakter (30)' },
                { id: 'history', label: 'Riwayat' },
                { id: 'guide', label: 'Panduan' },
              ] as const
            ).map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                    active
                      ? 'border-[#2563EB] text-slate-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {item.id === 'history' && takes.length > 0
                    ? ` (${takes.length})`
                    : ''}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0 hidden sm:flex items-center">
            <button
              type="button"
              onClick={handleResetScript}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-200 bg-white hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Naskah Baru</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {activeView === 'studio' && (
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-7">
            {errorMsg && (
              <div
                role="alert"
                className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 text-sm text-red-800">
                  <AlertCircle
                    className="w-4 h-4 text-red-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{errorMsg}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setErrorMsg(null)}
                  aria-label="Tutup pesan kesalahan"
                  className="text-red-600 hover:text-red-800 p-0.5 rounded shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
              <div>
                <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900">
                  {mode === 'dialogue'
                    ? 'Studio Misteri Sekolah'
                    : 'Pencerita Tunggal'}
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  {mode === 'dialogue' ? (
                    <>
                      Khusus 30 karakter Bimo, Lani & Dito — sekali tempel naskah langsung dikenali, tanda{' '}
                      <code className="font-mono text-[#2563EB]">nama :</code> tidak ikut dibaca.
                    </>
                  ) : (
                    'Pilih satu suara pencerita seperti Arga, Sari, atau Nadia (Perempuan Ringan 5 SD).'
                  )}
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Mode studio"
                className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start shrink-0"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'dialogue'}
                  onClick={() => setMode('dialogue')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'dialogue'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Multi-Karakter
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'single'}
                  onClick={() => setMode('single')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'single'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Single
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column */}
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                  <div className="flex-1 min-w-0">
                    <label
                      htmlFor="script-title"
                      className="block text-xs font-medium text-slate-500 mb-1"
                    >
                      {mode === 'dialogue' ? 'Judul Episode / Misteri' : 'Judul Cerita'}
                    </label>
                    <input
                      id="script-title"
                      type="text"
                      value={scriptTitle}
                      onChange={(e) => setScriptTitle(e.target.value)}
                      placeholder="Beri judul rekaman ini..."
                      className="w-full text-base font-semibold text-slate-900 bg-transparent border-0 p-0 focus:outline-none focus:ring-0 placeholder:text-slate-400"
                    />
                  </div>

                  <div className="shrink-0">
                    <label htmlFor="quick-example" className="sr-only">
                      Pilih contoh naskah
                    </label>
                    <select
                      id="quick-example"
                      value=""
                      onChange={(e) => {
                        if (e.target.value === '__all_30__') {
                          setErrorMsg(null);
                          setMode('dialogue');
                          setScriptTitle('Uji Lengkap 30 Karakter + Narator');
                          setRawScript(buildFull30CastScript());
                          setLastAiCast(null);
                          setShowParsedLines(false);
                          return;
                        }
                        const found = visibleTemplates.find(
                          (t) => t.id === e.target.value
                        );
                        if (found) handleApplyTemplate(found);
                      }}
                      className="text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                    >
                      <option value="" disabled>
                        Muat Contoh Naskah...
                      </option>
                      {mode === 'dialogue' && (
                        <option value="__all_30__">
                          Semua 30 Karakter + Narator (Lengkap)
                        </option>
                      )}
                      {visibleTemplates.map((tpl) => (
                        <option key={tpl.id} value={tpl.id}>
                          {tpl.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {mode === 'dialogue' ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <label
                          htmlFor="narrator-voice"
                          className="text-xs font-medium text-slate-600"
                        >
                          Suara Narator:
                        </label>
                        <select
                          id="narrator-voice"
                          value={narratorVoice}
                          onChange={(e) =>
                            setNarratorVoice(e.target.value as MultiNarratorKey)
                          }
                          className="text-xs font-semibold text-slate-900 bg-white border border-slate-200 rounded-md px-2.5 py-1.5 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                        >
                          <option value="sedang_tenang">Pria Tenang &amp; Mantap (Sedang)</option>
                          <option value="hangat_rendah">Pria Hangat &amp; Agak Rendah (Charon)</option>
                          <option value="zephyr_ringan">Nadia (Perempuan Ringan 5 SD)</option>
                        </select>
                      </div>

                      <div className="text-xs text-slate-500 font-mono-tabular">
                        <span>{scriptMetrics.words} kata</span>
                        <span aria-hidden="true"> · </span>
                        <span>{scriptMetrics.chars}/8000 kar</span>
                        <span aria-hidden="true"> · </span>
                        <span>~{scriptMetrics.estSeconds} dtk</span>
                        {estimatedSegments > 0 && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="text-slate-700 font-medium">
                              ~{estimatedSegments} segmen suara
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="mystery-script-input" className="sr-only">
                        Tempel naskah cerita
                      </label>
                      <textarea
                        id="mystery-script-input"
                        rows={13}
                        maxLength={8000}
                        value={rawScript}
                        onChange={(e) => setRawScript(e.target.value)}
                        placeholder={`Tempel naskah di sini, contoh:\n\nnarator : Sore itu lampu ruang arsip kembali menyala.\nbimo : Tunggu. Ada satu hal yang belum kita periksa.\nlani : Mo, coba lihat dari sisi yang lain.\ndito : Kalau ini misteri, kenapa aku yang lapar?`}
                        className="w-full px-3.5 py-3 text-[15px] leading-relaxed text-slate-900 bg-slate-50/70 border border-slate-200 rounded-lg resize-y focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                      />
                    </div>
                  </>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <label
                          htmlFor="single-script-input"
                          className="text-xs font-semibold text-slate-700"
                        >
                          Isi Naskah Cerita
                        </label>
                        <div className="text-xs text-slate-500 font-mono-tabular">
                          <span>{scriptMetrics.words} kata</span>
                          <span aria-hidden="true"> · </span>
                          <span>{scriptMetrics.chars}/6000 kar</span>
                          <span aria-hidden="true"> · </span>
                          <span>~{scriptMetrics.estSeconds} dtk</span>
                        </div>
                      </div>

                      <textarea
                        ref={singleTextareaRef}
                        id="single-script-input"
                        rows={11}
                        maxLength={6000}
                        value={singleText}
                        onChange={(e) => setSingleText(e.target.value)}
                        placeholder="Ketik atau tempelkan naskah cerita Anda di sini..."
                        className="w-full px-3.5 py-3 text-[15px] leading-relaxed text-slate-900 bg-slate-50/70 border border-slate-200 rounded-lg resize-y focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 py-2.5 border-y border-slate-200">
                      <span className="text-xs font-medium text-slate-600">
                        Sisipkan ekspresi:
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {VOCAL_CUES.slice(0, 3).map((cue) => (
                          <button
                            key={cue.token}
                            type="button"
                            title={cue.description}
                            onClick={() => handleInsertSingleCue(cue.token)}
                            className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                          >
                            {cue.label}{' '}
                            <span className="font-mono text-[11px] text-slate-500">
                              {cue.token}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="style-direction"
                          className="text-xs font-semibold text-slate-700"
                        >
                          Nuansa & Gaya Bercerita
                        </label>
                        <span className="text-xs text-slate-500">
                          Aktif: {selectedProfile.name}
                        </span>
                      </div>

                      <input
                        id="style-direction"
                        type="text"
                        value={styleDirection}
                        onChange={(e) => setStyleDirection(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                      />

                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {STYLE_PRESETS.map((preset) => {
                          const isSelected =
                            styleDirection === preset.stylePrompt &&
                            (!preset.voiceProfileId ||
                              selectedVoiceKey === preset.voiceProfileId);
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => {
                                setStyleDirection(preset.stylePrompt);
                                if (preset.voiceProfileId) {
                                  setSelectedVoiceKey(preset.voiceProfileId);
                                }
                              }}
                              className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                                isSelected
                                  ? 'border-[#2563EB] bg-[#2563EB]/10 text-[#1D4ED8]'
                                  : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                              }`}
                            >
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-xs text-slate-500">
                    {mode === 'dialogue' ? (
                      <>
                        Mendukung <strong>nama :</strong> maupun ID aset (<code>pak_guru :</code>, <code>bu_dokter :</code>) dan cerita polos.
                      </>
                    ) : (
                      `Output: WAV 24kHz Mono · ${selectedProfile.name}`
                    )}
                  </p>

                  <button
                    type="button"
                    onClick={handleGenerateSpeech}
                    disabled={isGenerating}
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-slate-300 disabled:text-slate-500 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>{generationLabel}</span>
                      </>
                    ) : (
                      <>
                        <AudioLines className="w-4 h-4" aria-hidden="true" />
                        <span>Buat Suara</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Right Column */}
              <div className="lg:col-span-5 space-y-5">
                <WaveformPlayer take={activeTake} isGenerating={isGenerating} />

                {mode === 'dialogue' ? (
                  <section
                    aria-label="Karakter terdeteksi"
                    className="bg-white border border-slate-200 rounded-xl p-5 space-y-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-sm font-semibold text-slate-900">
                          Karakter Terdeteksi
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {activeCastPreview
                            ? `${activeCastPreview.speakers.length} suara siap dipakai dari ${activeCastPreview.lines.length} baris dialog`
                            : rawScript.trim()
                              ? 'Akan dikenali otomatis dari 30 karakter saat klik Buat Suara'
                              : 'Tempel naskah untuk langsung melihat siapa saja yang berbicara'}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveView('cast')}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
                      >
                        <span>30 Karakter</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    {activeCastPreview ? (
                      <>
                        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                          {activeCastPreview.speakers.map((sp) => {
                            const profile =
                              sp.role === 'narrator'
                                ? null
                                : findMysteryCharacter(sp.name);
                            const count = activeCastPreview.lines.filter(
                              (l) => l.speakerId === sp.id
                            ).length;
                            const voiceName = getSpeakerBaseVoice(sp);
                            return (
                              <div
                                key={sp.id}
                                className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-white text-xs"
                              >
                                <div className="min-w-0">
                                  <div className="font-semibold text-slate-900 truncate">
                                    {sp.name}
                                    {profile?.assetId && (
                                      <code className="ml-1.5 text-[10px] font-mono font-semibold text-[#1D4ED8] bg-[#2563EB]/10 px-1 py-0.5 rounded">
                                        {profile.assetId}
                                      </code>
                                    )}
                                    {profile && !profile.assetId && (
                                      <span className="ml-1.5 font-normal text-[#2563EB]">
                                        · #{profile.no}
                                      </span>
                                    )}
                                    {sp.role === 'narrator' && (
                                      <span className="ml-1.5 font-normal text-slate-500">
                                        ·{' '}
                                        {narratorVoice === 'zephyr_ringan'
                                          ? 'Nadia 5 SD'
                                          : narratorVoice === 'hangat_rendah'
                                            ? 'Hangat · Rendah'
                                            : 'Tenang · Sedang'}
                                      </span>
                                    )}
                                  </div>
                                  {profile && (
                                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                      {profile.voiceCharacteristics}
                                    </div>
                                  )}
                                </div>
                                <div className="shrink-0 text-right font-mono-tabular">
                                  <div className="text-[11px] font-semibold text-slate-700">
                                    {voiceName}
                                  </div>
                                  <div className="text-[11px] text-slate-400">
                                    {count} baris
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          onClick={() => setShowParsedLines((v) => !v)}
                          className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
                        >
                          {showParsedLines ? (
                            <>
                              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Sembunyikan baris yang dibaca</span>
                            </>
                          ) : (
                            <>
                              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Lihat baris yang dibaca (tanpa label)</span>
                            </>
                          )}
                        </button>

                        {showParsedLines && (
                          <div className="pt-2 border-t border-slate-200 space-y-1.5 max-h-60 overflow-y-auto">
                            {activeCastPreview.lines.map((line, i) => {
                              const sp =
                                activeCastPreview.speakers.find(
                                  (s) => s.id === line.speakerId
                                ) ?? activeCastPreview.speakers[0];
                              return (
                                <div
                                  key={line.id}
                                  className="text-xs text-slate-700 leading-snug"
                                >
                                  <span className="font-mono-tabular text-slate-400 mr-1.5">
                                    {i + 1}.
                                  </span>
                                  <span className="font-semibold text-slate-900">
                                    {sp?.name ?? 'Narator'}
                                  </span>{' '}
                                  <span className="text-slate-400">→</span>{' '}
                                  <span>{line.text}</span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="p-4 bg-slate-50 border border-dashed border-slate-200 rounded-lg text-xs text-slate-500 leading-relaxed">
                        Tip: gunakan format <code className="font-mono text-slate-700">bimo :</code>,{' '}
                        <code className="font-mono text-slate-700">lani :</code>, atau{' '}
                        <code className="font-mono text-slate-700">pak_guru :</code> agar daftar tokoh langsung tampil seketika sebelum menekan tombol Buat Suara.
                      </div>
                    )}
                  </section>
                ) : (
                  <section
                    aria-label="Pilihan Suara Pencerita"
                    className="bg-white border border-slate-200 rounded-xl p-5"
                  >
                    <div className="mb-3.5">
                      <h2 className="text-sm font-semibold text-slate-900">
                        Pilih Suara Pencerita
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Klik Uji untuk mendengar cuplikan suara Arga, Sari, Nadia (5 SD), atau pilihan lainnya.
                      </p>
                    </div>

                    <VoiceSelector
                      selectedVoice={selectedVoiceKey}
                      onSelectVoice={(voiceKey) => {
                        const found = VOICE_PROFILES.find((v) => v.id === voiceKey);
                        setSelectedVoiceKey(voiceKey);
                        if (found) {
                          setStyleDirection(found.defaultStyle);
                        }
                      }}
                      previewingVoice={previewingVoice}
                      onPreviewVoice={handlePreviewVoice}
                    />
                  </section>
                )}
              </div>
            </div>
          </div>
        )}

        {activeView === 'cast' && (
          <CastDirectoryView
            onLoadFullCast={(scriptText, title) => {
              setErrorMsg(null);
              setMode('dialogue');
              setScriptTitle(title);
              setRawScript(scriptText);
              setLastAiCast(null);
              setShowParsedLines(false);
              setActiveView('studio');
            }}
          />
        )}

        {activeView === 'history' && (
          <HistoryView
            takes={takes}
            activeTakeId={activeTakeId}
            onSelectTake={(take) => {
              setActiveTakeId(take.id);
              setActiveView('studio');
            }}
            onDeleteTake={handleDeleteTake}
            onClearAll={handleClearHistory}
            onGoToStudio={() => setActiveView('studio')}
          />
        )}

        {activeView === 'guide' && (
          <GuideView
            onLoadTemplate={(templateId) => {
              const found = SCRIPT_TEMPLATES.find((t) => t.id === templateId);
              if (found) handleApplyTemplate(found);
            }}
            onOpenCastDirectory={() => setActiveView('cast')}
          />
        )}
      </main>
    </div>
  );
}
