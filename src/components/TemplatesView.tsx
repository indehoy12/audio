import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { SCRIPT_TEMPLATES, VOICE_PROFILES } from '../data/presets';
import { ScriptTemplate, StorytellerVoiceKey, StudioMode } from '../types/audio';

interface TemplatesViewProps {
  onApplyTemplate: (template: ScriptTemplate) => void;
}

export const TemplatesView: React.FC<TemplatesViewProps> = ({ onApplyTemplate }) => {
  const [filter, setFilter] = useState<'all' | StudioMode>('all');

  const items = SCRIPT_TEMPLATES.filter((tpl) =>
    filter === 'all' ? true : tpl.mode === filter
  );

  const getVoiceName = (id?: StorytellerVoiceKey) => {
    return VOICE_PROFILES.find((v) => v.id === id)?.name ?? 'Arga (Puck Santai)';
  };

  return (
    <div className="max-w-[1160px] mx-auto px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Templat Naskah Cerita Siap Pakai
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Pilih contoh skrip cerita di bawah untuk menguji suara pencerita pria seperti Arga maupun perempuan untuk kisah anak 5 SD.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'single', label: 'Pencerita Tunggal' },
              { id: 'dialogue', label: 'Cerita Multi-Karakter' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {items.map((tpl) => {
          const previewText =
            tpl.mode === 'single'
              ? tpl.singleConfig?.text
              : tpl.dialogueConfig?.lines
                  .map((l) => {
                    const sp = tpl.dialogueConfig?.speakers.find((s) => s.id === l.speakerId);
                    return `${sp?.name ?? 'Pencerita'}: ${l.text}`;
                  })
                  .join(' ');
          const castSpeakers = tpl.dialogueConfig?.speakers ?? [];

          return (
            <article
              key={tpl.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="text-xs text-slate-500 mb-1.5">
                  <span>{tpl.category}</span>
                  <span aria-hidden="true"> · </span>
                  <span>
                    {tpl.mode === 'dialogue'
                      ? `${castSpeakers.length} Karakter`
                      : 'Pencerita Tunggal'}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span>
                    {tpl.mode === 'single'
                      ? getVoiceName(tpl.singleConfig?.voiceProfileId)
                      : castSpeakers.length > 2
                        ? castSpeakers.map((s) => s.name).join(', ')
                        : castSpeakers
                            .map((s) => getVoiceName(s.voiceProfileId))
                            .join(' & ')}
                  </span>
                </div>

                <h2 className="text-base font-semibold text-slate-900">
                  {tpl.title}
                </h2>

                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {tpl.description}
                </p>

                <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200/80 rounded-lg p-3 mt-3 line-clamp-3 leading-relaxed">
                  {previewText}
                </p>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onApplyTemplate(tpl)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                >
                  <span>Gunakan di Studio</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
