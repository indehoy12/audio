import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { VOCAL_CUES } from '../data/presets';
import { SCRIPT_FORMAT_TEMPLATE } from '../utils/scriptParser';

interface GuideViewProps {
  onLoadTemplate: (templateId: string) => void;
  onOpenCastDirectory: () => void;
}

export const GuideView: React.FC<GuideViewProps> = ({
  onLoadTemplate,
  onOpenCastDirectory,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(SCRIPT_FORMAT_TEMPLATE);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="max-w-[920px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Panduan Naskah Misteri Sekolah
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
          Cukup tempel naskah satu kali di tab <strong>Multi-Karakter</strong>. Seluruh 30 karakter (Bimo, Lani, Dito, siswa, guru & staf, keluarga & warga) beserta Narator otomatis dikenali suaranya — baik memakai tanda <code className="font-mono text-[#2563EB]">nama :</code> maupun cerita polos tanpa label.
        </p>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              01. Format Cepat (<code className="font-mono text-[#2563EB]">nama :</code>) — Tidak Ikut Dibaca
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Tanda nama sebelum titik dua hanya menentukan siapa yang berbicara dan <strong>tidak pernah ikut dibaca</strong> dalam audio.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 bg-white hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              {copied ? (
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
              onClick={() => onLoadTemplate('tpl_misteri_loker_7')}
              className="px-3.5 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap"
            >
              Coba Loker Nomor 7
            </button>
          </div>
        </div>

        <pre className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-800 leading-relaxed overflow-x-auto whitespace-pre-wrap">
          {SCRIPT_FORMAT_TEMPLATE}
        </pre>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-slate-600">
          <span>
            Mendukung panggilan pendek & ID aset seperti <strong>mo</strong> (Bimo),{' '}
            <strong>pak_guru</strong> (Pak Harun), <strong>bu_dokter</strong> (Bu Anisa),{' '}
            <strong>mbak koki</strong> (Rani), dan <strong>kurir</strong> (Pak Bayu).
          </span>
          <button
            type="button"
            onClick={onOpenCastDirectory}
            className="font-semibold text-[#2563EB] hover:text-[#1D4ED8] underline underline-offset-2 whitespace-nowrap"
          >
            Lihat semua 30 karakter
          </button>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          02. Penanda Ekspresi & Jeda (Opsional)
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
