import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const VALID_VOICES = new Set(['Puck', 'Charon', 'Fenrir', 'Kore', 'Zephyr']);

interface CastRosterEntry {
  no: number;
  name: string;
  assetId?: string;
  aliases: string[];
  gender: 'male' | 'female';
  baseVoice: 'Puck' | 'Charon' | 'Fenrir' | 'Kore' | 'Zephyr';
  ageRange: string;
  voiceCharacteristics: string;
  intonation?: string;
  stylePrompt: string;
}

function loadRosterJson(filename: string): CastRosterEntry[] {
  try {
    const rosterPath = path.resolve(__dirname, `src/data/${filename}`);
    const raw = fs.readFileSync(rosterPath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CastRosterEntry[]) : [];
  } catch (err) {
    console.warn(`Could not load ${filename}:`, err);
    return [];
  }
}

function buildAliasMap(roster: CastRosterEntry[]): Map<string, CastRosterEntry> {
  const map = new Map<string, CastRosterEntry>();
  for (const entry of roster) {
    map.set(entry.name.toLowerCase(), entry);
    if (entry.assetId) {
      map.set(entry.assetId.toLowerCase(), entry);
    }
    for (const alias of entry.aliases ?? []) {
      map.set(alias.toLowerCase(), entry);
    }
  }
  return map;
}

function buildRosterPrompt(roster: CastRosterEntry[]): string {
  return roster
    .filter((e) => e.no > 0)
    .map(
      (e) =>
        `${e.no}. ${e.name}${e.assetId ? ` [ID: ${e.assetId}]` : ''}${e.aliases.length ? ` (alias: ${e.aliases.slice(0, 3).join(', ')})` : ''} | ${e.baseVoice} | ${e.voiceCharacteristics}`
    )
    .join('\n');
}

const NAYA_ROSTER = loadRosterJson('duniaNayaRoster.json');
const SRT_ROSTER = loadRosterJson('srt130Roster.json');

const NAYA_ALIAS_MAP = buildAliasMap(NAYA_ROSTER);
const SRT_ALIAS_MAP = buildAliasMap(SRT_ROSTER);

const NAYA_ROSTER_PROMPT = buildRosterPrompt(NAYA_ROSTER);
const SRT_ROSTER_PROMPT = buildRosterPrompt(SRT_ROSTER);

function findRosterEntry(
  rawName: string,
  project: 'naya' | 'srt' = 'naya'
): CastRosterEntry | undefined {
  const cleaned = rawName.replace(/\s+/g, ' ').trim().toLowerCase();
  if (!cleaned) return undefined;
  return (project === 'srt' ? SRT_ALIAS_MAP : NAYA_ALIAS_MAP).get(cleaned);
}

const MAX_DIALOGUE_SPEAKERS = 135;

// Dedicated v1beta clients for Gemini 3.8 TTS (required for speechMetadata and speechConfig)
const clientPool = new Map<string, GoogleGenAI>();

function getOrCreateTtsClient(apiKey: string): GoogleGenAI {
  let client = clientPool.get(apiKey);
  if (!client) {
    client = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    clientPool.set(apiKey, client);
  }
  return client;
}

const textClientPool = new Map<string, GoogleGenAI>();

function getOrCreateTextClient(apiKey: string): GoogleGenAI {
  let client = textClientPool.get(apiKey);
  if (!client) {
    client = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    textClientPool.set(apiKey, client);
  }
  return client;
}

function getConfiguredApiKeys(): string[] {
  return [process.env.GEMINI_API_KEY, process.env.GEMINI_API_KEY2]
    .map((k) => (typeof k === 'string' ? k.trim() : ''))
    .filter((k, idx, arr) => k.length > 0 && arr.indexOf(k) === idx);
}

function getConfiguredTtsClients(): GoogleGenAI[] {
  return getConfiguredApiKeys().map(getOrCreateTtsClient);
}

function getConfiguredTextClients(): GoogleGenAI[] {
  return getConfiguredApiKeys().map(getOrCreateTextClient);
}

function hasExpressiveTags(text: string): boolean {
  return /<(laugh|breath|gasp)>|\|[^|]+\|/i.test(text);
}

function stripExpressiveTags(text: string): string {
  return text
    .replace(/<breath>/gi, '...')
    .replace(/<(laugh|gasp)>/gi, '')
    .replace(/\|([^|]+)\|/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function stripSpeakerPrefix(text: string, knownSpeakers: string[] = []): string {
  const candidates = Array.from(
    new Set([
      'narator',
      'narrator',
      'pencerita',
      ...knownSpeakers.map((s) => s.trim()).filter(Boolean),
    ])
  ).map(escapeRegExp);
  const labelRe = new RegExp(`^(${candidates.join('|')})\\s*:\\s*`, 'i');

  // Strip prefix on every line (handles pasted multi-line blocks in single mode too)
  return text
    .split(/\r?\n/)
    .map((line) => {
      let cleaned = line.trim();
      while (labelRe.test(cleaned)) {
        cleaned = cleaned.replace(labelRe, '').trim();
      }
      return cleaned;
    })
    .filter(Boolean)
    .join('\n')
    .trim();
}

function isQuotaError(err: unknown): boolean {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const maybeStatus =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : NaN;
  return maybeStatus === 429 || rawMessage.includes('RESOURCE_EXHAUSTED');
}

async function synthesizeSingleSpeech(params: {
  client: GoogleGenAI;
  model: string;
  text: string;
  style: string;
  voiceName: string;
}) {
  const part: { text: string; speechMetadata?: { style: string } } = {
    text: params.text,
  };
  if (params.style) {
    part.speechMetadata = { style: params.style };
  }

  return params.client.models.generateContent({
    model: params.model,
    contents: [
      {
        role: 'user',
        parts: [part],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: params.voiceName },
        },
      },
    },
  });
}

interface CachedAudioResult {
  audioBase64: string;
  mimeType: string;
  model: string;
}

const MAX_CACHE_ENTRIES = 64;
const ttsResponseCache = new Map<string, CachedAudioResult>();

// Cooldown tracker so rate-limited (keyIdx, model) combos are skipped immediately instead of wasting round-trips
const quotaCooldownUntil = new Map<string, number>();

function getCooldownKey(clientIndex: number, modelName: string): string {
  return `${clientIndex}:${modelName}`;
}

function isModelCoolingDown(clientIndex: number, modelName: string): boolean {
  const until = quotaCooldownUntil.get(getCooldownKey(clientIndex, modelName));
  if (!until) return false;
  if (Date.now() >= until) {
    quotaCooldownUntil.delete(getCooldownKey(clientIndex, modelName));
    return false;
  }
  return true;
}

function markModelCooldown(clientIndex: number, modelName: string, err: unknown): void {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const retrySecMatch = rawMessage.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
  const parsedSec = retrySecMatch ? Number(retrySecMatch[1]) : 60;
  const clampedSec = Number.isFinite(parsedSec)
    ? Math.max(15, Math.min(parsedSec, 1800))
    : 60;
  quotaCooldownUntil.set(
    getCooldownKey(clientIndex, modelName),
    Date.now() + clampedSec * 1000
  );
}

function getCachedAudio(key: string): CachedAudioResult | undefined {
  const hit = ttsResponseCache.get(key);
  if (!hit) return undefined;
  // Refresh LRU order
  ttsResponseCache.delete(key);
  ttsResponseCache.set(key, hit);
  return hit;
}

function setCachedAudio(key: string, value: CachedAudioResult): void {
  if (ttsResponseCache.has(key)) {
    ttsResponseCache.delete(key);
  } else if (ttsResponseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = ttsResponseCache.keys().next().value;
    if (oldestKey !== undefined) {
      ttsResponseCache.delete(oldestKey);
    }
  }
  ttsResponseCache.set(key, value);
}

function formatRetryWait(rawMessage: string): string | null {
  const retrySecMatch = rawMessage.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
  if (!retrySecMatch) return null;
  const totalSec = Number(retrySecMatch[1]);
  if (!Number.isFinite(totalSec) || totalSec <= 0) return null;
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.ceil((totalSec % 3600) / 60);
  if (hours > 0) {
    return `${hours} jam ${mins} menit`;
  }
  if (mins > 1) {
    return `${mins} menit`;
  }
  return `${totalSec} detik`;
}

function parseGeminiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const maybeStatus =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : NaN;

  if (
    rawMessage.includes('API_KEY_INVALID') ||
    rawMessage.includes('PERMISSION_DENIED') ||
    maybeStatus === 403
  ) {
    return {
      status: maybeStatus === 403 ? 403 : 400,
      message:
        'Akses API ditolak atau kunci API tidak valid. Silakan periksa kunci API di panel Settings > Secrets.',
    };
  }

  if (rawMessage.includes('RESOURCE_EXHAUSTED') || maybeStatus === 429) {
    const waitTime = formatRetryWait(rawMessage);
    const isPerMinute = /PerMinute|RequestsPerMinute|RPM/i.test(rawMessage);
    if (isPerMinute) {
      const waitHint = waitTime ? `sekitar ${waitTime}` : '1 menit';
      return {
        status: 429,
        message: `Batas kecepatan permintaan per menit tercapai. Tunggu ${waitHint} lalu klik Buat Suara lagi.`,
      };
    }
    const waitHint = waitTime
      ? `Coba lagi dalam sekitar ${waitTime}, atau `
      : 'Tunggu hingga kuota direset, atau ';
    return {
      status: 429,
      message: `Kuota harian gratis Gemini TTS (10 permintaan/hari per model) sedang penuh untuk kunci API ini (berlaku juga dari percobaan sebelumnya / uji suara). ${waitHint}gunakan kunci API berbayar di panel Settings > Secrets untuk kuota lebih besar.`,
    };
  }

  if (rawMessage.includes('NOT_FOUND') || maybeStatus === 404) {
    return {
      status: 404,
      message: 'Model suara tidak ditemukan atau belum tersedia pada konfigurasi ini.',
    };
  }

  if (maybeStatus === 400 || rawMessage.includes('INVALID_ARGUMENT')) {
    return {
      status: 400,
      message: 'Format naskah atau parameter suara tidak valid. Periksa kembali input Anda.',
    };
  }

  return {
    status: Number.isFinite(maybeStatus) && maybeStatus >= 400 ? maybeStatus : 500,
    message: rawMessage || 'Terjadi kesalahan saat memproses sintesis suara.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // In-memory LRU cache for auto-cast script parsing (avoids repeating text calls on identical scripts)
  interface AutoCastSpeaker {
    name: string;
    role: 'narrator' | 'character';
    voiceName: string;
    gender: 'male' | 'female';
    style: string;
  }

  interface AutoCastResult {
    title: string;
    speakers: AutoCastSpeaker[];
    lines: Array<{ speaker: string; text: string }>;
  }

  const autoCastCache = new Map<string, AutoCastResult>();
  const MAX_AUTOCAST_CACHE = 32;

  const SEDANG_NARRATOR_STYLE =
    'Balanced medium-low Indonesian male storyteller with a calm, steady, warm natural voice for school mystery stories. More composed and grounded than a playful comedian, with smooth clear articulation and unhurried pacing. Never overly heavy, deep, booming, or gravelly.';
  const HANGAT_RENDAH_NARRATOR_STYLE =
    'Warm, natural, moderately low Indonesian male storyteller with smooth clear articulation and calm unhurried pacing. Easy to listen to for mystery stories, slightly deeper without being overly heavy, dark, or booming.';
  const NADIA_NARRATOR_STYLE =
    'Light, airy, soft and pleasant Indonesian female storyteller voice. Relaxed, cheerful, and conversational with gentle playful timing and smooth unforced cadence, very easy on the ears for school stories. Never heavy, deep, or shrill.';

  app.post('/api/script/auto-cast', async (req: Request, res: Response) => {
    const clients = getConfiguredTextClients();
    if (clients.length === 0) {
      res.status(500).json({
        error: 'Kunci API belum tersedia. Silakan atur GEMINI_API_KEY di panel Settings > Secrets.',
      });
      return;
    }

    const { text, narratorVoice, project } = req.body as {
      text?: unknown;
      narratorVoice?: unknown;
      project?: unknown;
    };
    const activeProject: 'naya' | 'srt' = project === 'srt' ? 'srt' : 'naya';

    if (typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'Tempelkan naskah cerita terlebih dahulu.' });
      return;
    }

    const cleanedText = text.trim();
    if (cleanedText.length > 8000) {
      res.status(400).json({
        error: 'Naskah terlalu panjang (maksimal 8.000 karakter). Bagi menjadi beberapa bagian.',
      });
      return;
    }

    const narratorKey =
      narratorVoice === 'zephyr_ringan'
        ? 'zephyr_ringan'
        : narratorVoice === 'hangat_rendah'
          ? 'hangat_rendah'
          : 'sedang_tenang';
    const narratorBaseVoice =
      narratorKey === 'zephyr_ringan'
        ? 'Zephyr'
        : narratorKey === 'hangat_rendah'
          ? 'Charon'
          : 'Puck';
    const narratorGender: 'male' | 'female' =
      narratorKey === 'zephyr_ringan' ? 'female' : 'male';
    const narratorStyle =
      narratorKey === 'zephyr_ringan'
        ? NADIA_NARRATOR_STYLE
        : narratorKey === 'hangat_rendah'
          ? HANGAT_RENDAH_NARRATOR_STYLE
          : SEDANG_NARRATOR_STYLE;

    const cacheKey = `autocast_v7_${activeProject}:${narratorKey}:${cleanedText}`;
    const hit = autoCastCache.get(cacheKey);
    if (hit) {
      res.json({ ...hit, cached: true });
      return;
    }

    const systemInstruction =
      activeProject === 'srt'
        ? `You are an expert Indonesian audio drama script director dedicated to "SRT Animation Studio — Kacaurus V8.0 (130 Karakter)" featuring 30 core characters + 100 NPCs + 1 Narator.
Your job is to take ANY raw Indonesian story (plain prose with quotes, screenplay with or without "nama :" or ID labels) and split it into chronological spoken lines with accurate speaker attribution for TTS voice acting.

MASTER 130 CHARACTER ROSTER (ALWAYS match canonical names & voices when mentioned):
${SRT_ROSTER_PROMPT}

STRICT RULES:
1. Preserve the Indonesian story's meaning, wording, humor, warmth, and exact dialogue faithfully — do NOT summarize, translate, or drop events.
2. Identify narration as "Narator" (role: "narrator") and every speaking character using their canonical name from the roster above (e.g., "Si Hoodie Merah", "Pak Arman", "Sari", "Bu Ratih", "Joko", "Naya", "Bima", "Lala", "Dito", "Pak Harun", "Bu Rina", "Bu Maya", "Maya", "Rina", "Aisyah", "Arif", "Nabila"). Match IDs like "hoodie-merah" -> "Si Hoodie Merah", "npc-01" -> "Aditya", "srt-wedding-049" -> "Aisyah". Keep "Maya" vs "Bu Maya" and "Rina" vs "Bu Rina" strictly separate.
3. Support up to ${MAX_DIALOGUE_SPEAKERS} unique speakers total including "Narator". Do NOT merge distinct named characters from the roster into Narator.
4. For quoted character speech like: "Tenang, kita cek satu per satu!" kata Si Hoodie Merah.
   - Put ONLY the spoken words ("Tenang, kita cek satu per satu!") under speaker "Si Hoodie Merah".
   - NEVER include speaker labels like "Narator:" or "hoodie-merah:" inside "text".
   - Omit redundant attribution verbs ("kata Pak Arman", "tanya Sari") when the speaker switch already makes it clear; keep meaningful descriptive narration under "Narator".
5. Choose voiceName ONLY from: "Puck", "Zephyr", "Kore", "Charon", "Fenrir". Use the roster's exact baseVoice for matched characters.
6. Write a concise natural English "style" acting direction per speaker matching their age, role, traits, and movement rhythm.
7. Optionally insert sparse <breath>, <laugh>, or <gasp> ONLY where genuinely expressive (at most 1-2 per script).
8. Generate a short Indonesian "title" (3-6 words).
9. Return strictly valid JSON matching the schema.`
        : `You are an expert Indonesian audio drama script director dedicated to the 3D animated series "Cerita Dunia Naya" featuring 47 characters plus 1 Narator (48 voices total).
Your job is to take ANY raw Indonesian story (plain prose with quotes, screenplay with or without "nama :" labels) and split it into chronological spoken lines with accurate speaker attribution for TTS voice acting.

MASTER 47 CHARACTER ROSTER (ALWAYS match canonical names & voices when mentioned):
${NAYA_ROSTER_PROMPT}

STRICT RULES:
1. Preserve the Indonesian story's meaning, wording, humor, warmth, and exact dialogue faithfully — do NOT summarize, translate, or drop events.
2. Identify narration as "Narator" (role: "narrator") and every speaking character using their canonical name from the roster above (e.g., "Naya", "Aurel", "Raka", "Nino", "Ibu", "Ayah", "Bu Ratih", "Pak Andi", "Pak Joko", "Bu Siti", "Bu Rina", "Pak Hendra", "Kak Dinda", "Nenek", "Kakek", "Bu Maya"). Carefully distinguish student "Siti" (11yo) from warung seller "Bu Siti" (45yo). Match aliases like "mama"/"bunda" -> "Ibu", "papa" -> "Ayah", "satpam" -> "Pak Joko", "dinda" -> "Kak Dinda", "oma" -> "Nenek", "opa" -> "Kakek". If a character is NOT in the roster, keep their clean name.
3. Support up to ${MAX_DIALOGUE_SPEAKERS} unique speakers total including "Narator". Do NOT merge distinct named characters from the roster into Narator.
4. For quoted character speech like: "Tunggu dulu, Aurel!" kata Naya.
   - Put ONLY the spoken words ("Tunggu dulu, Aurel!") under speaker "Naya".
   - NEVER include speaker labels like "Narator:" or "Naya:" or "Bu Ratih:" inside "text".
   - Omit redundant attribution verbs ("kata Naya", "tanya Aurel") when the speaker switch already makes it clear; keep meaningful descriptive narration under "Narator".
5. Choose voiceName ONLY from: "Puck", "Zephyr", "Kore", "Charon", "Fenrir". Use the roster's exact baseVoice for matched characters.
6. Write a concise natural English "style" acting direction per speaker matching their age, traits, and vocal characteristics in Indonesian.
7. Optionally insert sparse <breath>, <laugh>, or <gasp> ONLY where genuinely expressive (at most 1-2 per script).
8. Generate a short Indonesian "title" (3-6 words).
9. Return strictly valid JSON matching the schema.`;

    const schema = {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Short Indonesian story title' },
        speakers: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              role: { type: 'string', enum: ['narrator', 'character'] },
              voiceName: {
                type: 'string',
                enum: ['Puck', 'Zephyr', 'Kore', 'Charon', 'Fenrir'],
              },
              gender: { type: 'string', enum: ['male', 'female'] },
              style: { type: 'string' },
            },
            required: ['name', 'role', 'voiceName', 'gender', 'style'],
          },
        },
        lines: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              speaker: { type: 'string' },
              text: { type: 'string' },
            },
            required: ['speaker', 'text'],
          },
        },
      },
      required: ['title', 'speakers', 'lines'],
    };

    try {
      let rawJson: string | undefined;
      let lastError: unknown = null;
      const textModels = ['gemini-helium', 'gemini-3.5-flash-lite'];

      outer: for (let cIdx = 0; cIdx < clients.length; cIdx++) {
        for (const modelName of textModels) {
          try {
            const interaction = await clients[cIdx].interactions.create({
              model: modelName,
              system_instruction: systemInstruction,
              input: `Analyze this Indonesian story and output speaker-attributed lines:\n\n${cleanedText}`,
              generation_config: {
                thinking_level: modelName === 'gemini-helium' ? 'low' : 'minimal',
              },
              response_format: {
                type: 'text',
                mime_type: 'application/json',
                schema,
              },
              store: false,
            });
            rawJson = interaction.output_text?.trim();
            if (rawJson) break outer;
          } catch (err) {
            lastError = err;
            if (!isQuotaError(err)) {
              throw err;
            }
            console.warn(
              `Auto-cast quota exhausted on ${modelName} (key #${cIdx + 1}), trying next option`
            );
          }
        }
      }

      if (!rawJson) {
        throw lastError ?? new Error('Model tidak mengembalikan hasil pembagian karakter.');
      }

      const parsed = JSON.parse(rawJson) as {
        title?: string;
        speakers?: Array<{
          name?: string;
          role?: string;
          voiceName?: string;
          gender?: string;
          style?: string;
        }>;
        lines?: Array<{ speaker?: string; text?: string }>;
      };

      const rawSpeakers = Array.isArray(parsed.speakers) ? parsed.speakers : [];
      const speakerMap = new Map<string, AutoCastSpeaker>();

      for (const sp of rawSpeakers) {
        const cleanName = typeof sp?.name === 'string' ? sp.name.trim() : '';
        if (!cleanName) continue;

        const isNarrator =
          sp.role === 'narrator' ||
          /^(narator|narrator|pencerita|pengisi suara|vo|voice\s*over)$/i.test(cleanName);
        if (isNarrator) {
          if (speakerMap.has('narator') || speakerMap.size >= MAX_DIALOGUE_SPEAKERS) continue;
          speakerMap.set('narator', {
            name: 'Narator',
            role: 'narrator',
            voiceName: narratorBaseVoice,
            gender: narratorGender,
            style: narratorStyle,
          });
          continue;
        }

        const rosterMatch = findRosterEntry(cleanName, activeProject);
        const canonicalName = rosterMatch?.name ?? cleanName;
        const lower = canonicalName.toLowerCase();
        if (speakerMap.has(lower) || speakerMap.size >= MAX_DIALOGUE_SPEAKERS) continue;

        if (rosterMatch) {
          speakerMap.set(lower, {
            name: rosterMatch.name,
            role: 'character',
            voiceName: rosterMatch.baseVoice,
            gender: rosterMatch.gender,
            style: rosterMatch.stylePrompt,
          });
        } else {
          const validVoice =
            typeof sp.voiceName === 'string' && VALID_VOICES.has(sp.voiceName)
              ? sp.voiceName
              : 'Puck';
          const validGender: 'male' | 'female' =
            sp.gender === 'female' || validVoice === 'Zephyr' || validVoice === 'Kore'
              ? 'female'
              : 'male';
          const styleStr =
            typeof sp.style === 'string' && sp.style.trim()
              ? sp.style.trim().slice(0, 220)
              : validGender === 'female'
                ? 'Light, clear, pleasant Indonesian female character speaking naturally'
                : 'Expressive, natural Indonesian male character speaking warmly';
          speakerMap.set(lower, {
            name: canonicalName,
            role: 'character',
            voiceName: validVoice,
            gender: validGender,
            style: styleStr,
          });
        }
      }

      if (speakerMap.size === 0) {
        speakerMap.set('narator', {
          name: 'Narator',
          role: 'narrator',
          voiceName: narratorBaseVoice,
          gender: narratorGender,
          style: narratorStyle,
        });
      }

      const defaultSpeaker =
        Array.from(speakerMap.values()).find((s) => s.role === 'narrator') ??
        Array.from(speakerMap.values())[0];

      const knownSpeakerNames = Array.from(speakerMap.values()).map((s) => s.name);
      const cleanLines = (Array.isArray(parsed.lines) ? parsed.lines : [])
        .map((l) => {
          const rawTxt = typeof l?.text === 'string' ? l.text.trim() : '';
          const txt = stripSpeakerPrefix(rawTxt, knownSpeakerNames);
          if (!txt) return null;
          const requestedRaw = typeof l?.speaker === 'string' ? l.speaker.trim() : '';
          const requestedRoster = findRosterEntry(requestedRaw, activeProject);
          const lookupKey = (requestedRoster?.name ?? requestedRaw).toLowerCase();
          const matched = speakerMap.get(lookupKey) ?? defaultSpeaker;
          return { speaker: matched.name, text: txt };
        })
        .filter((x): x is { speaker: string; text: string } => x !== null);

      if (cleanLines.length === 0) {
        res.status(502).json({
          error: 'Gagal membagi naskah menjadi kalimat dialog. Coba perjelas tanda baca naskah Anda.',
        });
        return;
      }

      const usedNames = new Set(cleanLines.map((l) => l.speaker.toLowerCase()));
      const activeSpeakers = Array.from(speakerMap.values()).filter((s) =>
        usedNames.has(s.name.toLowerCase())
      );

      const result: AutoCastResult = {
        title:
          typeof parsed.title === 'string' && parsed.title.trim()
            ? parsed.title.trim().slice(0, 64)
            : 'Cerita Multi-Karakter',
        speakers: activeSpeakers.length > 0 ? activeSpeakers : [defaultSpeaker],
        lines: cleanLines,
      };

      if (autoCastCache.size >= MAX_AUTOCAST_CACHE) {
        const oldest = autoCastCache.keys().next().value;
        if (oldest !== undefined) autoCastCache.delete(oldest);
      }
      autoCastCache.set(cacheKey, result);

      res.json(result);
    } catch (err) {
      const parsed = parseGeminiError(err);
      if (parsed.status >= 500) {
        console.error('Auto-cast Error:', err);
      } else {
        console.warn(`Auto-cast Rejected (${parsed.status}): ${parsed.message}`);
      }
      res.status(parsed.status).json({ error: parsed.message });
    }
  });

  // Single-speaker narration & custom voice design endpoint
  app.post('/api/tts/single', async (req: Request, res: Response) => {
    const clients = getConfiguredTtsClients();
    if (clients.length === 0) {
      res.status(500).json({
        error: 'Kunci API belum tersedia. Silakan atur GEMINI_API_KEY di panel Settings > Secrets.',
      });
      return;
    }

    const { text, voiceName, style, customVoiceDesign } = req.body as {
      text?: unknown;
      voiceName?: unknown;
      style?: unknown;
      customVoiceDesign?: unknown;
    };

    if (typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'Naskah tidak boleh kosong.' });
      return;
    }

    if (text.trim().length > 6000) {
      res.status(400).json({
        error: 'Naskah terlalu panjang (maksimal 6.000 karakter per proses sintesis).',
      });
      return;
    }

    const selectedVoice =
      typeof voiceName === 'string' && VALID_VOICES.has(voiceName) ? voiceName : 'Charon';
    const cleanStyle =
      typeof style === 'string' && style.trim()
        ? style.trim()
        : 'Warm, expressive Indonesian storyteller narrating a story';
    const sanitizedSingleText = stripSpeakerPrefix(text);
    if (!sanitizedSingleText) {
      res.status(400).json({ error: 'Naskah tidak boleh kosong.' });
      return;
    }

    const useFlagship = Boolean(customVoiceDesign) || hasExpressiveTags(sanitizedSingleText);
    const primaryModel = useFlagship ? 'gemini-3.8-flash-tts' : 'gemini-3.8-flash-lite-tts';
    const fallbackModel =
      primaryModel === 'gemini-3.8-flash-tts'
        ? 'gemini-3.8-flash-lite-tts'
        : 'gemini-3.8-flash-tts';

    const cacheKey = `single_v2:${selectedVoice}:${cleanStyle}:${sanitizedSingleText}`;
    const cached = getCachedAudio(cacheKey);
    if (cached) {
      res.json({
        audioBase64: cached.audioBase64,
        mimeType: cached.mimeType,
        model: cached.model,
        voiceName: selectedVoice,
        cached: true,
      });
      return;
    }

    try {
      let activeModel = primaryModel;
      let response;
      let lastError: unknown = null;

      outerLoop: for (let cIdx = 0; cIdx < clients.length; cIdx++) {
        const client = clients[cIdx];
        const modelsToTry = [primaryModel, fallbackModel];

        for (let mIdx = 0; mIdx < modelsToTry.length; mIdx++) {
          activeModel = modelsToTry[mIdx];
          if (isModelCoolingDown(cIdx, activeModel)) continue;
          const preparedText =
            activeModel === 'gemini-3.8-flash-lite-tts'
              ? stripExpressiveTags(sanitizedSingleText)
              : sanitizedSingleText;

          try {
            response = await synthesizeSingleSpeech({
              client,
              model: activeModel,
              text: preparedText,
              style: cleanStyle,
              voiceName: selectedVoice,
            });
            break outerLoop;
          } catch (err) {
            lastError = err;
            if (!isQuotaError(err)) {
              throw err;
            }
            markModelCooldown(cIdx, activeModel, err);
            console.warn(
              `Quota exhausted on ${activeModel} (key #${cIdx + 1}), trying next option`
            );
          }
        }
      }

      if (!response) {
        throw lastError ?? new Error('RESOURCE_EXHAUSTED');
      }

      const parts = response.candidates?.[0]?.content?.parts ?? [];
      const audioPart = parts.find((p) => p.inlineData?.data);
      const base64Audio = audioPart?.inlineData?.data;

      if (!base64Audio) {
        res.status(502).json({
          error: 'Model tidak menghasilkan data audio. Coba ubah naskah atau gaya suara Anda.',
        });
        return;
      }

      const mimeType = audioPart?.inlineData?.mimeType || 'audio/wav';
      setCachedAudio(cacheKey, {
        audioBase64: base64Audio,
        mimeType,
        model: activeModel,
      });

      res.json({
        audioBase64: base64Audio,
        mimeType,
        model: activeModel,
        voiceName: selectedVoice,
      });
    } catch (err) {
      const parsed = parseGeminiError(err);
      if (parsed.status >= 500) {
        console.error('TTS Single Error:', err);
      } else {
        console.warn(`TTS Single Rejected (${parsed.status}): ${parsed.message}`);
      }
      res.status(parsed.status).json({ error: parsed.message });
    }
  });

  // Multi-character narrator + dialogue endpoint (2 to 6 speakers with smart chunking & WAV stitching)
  interface NormalizedSpeaker {
    name: string;
    voiceName: string;
    style: string;
  }

  interface NormalizedLine {
    speaker: string;
    voiceName: string;
    style: string;
    text: string;
  }

  interface DialogueChunk {
    speakers: NormalizedSpeaker[];
    lines: NormalizedLine[];
  }

  function extractWavPcm(wavBuffer: Buffer): {
    pcm: Buffer;
    sampleRate: number;
    numChannels: number;
    bitsPerSample: number;
  } {
    if (
      wavBuffer.length < 44 ||
      wavBuffer.toString('ascii', 0, 4) !== 'RIFF' ||
      wavBuffer.toString('ascii', 8, 12) !== 'WAVE'
    ) {
      return {
        pcm: wavBuffer,
        sampleRate: 24000,
        numChannels: 1,
        bitsPerSample: 16,
      };
    }

    let sampleRate = 24000;
    let numChannels = 1;
    let bitsPerSample = 16;
    let dataOffset = -1;
    let dataSize = 0;

    let offset = 12;
    while (offset + 8 <= wavBuffer.length) {
      const chunkId = wavBuffer.toString('ascii', offset, offset + 4);
      const chunkSize = wavBuffer.readUInt32LE(offset + 4);
      const contentStart = offset + 8;

      if (chunkId === 'fmt ' && chunkSize >= 16 && contentStart + 16 <= wavBuffer.length) {
        numChannels = wavBuffer.readUInt16LE(contentStart + 2);
        sampleRate = wavBuffer.readUInt32LE(contentStart + 4);
        bitsPerSample = wavBuffer.readUInt16LE(contentStart + 14);
      } else if (chunkId === 'data') {
        dataOffset = contentStart;
        dataSize = Math.min(chunkSize, wavBuffer.length - contentStart);
        break;
      }

      const padded = chunkSize + (chunkSize % 2);
      offset = contentStart + padded;
    }

    if (dataOffset === -1) {
      return {
        pcm: wavBuffer.subarray(44),
        sampleRate,
        numChannels,
        bitsPerSample,
      };
    }

    return {
      pcm: wavBuffer.subarray(dataOffset, dataOffset + dataSize),
      sampleRate,
      numChannels,
      bitsPerSample,
    };
  }

  function buildWavBuffer(
    pcmSegments: Buffer[],
    sampleRate: number,
    numChannels: number,
    bitsPerSample: number,
    gapMs = 200
  ): Buffer {
    const bytesPerSample = Math.max(1, bitsPerSample / 8);
    const blockAlign = numChannels * bytesPerSample;
    const silenceBytes = Math.round((sampleRate * gapMs) / 1000) * blockAlign;
    const silence = Buffer.alloc(silenceBytes);

    const pieces: Buffer[] = [];
    pcmSegments.forEach((seg, idx) => {
      if (idx > 0 && silence.length > 0) {
        pieces.push(silence);
      }
      pieces.push(seg);
    });

    const data = Buffer.concat(pieces);
    const header = Buffer.alloc(44);
    header.write('RIFF', 0, 'ascii');
    header.writeUInt32LE(36 + data.length, 4);
    header.write('WAVE', 8, 'ascii');
    header.write('fmt ', 12, 'ascii');
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20); // PCM
    header.writeUInt16LE(numChannels, 22);
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(sampleRate * blockAlign, 28);
    header.writeUInt16LE(blockAlign, 32);
    header.writeUInt16LE(bitsPerSample, 34);
    header.write('data', 36, 'ascii');
    header.writeUInt32LE(data.length, 40);

    return Buffer.concat([header, data]);
  }

  function buildDialogueChunks(lines: NormalizedLine[]): DialogueChunk[] {
    const chunks: DialogueChunk[] = [];
    let currentLines: NormalizedLine[] = [];
    let currentVoices = new Map<string, NormalizedSpeaker>();

    for (const line of lines) {
      const hasVoice = currentVoices.has(line.voiceName);
      const nextVoiceCount = hasVoice ? currentVoices.size : currentVoices.size + 1;
      const currentCharCount = currentLines.reduce((sum, l) => sum + l.text.length, 0);

      // Group by up to 2 DISTINCT base voices (NOT character names) so characters sharing a base
      // voice stay in the same request — per-line speechMetadata.style still differentiates acting!
      if (currentLines.length > 0 && (nextVoiceCount > 2 || currentCharCount + line.text.length > 2600)) {
        chunks.push({
          speakers: Array.from(currentVoices.values()),
          lines: currentLines,
        });
        currentLines = [];
        currentVoices = new Map<string, NormalizedSpeaker>();
      }

      if (!currentVoices.has(line.voiceName)) {
        currentVoices.set(line.voiceName, {
          name: line.voiceName,
          voiceName: line.voiceName,
          style: line.style,
        });
      }
      currentLines.push(line);
    }

    if (currentLines.length > 0) {
      chunks.push({
        speakers: Array.from(currentVoices.values()),
        lines: currentLines,
      });
    }

    return chunks;
  }

  async function mapWithConcurrency<T, R>(
    items: T[],
    concurrency: number,
    worker: (item: T, index: number) => Promise<R>
  ): Promise<R[]> {
    const results = new Array<R>(items.length);
    let nextIndex = 0;
    const runners = Array.from(
      { length: Math.min(concurrency, items.length) },
      async () => {
        while (nextIndex < items.length) {
          const current = nextIndex++;
          results[current] = await worker(items[current], current);
        }
      }
    );
    await Promise.all(runners);
    return results;
  }

  async function synthesizeChunkAudio(
    clients: GoogleGenAI[],
    chunk: DialogueChunk
  ): Promise<{ buffer: Buffer; model: string; cached: boolean }> {
    const chunkCacheKey = `chunk_v4:${JSON.stringify({
      speakers: chunk.speakers.map((s) => s.voiceName),
      lines: chunk.lines.map((l) => [l.voiceName, l.style, l.text]),
    })}`;
    const cachedChunk = getCachedAudio(chunkCacheKey);
    if (cachedChunk) {
      return {
        buffer: Buffer.from(cachedChunk.audioBase64, 'base64'),
        model: cachedChunk.model,
        cached: true,
      };
    }

    // Single-voice chunk: use lite model first to preserve flagship quota
    if (chunk.speakers.length === 1) {
      const sp = chunk.speakers[0];
      const joinedText = chunk.lines.map((l) => l.text).join(' ');
      const modelsToTry = hasExpressiveTags(joinedText)
        ? ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts']
        : ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'];

      let lastError: unknown = null;
      for (const modelName of modelsToTry) {
        for (let cIdx = 0; cIdx < clients.length; cIdx++) {
          if (isModelCoolingDown(cIdx, modelName)) continue;
          try {
            const preparedText =
              modelName === 'gemini-3.8-flash-lite-tts'
                ? stripExpressiveTags(joinedText)
                : joinedText;
            const resp = await synthesizeSingleSpeech({
              client: clients[cIdx],
              model: modelName,
              text: preparedText,
              style: sp.style,
              voiceName: sp.voiceName,
            });
            const audioPart = (resp.candidates?.[0]?.content?.parts ?? []).find(
              (p) => p.inlineData?.data
            );
            const b64 = audioPart?.inlineData?.data;
            if (!b64) {
              throw new Error('Model tidak menghasilkan audio pada segmen narator.');
            }
            setCachedAudio(chunkCacheKey, {
              audioBase64: b64,
              mimeType: audioPart?.inlineData?.mimeType || 'audio/wav',
              model: modelName,
            });
            return { buffer: Buffer.from(b64, 'base64'), model: modelName, cached: false };
          } catch (err) {
            lastError = err;
            if (!isQuotaError(err)) throw err;
            markModelCooldown(cIdx, modelName, err);
            console.warn(`Chunk single-voice quota exhausted on ${modelName} (key #${cIdx + 1})`);
          }
        }
      }
      throw lastError ?? new Error('RESOURCE_EXHAUSTED');
    }

    // Dual-voice chunk: send ONLY spoken text (no "Speaker: " prefix so names are NEVER read aloud)
    const parts = chunk.lines.map((line) => ({
      text: line.text,
      speechMetadata: {
        speaker: line.voiceName,
        ...(line.style ? { style: line.style } : {}),
      },
    }));

    let lastError: unknown = null;
    let triedFlagship = false;
    for (let cIdx = 0; cIdx < clients.length; cIdx++) {
      if (isModelCoolingDown(cIdx, 'gemini-3.8-flash-tts')) continue;
      triedFlagship = true;
      try {
        const resp = await clients[cIdx].models.generateContent({
          model: 'gemini-3.8-flash-tts',
          contents: [{ role: 'user', parts }],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              multiSpeakerVoiceConfig: {
                speakerVoiceConfigs: chunk.speakers.map((sp) => ({
                  speaker: sp.voiceName,
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: sp.voiceName },
                  },
                })),
              },
            },
          },
        });
        const audioPart = (resp.candidates?.[0]?.content?.parts ?? []).find(
          (p) => p.inlineData?.data
        );
        const b64 = audioPart?.inlineData?.data;
        if (!b64) {
          throw new Error('Model tidak menghasilkan audio dialog.');
        }
        setCachedAudio(chunkCacheKey, {
          audioBase64: b64,
          mimeType: audioPart?.inlineData?.mimeType || 'audio/wav',
          model: 'gemini-3.8-flash-tts',
        });
        return {
          buffer: Buffer.from(b64, 'base64'),
          model: 'gemini-3.8-flash-tts',
          cached: false,
        };
      } catch (err) {
        lastError = err;
        if (!isQuotaError(err)) throw err;
        markModelCooldown(cIdx, 'gemini-3.8-flash-tts', err);
        console.warn(`Dialogue chunk quota exhausted on flash-tts (key #${cIdx + 1})`);
      }
    }

    // Fallback when flash-tts is in cooldown or returned 429: synthesize contiguous voice runs via lite
    if (!triedFlagship || isQuotaError(lastError)) {
      const runs: NormalizedLine[] = [];
      for (const line of chunk.lines) {
        const prev = runs[runs.length - 1];
        if (prev && prev.voiceName === line.voiceName) {
          prev.text = `${prev.text} ${line.text}`;
        } else {
          runs.push({ ...line });
        }
      }

      const pcmParts: Buffer[] = [];
      let fmt = { sampleRate: 24000, numChannels: 1, bitsPerSample: 16 };
      for (const run of runs) {
        let runResp = null;
        for (let cIdx = 0; cIdx < clients.length; cIdx++) {
          if (isModelCoolingDown(cIdx, 'gemini-3.8-flash-lite-tts')) continue;
          try {
            runResp = await synthesizeSingleSpeech({
              client: clients[cIdx],
              model: 'gemini-3.8-flash-lite-tts',
              text: stripExpressiveTags(run.text),
              style: run.style,
              voiceName: run.voiceName,
            });
            break;
          } catch (err) {
            lastError = err;
            if (!isQuotaError(err)) throw err;
            markModelCooldown(cIdx, 'gemini-3.8-flash-lite-tts', err);
          }
        }
        if (!runResp) {
          throw lastError ?? new Error('RESOURCE_EXHAUSTED');
        }
        const audioPart = (runResp.candidates?.[0]?.content?.parts ?? []).find(
          (p) => p.inlineData?.data
        );
        const b64 = audioPart?.inlineData?.data;
        if (!b64) {
          throw new Error('Model fallback tidak menghasilkan data audio.');
        }
        const parsed = extractWavPcm(Buffer.from(b64, 'base64'));
        fmt = {
          sampleRate: parsed.sampleRate,
          numChannels: parsed.numChannels,
          bitsPerSample: parsed.bitsPerSample,
        };
        pcmParts.push(parsed.pcm);
      }

      const stitched = buildWavBuffer(
        pcmParts,
        fmt.sampleRate,
        fmt.numChannels,
        fmt.bitsPerSample,
        180
      );
      setCachedAudio(chunkCacheKey, {
        audioBase64: stitched.toString('base64'),
        mimeType: 'audio/wav',
        model: 'gemini-3.8-flash-lite-tts',
      });
      return { buffer: stitched, model: 'gemini-3.8-flash-lite-tts', cached: false };
    }

    throw lastError ?? new Error('RESOURCE_EXHAUSTED');
  }

  app.post('/api/tts/dialogue', async (req: Request, res: Response) => {
    const clients = getConfiguredTtsClients();
    if (clients.length === 0) {
      res.status(500).json({
        error: 'Kunci API belum tersedia. Silakan atur GEMINI_API_KEY di panel Settings > Secrets.',
      });
      return;
    }

    const { speakers, lines } = req.body as {
      speakers?: Array<{ name?: unknown; voiceName?: unknown; style?: unknown }>;
      lines?: Array<{ speaker?: unknown; text?: unknown }>;
    };

    if (!Array.isArray(speakers) || speakers.length < 2 || speakers.length > MAX_DIALOGUE_SPEAKERS) {
      res.status(400).json({
        error: `Mode cerita multi-karakter membutuhkan antara 2 hingga ${MAX_DIALOGUE_SPEAKERS} profil karakter.`,
      });
      return;
    }

    const fallbackVoices = ['Puck', 'Zephyr', 'Charon', 'Kore', 'Fenrir', 'Puck'];
    const normalizedSpeakers: NormalizedSpeaker[] = speakers.map((sp, idx) => {
      const name =
        typeof sp?.name === 'string' && sp.name.trim()
          ? sp.name.trim()
          : `Karakter ${idx + 1}`;
      const voiceName =
        typeof sp?.voiceName === 'string' && VALID_VOICES.has(sp.voiceName)
          ? sp.voiceName
          : fallbackVoices[idx] ?? 'Puck';
      const style =
        typeof sp?.style === 'string' && sp.style.trim()
          ? sp.style.trim()
          : 'Indonesian storyteller sharing a story naturally';
      return { name, voiceName, style };
    });

    const uniqueNames = new Set(normalizedSpeakers.map((s) => s.name.toLowerCase()));
    if (uniqueNames.size !== normalizedSpeakers.length) {
      res.status(400).json({
        error: 'Setiap nama karakter harus berbeda agar pergantian suara akurat.',
      });
      return;
    }

    if (!Array.isArray(lines) || lines.length === 0) {
      res.status(400).json({ error: 'Tambahkan minimal satu baris naskah atau dialog.' });
      return;
    }

    const allSpeakerNames = normalizedSpeakers.map((s) => s.name);
    const validLines: NormalizedLine[] = lines
      .filter((l) => typeof l?.text === 'string' && l.text.trim().length > 0)
      .map((l) => {
        const requestedSpeaker = typeof l.speaker === 'string' ? l.speaker.trim() : '';
        const matched =
          normalizedSpeakers.find(
            (s) => s.name.toLowerCase() === requestedSpeaker.toLowerCase()
          ) ?? normalizedSpeakers[0];
        return {
          speaker: matched.name,
          voiceName: matched.voiceName,
          style: matched.style,
          text: stripSpeakerPrefix(l.text as string, allSpeakerNames),
        };
      })
      .filter((l) => l.text.length > 0);

    if (validLines.length === 0) {
      res.status(400).json({ error: 'Semua baris dialog kosong. Isi teks percakapan terlebih dahulu.' });
      return;
    }

    const totalChars = validLines.reduce((acc, l) => acc + l.text.length, 0);
    if (totalChars > 8000) {
      res.status(400).json({
        error: 'Total panjang naskah melebihi 8.000 karakter. Bagi cerita menjadi beberapa bagian.',
      });
      return;
    }

    const dialogueCacheKey = `dialogue_v3:${JSON.stringify({
      speakers: normalizedSpeakers,
      lines: validLines,
    })}`;
    const cachedDialogue = getCachedAudio(dialogueCacheKey);
    if (cachedDialogue) {
      res.json({
        audioBase64: cachedDialogue.audioBase64,
        mimeType: cachedDialogue.mimeType,
        model: cachedDialogue.model,
        speakers: normalizedSpeakers,
        cached: true,
      });
      return;
    }

    try {
      const chunks = buildDialogueChunks(validLines);

      if (chunks.length === 1) {
        const singleChunk = await synthesizeChunkAudio(clients, chunks[0]);
        const base64Audio = singleChunk.buffer.toString('base64');
        setCachedAudio(dialogueCacheKey, {
          audioBase64: base64Audio,
          mimeType: 'audio/wav',
          model: singleChunk.model,
        });
        res.json({
          audioBase64: base64Audio,
          mimeType: 'audio/wav',
          model: singleChunk.model,
          speakers: normalizedSpeakers,
          segments: 1,
          cached: singleChunk.cached,
        });
        return;
      }

      const chunkResults = await mapWithConcurrency(
        chunks,
        3,
        async (chunk) => synthesizeChunkAudio(clients, chunk)
      );

      const pcmSegments: Buffer[] = [];
      const usedModels = new Set<string>();
      let fmt = { sampleRate: 24000, numChannels: 1, bitsPerSample: 16 };

      for (const result of chunkResults) {
        usedModels.add(result.model);
        const extracted = extractWavPcm(result.buffer);
        fmt = {
          sampleRate: extracted.sampleRate,
          numChannels: extracted.numChannels,
          bitsPerSample: extracted.bitsPerSample,
        };
        pcmSegments.push(extracted.pcm);
      }

      const stitchedWav = buildWavBuffer(
        pcmSegments,
        fmt.sampleRate,
        fmt.numChannels,
        fmt.bitsPerSample,
        220
      );
      const base64Audio = stitchedWav.toString('base64');
      const modelSummary = usedModels.has('gemini-3.8-flash-tts')
        ? usedModels.has('gemini-3.8-flash-lite-tts')
          ? 'gemini-3.8-flash-tts + lite'
          : 'gemini-3.8-flash-tts'
        : 'gemini-3.8-flash-lite-tts';

      setCachedAudio(dialogueCacheKey, {
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
        model: modelSummary,
      });

      res.json({
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
        model: modelSummary,
        speakers: normalizedSpeakers,
        segments: chunks.length,
      });
    } catch (err) {
      const parsed = parseGeminiError(err);
      if (parsed.status >= 500) {
        console.error('TTS Dialogue Error:', err);
      } else {
        console.warn(`TTS Dialogue Rejected (${parsed.status}): ${parsed.message}`);
      }
      res.status(parsed.status).json({ error: parsed.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SuaraNaskah server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
