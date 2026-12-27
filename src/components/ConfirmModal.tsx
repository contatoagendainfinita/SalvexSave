import { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel,
  danger = true,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onCancel();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-xs"
        onClick={onCancel}
      />
      <div className="relative z-10 w-full max-w-md bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                danger
                  ? 'bg-[#FEF3F2] dark:bg-[#2A1517] text-[#B42318] dark:text-[#FCA5A5]'
                  : 'bg-[#FDF2F6] dark:bg-[#241620] text-[#E1306C]'
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <h2
                id="confirm-modal-title"
                className="font-display text-base font-bold text-[#111216] dark:text-white"
              >
                {title}
              </h2>
              <p className="text-sm text-[#5C6472] dark:text-[#9CA3B2] leading-relaxed">
                {body}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label={cancelLabel}
            className="p-2 rounded-lg text-[#6B7280] dark:text-[#8E96A6] hover:bg-[#F2F4F7] dark:hover:bg-[#1E222D] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4D7DF] dark:border-[#2F3443] hover:bg-[#F6F6F8] dark:hover:bg-[#1B1E28] text-sm font-semibold text-[#343A46] dark:text-[#D3D7E0] transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[44px] px-5 py-2 rounded-xl text-sm font-semibold text-white transition-all cursor-pointer ${
              danger
                ? 'bg-[#B42318] hover:bg-[#991B1B]'
                : 'brand-gradient hover:brightness-95'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
