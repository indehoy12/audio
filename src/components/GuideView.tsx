import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { VOCAL_CUES } from '../data/presets';
import {
  SCRIPT_FORMAT_TEMPLATE,
  SRT_SCRIPT_FORMAT_TEMPLATE,
} from '../utils/scriptParser';
import { MultiProjectId } from '../utils/scriptParser';

interface GuideViewProps {
  onLoadTemplate: (templateId: string) => void;
  onOpenCastDirectory: (project: MultiProjectId) => void;
}

export const GuideView: React.FC<GuideViewProps> = ({
  onLoadTemplate,
  onOpenCastDirectory,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div className="max-w-[920px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Panduan Naskah Multi-Karakter
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
          Tersedia dua Studio Multi-Karakter terpisah: <strong>Studio 2 (SRT Kacaurus — 130 karakter + Narator)</strong> dan <strong>Studio 1 (Cerita Dunia Naya — 47 karakter + Narator)</strong>, sementara mode <strong>Single</strong> tetap utuh untuk pencerita tunggal.
        </p>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              01. Studio 2 — SRT Animation Studio (130 Karakter V8.0)
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Gunakan nama asli atau ID aset seperti <code className="font-mono text-[#2563EB]">hoodie-merah :</code>, <code className="font-mono text-[#2563EB]">pak-arman :</code>, <code className="font-mono text-[#2563EB]">npc-01 :</code>, atau <code className="font-mono text-[#2563EB]">srt-wedding-049 :</code>. Label sebelum titik dua tidak ikut dibaca.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleCopy('srt', SRT_SCRIPT_FORMAT_TEMPLATE)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 bg-white hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              {copiedId === 'srt' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Disalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Salin Contoh</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onLoadTemplate('tpl_srt_tim_inti')}
              className="px-3.5 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap"
            >
              Coba Studio 2
            </button>
          </div>
        </div>

        <pre className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-800 leading-relaxed overflow-x-auto whitespace-pre-wrap">
          {SRT_SCRIPT_FORMAT_TEMPLATE}
        </pre>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-slate-600">
          <span>
            Profil terpisah dijaga ketat: <strong>Maya</strong> ≠ <strong>Bu Maya</strong> dan <strong>Rina</strong> ≠ <strong>Bu Rina</strong>.
          </span>
          <button
            type="button"
            onClick={() => onOpenCastDirectory('srt')}
            className="font-semibold text-[#2563EB] hover:text-[#1D4ED8] underline underline-offset-2 whitespace-nowrap"
          >
            Lihat 130 karakter SRT
          </button>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              02. Studio 1 — Cerita Dunia Naya (47 Karakter + Narator)
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Tetap terpisah dari Studio 2 agar nama yang sama (seperti Naya, Raka, Bima, Bu Ratih) memakai usia dan gaya vokal proyek masing-masing.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleCopy('naya', SCRIPT_FORMAT_TEMPLATE)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 bg-white hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              {copiedId === 'naya' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Disalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Salin Contoh</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onLoadTemplate('tpl_naya_pagi_kelas5')}
              className="px-3.5 py-2 text-xs font-medium text-slate-800 border border-slate-200 bg-white hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              Coba Studio 1
            </button>
          </div>
        </div>

        <pre className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-800 leading-relaxed overflow-x-auto whitespace-pre-wrap">
          {SCRIPT_FORMAT_TEMPLATE}
        </pre>

        <div className="flex justify-end text-xs">
          <button
            type="button"
            onClick={() => onOpenCastDirectory('naya')}
            className="font-semibold text-[#2563EB] hover:text-[#1D4ED8] underline underline-offset-2 whitespace-nowrap"
          >
            Lihat 47 karakter Dunia Naya
          </button>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          03. Penanda Ekspresi &amp; Jeda (Opsional)
        </h2>
        <div className="border border-slate-200 rounded-lg divide-y divide-slate-200 overflow-hidden">
          {VOCAL_CUES.slice(0, 3).map((cue) => (
            <div
              key={cue.token}
              className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white"
            >
              <div className="flex items-center gap-3">
                <code className="font-mono-tabular text-xs font-semibold text-[#2563EB] bg-slate-100 px-2 py-1 rounded">
                  {cue.token}
                </code>
                <span className="text-sm font-medium text-slate-900">
                  {cue.label}
                </span>
              </div>
              <p className="text-xs text-slate-600">{cue.description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
