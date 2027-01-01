export type VoiceId = 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';

export type VoiceGender = 'male' | 'female';

export type StorytellerVoiceKey =
  | 'puck_jenaka'
  | 'zephyr_lembut'
  | 'zephyr_ringan'
  | 'kore_ringan'
  | 'puck_hangat_ringan'
  | 'puck_tenang'
  | 'puck_dramatis_ringan'
  | 'puck_senja';

export type StudioMode = 'single' | 'dialogue';

export type AppView = 'studio' | 'cast' | 'history' | 'templates' | 'guide';

export interface VoiceProfile {
  id: StorytellerVoiceKey;
  baseVoice: VoiceId;
  gender: VoiceGender;
  name: string;
  character: string;
  description: string;
  bestFor: string;
  defaultStyle: string;
  sampleText: string;
}

export interface StylePreset {
  id: string;
  label: string;
  stylePrompt: string;
  voiceProfileId?: StorytellerVoiceKey;
  useFlagship?: boolean;
}

export interface VocalCue {
  token: string;
  label: string;
  description: string;
}

export type CharacterRole = 'narrator' | 'character';

export interface DialogueSpeaker {
  id: string;
  name: string;
  voiceProfileId: StorytellerVoiceKey;
  /** Optional base Gemini voice override for extra character contrast (e.g. elder/authority). */
  baseVoiceOverride?: VoiceId;
  genderOverride?: VoiceGender;
  role?: CharacterRole;
  style: string;
}

export interface DialogueLine {
  id: string;
  speakerId: string;
  text: string;
}

export interface ScriptTemplate {
  id: string;
  title: string;
  category: string;
  mode: StudioMode;
  description: string;
  singleConfig?: {
    voiceProfileId: StorytellerVoiceKey;
    style: string;
    text: string;
    customVoiceDesign?: boolean;
  };
  dialogueConfig?: {
    speakers: DialogueSpeaker[];
    lines: Omit<DialogueLine, 'id'>[];
  };
}

export interface AudioTake {
  id: string;
  title: string;
  mode: StudioMode;
  textPreview: string;
  voiceSummary: string;
  styleSummary: string;
  model: string;
  audioBase64: string;
  mimeType: string;
  durationSec: number;
  peaks: number[];
  createdAt: number;
}
