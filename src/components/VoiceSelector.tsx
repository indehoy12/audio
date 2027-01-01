import React, { useState } from 'react';
import { Check, Loader2, Volume2 } from 'lucide-react';
import { VOICE_PROFILES } from '../data/presets';
import { StorytellerVoiceKey, VoiceGender } from '../types/audio';

interface VoiceSelectorProps {
  selectedVoice: StorytellerVoiceKey;
  onSelectVoice: (voiceKey: StorytellerVoiceKey) => void;
  previewingVoice: StorytellerVoiceKey | null;
  onPreviewVoice: (voiceKey: StorytellerVoiceKey) => void;
}

export const VoiceSelector: React.FC<VoiceSelectorProps> = ({
  selectedVoice,
  onSelectVoice,
  previewingVoice,
  onPreviewVoice,
}) => {
  const [genderFilter, setGenderFilter] = useState<'all' | VoiceGender>('all');

  const filteredVoices = VOICE_PROFILES.filter((v) =>
    genderFilter === 'all' ? true : v.gender === genderFilter
  );

  return (
    <div className="space-y-3">
      <div
        role="group"
        aria-label="Filter suara pencerita"
        className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
      >
        {(
          [
            { id: 'all', label: 'Semua' },
            { id: 'male', label: 'Pria' },
            { id: 'female', label: 'Perempuan' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setGenderFilter(tab.id)}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
              genderFilter === tab.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {filteredVoices.map((voice) => {
          const isSelected = selectedVoice === voice.id;
          const isPreviewing = previewingVoice === voice.id;

          return (
            <div
              key={voice.id}
              className={`flex items-start justify-between gap-3 p-3 rounded-lg border transition-colors ${
                isSelected
                  ? 'border-[#2563EB] bg-[#2563EB]/[0.04]'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectVoice(voice.id)}
                className="flex-1 text-left min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] rounded"
              >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span
                    className={`inline-flex items-center justify-center w-4 h-4 rounded-full border shrink-0 ${
                      isSelected
                        ? 'border-[#2563EB] bg-[#2563EB] text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {isSelected && <Check className="w-2.5 h-2.5" aria-hidden="true" />}
                  </span>
                  <span className="text-sm font-semibold text-slate-900">
                    {voice.name}
                  </span>
                  <span className="text-xs text-slate-500">
                    · {voice.character}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 pl-6 leading-relaxed">
                  {voice.description}
                </p>
                <p className="text-xs text-slate-500 mt-1 pl-6">
                  Cocok untuk: {voice.bestFor}
                </p>
              </button>

              <button
                type="button"
                onClick={() => onPreviewVoice(voice.id)}
                disabled={previewingVoice !== null}
                aria-label={`Uji suara ${voice.name}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
              >
                {isPreviewing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2563EB]" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                )}
                <span>{isPreviewing ? 'Memuat' : 'Uji'}</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
