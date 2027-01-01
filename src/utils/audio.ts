import { AudioTake } from '../types/audio';

export function base64ToBlob(base64: string, mimeType = 'audio/wav'): Blob {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export function formatTimecode(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const totalSec = Math.floor(seconds);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function estimateReadingSeconds(text: string): number {
  const words = text
    .replace(/<[^>]+>|\|[^|]+\|/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  if (words === 0) return 0;
  // Average Indonesian voiceover pace ~130 words per minute (~2.15 words/sec)
  return Math.max(1, Math.round(words / 2.15));
}

export async function analyzeAudioBuffer(
  base64: string,
  barCount = 64
): Promise<{ durationSec: number; peaks: number[] }> {
  const fallbackPeaks = Array.from({ length: barCount }, (_, idx) => {
    const wave = Math.sin(idx * 0.45) * 0.25 + Math.cos(idx * 0.21) * 0.18;
    return Math.max(0.14, Math.min(0.9, 0.45 + wave));
  });

  try {
    const blob = base64ToBlob(base64, 'audio/wav');
    const arrayBuffer = await blob.arrayBuffer();
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      return { durationSec: 0, peaks: fallbackPeaks };
    }

    const ctx = new AudioCtx();
    try {
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
      const channelData = audioBuffer.getChannelData(0);
      const step = Math.max(1, Math.floor(channelData.length / barCount));
      const peaks: number[] = [];
      let maxAmp = 0;

      for (let i = 0; i < barCount; i++) {
        const start = i * step;
        const end = Math.min(channelData.length, start + step);
        let peak = 0;
        for (let j = start; j < end; j++) {
          const val = Math.abs(channelData[j]);
          if (val > peak) peak = val;
        }
        peaks.push(peak);
        if (peak > maxAmp) maxAmp = peak;
      }

      const normalized =
        maxAmp > 0
          ? peaks.map((p) => Math.max(0.08, Math.min(1, p / maxAmp)))
          : fallbackPeaks;

      return {
        durationSec: audioBuffer.duration,
        peaks: normalized,
      };
    } finally {
      await ctx.close().catch(() => {});
    }
  } catch {
    return { durationSec: 0, peaks: fallbackPeaks };
  }
}

export function downloadWavFile(base64: string, title: string): void {
  const blob = base64ToBlob(base64, 'audio/wav');
  const url = URL.createObjectURL(blob);
  const safeSlug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  const filename = `${safeSlug || 'suara-naskah'}.wav`;

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// IndexedDB storage for audio takes & voice previews so WAV buffers persist across reloads cleanly
const DB_NAME = 'suaranaskah_db';
const STORE_NAME = 'audio_takes';
const PREVIEW_STORE_NAME = 'voice_previews';
const DB_VERSION = 2;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(PREVIEW_STORE_NAME)) {
        db.createObjectStore(PREVIEW_STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadVoicePreviewFromDb(
  voiceKey: string
): Promise<{ audioBase64: string; mimeType: string } | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(PREVIEW_STORE_NAME, 'readonly');
      const store = tx.objectStore(PREVIEW_STORE_NAME);
      const req = store.get(voiceKey);
      req.onsuccess = () => {
        const res = req.result as
          | { id: string; audioBase64: string; mimeType: string }
          | undefined;
        resolve(res ? { audioBase64: res.audioBase64, mimeType: res.mimeType } : null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function saveVoicePreviewToDb(
  voiceKey: string,
  audioBase64: string,
  mimeType: string
): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PREVIEW_STORE_NAME, 'readwrite');
      const store = tx.objectStore(PREVIEW_STORE_NAME);
      store.put({ id: voiceKey, audioBase64, mimeType });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Non-fatal if IndexedDB is unavailable
  }
}

export async function loadAudioTakesFromDb(): Promise<AudioTake[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as AudioTake[]) || [];
        items.sort((a, b) => b.createdAt - a.createdAt);
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveAudioTakeToDb(take: AudioTake): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(take);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Non-fatal if IndexedDB is restricted in private browsing
  }
}

export async function deleteAudioTakeFromDb(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore storage error
  }
}

export async function clearAudioTakesFromDb(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore storage error
  }
}
