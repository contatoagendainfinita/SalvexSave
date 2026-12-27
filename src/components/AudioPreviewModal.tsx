import { useEffect, useState } from 'react';
import { Download, Loader2, Music2, X } from 'lucide-react';
import type { AppLocale } from '../../shared/types.ts';
import type { Translations } from '../i18n/translations.ts';
import { formatBytes, formatDuration } from '../utils/format.ts';
import { triggerBlobDownload } from '../utils/audioExtractor.ts';
import type { AudioExtractionResult, AudioExtractionStage } from '../utils/audioExtractor.ts';

interface AudioPreviewModalProps {
  open: boolean;
  title: string;
  subtitle: string;
  stage: AudioExtractionStage | null;
  progress: number;
  error: string | null;
  result: AudioExtractionResult | null;
  locale: AppLocale;
  t: Translations;
  onDownload: () => void;
  onClose: () => void;
}

export function AudioPreviewModal({
  open,
  title,
  subtitle,
  stage,
  progress,
  error,
  result,
  locale,
  t,
  onDownload,
  onClose,
}: AudioPreviewModalProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!result?.blob) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(result.blob);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [result]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isWorking = stage !== null && stage !== 'done' && !error;
  const stageLabel =
    stage === 'downloading'
      ? t.audio.stageDownloading
      : stage === 'decoding'
        ? t.audio.stageDecoding
        : stage === 'encoding'
          ? t.audio.stageEncoding
          : t.audio.stageDone;

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="audio-modal-title"
    >
      <div className="fixed inset-0 bg-black/55 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl brand-gradient text-white flex items-center justify-center shrink-0">
              <Music2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="audio-modal-title"
                className="font-display text-base font-bold text-[#111216] dark:text-white truncate"
              >
                {title}
              </h2>
              <p className="text-xs text-[#5C6472] dark:text-[#9CA3B2] truncate">{subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.audio.close}
            className="p-2 rounded-lg text-[#6B7280] dark:text-[#8E96A6] hover:bg-[#F2F4F7] dark:hover:bg-[#1E222D] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isWorking && (
          <div className="space-y-2.5" aria-live="polite">
            <div className="flex items-center justify-between text-xs font-medium text-[#343A46] dark:text-[#D3D7E0]">
              <span className="inline-flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin brand-accent-text" />
                {stageLabel}
              </span>
              <span className="font-mono tabular-nums">{progress}%</span>
            </div>
            <div className="h-2 w-full bg-[#ECEEF3] dark:bg-[#232733] rounded-full overflow-hidden">
              <div
                className="h-full brand-gradient rounded-full transition-transform duration-150 ease-out origin-left"
                style={{ transform: `scaleX(${Math.max(0.04, progress / 100)})` }}
              />
            </div>
            <p className="text-xs text-[#6B7280] dark:text-[#8E96A6]">{t.audio.localNote}</p>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="text-xs text-[#B42318] dark:text-[#FCA5A5] bg-[#FEF3F2] dark:bg-[#2A1517] border border-[#FECDCA] dark:border-[#5E2326] rounded-xl px-4 py-3 leading-relaxed"
          >
            {error}
          </p>
        )}

        {result && previewUrl && !error && (
          <div className="space-y-4">
            <audio controls src={previewUrl} className="w-full h-11" preload="metadata" />

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C6472] dark:text-[#9CA3B2] font-mono tabular-nums px-1">
              <span>{formatDuration(result.durationSec)}</span>
              <span>MP3 · {result.bitrateKbps} kbps</span>
              <span>{formatBytes(result.sizeBytes, locale)}</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => {
                  triggerBlobDownload(result.blob, result.filename);
                  onDownload();
                }}
                className="flex-1 min-h-[46px] px-5 py-2.5 rounded-xl brand-gradient text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:brightness-95 transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" />
                {t.audio.saveMp3}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[46px] px-4 py-2.5 rounded-xl border border-[#D4D7DF] dark:border-[#2F3443] hover:bg-[#F6F6F8] dark:hover:bg-[#1B1E28] text-sm font-semibold text-[#343A46] dark:text-[#D3D7E0] transition-colors cursor-pointer"
              >
                {t.audio.close}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
