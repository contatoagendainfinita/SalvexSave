import { ExternalLink, Mail, MessageCircle, X } from 'lucide-react';
import type { PublicAppConfig } from '../../shared/types.ts';
import type { Translations } from '../i18n/translations.ts';
import { isValidHttpUrl } from '../utils/format.ts';

interface SupportModalProps {
  open: boolean;
  config: PublicAppConfig;
  t: Translations;
  onClose: () => void;
}

export function SupportModal({ open, config, t, onClose }: SupportModalProps) {
  if (!open) return null;

  const safeWhatsapp = config.supportWhatsapp && isValidHttpUrl(config.supportWhatsapp)
    ? config.supportWhatsapp
    : null;
  const safeSupportUrl = config.supportUrl && isValidHttpUrl(config.supportUrl)
    ? config.supportUrl
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#ECEEF3] dark:border-[#232733]">
          <div>
            <h2
              id="support-modal-title"
              className="font-display text-lg font-semibold text-[#111216] dark:text-white"
            >
              {t.support.title}
            </h2>
            <p className="text-xs text-[#5C6472] dark:text-[#9CA3B2] mt-0.5">
              {t.support.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.support.close}
            className="p-2 rounded-lg text-[#5C6472] dark:text-[#9CA3B2] hover:bg-[#F2F4F7] dark:hover:bg-[#1E222D] hover:text-[#111216] dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {safeWhatsapp && (
              <a
                href={safeWhatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3.5 rounded-xl border border-[#E4E6EC] dark:border-[#242834] hover:border-[#E1306C] bg-[#FAFBFD] dark:bg-[#171A23] transition-colors"
              >
                <MessageCircle className="w-5 h-5 text-[#16A34A] shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#111216] dark:text-white truncate">
                    {t.support.whatsappLabel}
                  </p>
                  <p className="text-xs text-[#5C6472] dark:text-[#9CA3B2] truncate">
                    {t.support.whatsappSub}
                  </p>
                </div>
              </a>
            )}

            {config.supportEmail && (
              <a
                href={`mailto:${config.supportEmail}`}
                className="flex items-center gap-3 p-3.5 rounded-xl border border-[#E4E6EC] dark:border-[#242834] hover:border-[#E1306C] bg-[#FAFBFD] dark:bg-[#171A23] transition-colors"
              >
                <Mail className="w-5 h-5 brand-accent-text shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#111216] dark:text-white truncate">
                    {t.support.emailLabel}
                  </p>
                  <p className="text-xs text-[#5C6472] dark:text-[#9CA3B2] truncate">
                    {config.supportEmail}
                  </p>
                </div>
              </a>
            )}

            {safeSupportUrl && (
              <a
                href={safeSupportUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sm:col-span-2 flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[#E4E6EC] dark:border-[#242834] hover:border-[#E1306C] bg-[#FAFBFD] dark:bg-[#171A23] transition-colors"
              >
                <span className="text-sm font-medium text-[#111216] dark:text-white">
                  {t.support.helpCenterLabel}
                </span>
                <ExternalLink className="w-4 h-4 text-[#5C6472] dark:text-[#9CA3B2] shrink-0" />
              </a>
            )}
          </div>

          <div className="space-y-3 border-t border-[#ECEEF3] dark:border-[#232733] pt-5">
            <p className="text-xs font-semibold text-[#5C6472] dark:text-[#9CA3B2]">
              {t.support.faqTitle}
            </p>
            <div className="space-y-3">
              {t.support.faqs.map((faq) => (
                <div key={faq.q} className="space-y-1">
                  <p className="text-sm font-medium text-[#111216] dark:text-white">{faq.q}</p>
                  <p className="text-xs text-[#5C6472] dark:text-[#9CA3B2] leading-relaxed">
                    {faq.a}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
