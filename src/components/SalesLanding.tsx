import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Download,
  ExternalLink,
  KeyRound,
  Layers,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  Smartphone,
  Video,
  X,
} from 'lucide-react';
import type { AppLocale, PublicAppConfig } from '../../shared/types.ts';
import { LOCALE_OPTIONS } from '../i18n/translations.ts';
import type { Translations } from '../i18n/translations.ts';
import { isValidHttpUrl } from '../utils/format.ts';
import { BrandMark } from './BrandMark.tsx';
import { FlagIcon } from './FlagIcon.tsx';
import type { LegalDocType } from './LegalModal.tsx';
import { ThemeToggle } from './ThemeToggle.tsx';

interface SalesLandingProps {
  config: PublicAppConfig;
  locale: AppLocale;
  theme: 'light' | 'dark';
  t: Translations;
  isPro: boolean;
  onSelectLocale: (locale: AppLocale) => void;
  onToggleTheme: () => void;
  onEnterFreeApp: () => void;
  onOpenProApp: () => void;
  onSignOut: () => void;
  onSubmitKey: (key: string) => Promise<{ ok: boolean; error?: string }>;
  onOpenSupport: () => void;
  onOpenLegal: (doc: LegalDocType) => void;
}

export function SalesLanding({
  config,
  locale,
  theme,
  t,
  isPro,
  onSelectLocale,
  onToggleTheme,
  onEnterFreeApp,
  onOpenProApp,
  onSignOut,
  onSubmitKey,
  onOpenSupport,
  onOpenLegal,
}: SalesLandingProps) {
  const [keyInput, setKeyInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [keyError, setKeyError] = useState<string | null>(null);
  const [keySuccess, setKeySuccess] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const safeCheckoutUrl =
    config.proPlan.checkoutUrl && isValidHttpUrl(config.proPlan.checkoutUrl)
      ? config.proPlan.checkoutUrl
      : null;

  const rawTagline = config.tagline.trim();
  const isShortBrandCredit =
    rawTagline.length > 0 && (rawTagline.length < 22 || /^by\s+/i.test(rawTagline));
  const brandKicker = isShortBrandCredit ? rawTagline : null;
  const headline = rawTagline && !isShortBrandCredit ? rawTagline : t.sales.headline;

  const rawDescription = config.description.trim();
  const subtitle =
    rawDescription.length >= 38 ? rawDescription : t.sales.subtitle;
  const launchOfferLabel = config.proPlan.launchOfferLabel || t.sales.launchOfferLabel;
  const launchUrgencyText = config.proPlan.launchUrgencyText || t.sales.launchUrgencyText;
  const hasDiscount =
    Boolean(config.proPlan.originalPrice) &&
    config.proPlan.originalPrice.trim() !== config.proPlan.price.trim();

  async function handleKeySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setKeyError(null);
    setKeySuccess(false);
    const cleaned = keyInput.trim();
    if (!cleaned) {
      setKeyError(t.sales.keyInvalid);
      return;
    }

    setVerifying(true);
    try {
      const result = await onSubmitKey(cleaned);
      if (result.ok) {
        setKeySuccess(true);
        setKeyInput('');
      } else {
        setKeyError(result.error || t.sales.keyInvalid);
      }
    } finally {
      setVerifying(false);
    }
  }

  const navLinks = [
    { href: '#funcionalidades', label: t.nav.features },
    { href: '#comparativo', label: t.nav.comparison },
    { href: '#planos', label: t.nav.pricing },
    { href: '#duvidas', label: t.nav.faq },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F6F8] dark:bg-[#0B0C10] text-[#111216] dark:text-[#F4F5F7] transition-colors duration-200 overflow-x-hidden">
      {/* Standalone Top Header — NO sidebar on the sales landing page */}
      <header className="sticky top-0 z-30 bg-[#F6F6F8]/92 dark:bg-[#0B0C10]/90 backdrop-blur-md border-b border-[#E4E6EC] dark:border-[#1E222D]">
        <div className="max-w-6xl mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#topo"
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E1306C] rounded-lg"
          >
            <BrandMark />
            <span className="font-display text-lg font-bold tracking-tight text-[#111216] dark:text-white">
              {config.appName}
            </span>
          </a>

          <nav
            aria-label="Navegação do site"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5C6472] dark:text-[#9CA3B2]"
          >
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="hover:text-[#111216] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Flags Selector */}
            <div
              role="group"
              aria-label={t.controls.languageLabel}
              className="hidden sm:inline-flex items-center gap-0.5 p-1 bg-[#EAECEF] dark:bg-[#171A23] rounded-lg border border-[#E0E2E9] dark:border-[#242834]"
            >
              {LOCALE_OPTIONS.map((opt) => {
                const active = locale === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => onSelectLocale(opt.code)}
                    title={opt.label}
                    aria-label={opt.label}
                    aria-pressed={active}
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                      active ? 'bg-white dark:bg-[#262B37] shadow-xs' : 'opacity-65 hover:opacity-100'
                    }`}
                  >
                    <FlagIcon locale={opt.code} className="w-5 h-3.5" />
                  </button>
                );
              })}
            </div>

            {/* Theme Toggle */}
            <ThemeToggle
              theme={theme}
              onToggle={onToggleTheme}
              lightLabel={t.controls.switchToLight}
              darkLabel={t.controls.switchToDark}
            />

            {isPro ? (
              <div className="hidden sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenProApp}
                  className="px-4 py-2 text-xs font-semibold text-white brand-gradient hover:brightness-95 rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  {t.nav.openDashboard}
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  aria-label={t.nav.signOut}
                  className="px-3 py-2 text-xs font-medium text-[#5C6472] dark:text-[#9CA3B2] hover:text-[#111216] dark:hover:text-white border border-[#D4D7DF] dark:border-[#2A2E3B] rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {t.nav.signOut}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onEnterFreeApp}
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#111216] dark:bg-white dark:text-[#111216] hover:opacity-90 rounded-lg transition-opacity cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                {t.nav.signIn}
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label={mobileNavOpen ? t.nav.closeMenu : t.nav.openMenu}
              className="md:hidden min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-[#111216] dark:text-white hover:bg-[#EAECEF] dark:hover:bg-[#1A1D26] cursor-pointer"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileNavOpen && (
          <div className="md:hidden border-t border-[#E4E6EC] dark:border-[#1E222D] bg-white dark:bg-[#101218] px-4 py-4 space-y-4">
            <nav className="flex flex-col space-y-1">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileNavOpen(false)}
                  className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#343A46] dark:text-[#D3D7E0] hover:bg-[#F2F4F7] dark:hover:bg-[#1A1D26]"
                >
                  {link.label}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-2 pt-2 border-t border-[#ECEEF3] dark:border-[#232733]">
              <div
                role="group"
                aria-label={t.controls.languageLabel}
                className="inline-flex items-center gap-1 p-1 bg-[#F1F2F6] dark:bg-[#171A23] rounded-lg flex-1 justify-center"
              >
                {LOCALE_OPTIONS.map((opt) => {
                  const active = locale === opt.code;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => onSelectLocale(opt.code)}
                      aria-pressed={active}
                      className={`flex-1 py-1.5 px-2 rounded-md inline-flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer ${
                        active
                          ? 'bg-white dark:bg-[#262B37] text-[#111216] dark:text-white shadow-xs'
                          : 'text-[#5C6472] dark:text-[#9CA3B2]'
                      }`}
                    >
                      <FlagIcon locale={opt.code} className="w-4 h-3" />
                      <span>{opt.short}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {isPro ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    onOpenProApp();
                  }}
                  className="flex-1 min-h-[44px] rounded-xl brand-gradient text-white text-sm font-semibold cursor-pointer"
                >
                  {t.nav.openDashboard}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    onSignOut();
                  }}
                  className="min-h-[44px] px-4 rounded-xl border border-[#D4D7DF] dark:border-[#2A2E3B] text-sm font-medium text-[#343A46] dark:text-[#D3D7E0] cursor-pointer"
                >
                  {t.nav.signOut}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  onEnterFreeApp();
                }}
                className="w-full min-h-[44px] rounded-xl bg-[#111216] dark:bg-white text-white dark:text-[#111216] text-sm font-semibold cursor-pointer"
              >
                {t.nav.signIn}
              </button>
            )}
          </div>
        )}
      </header>

      <main
        id="topo"
        className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-24"
      >
        {/* Hero Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold tracking-wide brand-accent-text">
                {launchOfferLabel}
              </p>
              <p className="text-xs font-medium text-[#6B7280] dark:text-[#8E96A6]">
                {brandKicker ? `${brandKicker} · ${t.sales.eyebrow}` : t.sales.eyebrow}
              </p>
            </div>

            <h1 className="font-display text-[clamp(2.1rem,4.4vw,3.35rem)] font-bold leading-[1.08] tracking-tight text-[#111216] dark:text-white [text-wrap:balance]">
              {headline}
            </h1>

            <p className="text-base sm:text-lg text-[#5C6472] dark:text-[#9CA3B2] leading-relaxed max-w-[56ch]">
              {subtitle}
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              {isPro ? (
                <button
                  type="button"
                  onClick={onOpenProApp}
                  className="min-h-[50px] px-7 py-3 rounded-xl brand-gradient text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:brightness-95 transition-all cursor-pointer whitespace-nowrap"
                >
                  {t.sales.ctaOpenApp}
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <>
                  <a
                    href="#planos"
                    className="min-h-[50px] px-7 py-3 rounded-xl brand-gradient text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:brightness-95 transition-all whitespace-nowrap"
                  >
                    {t.sales.ctaPro} · {config.proPlan.currency} {config.proPlan.price}
                    {config.proPlan.billingPeriod}
                    <ArrowRight className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    onClick={onEnterFreeApp}
                    className="min-h-[50px] px-7 py-3 rounded-xl bg-white dark:bg-[#13151B] border border-[#D4D7DF] dark:border-[#2A2E3B] hover:bg-[#F6F6F8] dark:hover:bg-[#1B1E28] text-[#111216] dark:text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {t.sales.ctaFree}
                  </button>
                </>
              )}
            </div>

            <p className="text-xs text-[#6B7280] dark:text-[#8E96A6]">
              {!isPro && hasDiscount ? (
                <>
                  {t.sales.fromPricePrefix}{' '}
                  <span className="line-through tabular-nums">
                    {config.proPlan.currency} {config.proPlan.originalPrice}
                  </span>{' '}
                  · {launchUrgencyText}
                </>
              ) : (
                t.sales.deviceNote
              )}
            </p>
          </div>

          {/* Clean Product Preview Card */}
          <div className="lg:col-span-5">
            <div className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#ECEEF3] dark:border-[#232733]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <BrandMark size="sm" />
                  <span className="font-display text-sm font-semibold text-[#111216] dark:text-white truncate">
                    {config.appName}
                  </span>
                </div>
                <span className="text-xs font-medium text-[#5C6472] dark:text-[#9CA3B2] whitespace-nowrap">
                  {t.sales.previewMode}
                </span>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#5C6472] dark:text-[#9CA3B2]">
                  <span>{t.sales.previewTitle}</span>
                  <span className="font-mono tabular-nums">{t.sales.previewResolution}</span>
                </div>

                <div className="rounded-xl bg-[#0F1117] p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-lg brand-gradient inline-flex items-center justify-center shrink-0">
                      <Video className="w-5 h-5 text-white" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">
                        {t.sales.previewFormat}
                      </p>
                      <p className="text-xs text-[#9CA3B2] font-mono tabular-nums truncate">
                        {config.filePrefix}-video.mp4
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1.5 rounded-lg bg-white text-[#111216] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0">
                    <Download className="w-3.5 h-3.5" />
                    {t.sales.previewDownloadLabel}
                  </span>
                </div>

                <div className="space-y-2 pt-1">
                  {[t.sales.previewBatchRow1, t.sales.previewBatchRow2].map((label) => (
                    <div
                      key={label}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#F6F6F8] dark:bg-[#191C24] text-xs"
                    >
                      <span className="text-[#343A46] dark:text-[#D3D7E0] font-medium truncate">
                        {label}
                      </span>
                      <span className="text-[#16A34A] dark:text-[#4ADE80] font-semibold whitespace-nowrap shrink-0">
                        {t.sales.previewBatchReady}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Funcionalidades / Benefits */}
        <section id="funcionalidades" className="scroll-mt-24 space-y-10">
          <div className="max-w-2xl space-y-2 border-b border-[#E4E6EC] dark:border-[#242834] pb-5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111216] dark:text-white">
              {t.sales.benefitsTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#5C6472] dark:text-[#9CA3B2]">
              {t.sales.benefitsSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-9">
            {t.sales.benefits.map((item, idx) => (
              <div key={item.title} className="space-y-2.5">
                <div>
                  {idx === 0 && <Video className="w-5 h-5 brand-accent-text" />}
                  {idx === 1 && <Layers className="w-5 h-5 brand-accent-text" />}
                  {idx === 2 && <Smartphone className="w-5 h-5 brand-accent-text" />}
                  {idx === 3 && <Download className="w-5 h-5 brand-accent-text" />}
                  {idx === 4 && <ShieldCheck className="w-5 h-5 brand-accent-text" />}
                  {idx === 5 && <KeyRound className="w-5 h-5 brand-accent-text" />}
                </div>
                <h3 className="font-display text-base font-semibold text-[#111216] dark:text-white">
                  {item.title}
                </h3>
                <p className="text-sm text-[#5C6472] dark:text-[#9CA3B2] leading-relaxed">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Comparativo: Gratuito vs Pro */}
        <section id="comparativo" className="scroll-mt-24 space-y-6">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111216] dark:text-white">
              {t.sales.comparisonTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#5C6472] dark:text-[#9CA3B2]">
              {t.sales.comparisonSubtitle}
            </p>
          </div>

          <div className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[540px]">
              <thead>
                <tr className="border-b border-[#ECEEF3] dark:border-[#232733] text-xs font-semibold text-[#6B7280] dark:text-[#8E96A6]">
                  <th className="py-4 px-5">{t.sales.comparisonColFeature}</th>
                  <th className="py-4 px-5 text-center">{t.sales.comparisonColFree}</th>
                  <th className="py-4 px-5 text-center brand-accent-text">
                    {t.sales.comparisonColPro}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F2F6] dark:divide-[#1E222D] text-sm">
                {t.sales.comparisonRows.map((row) => (
                  <tr
                    key={row.label}
                    className="hover:bg-[#F9FAFB] dark:hover:bg-[#181B23] transition-colors"
                  >
                    <td className="py-3.5 px-5 font-medium text-[#111216] dark:text-[#F4F5F7]">
                      {row.label}
                    </td>
                    <td className="py-3.5 px-5 text-center text-[#5C6472] dark:text-[#9CA3B2]">
                      {row.free}
                    </td>
                    <td className="py-3.5 px-5 text-center font-semibold text-[#111216] dark:text-white">
                      {row.pro}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Pricing & Checkout */}
        <section id="planos" className="scroll-mt-24 space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111216] dark:text-white">
              {t.sales.pricingTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#5C6472] dark:text-[#9CA3B2]">
              {t.sales.pricingSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {/* Free Plan */}
            <div className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-8">
              <div className="space-y-5">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#111216] dark:text-white">
                    {t.sales.freePlanName}
                  </h3>
                  <p className="text-sm text-[#5C6472] dark:text-[#9CA3B2] mt-1">
                    {t.sales.freePlanDesc}
                  </p>
                </div>

                <p className="flex items-baseline gap-1 font-display">
                  <span className="text-4xl font-bold text-[#111216] dark:text-white tabular-nums">
                    {t.sales.freePlanPrice}
                  </span>
                  <span className="text-sm text-[#5C6472] dark:text-[#9CA3B2]">
                    {t.sales.freePlanPeriod}
                  </span>
                </p>

                <ul className="space-y-3 pt-4 border-t border-[#ECEEF3] dark:border-[#232733]">
                  {t.sales.freeFeatures.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-2.5 text-sm text-[#343A46] dark:text-[#D3D7E0]"
                    >
                      <Check className="w-4 h-4 text-[#6B7280] dark:text-[#8E96A6] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={onEnterFreeApp}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl border border-[#D4D7DF] dark:border-[#2F3443] hover:bg-[#F6F6F8] dark:hover:bg-[#1B1E28] text-sm font-semibold text-[#111216] dark:text-white transition-colors cursor-pointer"
              >
                {t.sales.freePlanCta}
              </button>
            </div>

            {/* Pro Plan */}
            <div className="bg-white dark:bg-[#13151B] border-2 border-[#E1306C] rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-8">
              <div className="space-y-5">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold tracking-wide brand-accent-text">
                    {launchOfferLabel}
                  </p>
                  <h3 className="font-display text-lg font-semibold text-[#111216] dark:text-white">
                    {t.sales.proPlanName}
                  </h3>
                  <p className="text-sm text-[#5C6472] dark:text-[#9CA3B2]">
                    {t.sales.proPlanDesc}
                  </p>
                </div>

                <div className="space-y-1">
                  {hasDiscount && (
                    <p className="text-xs text-[#6B7280] dark:text-[#8E96A6] tabular-nums">
                      {t.sales.fromPricePrefix}{' '}
                      <span className="line-through">
                        {config.proPlan.currency} {config.proPlan.originalPrice}
                        {config.proPlan.billingPeriod}
                      </span>
                    </p>
                  )}
                  <p className="flex items-baseline gap-1 font-display">
                    <span className="text-4xl font-bold text-[#111216] dark:text-white tabular-nums">
                      {config.proPlan.currency} {config.proPlan.price}
                    </span>
                    <span className="text-sm text-[#5C6472] dark:text-[#9CA3B2]">
                      {config.proPlan.billingPeriod}
                    </span>
                  </p>
                  <p className="text-xs text-[#5C6472] dark:text-[#9CA3B2] leading-relaxed">
                    {launchUrgencyText}
                  </p>
                </div>

                <ul className="space-y-3 pt-4 border-t border-[#ECEEF3] dark:border-[#232733]">
                  {t.sales.proFeatures.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-2.5 text-sm text-[#111216] dark:text-[#F4F5F7]"
                    >
                      <Check className="w-4 h-4 brand-accent-text shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {isPro ? (
                <button
                  type="button"
                  onClick={onOpenProApp}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl brand-gradient text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:brightness-95 transition-all cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  {t.sales.proPlanActive}
                </button>
              ) : safeCheckoutUrl ? (
                <a
                  href={safeCheckoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl brand-gradient text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:brightness-95 transition-all"
                >
                  {t.sales.proPlanCta}
                  <ExternalLink className="w-4 h-4" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={onOpenSupport}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl brand-gradient text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:brightness-95 transition-all cursor-pointer"
                >
                  {t.sales.proPlanCta}
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Access Key Unlock Card */}
          <div
            id="ativar-chave"
            className="scroll-mt-24 bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-6 sm:p-8"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-6 space-y-1.5">
                <h3 className="font-display text-lg font-semibold text-[#111216] dark:text-white flex items-center gap-2">
                  <KeyRound className="w-5 h-5 brand-accent-text shrink-0" />
                  {t.sales.keyBoxTitle}
                </h3>
                <p className="text-sm text-[#5C6472] dark:text-[#9CA3B2] leading-relaxed">
                  {t.sales.keyBoxSubtitle}
                </p>
              </div>

              <div className="lg:col-span-6 space-y-2.5">
                <form onSubmit={handleKeySubmit} className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={keyInput}
                    onChange={(e) => {
                      setKeyInput(e.target.value);
                      setKeyError(null);
                    }}
                    placeholder={t.sales.keyPlaceholder}
                    aria-label={t.sales.keyPlaceholder}
                    autoComplete="off"
                    className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#F6F6F8] dark:bg-[#191C24] border border-[#D4D7DF] dark:border-[#2A2E3B] text-sm font-mono text-[#111216] dark:text-white placeholder:text-[#9CA3B2] dark:placeholder:text-[#666E80] focus:outline-none focus:border-[#E1306C]"
                  />
                  <button
                    type="submit"
                    disabled={verifying}
                    className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#111216] dark:bg-white text-white dark:text-[#111216] text-sm font-semibold hover:opacity-90 disabled:opacity-70 transition-opacity inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {verifying ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        {t.sales.keyVerifying}
                      </>
                    ) : (
                      t.sales.keySubmit
                    )}
                  </button>
                </form>

                {keyError && (
                  <p role="alert" className="text-xs text-[#B42318] dark:text-[#FCA5A5]">
                    {keyError}
                  </p>
                )}
                {keySuccess && (
                  <p role="status" className="text-xs text-[#16A34A] dark:text-[#4ADE80]">
                    {t.sales.keySuccess}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Accordion */}
        <section id="duvidas" className="scroll-mt-24 space-y-6">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111216] dark:text-white">
              {t.sales.faqTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#5C6472] dark:text-[#9CA3B2]">
              {t.sales.faqSubtitle}
            </p>
          </div>

          <div className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl divide-y divide-[#ECEEF3] dark:divide-[#232733]">
            {t.sales.faqs.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={faq.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#F9FAFB] dark:hover:bg-[#181B23] transition-colors cursor-pointer"
                  >
                    <span className="text-sm sm:text-[15px] font-semibold text-[#111216] dark:text-white">
                      {faq.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#5C6472] dark:text-[#9CA3B2] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm text-[#5C6472] dark:text-[#9CA3B2] leading-relaxed">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Full Footer with Disclaimer, Privacy, Terms, and Support */}
      <footer className="border-t border-[#E4E6EC] dark:border-[#1E222D] bg-white dark:bg-[#0F1117] transition-colors">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 text-xs text-[#6B7280] dark:text-[#8E96A6]">
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-2 flex-wrap">
              <BrandMark size="sm" />
              <span className="font-display font-semibold text-[#111216] dark:text-white">
                {config.appName}
              </span>
              <span aria-hidden="true">·</span>
              <span>{config.footerNote || t.footer.tagline}</span>
            </p>
            <p>{t.footer.rightsNote}</p>
          </div>

          <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 font-medium">
            <button
              type="button"
              onClick={() => onOpenLegal('disclaimer')}
              className="hover:text-[#111216] dark:hover:text-white transition-colors cursor-pointer"
            >
              {t.legal.disclaimerLink}
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="hover:text-[#111216] dark:hover:text-white transition-colors cursor-pointer"
            >
              {t.legal.privacyLink}
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="hover:text-[#111216] dark:hover:text-white transition-colors cursor-pointer"
            >
              {t.legal.termsLink}
            </button>
            <button
              type="button"
              onClick={onOpenSupport}
              className="hover:text-[#111216] dark:hover:text-white transition-colors cursor-pointer"
            >
              {t.footer.supportLabel}
            </button>
          </nav>
        </div>
      </footer>
    </div>
  );
}
