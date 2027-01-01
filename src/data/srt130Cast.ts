import rawSrtData from './srt130Data.json';
import { StorytellerVoiceKey, VoiceGender, VoiceId } from '../types/audio';

export type SrtCastGroup =
  | 'narrator'
  | 'core'
  | 'wedding_guest'
  | 'festival'
  | 'committee'
  | 'vendor'
  | 'student'
  | 'sports'
  | 'gamer'
  | 'citizen'
  | 'wedding'
  | 'event'
  | 'youth'
  | 'senior'
  | 'profession';

export interface SrtCharacterProfile {
  no: number; // 0 for Narator, 1..130 for SRT Kacaurus V8.0 cast
  name: string;
  assetId: string;
  aliases: string[];
  age: string;
  role: string;
  group: SrtCastGroup;
  groupLabel: string;
  traits: string;
  movement: string;
  note?: string;
  gender: VoiceGender;
  baseVoice: VoiceId;
  mappedProfileId: StorytellerVoiceKey;
  useBaseOverride: boolean;
  voiceCharacteristics: string;
  stylePrompt: string;
  sampleLine: string;
}

export const SRT_CHECKPOINT_NOTES: string[] = [
  'Si Hoodie Merah: usia belum ditetapkan; usulan usia vokal 25 tahun (belum disetujui).',
  'Beny: usia asli 25 tahun, peran Ayah pengantin. Usulan penyesuaian usia 55 tahun bila berperan sebagai ayah Arif/Aisyah.',
  'Zain: usia asli 7 tahun, peran Remaja. Usulan peran Anak tamu tanpa mengubah usia.',
  'Maya (siswa, 13 th) dan Bu Maya (manajer, 41 th) serta Rina (dokter, 39 th) dan Bu Rina (admin, 33 th) adalah profil terpisah.',
  'Sifat sebagian NPC berulang sesuai katalog asli Checkpoint 7.3 (Kacaurus V8.0).',
];

export const SRT_130_CAST: SrtCharacterProfile[] =
  rawSrtData as SrtCharacterProfile[];

const SRT_LOOKUP = new Map<string, SrtCharacterProfile>();
for (const profile of SRT_130_CAST) {
  SRT_LOOKUP.set(profile.name.toLowerCase(), profile);
  SRT_LOOKUP.set(profile.assetId.toLowerCase(), profile);
  for (const alias of profile.aliases) {
    SRT_LOOKUP.set(alias.toLowerCase(), profile);
  }
}

export function findSrtCharacter(
  rawName: string
): SrtCharacterProfile | undefined {
  const cleaned = rawName.replace(/\s+/g, ' ').trim().toLowerCase();
  if (!cleaned) return undefined;
  return SRT_LOOKUP.get(cleaned);
}

/**
 * Generates a script containing Narator + all 30 core SRT Kacaurus V8.0 characters (31 voices).
 */
export function buildSrtCore30Script(): string {
  return SRT_130_CAST.filter((ch) => ch.no === 0 || ch.group === 'core')
    .map((ch) => {
      const tag = ch.no === 0 ? 'narator' : ch.assetId;
      return `${tag} : ${ch.sampleLine}`;
    })
    .join('\n');
}
