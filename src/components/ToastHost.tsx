import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastTone = 'success' | 'info' | 'error';

export interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastHostProps {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}

export function ToastHost({ toasts, onDismiss }: ToastHostProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 z-[70] flex flex-col gap-2.5 sm:max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => {
        const toneClasses =
          toast.tone === 'success'
            ? 'bg-white dark:bg-[#151A18] border-[#BBF7D0] dark:border-[#1F4A33] text-[#111216] dark:text-white'
            : toast.tone === 'error'
              ? 'bg-white dark:bg-[#221416] border-[#FECDCA] dark:border-[#5E2326] text-[#111216] dark:text-white'
              : 'bg-white dark:bg-[#151822] border-[#E4E6EC] dark:border-[#2A3040] text-[#111216] dark:text-white';

        const iconNode =
          toast.tone === 'success' ? (
            <CheckCircle2 className="w-4.5 h-4.5 text-[#16A34A] dark:text-[#4ADE80] shrink-0" />
          ) : toast.tone === 'error' ? (
            <AlertCircle className="w-4.5 h-4.5 text-[#B42318] dark:text-[#F87171] shrink-0" />
          ) : (
            <Info className="w-4.5 h-4.5 brand-accent-text shrink-0" />
          );

        return (
          <div
            key={toast.id}
            role={toast.tone === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto border rounded-2xl px-4 py-3 shadow-lg flex items-center gap-3 text-sm font-medium transition-all duration-200 ${toneClasses}`}
          >
            {iconNode}
            <p className="flex-1 min-w-0 leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Fechar aviso"
              className="p-1.5 -mr-1 rounded-lg text-[#6B7280] dark:text-[#8E96A6] hover:text-[#111216] dark:hover:text-white hover:bg-[#F2F4F7] dark:hover:bg-[#232733] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
