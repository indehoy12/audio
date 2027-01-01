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
import { buildFull48CastScript, findDuniaNayaCharacter } from './data/duniaNayaCast';
import { buildSrtCore30Script, findSrtCharacter } from './data/srt130Cast';
import {
  AppView,
  AudioTake,
  DialogueLine,
  DialogueSpeaker,
  ScriptTemplate,
  StorytellerVoiceKey,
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
  MultiProjectId,
  parseScreenplayText,
} from './utils/scriptParser';

type StudioTab = 'srt' | 'naya' | 'single';

interface AiCastSnapshot {
  scriptSnapshot: string;
  narratorSnapshot: MultiNarratorKey;
  speakers: DialogueSpeaker[];
  lines: DialogueLine[];
}

const SINGLE_TEMPLATES = SCRIPT_TEMPLATES.filter((t) => t.mode === 'single');
const NAYA_TEMPLATES = SCRIPT_TEMPLATES.filter(
  (t) => t.mode === 'dialogue' && t.category === 'Dunia Naya'
);
const SRT_TEMPLATES = SCRIPT_TEMPLATES.filter(
  (t) => t.mode === 'dialogue' && t.category === 'SRT Kacaurus'
);
const DEFAULT_SINGLE_TEMPLATE = SINGLE_TEMPLATES[0];

const DEFAULT_NAYA_SCRIPT = `narator : Pagi itu di halaman sekolah, Naya sudah berlari sambil menenteng tas gambar yang resletingnya setengah terbuka.
naya : Aurel! Tunggu dulu, kok pensil penghapusku malah jadi ada dua di tas?
aurel : Coba kita urutkan pelan-pelan ya, Nay. Tadi terakhir kamu buka tas di mana?
raka : Santai aja, Nay. Soal cari alasan masuk akal atau trik rapi, aku ahlinya!
bu ratih : Anak-anak, sebelum pelajaran dimulai, mari kita cek lagi jadwal piket kelas lima hari ini.
pak joko : Hati-hati nyebrangnya ya, Nak. Kalau sepeda rodanya kempes, bawa saja ke dekat pos.`;

const DEFAULT_SRT_SCRIPT = `narator : Pagi itu di area acara SRT Studio, seluruh tim inti sudah sibuk bersiap sebelum tamu pertama tiba.
hoodie-merah : Tenang, setiap kendala teknis pasti ada jalan keluarnya. Mari kita cek satu per satu!
pak-arman : Rangka tenda dan jalur listrik utama sudah aman, tinggal uji lampu panggung sekali lagi.
sari : Siap, saya sudah ambil posisi kamera di sisi kiri supaya momen pembukaan tertangkap semua.
naya : Daftar tamu VIP juga sudah rapi, tinggal menunggu aba-aba dari Dito di belakang panggung.
dito : Selamat datang semuanya! Hari ini acaranya bakal seru dan penuh kejutan!`;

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
  // Default focus on Studio 2 (SRT 130 Kacaurus V8.0) per user request
  const [studioTab, setStudioTab] = useState<StudioTab>('srt');
  const [castInitialProject, setCastInitialProject] =
    useState<MultiProjectId>('srt');

  // Studio 1 state — Cerita Dunia Naya (47 karakter + 1 Narator)
  const [nayaTitle, setNayaTitle] = useState<string>(
    NAYA_TEMPLATES[0]?.title ?? 'Pagi Seru di Kelas Lima'
  );
  const [nayaScript, setNayaScript] = useState<string>(DEFAULT_NAYA_SCRIPT);
  const [nayaNarrator, setNayaNarrator] =
    useState<MultiNarratorKey>('sedang_tenang');
  const [nayaAiCast, setNayaAiCast] = useState<AiCastSnapshot | null>(null);

  // Studio 2 state — SRT Kacaurus V8.0 (130 karakter + 1 Narator)
  const [srtTitle, setSrtTitle] = useState<string>(
    SRT_TEMPLATES[0]?.title ?? 'Koordinasi Tim Si Hoodie Merah'
  );
  const [srtScript, setSrtScript] = useState<string>(DEFAULT_SRT_SCRIPT);
  const [srtNarrator, setSrtNarrator] =
    useState<MultiNarratorKey>('sedang_tenang');
  const [srtAiCast, setSrtAiCast] = useState<AiCastSnapshot | null>(null);

  const [showParsedLines, setShowParsedLines] = useState<boolean>(false);

  // Single-speaker storyteller state (Arga, Sari, Nadia 5 SD, etc.)
  const [singleTitle, setSingleTitle] = useState<string>(
    DEFAULT_SINGLE_TEMPLATE?.title ?? 'Cerita Pencerita Tunggal'
  );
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

  const isSingle = studioTab === 'single';
  const activeProject: MultiProjectId = studioTab === 'naya' ? 'naya' : 'srt';

  const currentTitle =
    studioTab === 'single'
      ? singleTitle
      : studioTab === 'naya'
        ? nayaTitle
        : srtTitle;

  const setCurrentTitle = (val: string) => {
    if (studioTab === 'single') setSingleTitle(val);
    else if (studioTab === 'naya') setNayaTitle(val);
    else setSrtTitle(val);
  };

  const currentScript = studioTab === 'naya' ? nayaScript : srtScript;
  const setCurrentScript = (val: string) => {
    if (studioTab === 'naya') setNayaScript(val);
    else setSrtScript(val);
  };

  const currentNarrator = studioTab === 'naya' ? nayaNarrator : srtNarrator;
  const setCurrentNarrator = (val: MultiNarratorKey) => {
    if (studioTab === 'naya') setNayaNarrator(val);
    else setSrtNarrator(val);
  };

  const currentAiCast = studioTab === 'naya' ? nayaAiCast : srtAiCast;
  const setCurrentAiCast = (val: AiCastSnapshot | null) => {
    if (studioTab === 'naya') setNayaAiCast(val);
    else setSrtAiCast(val);
  };

  const selectedProfile = useMemo(
    () =>
      VOICE_PROFILES.find((v) => v.id === selectedVoiceKey) ?? VOICE_PROFILES[0],
    [selectedVoiceKey]
  );

  const activeTake = useMemo(
    () => takes.find((t) => t.id === activeTakeId) ?? null,
    [takes, activeTakeId]
  );

  const isLabeled = useMemo(
    () => hasExplicitSpeakerLabels(currentScript),
    [currentScript]
  );

  const liveParsed = useMemo(() => {
    if (isSingle || !currentScript.trim() || !isLabeled) return null;
    return parseScreenplayText(currentScript, currentNarrator, activeProject);
  }, [isSingle, currentScript, isLabeled, currentNarrator, activeProject]);

  const activeCastPreview = useMemo(() => {
    if (isSingle) return null;
    if (liveParsed && liveParsed.speakers.length > 0) {
      return {
        source: 'instant' as const,
        speakers: liveParsed.speakers,
        lines: liveParsed.lines,
      };
    }
    if (
      currentAiCast &&
      currentAiCast.scriptSnapshot === currentScript.trim() &&
      currentAiCast.narratorSnapshot === currentNarrator
    ) {
      return {
        source: 'ai' as const,
        speakers: currentAiCast.speakers,
        lines: currentAiCast.lines,
      };
    }
    return null;
  }, [isSingle, liveParsed, currentAiCast, currentScript, currentNarrator]);

  const estimatedSegments = useMemo(() => {
    if (isSingle || !activeCastPreview || activeCastPreview.lines.length === 0) {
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
  }, [isSingle, activeCastPreview]);

  const scriptMetrics = useMemo(() => {
    const trimmed = (isSingle ? singleText : currentScript).trim();
    const chars = trimmed.length;
    const words = trimmed
      .replace(/<[^>]+>|\|[^|]+\|/g, ' ')
      .split(/\s+/)
      .filter(Boolean).length;
    const estSeconds = estimateReadingSeconds(trimmed);
    return { chars, words, estSeconds };
  }, [isSingle, singleText, currentScript]);

  const visibleTemplates =
    studioTab === 'single'
      ? SINGLE_TEMPLATES
      : studioTab === 'naya'
        ? NAYA_TEMPLATES
        : SRT_TEMPLATES;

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
    if (tpl.mode === 'single' && tpl.singleConfig) {
      setStudioTab('single');
      setSingleTitle(tpl.title);
      setSingleText(tpl.singleConfig.text);
      setSelectedVoiceKey(tpl.singleConfig.voiceProfileId);
      setStyleDirection(tpl.singleConfig.style);
    } else if (tpl.dialogueConfig) {
      const targetProject: MultiProjectId =
        tpl.category === 'Dunia Naya' ? 'naya' : 'srt';
      setStudioTab(targetProject);
      const narrator = tpl.dialogueConfig.speakers.find(
        (s) => s.role === 'narrator'
      );
      const narratorVal: MultiNarratorKey =
        narrator?.voiceProfileId === 'zephyr_ringan'
          ? 'zephyr_ringan'
          : narrator?.baseVoiceOverride === 'Charon'
            ? 'hangat_rendah'
            : 'sedang_tenang';
      const formattedLines = tpl.dialogueConfig.lines.map((l, idx) => ({
        id: `tpl_${idx}`,
        speakerId: l.speakerId,
        text: l.text,
      }));
      const formatted = formatDialogueToScript(
        tpl.dialogueConfig.speakers,
        formattedLines
      );
      if (targetProject === 'naya') {
        setNayaTitle(tpl.title);
        setNayaNarrator(narratorVal);
        setNayaScript(formatted);
        setNayaAiCast(null);
      } else {
        setSrtTitle(tpl.title);
        setSrtNarrator(narratorVal);
        setSrtScript(formatted);
        setSrtAiCast(null);
      }
      setShowParsedLines(false);
    }
    setActiveView('studio');
  };

  const handleResetScript = () => {
    setErrorMsg(null);
    if (studioTab === 'single') {
      setSingleTitle('Cerita Baru');
      setSingleText('');
      setStyleDirection(selectedProfile.defaultStyle);
    } else if (studioTab === 'naya') {
      setNayaTitle('Episode Dunia Naya Baru');
      setNayaScript('');
      setNayaAiCast(null);
      setShowParsedLines(false);
    } else {
      setSrtTitle('Episode SRT Kacaurus Baru');
      setSrtScript('');
      setSrtAiCast(null);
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

    if (isSingle) {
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
          title: singleTitle.trim() || fallbackTitle,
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

    // Multi-Karakter (isolated Studio 1: Dunia Naya | Studio 2: SRT Kacaurus 130)
    const trimmedScript = currentScript.trim();
    if (!trimmedScript) {
      setErrorMsg('Tempelkan naskah cerita terlebih dahulu.');
      return;
    }

    const projectLabel =
      activeProject === 'srt' ? 'SRT Kacaurus' : 'Dunia Naya';

    setIsGenerating(true);
    setGenerationLabel(
      isLabeled
        ? 'Membuat suara...'
        : activeProject === 'srt'
          ? 'Mengenali 130 karakter SRT...'
          : 'Mengenali 47 karakter...'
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
      let resolvedTitle = currentTitle.trim();

      if (isLabeled) {
        const parsed = parseScreenplayText(
          trimmedScript,
          currentNarrator,
          activeProject
        );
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
            narratorVoice: currentNarrator,
            project: activeProject,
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
            ? currentNarrator === 'zephyr_ringan'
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

        setCurrentAiCast({
          scriptSnapshot: trimmedScript,
          narratorSnapshot: currentNarrator,
          speakers: mappedSpeakers,
          lines: mappedLines,
        });

        if (autoData.title) {
          resolvedTitle = autoData.title;
          setCurrentTitle(autoData.title);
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
        title: resolvedTitle || `${projectLabel} ${voiceSummary}`,
        mode: speakerPayloads.length === 1 ? 'single' : 'dialogue',
        textPreview,
        voiceSummary,
        styleSummary: `${mappedSpeakers.length} suara · ${projectLabel}`,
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

  const openCastDirectory = (proj?: MultiProjectId) => {
    if (proj) setCastInitialProject(proj);
    else if (studioTab === 'naya') setCastInitialProject('naya');
    else setCastInitialProject('srt');
    setActiveView('cast');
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
                { id: 'cast', label: 'Karakter' },
                { id: 'history', label: 'Riwayat' },
                { id: 'guide', label: 'Panduan' },
              ] as const
            ).map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'cast') {
                      openCastDirectory();
                      return;
                    }
                    setActiveView(item.id);
                  }}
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
                  {studioTab === 'srt'
                    ? 'Studio 2: SRT Kacaurus (130 Karakter)'
                    : studioTab === 'naya'
                      ? 'Studio 1: Cerita Dunia Naya'
                      : 'Pencerita Tunggal'}
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  {studioTab === 'srt' ? (
                    <>
                      Checkpoint 7.3 Kacaurus V8.0 (30 inti + 100 NPC + 1 Narator) — terpisah dari Dunia Naya, tanda{' '}
                      <code className="font-mono text-[#2563EB]">nama / ID :</code> tidak ikut dibaca.
                    </>
                  ) : studioTab === 'naya' ? (
                    <>
                      Khusus 47 karakter 3D Dunia Naya + 1 Narator (48 suara) — terpisah dari Studio 2 SRT, tanda{' '}
                      <code className="font-mono text-[#2563EB]">nama :</code> tidak ikut dibaca.
                    </>
                  ) : (
                    'Pilih satu suara pencerita seperti Arga, Sari, atau Nadia (Perempuan Ringan 5 SD).'
                  )}
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Pilih studio"
                className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start shrink-0 overflow-x-auto max-w-full"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={studioTab === 'srt'}
                  onClick={() => {
                    setStudioTab('srt');
                    setShowParsedLines(false);
                    setErrorMsg(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    studioTab === 'srt'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Studio 2: SRT 130
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={studioTab === 'naya'}
                  onClick={() => {
                    setStudioTab('naya');
                    setShowParsedLines(false);
                    setErrorMsg(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    studioTab === 'naya'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Studio 1: Dunia Naya
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={studioTab === 'single'}
                  onClick={() => {
                    setStudioTab('single');
                    setErrorMsg(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    studioTab === 'single'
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
                      {studioTab === 'srt'
                        ? 'Judul Episode SRT Kacaurus'
                        : studioTab === 'naya'
                          ? 'Judul Episode Dunia Naya'
                          : 'Judul Cerita'}
                    </label>
                    <input
                      id="script-title"
                      type="text"
                      value={currentTitle}
                      onChange={(e) => setCurrentTitle(e.target.value)}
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
                        if (e.target.value === '__srt_core_30__') {
                          setErrorMsg(null);
                          setStudioTab('srt');
                          setSrtTitle('Uji 30 Karakter Inti SRT + Narator');
                          setSrtScript(buildSrtCore30Script());
                          setSrtAiCast(null);
                          setShowParsedLines(false);
                          return;
                        }
                        if (e.target.value === '__all_48__') {
                          setErrorMsg(null);
                          setStudioTab('naya');
                          setNayaTitle('Uji Lengkap 47 Karakter + Narator (Dunia Naya)');
                          setNayaScript(buildFull48CastScript());
                          setNayaAiCast(null);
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
                      {studioTab === 'srt' && (
                        <option value="__srt_core_30__">
                          Semua 30 Karakter Inti SRT + Narator
                        </option>
                      )}
                      {studioTab === 'naya' && (
                        <option value="__all_48__">
                          Semua 47 Karakter + Narator (48 Suara)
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

                {!isSingle ? (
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
                          value={currentNarrator}
                          onChange={(e) =>
                            setCurrentNarrator(e.target.value as MultiNarratorKey)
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
                      <label htmlFor="multi-script-input" className="sr-only">
                        Tempel naskah cerita
                      </label>
                      <textarea
                        id="multi-script-input"
                        rows={13}
                        maxLength={8000}
                        value={currentScript}
                        onChange={(e) => setCurrentScript(e.target.value)}
                        placeholder={
                          studioTab === 'srt'
                            ? `Tempel naskah SRT Kacaurus di sini, contoh:\n\nnarator : Pagi itu di panggung utama, tim inti SRT bersiap.\nhoodie-merah : Tenang, kita cek satu per satu!\npak-arman : Rangka tenda sudah aman.\nnpc-01 : Permisi, meja registrasi di sebelah mana ya?`
                            : `Tempel naskah Dunia Naya di sini, contoh:\n\nnarator : Pagi itu di halaman sekolah, Naya berlari menghampiri Aurel.\nnaya : Aurel! Tunggu dulu, kok penghapusku ada dua di tas?\naurel : Coba kita urutkan pelan-pelan ya, Nay.\nraka : Santai aja, aku bantu cari!`
                        }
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
                    {studioTab === 'srt' ? (
                      <>
                        Mendukung nama &amp; ID (<code>hoodie-merah :</code>, <code>npc-01 :</code>, <code>srt-wedding-049 :</code>) dan cerita polos.
                      </>
                    ) : studioTab === 'naya' ? (
                      <>
                        Mendukung format <strong>nama :</strong> (47 karakter + Narator, termasuk Season 2) maupun cerita polos.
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

                {!isSingle ? (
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
                            : currentScript.trim()
                              ? activeProject === 'srt'
                                ? 'Akan dikenali otomatis dari 130 karakter SRT saat klik Buat Suara'
                                : 'Akan dikenali otomatis dari 47 karakter Dunia Naya saat klik Buat Suara'
                              : 'Tempel naskah untuk langsung melihat siapa saja yang berbicara'}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => openCastDirectory(activeProject)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
                      >
                        <span>
                          {activeProject === 'srt' ? '130 SRT' : '47 Dunia Naya'}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    {activeCastPreview ? (
                      <>
                        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden max-h-[380px] overflow-y-auto">
                          {activeCastPreview.speakers.map((sp) => {
                            const srtProfile =
                              sp.role === 'narrator' || activeProject !== 'srt'
                                ? null
                                : findSrtCharacter(sp.name);
                            const nayaProfile =
                              sp.role === 'narrator' || activeProject !== 'naya'
                                ? null
                                : findDuniaNayaCharacter(sp.name);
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
                                    {srtProfile && (
                                      <code className="ml-1.5 text-[10px] font-mono font-semibold text-[#1D4ED8] bg-[#2563EB]/10 px-1 py-0.5 rounded">
                                        {srtProfile.assetId}
                                      </code>
                                    )}
                                    {nayaProfile?.season === 2 && (
                                      <span className="ml-1.5 text-[10px] font-semibold text-amber-800 bg-amber-100 px-1 py-0.5 rounded">
                                        S2
                                      </span>
                                    )}
                                    {nayaProfile && (
                                      <span className="ml-1.5 font-normal text-[#2563EB]">
                                        · #{nayaProfile.no}
                                      </span>
                                    )}
                                    {sp.role === 'narrator' && (
                                      <span className="ml-1.5 font-normal text-slate-500">
                                        ·{' '}
                                        {currentNarrator === 'zephyr_ringan'
                                          ? 'Nadia 5 SD'
                                          : currentNarrator === 'hangat_rendah'
                                            ? 'Hangat · Rendah'
                                            : 'Tenang · Sedang'}
                                      </span>
                                    )}
                                  </div>
                                  {srtProfile && (
                                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                      {srtProfile.role} · {srtProfile.age} · {srtProfile.traits}
                                    </div>
                                  )}
                                  {nayaProfile && (
                                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                      {nayaProfile.voiceCharacteristics}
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
                        {activeProject === 'srt' ? (
                          <>
                            Tip: gunakan ID aset seperti{' '}
                            <code className="font-mono text-slate-700">hoodie-merah :</code>,{' '}
                            <code className="font-mono text-slate-700">pak-arman :</code>, atau{' '}
                            <code className="font-mono text-slate-700">npc-01 :</code> agar profil SRT langsung terdeteksi.
                          </>
                        ) : (
                          <>
                            Tip: gunakan format{' '}
                            <code className="font-mono text-slate-700">naya :</code>,{' '}
                            <code className="font-mono text-slate-700">aurel :</code>,{' '}
                            <code className="font-mono text-slate-700">raka :</code>, atau{' '}
                            <code className="font-mono text-slate-700">bu ratih :</code> agar profil Dunia Naya langsung tampil.
                          </>
                        )}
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
            initialProject={castInitialProject}
            onLoadFullCast={(scriptText, title, proj) => {
              setErrorMsg(null);
              setStudioTab(proj);
              if (proj === 'srt') {
                setSrtTitle(title);
                setSrtScript(scriptText);
                setSrtAiCast(null);
              } else {
                setNayaTitle(title);
                setNayaScript(scriptText);
                setNayaAiCast(null);
              }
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
            onOpenCastDirectory={(proj) => openCastDirectory(proj)}
          />
        )}
      </main>
    </div>
  );
}
