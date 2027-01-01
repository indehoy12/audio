import { findMysteryCharacter } from '../data/mysteryCast';
import {
  DialogueLine,
  DialogueSpeaker,
  StorytellerVoiceKey,
  VoiceGender,
  VoiceId,
} from '../types/audio';

export interface CharacterActingPreset {
  id: string;
  label: string;
  voiceProfileId: StorytellerVoiceKey;
  baseVoiceOverride?: VoiceId;
  genderOverride?: VoiceGender;
  role: 'narrator' | 'character';
  style: string;
}

export type MultiNarratorKey = 'sedang_tenang' | 'hangat_rendah' | 'zephyr_ringan';

export const CHARACTER_ACTING_PRESETS: CharacterActingPreset[] = [
  {
    id: 'narrator_sedang_tenang',
    label: 'Narator Pria Tenang & Mantap (Sedang)',
    voiceProfileId: 'puck_tenang',
    genderOverride: 'male',
    role: 'narrator',
    style:
      'Balanced medium-low Indonesian male storyteller with a calm, steady, warm natural voice for school mystery stories. More composed and grounded than a playful comedian, with smooth clear articulation and unhurried pacing. Never overly heavy, deep, booming, or gravelly.',
  },
  {
    id: 'narrator_hangat_rendah',
    label: 'Narator Pria Hangat & Agak Rendah (Charon)',
    voiceProfileId: 'puck_tenang',
    baseVoiceOverride: 'Charon',
    genderOverride: 'male',
    role: 'narrator',
    style:
      'Warm, natural, moderately low Indonesian male storyteller with smooth clear articulation and calm unhurried pacing. Easy to listen to for mystery stories, slightly deeper without being overly heavy, dark, or booming.',
  },
  {
    id: 'narrator_nadia',
    label: 'Narator Perempuan 5 SD (Nadia)',
    voiceProfileId: 'zephyr_ringan',
    role: 'narrator',
    style:
      'Light, airy, soft and pleasant Indonesian female storyteller voice. Relaxed, cheerful, and conversational with gentle playful timing and smooth unforced cadence, very easy on the ears for school stories. Never heavy, deep, or shrill.',
  },
  {
    id: 'char_heboh',
    label: 'Teman / Anak Heboh',
    voiceProfileId: 'puck_jenaka',
    role: 'character',
    style:
      'Energetic, curious, expressive young Indonesian male character reacting spontaneously with bright playful enthusiasm',
  },
  {
    id: 'char_tenang',
    label: 'Teman Tenang & Santai',
    voiceProfileId: 'puck_tenang',
    role: 'character',
    style:
      'Calm, relaxed, grounded young Indonesian male character speaking casually and honestly to a close friend',
  },
  {
    id: 'char_bapak',
    label: 'Orang Tua / Bapak Warga',
    voiceProfileId: 'puck_hangat_ringan',
    baseVoiceOverride: 'Charon',
    genderOverride: 'male',
    role: 'character',
    style:
      'Warm, weathered older Indonesian man speaking gently with neighborhood wisdom and mild concern',
  },
  {
    id: 'char_rt',
    label: 'Pak RT / Tokoh Formal',
    voiceProfileId: 'puck_dramatis_ringan',
    baseVoiceOverride: 'Fenrir',
    genderOverride: 'male',
    role: 'character',
    style:
      'Clear, composed, friendly authoritative Indonesian neighborhood leader addressing residents calmly',
  },
  {
    id: 'char_perempuan_ceria',
    label: 'Siswi / Teman Perempuan',
    voiceProfileId: 'kore_ringan',
    role: 'character',
    style:
      'Light, clear, cheerful Indonesian female friend speaking naturally with relaxed conversational warmth',
  },
  {
    id: 'char_ibu',
    label: 'Ibu / Guru Perempuan',
    voiceProfileId: 'zephyr_lembut',
    role: 'character',
    style:
      'Warm, kind, reassuring Indonesian adult female teacher or mother speaking calmly and clearly',
  },
];

export const SCRIPT_FORMAT_TEMPLATE = `narator : Sore itu bel pulang sekolah baru saja berbunyi, tapi lampu ruang arsip masih menyala redup.
bimo : Tunggu. Ada satu hal yang belum kita periksa di balik loker nomor tujuh.
lani : Mo, coba lihat dari sisi yang lain. Ada sobekan kertas warna biru di lantai!
dito : Kalau ini misteri, kenapa aku yang lapar?`;

const FEMALE_HINT =
  /^(bu|ibu|mba|mbak|tante|nenek|kakak perempuan|sari|nadia|nadya|dinda|lina|rina|rini|ayu|putri|siti|dewi|maya|ani|lani|nisa|mira|tari|salsa|wati|anisa|ina|sri|rani)/i;
const ELDER_HINT = /^(mang|pakde|bude|kakek|abah|aki|om|paman|bapak)/i;
const LEADER_HINT =
  /^(pak\s*rt|pak\s*rw|pak\s*lurah|pak\s*guru|pak_guru|ketua|hakim|komandan|bos|kepala)/i;
const NARRATOR_HINT = /^(narator|narrator|pencerita|pengisi suara|vo|voice\s*over)$/i;

// Matches "nama : teks", "pak_guru : teks", "nama:teks", or label-only "nama :"
const SPEAKER_LINE_RE = /^([A-Za-zÀ-ÿ0-9.'_\s-]{1,36}?)\s*:\s*(.*)$/;

function formatSpeakerDisplayName(rawName: string): string {
  const cleaned = rawName.replace(/\s+/g, ' ').trim();
  if (NARRATOR_HINT.test(cleaned)) return 'Narator';
  return cleaned
    .split(' ')
    .map((word) => {
      if (/^(rt|rw|sd|smp|sma|vo)$/i.test(word)) return word.toUpperCase();
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

function isLikelySpeakerLabel(label: string): boolean {
  const cleaned = label.trim();
  if (!cleaned || cleaned.length > 28) return false;
  // Avoid matching timestamps or URLs like "08:30" or "http://..."
  if (/^\d+$/.test(cleaned) || /^https?$/i.test(cleaned)) return false;
  const wordCount = cleaned.split(/\s+/).length;
  if (wordCount > 3) return false;
  return true;
}

/**
 * Returns true if the pasted script already uses explicit speaker labels like:
 * "narator : ..." / "bimo : ..." / "lani: ..." / "pak_guru : ..."
 */
export function hasExplicitSpeakerLabels(rawText: string): boolean {
  const lines = rawText.split(/\r?\n/);
  let count = 0;
  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    const match = trimmed.match(SPEAKER_LINE_RE);
    if (match && isLikelySpeakerLabel(match[1])) {
      count += 1;
      if (count >= 2) return true;
      if (NARRATOR_HINT.test(match[1].trim())) return true;
    }
  }
  return false;
}

export interface ParseScriptResult {
  speakers: DialogueSpeaker[];
  lines: DialogueLine[];
  truncatedSpeakers: boolean;
}

export function parseScreenplayText(
  rawText: string,
  narratorVoiceKey: MultiNarratorKey = 'sedang_tenang'
): ParseScriptResult {
  const rawLines = rawText.split(/\r?\n/);
  const parsedEntries: Array<{ speakerName: string; text: string }> = [];
  let pendingSpeakerName: string | null = null;

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    // Match "narator : teks...", "bimo : teks...", "pak_guru:teks...", or label-only "narator :"
    const match = trimmed.match(SPEAKER_LINE_RE);
    if (match && isLikelySpeakerLabel(match[1])) {
      const displayName = formatSpeakerDisplayName(match[1]);
      let spokenText = match[2].trim();

      // Strip accidental duplicated label like "lani: lani: Halo"
      const dupMatch = spokenText.match(SPEAKER_LINE_RE);
      if (
        dupMatch &&
        isLikelySpeakerLabel(dupMatch[1]) &&
        formatSpeakerDisplayName(dupMatch[1]).toLowerCase() === displayName.toLowerCase()
      ) {
        spokenText = dupMatch[2].trim();
      }

      if (spokenText) {
        parsedEntries.push({ speakerName: displayName, text: spokenText });
        pendingSpeakerName = null;
      } else {
        // Wait for text on the next line
        pendingSpeakerName = displayName;
      }
      continue;
    }

    if (pendingSpeakerName) {
      parsedEntries.push({ speakerName: pendingSpeakerName, text: trimmed });
      pendingSpeakerName = null;
      continue;
    }

    // Continuation line appends to previous speaker or defaults to Narator
    if (parsedEntries.length > 0) {
      parsedEntries[parsedEntries.length - 1].text += ` ${trimmed}`;
    } else {
      parsedEntries.push({ speakerName: 'Narator', text: trimmed });
    }
  }

  if (parsedEntries.length === 0) {
    return { speakers: [], lines: [], truncatedSpeakers: false };
  }

  const speakerMap = new Map<string, DialogueSpeaker>();
  let truncatedSpeakers = false;
  let maleCharIndex = 0;
  let femaleCharIndex = 0;

  const getSpeaker = (name: string): DialogueSpeaker => {
    const key = name.toLowerCase();
    const existing = speakerMap.get(key);
    if (existing) return existing;

    if (speakerMap.size >= 35) {
      truncatedSpeakers = true;
      return Array.from(speakerMap.values())[0];
    }

    const id = `speaker_${speakerMap.size + 1}`;
    let created: DialogueSpeaker;

    const rosterMatch = findMysteryCharacter(name);
    const canonicalKey = (rosterMatch?.name ?? name).toLowerCase();
    const existingCanonical = speakerMap.get(canonicalKey);
    if (existingCanonical) return existingCanonical;

    if (NARRATOR_HINT.test(name)) {
      const presetId =
        narratorVoiceKey === 'zephyr_ringan'
          ? 'narrator_nadia'
          : narratorVoiceKey === 'hangat_rendah'
            ? 'narrator_hangat_rendah'
            : 'narrator_sedang_tenang';
      const preset =
        CHARACTER_ACTING_PRESETS.find((p) => p.id === presetId) ??
        CHARACTER_ACTING_PRESETS[0];
      created = {
        id,
        name: 'Narator',
        voiceProfileId: preset.voiceProfileId,
        baseVoiceOverride: preset.baseVoiceOverride,
        genderOverride: preset.genderOverride,
        role: 'narrator',
        style: preset.style,
      };
    } else if (rosterMatch) {
      created = {
        id,
        name: rosterMatch.name,
        voiceProfileId: rosterMatch.mappedProfileId,
        baseVoiceOverride: rosterMatch.useBaseOverride
          ? rosterMatch.baseVoice
          : undefined,
        genderOverride: rosterMatch.gender,
        role: rosterMatch.category === 'narrator' ? 'narrator' : 'character',
        style: rosterMatch.stylePrompt,
      };
    } else if (LEADER_HINT.test(name)) {
      const preset = CHARACTER_ACTING_PRESETS.find((p) => p.id === 'char_rt')!;
      created = {
        id,
        name,
        voiceProfileId: preset.voiceProfileId,
        baseVoiceOverride: preset.baseVoiceOverride,
        genderOverride: preset.genderOverride,
        role: 'character',
        style: preset.style,
      };
    } else if (ELDER_HINT.test(name)) {
      const preset = CHARACTER_ACTING_PRESETS.find((p) => p.id === 'char_bapak')!;
      created = {
        id,
        name,
        voiceProfileId: preset.voiceProfileId,
        baseVoiceOverride: preset.baseVoiceOverride,
        genderOverride: preset.genderOverride,
        role: 'character',
        style: preset.style,
      };
    } else if (FEMALE_HINT.test(name)) {
      const isAdult = /^(bu|ibu|tante|nenek)/i.test(name);
      const presetId = isAdult
        ? 'char_ibu'
        : femaleCharIndex % 2 === 0
          ? 'narrator_nadia'
          : 'char_perempuan_ceria';
      femaleCharIndex += 1;
      const preset = CHARACTER_ACTING_PRESETS.find((p) => p.id === presetId)!;
      created = {
        id,
        name,
        voiceProfileId: preset.voiceProfileId,
        role: 'character',
        style: preset.style,
      };
    } else {
      const presetPool = ['char_heboh', 'char_tenang', 'char_bapak', 'char_rt'];
      const presetId = presetPool[maleCharIndex % presetPool.length];
      maleCharIndex += 1;
      const preset = CHARACTER_ACTING_PRESETS.find((p) => p.id === presetId)!;
      created = {
        id,
        name,
        voiceProfileId: preset.voiceProfileId,
        baseVoiceOverride: preset.baseVoiceOverride,
        genderOverride: preset.genderOverride,
        role: 'character',
        style: preset.style,
      };
    }

    speakerMap.set(canonicalKey, created);
    return created;
  };

  const lines: DialogueLine[] = parsedEntries.map((entry, idx) => {
    const sp = getSpeaker(entry.speakerName);
    return {
      id: `parsed_line_${Date.now()}_${idx}`,
      speakerId: sp.id,
      text: entry.text,
    };
  });

  // Return exact unique active speakers
  const speakers = Array.from(speakerMap.values());

  return { speakers, lines, truncatedSpeakers };
}

export function formatDialogueToScript(
  speakers: DialogueSpeaker[],
  lines: DialogueLine[]
): string {
  return lines
    .filter((l) => l.text.trim().length > 0)
    .map((l) => {
      const sp = speakers.find((s) => s.id === l.speakerId) ?? speakers[0];
      return `${sp?.name?.trim() || 'Narator'}: ${l.text.trim()}`;
    })
    .join('\n');
}
