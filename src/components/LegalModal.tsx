import { X } from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';

export type LegalDocType = 'disclaimer' | 'privacy' | 'terms';

interface LegalModalProps {
  docType: LegalDocType | null;
  appName: string;
  supportEmail: string;
  t: Translations;
  onClose: () => void;
}

export function LegalModal({ docType, appName, supportEmail, t, onClose }: LegalModalProps) {
  if (!docType) return null;

  const doc = t.legal[docType];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[85vh] flex flex-col bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#ECEEF3] dark:border-[#232733] shrink-0">
          <h2
            id="legal-modal-title"
            className="font-display text-lg font-semibold text-[#111216] dark:text-white"
          >
            {doc.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.support.close}
            className="p-2 rounded-lg text-[#5C6472] dark:text-[#9CA3B2] hover:bg-[#F2F4F7] dark:hover:bg-[#1E222D] hover:text-[#111216] dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4 text-sm text-[#343A46] dark:text-[#D3D7E0] leading-relaxed">
          {doc.paragraphs.map((paragraph, idx) => (
            <p key={idx}>{paragraph.replaceAll('{APP}', appName)}</p>
          ))}
          {supportEmail && (
            <p className="pt-2 border-t border-[#ECEEF3] dark:border-[#232733] text-xs text-[#5C6472] dark:text-[#9CA3B2]">
              {t.legal.contactPrefix}{' '}
              <a
                href={`mailto:${supportEmail}`}
                className="brand-accent-text font-medium hover:underline"
              >
                {supportEmail}
              </a>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
