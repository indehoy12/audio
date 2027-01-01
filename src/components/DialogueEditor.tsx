import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { VOCAL_CUES, VOICE_PROFILES } from '../data/presets';
import {
  DialogueLine,
  DialogueSpeaker,
  StorytellerVoiceKey,
  VoiceId,
} from '../types/audio';
import {
  CHARACTER_ACTING_PRESETS,
  formatDialogueToScript,
} from '../utils/scriptParser';

export const RAW_PROSE_EXAMPLE = `narator : Pagi itu angin bertiup pelan di tepi pantai. Sagara dan Arunika duduk menatap ombak yang tenang.
sagara : Ka, menurutmu kapal kayu itu mau berlayar ke mana ya?
arunika : Kayaknya menuju pulau seberang deh, soalnya layar putihnya sudah dikembangkan penuh.
narator : Mereka berdua tersenyum sambil terus memandangi garis cakrawala yang mulai berubah jingga.`;

interface DialogueEditorProps {
  rawScriptText: string;
  onChangeRawScriptText: (val: string) => void;
  autoNarratorVoice: 'puck_jenaka' | 'zephyr_ringan';
  onChangeAutoNarratorVoice: (val: 'puck_jenaka' | 'zephyr_ringan') => void;
  editorMode: 'auto' | 'manual';
  onChangeEditorMode: (mode: 'auto' | 'manual') => void;
  speakers: DialogueSpeaker[];
  lines: DialogueLine[];
  lastAutoSummary: string | null;
  onChangeSpeakers: (speakers: DialogueSpeaker[]) => void;
  onChangeLines: (lines: DialogueLine[]) => void;
  onOpenCastDirectory?: () => void;
}

const MAX_SPEAKERS = 6;
const MIN_SPEAKERS = 2;

const EXTRA_BASE_VOICES: Array<{
  value: `override:${VoiceId}`;
  label: string;
  baseVoice: VoiceId;
  gender: 'male' | 'female';
  fallbackProfile: StorytellerVoiceKey;
}> = [
  {
    value: 'override:Charon',
    label: 'Karakter Bapak / Tetua (Charon)',
    baseVoice: 'Charon',
    gender: 'male',
    fallbackProfile: 'puck_hangat_ringan',
  },
  {
    value: 'override:Fenrir',
    label: 'Karakter Pak RT / Tegas (Fenrir)',
    baseVoice: 'Fenrir',
    gender: 'male',
    fallbackProfile: 'puck_dramatis_ringan',
  },
];

export const DialogueEditor: React.FC<DialogueEditorProps> = ({
  rawScriptText,
  onChangeRawScriptText,
  autoNarratorVoice,
  onChangeAutoNarratorVoice,
  editorMode,
  onChangeEditorMode,
  speakers,
  lines,
  lastAutoSummary,
  onChangeSpeakers,
  onChangeLines,
  onOpenCastDirectory,
}) => {
  const [showCastResult, setShowCastResult] = useState<boolean>(false);

  const activeLineRef = useRef<{ id: string; el: HTMLTextAreaElement | null }>({
    id: lines[0]?.id ?? '',
    el: null,
  });

  const handleUpdateSpeaker = (speakerId: string, patch: Partial<DialogueSpeaker>) => {
    onChangeSpeakers(
      speakers.map((sp) => (sp.id === speakerId ? { ...sp, ...patch } : sp))
    );
  };

  const handleAddSpeaker = () => {
    if (speakers.length >= MAX_SPEAKERS) return;
    const nextIdx = speakers.length + 1;
    const presetPool = [
      'char_heboh',
      'char_tenang',
      'char_bapak',
      'char_rt',
      'char_perempuan_ceria',
      'char_ibu',
    ];
    const preset =
      CHARACTER_ACTING_PRESETS.find(
        (p) => p.id === presetPool[(nextIdx - 1) % presetPool.length]
      ) ?? CHARACTER_ACTING_PRESETS[2];

    const newSpeaker: DialogueSpeaker = {
      id: `speaker_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      name: `Karakter ${nextIdx}`,
      voiceProfileId: preset.voiceProfileId,
      baseVoiceOverride: preset.baseVoiceOverride,
      genderOverride: preset.genderOverride,
      role: 'character',
      style: preset.style,
    };
    onChangeSpeakers([...speakers, newSpeaker]);
  };

  const handleDeleteSpeaker = (speakerId: string) => {
    if (speakers.length <= MIN_SPEAKERS) return;
    const remaining = speakers.filter((s) => s.id !== speakerId);
    const fallbackId = remaining[0].id;
    onChangeSpeakers(remaining);
    onChangeLines(
      lines.map((l) => (l.speakerId === speakerId ? { ...l, speakerId: fallbackId } : l))
    );
  };

  const handleUpdateLine = (id: string, patch: Partial<DialogueLine>) => {
    onChangeLines(lines.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const handleAddLine = () => {
    const lastIdx = speakers.findIndex(
      (s) => s.id === lines[lines.length - 1]?.speakerId
    );
    const nextSpeaker = speakers[(lastIdx + 1) % speakers.length] ?? speakers[0];
    const newLine: DialogueLine = {
      id: `line_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      speakerId: nextSpeaker.id,
      text: '',
    };
    onChangeLines([...lines, newLine]);
  };

  const handleDeleteLine = (id: string) => {
    if (lines.length <= 1) return;
    onChangeLines(lines.filter((l) => l.id !== id));
  };

  const handleMoveLine = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= lines.length) return;
    const copy = [...lines];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChangeLines(copy);
  };

  const handleInsertCue = (token: string) => {
    const targetId = activeLineRef.current.id || lines[0]?.id;
    const targetLine = lines.find((l) => l.id === targetId);
    if (!targetLine) return;

    const textarea = activeLineRef.current.el;
    if (textarea && document.activeElement === textarea) {
      const start = textarea.selectionStart ?? targetLine.text.length;
      const end = textarea.selectionEnd ?? targetLine.text.length;
      const prefix = targetLine.text.slice(0, start);
      const suffix = targetLine.text.slice(end);
      const spacerBefore = prefix && !prefix.endsWith(' ') ? ' ' : '';
      const spacerAfter = suffix && !suffix.startsWith(' ') ? ' ' : '';
      const updatedText = `${prefix}${spacerBefore}${token}${spacerAfter}${suffix}`;
      handleUpdateLine(targetLine.id, { text: updatedText });
    } else {
      const spacer = targetLine.text && !targetLine.text.endsWith(' ') ? ' ' : '';
      handleUpdateLine(targetLine.id, { text: `${targetLine.text}${spacer}${token} ` });
    }
  };

  const getVoiceSelectValue = (sp: DialogueSpeaker): string => {
    if (sp.baseVoiceOverride) {
      return `override:${sp.baseVoiceOverride}`;
    }
    return sp.voiceProfileId;
  };

  const getVoiceLabel = (sp: DialogueSpeaker) => {
    if (sp.baseVoiceOverride === 'Charon') return 'Karakter Bapak (Charon)';
    if (sp.baseVoiceOverride === 'Fenrir') return 'Karakter Tegas (Fenrir)';
    return (
      VOICE_PROFILES.find((v) => v.id === sp.voiceProfileId)?.name ??
      'Arga (Puck Santai)'
    );
  };

  return (
    <div className="space-y-4">
      {/* Simple Mode Switcher: Auto (Default) vs Manual */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Cara membuat suara multi-karakter"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
        >
          <button
            type="button"
            role="tab"
            aria-selected={editorMode === 'auto'}
            onClick={() => onChangeEditorMode('auto')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              editorMode === 'auto'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
            <span>Tempel Langsung Jadi</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={editorMode === 'manual'}
            onClick={() => onChangeEditorMode('manual')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              editorMode === 'manual'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Edit Manual ({lines.length})</span>
          </button>
        </div>

        {editorMode === 'auto' && (
          <div className="flex items-center gap-1.5 shrink-0">
            <label htmlFor="auto-narrator-select" className="text-xs text-slate-600">
              Suara Narator:
            </label>
            <select
              id="auto-narrator-select"
              value={autoNarratorVoice}
              onChange={(e) =>
                onChangeAutoNarratorVoice(
                  e.target.value as 'puck_jenaka' | 'zephyr_ringan'
                )
              }
              className="text-xs font-semibold text-slate-900 bg-white border border-slate-200 rounded-md px-2.5 py-1.5 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
            >
              <option value="puck_jenaka">Arga (Pria Santai)</option>
              <option value="zephyr_ringan">Nadia (Perempuan Ringan 5 SD)</option>
            </select>
          </div>
        )}
      </div>

      {editorMode === 'auto' ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="raw-auto-script"
              className="text-xs font-semibold text-slate-700"
            >
              Tempel Naskah Cerita (Tanda <code className="font-mono text-[#2563EB]">nama :</code> Tidak Dibaca)
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onChangeRawScriptText(RAW_PROSE_EXAMPLE)}
                className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] transition-colors"
              >
                Isi Contoh Cerita
              </button>
              {lines.length > 0 && rawScriptText.trim().length === 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onChangeRawScriptText(formatDialogueToScript(speakers, lines))
                  }
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
                >
                  Muat Templat Aktif
                </button>
              )}
            </div>
          </div>

          <textarea
            id="raw-auto-script"
            rows={12}
            maxLength={8000}
            value={rawScriptText}
            onChange={(e) => onChangeRawScriptText(e.target.value)}
            placeholder={`Contoh:\nnarator : Pagi itu angin bertiup pelan di tepi pantai.\nsagara : Ka, menurutmu kapal itu mau berlayar ke mana?\narunika : Kayaknya menuju pulau seberang deh!`}
            className="w-full px-3.5 py-3 text-[15px] leading-relaxed text-slate-900 bg-slate-50/70 border border-slate-200 rounded-lg resize-y focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
          />

          <p className="text-xs text-slate-500 leading-relaxed">
            Cukup beri tanda <strong>nama :</strong> di awal kalimat (contoh: <code>narator :</code>, <code>sagara :</code>, <code>arunika :</code>). Tanda nama <strong>tidak ikut dibaca</strong>—hanya dipakai agar suara tiap tokoh otomatis berbeda dan prosesnya jauh lebih cepat.
            {onOpenCastDirectory && (
              <>
                {' '}
                <button
                  type="button"
                  onClick={onOpenCastDirectory}
                  className="font-semibold text-[#2563EB] hover:text-[#1D4ED8] underline underline-offset-2"
                >
                  Lihat daftar 50 karakter Sagara
                </button>
              </>
            )}
          </p>

          {lastAutoSummary && (
            <div className="p-3 bg-[#2563EB]/5 border border-[#2563EB]/20 rounded-lg space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#1D4ED8]">
                  {lastAutoSummary}
                </span>
                <button
                  type="button"
                  onClick={() => setShowCastResult((v) => !v)}
                  className="text-xs font-medium text-slate-700 hover:text-slate-900 underline underline-offset-2"
                >
                  {showCastResult ? 'Sembunyikan Pembagian' : 'Lihat Siapa Bicara Apa'}
                </button>
              </div>

              {showCastResult && (
                <div className="pt-2 border-t border-[#2563EB]/15 space-y-1.5 max-h-56 overflow-y-auto">
                  {lines.map((line, i) => {
                    const sp =
                      speakers.find((s) => s.id === line.speakerId) ?? speakers[0];
                    return (
                      <div key={line.id} className="text-xs text-slate-700 leading-snug">
                        <span className="font-mono-tabular text-slate-400 mr-1.5">
                          {i + 1}.
                        </span>
                        <span className="font-semibold text-slate-900">
                          {sp?.name || 'Narator'}:
                        </span>{' '}
                        <span>{line.text}</span>
                      </div>
                    );
                  })}
                  <div className="pt-1.5">
                    <button
                      type="button"
                      onClick={() => onChangeEditorMode('manual')}
                      className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]"
                    >
                      Ubah suara atau perbaiki baris secara manual →
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Manual Cast Configuration */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-800">
                Daftar Narator & Karakter ({speakers.length}/{MAX_SPEAKERS})
              </h3>
              {speakers.length < MAX_SPEAKERS && (
                <button
                  type="button"
                  onClick={handleAddSpeaker}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#1D4ED8] bg-[#2563EB]/10 hover:bg-[#2563EB]/15 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Tambah Karakter</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {speakers.map((speaker, idx) => (
                <div
                  key={speaker.id}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                      {speaker.role === 'narrator' ? 'Narator' : `Karakter ${idx + 1}`}
                    </span>

                    <div className="flex items-center gap-1 shrink-0">
                      <select
                        aria-label={`Preset akting untuk ${speaker.name}`}
                        value=""
                        onChange={(e) => {
                          const preset = CHARACTER_ACTING_PRESETS.find(
                            (p) => p.id === e.target.value
                          );
                          if (!preset) return;
                          handleUpdateSpeaker(speaker.id, {
                            voiceProfileId: preset.voiceProfileId,
                            baseVoiceOverride: preset.baseVoiceOverride,
                            genderOverride: preset.genderOverride,
                            role: preset.role,
                            style: preset.style,
                          });
                        }}
                        className="text-[11px] font-medium text-slate-600 bg-white border border-slate-200 rounded px-1.5 py-0.5 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                      >
                        <option value="" disabled>
                          Preset Gaya...
                        </option>
                        {CHARACTER_ACTING_PRESETS.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.label}
                          </option>
                        ))}
                      </select>

                      {speakers.length > MIN_SPEAKERS && (
                        <button
                          type="button"
                          onClick={() => handleDeleteSpeaker(speaker.id)}
                          aria-label={`Hapus ${speaker.name}`}
                          className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      aria-label="Nama karakter"
                      type="text"
                      value={speaker.name}
                      maxLength={32}
                      onChange={(e) =>
                        handleUpdateSpeaker(speaker.id, { name: e.target.value })
                      }
                      placeholder="Nama (mis. Narator, Dimas)"
                      className="w-full px-2.5 py-1.5 text-xs font-semibold text-slate-900 bg-white border border-slate-200 rounded-md focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                    />

                    <select
                      aria-label={`Suara untuk ${speaker.name}`}
                      value={getVoiceSelectValue(speaker)}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val.startsWith('override:')) {
                          const found = EXTRA_BASE_VOICES.find((v) => v.value === val);
                          if (found) {
                            handleUpdateSpeaker(speaker.id, {
                              voiceProfileId: found.fallbackProfile,
                              baseVoiceOverride: found.baseVoice,
                              genderOverride: found.gender,
                            });
                          }
                          return;
                        }
                        const newProfileId = val as StorytellerVoiceKey;
                        const profile = VOICE_PROFILES.find((v) => v.id === newProfileId);
                        handleUpdateSpeaker(speaker.id, {
                          voiceProfileId: newProfileId,
                          baseVoiceOverride: undefined,
                          genderOverride: undefined,
                          style: profile?.defaultStyle ?? speaker.style,
                        });
                      }}
                      className="w-full text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-md px-2 py-1.5 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                    >
                      <optgroup label="Suara Pencerita Utama">
                        {VOICE_PROFILES.map((vp) => (
                          <option key={vp.id} value={vp.id}>
                            {vp.name}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Tambahan Karakter Drama">
                        {EXTRA_BASE_VOICES.map((ev) => (
                          <option key={ev.value} value={ev.value}>
                            {ev.label}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>

                  <input
                    aria-label={`Gaya suara ${speaker.name}`}
                    type="text"
                    value={speaker.style}
                    maxLength={220}
                    onChange={(e) =>
                      handleUpdateSpeaker(speaker.id, { style: e.target.value })
                    }
                    placeholder="Arahan akting / nuansa suara..."
                    className="w-full px-2.5 py-1 text-[11px] text-slate-700 bg-white border border-slate-200 rounded-md focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Expressive Vocal Cue Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 py-2 border-y border-slate-200">
            <span className="text-xs font-medium text-slate-600">
              Sisipkan ekspresi ke baris aktif:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {VOCAL_CUES.map((cue) => (
                <button
                  key={cue.token}
                  type="button"
                  title={cue.description}
                  onClick={() => handleInsertCue(cue.token)}
                  className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                >
                  {cue.label}{' '}
                  <span className="font-mono text-[11px] text-slate-500">
                    {cue.token}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Screenplay Lines */}
          <div className="space-y-3">
            {lines.map((line, index) => {
              const activeSpeaker =
                speakers.find((s) => s.id === line.speakerId) ?? speakers[0];
              return (
                <div
                  key={line.id}
                  className="p-3 bg-white border border-slate-200 rounded-lg space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono-tabular text-xs text-slate-400 w-5 shrink-0">
                        {String(index + 1).padStart(2, '0')}
                      </span>

                      {speakers.length <= 3 ? (
                        <div className="inline-flex flex-wrap p-0.5 bg-slate-100 rounded-md">
                          {speakers.map((sp) => {
                            const active = line.speakerId === sp.id;
                            return (
                              <button
                                key={sp.id}
                                type="button"
                                onClick={() =>
                                  handleUpdateLine(line.id, { speakerId: sp.id })
                                }
                                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                                  active
                                    ? 'bg-white text-slate-900 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                {sp.name || 'Karakter'}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <select
                          aria-label={`Pembicara baris ${index + 1}`}
                          value={activeSpeaker.id}
                          onChange={(e) =>
                            handleUpdateLine(line.id, { speakerId: e.target.value })
                          }
                          className="text-xs font-semibold text-slate-900 bg-slate-100 border border-slate-200 rounded-md px-2.5 py-1 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                        >
                          {speakers.map((sp) => (
                            <option key={sp.id} value={sp.id}>
                              {sp.name || 'Karakter'}
                              {sp.role === 'narrator' ? ' (Narator)' : ''}
                            </option>
                          ))}
                        </select>
                      )}

                      <span className="text-[11px] text-slate-400 hidden sm:inline truncate">
                        · {getVoiceLabel(activeSpeaker)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => handleMoveLine(index, -1)}
                        aria-label="Naikkan baris"
                        className="p-1.5 text-slate-500 hover:text-slate-800 disabled:opacity-30 rounded focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                      >
                        <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={index === lines.length - 1}
                        onClick={() => handleMoveLine(index, 1)}
                        aria-label="Turunkan baris"
                        className="p-1.5 text-slate-500 hover:text-slate-800 disabled:opacity-30 rounded focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                      >
                        <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={lines.length <= 1}
                        onClick={() => handleDeleteLine(line.id)}
                        aria-label="Hapus baris dialog"
                        className="p-1.5 text-slate-500 hover:text-red-600 disabled:opacity-30 rounded focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    value={line.text}
                    onFocus={(e) => {
                      activeLineRef.current = { id: line.id, el: e.currentTarget };
                    }}
                    onChange={(e) =>
                      handleUpdateLine(line.id, { text: e.target.value })
                    }
                    placeholder={`Tulis ${
                      activeSpeaker.role === 'narrator' ? 'narasi' : 'dialog'
                    } untuk ${activeSpeaker.name || 'Karakter'}...`}
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-slate-50/70 border border-slate-200 rounded-md resize-y focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                  />
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleAddLine}
            className="w-full py-2.5 px-4 border border-dashed border-slate-300 hover:border-slate-400 hover:bg-slate-50 text-xs font-semibold text-slate-700 rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-[#2563EB]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Tambah Baris Cerita</span>
          </button>
        </div>
      )}
    </div>
  );
};
