import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Check,
  Cloud,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Music2,
  Plug,
  Trash2,
} from 'lucide-react';
import type {
  ApifyVerifyResponse,
  AppLocale,
  ScrapeCreatorsVerifyResponse,
} from '../../shared/types.ts';
import type { Translations } from '../i18n/translations.ts';
import { safeReadJson } from '../utils/format.ts';
import { ConfirmModal } from './ConfirmModal.tsx';

interface IntegrationsViewProps {
  apiKey: string;
  creditsRemaining: number | null;
  apifyToken: string;
  apifyUsername: string | null;
  cloudSyncActive: boolean;
  locale: AppLocale;
  t: Translations;
  onSaveKey: (key: string, credits: number | null) => void;
  onRemoveKey: () => void;
  onSaveApifyToken: (token: string, username: string | null) => void;
  onRemoveApifyToken: () => void;
  onOpenAccount: () => void;
}

const SCRAPECREATORS_SIGNUP_URL = 'https://scrapecreators.com/';
const SCRAPECREATORS_MCP_DOCS_URL = 'https://docs.scrapecreators.com/integrations/mcp';
const APIFY_SIGNUP_URL = 'https://console.apify.com/settings/integrations';
const APIFY_ACTOR_URL = 'https://apify.com/memo23/instagram-audio-scraper';

const APIFY_COPY = {
  'pt-BR': {
    heading: 'Apify — Instagram Audio Scraper (memo23)',
    desc: 'Conecte seu token pessoal da Apify para consultar faixas, capa, artista e opções avançadas de áudio usando o ator memo23~instagram-audio-scraper.',
    connected: 'Apify conectada',
    disconnected: 'Não conectada',
    label: 'Token da API Apify',
    placeholder: 'apify_api_...',
    save: 'Validar e salvar',
    saving: 'Validando...',
    remove: 'Remover token',
    emptyError: 'Cole seu token da Apify antes de salvar.',
    savedNotice: 'Token da Apify validado e salvo!',
    removedNotice: 'Token da Apify removido.',
    confirmTitle: 'Remover token da Apify?',
    confirmBody: 'O token será removido deste navegador e da sua nuvem (se estiver conectado).',
    confirmBtn: 'Remover',
    tokenLink: 'Obter token na Apify',
    actorLink: 'Ver ator memo23',
    privacy:
      'Seu token é enviado apenas no cabeçalho HTTPS para consultar a Apify e nunca fica exposto no código.',
    syncActive: 'Sincronizado na sua conta Firebase',
    syncLocal: 'Salvo neste navegador — entre na sua conta para sincronizar em nuvem',
    accountCta: 'Conectar conta',
    userLabel: (u: string) => `Conta @${u}`,
  },
  en: {
    heading: 'Apify — Instagram Audio Scraper (memo23)',
    desc: 'Connect your personal Apify token to look up track metadata, cover art, artist, and audio options using memo23~instagram-audio-scraper.',
    connected: 'Apify connected',
    disconnected: 'Not connected',
    label: 'Apify API Token',
    placeholder: 'apify_api_...',
    save: 'Verify & save',
    saving: 'Verifying...',
    remove: 'Remove token',
    emptyError: 'Paste your Apify token before saving.',
    savedNotice: 'Apify token verified and saved!',
    removedNotice: 'Apify token removed.',
    confirmTitle: 'Remove Apify token?',
    confirmBody: 'Your token will be removed from this browser and from cloud sync (if signed in).',
    confirmBtn: 'Remove',
    tokenLink: 'Get Apify token',
    actorLink: 'View memo23 actor',
    privacy: 'Your token is sent only via HTTPS header to query Apify and is never hardcoded.',
    syncActive: 'Synced with your Firebase account',
    syncLocal: 'Saved locally — sign in to sync across devices',
    accountCta: 'Sign in',
    userLabel: (u: string) => `Account @${u}`,
  },
  es: {
    heading: 'Apify — Instagram Audio Scraper (memo23)',
    desc: 'Conecta tu token personal de Apify para consultar pistas, portada, artista y opciones de audio con el actor memo23~instagram-audio-scraper.',
    connected: 'Apify conectada',
    disconnected: 'No conectada',
    label: 'Token de API Apify',
    placeholder: 'apify_api_...',
    save: 'Validar y guardar',
    saving: 'Validando...',
    remove: 'Quitar token',
    emptyError: 'Pega tu token de Apify antes de guardar.',
    savedNotice: '¡Token de Apify validado y guardado!',
    removedNotice: 'Token de Apify eliminado.',
    confirmTitle: '¿Quitar token de Apify?',
    confirmBody: 'El token se eliminará de este navegador y de tu nube (si iniciaste sesión).',
    confirmBtn: 'Quitar',
    tokenLink: 'Obtener token en Apify',
    actorLink: 'Ver actor memo23',
    privacy: 'Tu token solo se envía por cabecera HTTPS para consultar Apify y nunca se expone.',
    syncActive: 'Sincronizado con tu cuenta Firebase',
    syncLocal: 'Guardado localmente — inicia sesión para sincronizar',
    accountCta: 'Iniciar sesión',
    userLabel: (u: string) => `Cuenta @${u}`,
  },
} as const;

function maskApiKey(key: string): string {
  const trimmed = key.trim();
  if (trimmed.length <= 6) return '••••••';
  return `••••••••${trimmed.slice(-4)}`;
}

export function IntegrationsView({
  apiKey,
  creditsRemaining,
  apifyToken,
  apifyUsername,
  cloudSyncActive,
  locale,
  t,
  onSaveKey,
  onRemoveKey,
  onSaveApifyToken,
  onRemoveApifyToken,
  onOpenAccount,
}: IntegrationsViewProps) {
  const apifyCopy = APIFY_COPY[locale];

  // ScrapeCreators state
  const [inputValue, setInputValue] = useState(apiKey);
  const [showSecret, setShowSecret] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);

  // Apify state
  const [apifyInput, setApifyInput] = useState(apifyToken);
  const [showApifySecret, setShowApifySecret] = useState(false);
  const [verifyingApify, setVerifyingApify] = useState(false);
  const [apifyError, setApifyError] = useState<string | null>(null);
  const [apifyNotice, setApifyNotice] = useState<string | null>(null);
  const [confirmApifyRemove, setConfirmApifyRemove] = useState(false);

  useEffect(() => {
    setInputValue(apiKey);
  }, [apiKey]);

  useEffect(() => {
    setApifyInput(apifyToken);
  }, [apifyToken]);

  const isConnected = Boolean(apiKey.trim());
  const isApifyConnected = Boolean(apifyToken.trim());

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);
    setStatusNotice(null);

    const cleaned = inputValue.trim();
    if (!cleaned) {
      setErrorMsg(t.integrations.emptyKeyError);
      return;
    }

    setVerifying(true);
    try {
      const response = await fetch('/api/integrations/scrapecreators/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: cleaned }),
      });

      if (response.status === 405) {
        setErrorMsg(t.error.apiUnavailable);
        return;
      }

      const payload = await safeReadJson<ScrapeCreatorsVerifyResponse>(response);
      if (!payload || !response.ok || !payload.ok) {
        setErrorMsg(payload?.error || (response.ok ? t.error.apiUnavailable : t.error.fallback));
        return;
      }

      onSaveKey(cleaned, payload.creditsRemaining);
      setStatusNotice(t.integrations.savedNotice);
    } catch {
      setErrorMsg(t.error.networkError);
    } finally {
      setVerifying(false);
    }
  }

  async function handleApifySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setApifyError(null);
    setApifyNotice(null);

    const cleaned = apifyInput.trim();
    if (!cleaned) {
      setApifyError(apifyCopy.emptyError);
      return;
    }

    setVerifyingApify(true);
    try {
      const response = await fetch('/api/integrations/apify/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: cleaned }),
      });

      if (response.status === 405) {
        setApifyError(t.error.apiUnavailable);
        return;
      }

      const payload = await safeReadJson<ApifyVerifyResponse>(response);
      if (!payload || !response.ok || !payload.ok) {
        setApifyError(payload?.error || (response.ok ? t.error.apiUnavailable : t.error.fallback));
        return;
      }

      onSaveApifyToken(cleaned, payload.username ?? null);
      setApifyNotice(apifyCopy.savedNotice);
    } catch {
      setApifyError(t.error.networkError);
    } finally {
      setVerifyingApify(false);
    }
  }

  function handleRemove() {
    onRemoveKey();
    setInputValue('');
    setErrorMsg(null);
    setStatusNotice(t.integrations.removedNotice);
  }

  function handleRemoveApify() {
    onRemoveApifyToken();
    setApifyInput('');
    setApifyError(null);
    setApifyNotice(apifyCopy.removedNotice);
  }

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111216] dark:text-white flex items-center gap-2.5">
          <Plug className="w-6 h-6 brand-accent-text shrink-0" />
          {t.integrations.title}
        </h1>
        <p className="text-sm sm:text-[15px] text-[#5C6472] dark:text-[#9CA3B2] max-w-[65ch] leading-relaxed">
          {t.integrations.subtitle}
        </p>
      </div>

      {/* Cloud Sync Banner */}
      <div className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p
          className={`text-xs font-semibold inline-flex items-center gap-2 ${
            cloudSyncActive
              ? 'text-[#16A34A] dark:text-[#4ADE80]'
              : 'text-[#5C6472] dark:text-[#9CA3B2]'
          }`}
        >
          <Cloud className="w-4 h-4 shrink-0" />
          {cloudSyncActive ? apifyCopy.syncActive : apifyCopy.syncLocal}
        </p>
        {!cloudSyncActive && (
          <button
            type="button"
            onClick={onOpenAccount}
            className="min-h-[34px] px-3.5 py-1.5 rounded-lg border border-[#D4D7DF] dark:border-[#2F3443] hover:border-[#E1306C] text-xs font-semibold text-[#111216] dark:text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            {apifyCopy.accountCta}
          </button>
        )}
      </div>

      {/* Apify Credential Card */}
      <div className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#ECEEF3] dark:border-[#232733]">
          <div className="space-y-1">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#111216] dark:text-white flex items-center gap-2">
              <Music2 className="w-4.5 h-4.5 brand-accent-text shrink-0" />
              {apifyCopy.heading}
            </h2>
            <p className="text-xs sm:text-sm text-[#5C6472] dark:text-[#9CA3B2] max-w-[65ch]">
              {apifyCopy.desc}
            </p>
            <p
              className={`text-xs font-semibold pt-1 ${
                isApifyConnected
                  ? 'text-[#16A34A] dark:text-[#4ADE80]'
                  : 'text-[#6B7280] dark:text-[#8E96A6]'
              }`}
            >
              {isApifyConnected ? apifyCopy.connected : apifyCopy.disconnected}
              {isApifyConnected && (
                <span className="ml-2 font-mono font-normal text-[#6B7280] dark:text-[#8E96A6]">
                  {maskApiKey(apifyToken)}
                  {apifyUsername ? ` · ${apifyCopy.userLabel(apifyUsername)}` : ''}
                </span>
              )}
            </p>
          </div>

          {isApifyConnected && (
            <button
              type="button"
              onClick={() => setConfirmApifyRemove(true)}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#D4D7DF] dark:border-[#2F3443] hover:border-[#B42318] hover:text-[#B42318] dark:hover:text-[#FCA5A5] text-xs font-semibold text-[#5C6472] dark:text-[#9CA3B2] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {apifyCopy.remove}
            </button>
          )}
        </div>

        <form onSubmit={handleApifySubmit} className="space-y-4">
          <div className="space-y-2">
            <label
              htmlFor="apify-token-input"
              className="text-xs font-semibold text-[#343A46] dark:text-[#D3D7E0] flex items-center gap-1.5"
            >
              <KeyRound className="w-3.5 h-3.5 brand-accent-text" />
              {apifyCopy.label}
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1 min-w-0">
                <input
                  id="apify-token-input"
                  type={showApifySecret ? 'text' : 'password'}
                  value={apifyInput}
                  onChange={(e) => {
                    setApifyInput(e.target.value);
                    setApifyError(null);
                    setApifyNotice(null);
                  }}
                  placeholder={apifyCopy.placeholder}
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full min-h-[46px] pl-4 pr-12 rounded-xl bg-[#F6F6F8] dark:bg-[#191C24] border border-[#D4D7DF] dark:border-[#2A2E3B] text-sm font-mono text-[#111216] dark:text-white placeholder:text-[#9CA3B2] dark:placeholder:text-[#666E80] focus:outline-none focus:border-[#E1306C]"
                />
                <button
                  type="button"
                  onClick={() => setShowApifySecret((prev) => !prev)}
                  aria-label={showApifySecret ? t.integrations.hideKey : t.integrations.showKey}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg text-[#6B7280] dark:text-[#8E96A6] hover:text-[#111216] dark:hover:text-white cursor-pointer"
                >
                  {showApifySecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <button
                type="submit"
                disabled={verifyingApify}
                className="min-h-[46px] px-6 py-2.5 rounded-xl brand-gradient text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:brightness-95 disabled:opacity-70 transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                {verifyingApify ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {apifyCopy.saving}
                  </>
                ) : (
                  apifyCopy.save
                )}
              </button>
            </div>
          </div>

          {apifyError && (
            <p
              role="alert"
              className="text-xs text-[#B42318] dark:text-[#FCA5A5] bg-[#FEF3F2] dark:bg-[#2A1517] border border-[#FECDCA] dark:border-[#5E2326] rounded-lg px-3.5 py-2.5"
            >
              {apifyError}
            </p>
          )}
          {apifyNotice && (
            <p
              role="status"
              className="text-xs text-[#16A34A] dark:text-[#4ADE80] inline-flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              {apifyNotice}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-[#6B7280] dark:text-[#8E96A6]">{apifyCopy.privacy}</p>
            <div className="flex flex-wrap gap-2">
              <a
                href={APIFY_SIGNUP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#111216] dark:bg-white text-white dark:text-[#111216] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 whitespace-nowrap"
              >
                {apifyCopy.tokenLink}
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href={APIFY_ACTOR_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#D4D7DF] dark:border-[#2F3443] text-xs font-semibold text-[#343A46] dark:text-[#D3D7E0] inline-flex items-center gap-1.5 hover:bg-[#F6F6F8] dark:hover:bg-[#1B1E28] whitespace-nowrap"
              >
                {apifyCopy.actorLink}
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </form>
      </div>

      {/* ScrapeCreators Credential Form Card */}
      <div className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-5 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#ECEEF3] dark:border-[#232733]">
          <div className="space-y-0.5">
            <p className="font-display text-base font-bold text-[#111216] dark:text-white">
              ScrapeCreators
            </p>
            <p
              className={`text-xs font-semibold ${
                isConnected
                  ? 'text-[#16A34A] dark:text-[#4ADE80]'
                  : 'text-[#6B7280] dark:text-[#8E96A6]'
              }`}
            >
              {isConnected ? t.integrations.statusConnected : t.integrations.statusDisconnected}
              {isConnected && (
                <span className="ml-2 font-mono font-normal text-[#6B7280] dark:text-[#8E96A6]">
                  {maskApiKey(apiKey)}
                  {creditsRemaining !== null ? ` · ${t.integrations.creditsLabel(creditsRemaining)}` : ''}
                </span>
              )}
            </p>
          </div>

          {isConnected && (
            <button
              type="button"
              onClick={() => setConfirmRemoveOpen(true)}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#D4D7DF] dark:border-[#2F3443] hover:border-[#B42318] hover:text-[#B42318] dark:hover:text-[#FCA5A5] text-xs font-semibold text-[#5C6472] dark:text-[#9CA3B2] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t.integrations.removeButton}
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label
              htmlFor="scrapecreators-key-input"
              className="text-xs font-semibold text-[#343A46] dark:text-[#D3D7E0] flex items-center gap-1.5"
            >
              <KeyRound className="w-3.5 h-3.5 brand-accent-text" />
              {t.integrations.keyLabel}
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1 min-w-0">
                <input
                  id="scrapecreators-key-input"
                  type={showSecret ? 'text' : 'password'}
                  value={inputValue}
                  onChange={(e) => {
                    setInputValue(e.target.value);
                    setErrorMsg(null);
                    setStatusNotice(null);
                  }}
                  placeholder={t.integrations.keyPlaceholder}
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full min-h-[46px] pl-4 pr-12 rounded-xl bg-[#F6F6F8] dark:bg-[#191C24] border border-[#D4D7DF] dark:border-[#2A2E3B] text-sm font-mono text-[#111216] dark:text-white placeholder:text-[#9CA3B2] dark:placeholder:text-[#666E80] focus:outline-none focus:border-[#E1306C]"
                />
                <button
                  type="button"
                  onClick={() => setShowSecret((prev) => !prev)}
                  aria-label={showSecret ? t.integrations.hideKey : t.integrations.showKey}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg text-[#6B7280] dark:text-[#8E96A6] hover:text-[#111216] dark:hover:text-white cursor-pointer"
                >
                  {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <button
                type="submit"
                disabled={verifying}
                className="min-h-[46px] px-6 py-2.5 rounded-xl brand-gradient text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:brightness-95 disabled:opacity-70 transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                {verifying ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {t.integrations.savingButton}
                  </>
                ) : (
                  t.integrations.saveButton
                )}
              </button>
            </div>
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="text-xs text-[#B42318] dark:text-[#FCA5A5] bg-[#FEF3F2] dark:bg-[#2A1517] border border-[#FECDCA] dark:border-[#5E2326] rounded-lg px-3.5 py-2.5"
            >
              {errorMsg}
            </p>
          )}
          {statusNotice && (
            <p
              role="status"
              className="text-xs text-[#16A34A] dark:text-[#4ADE80] inline-flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              {statusNotice}
            </p>
          )}

          <p className="text-xs text-[#6B7280] dark:text-[#8E96A6] leading-relaxed">
            {t.integrations.privacyNote}
          </p>
        </form>
      </div>

      {/* Benefits & Sign Up Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#111216] dark:text-white">
            {t.integrations.benefitsTitle}
          </h2>
          <ul className="space-y-2.5">
            {t.integrations.benefits.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-sm text-[#343A46] dark:text-[#D3D7E0]"
              >
                <Check className="w-4 h-4 brand-accent-text shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <h2 className="font-display text-base font-semibold text-[#111216] dark:text-white">
              {t.integrations.noKeyTitle}
            </h2>
            <p className="text-sm text-[#5C6472] dark:text-[#9CA3B2] leading-relaxed">
              {t.integrations.noKeyBody}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <a
              href={SCRAPECREATORS_SIGNUP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#111216] dark:bg-white text-white dark:text-[#111216] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              {t.integrations.signupCta}
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href={SCRAPECREATORS_MCP_DOCS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#D4D7DF] dark:border-[#2F3443] hover:bg-[#F6F6F8] dark:hover:bg-[#1B1E28] text-xs font-semibold text-[#343A46] dark:text-[#D3D7E0] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              {t.integrations.docsCta}
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmRemoveOpen}
        title={t.confirm.removeKeyTitle}
        body={t.confirm.removeKeyBody}
        confirmLabel={t.confirm.removeKeyConfirm}
        cancelLabel={t.confirm.cancel}
        onCancel={() => setConfirmRemoveOpen(false)}
        onConfirm={() => {
          setConfirmRemoveOpen(false);
          handleRemove();
        }}
      />

      <ConfirmModal
        open={confirmApifyRemove}
        title={apifyCopy.confirmTitle}
        body={apifyCopy.confirmBody}
        confirmLabel={apifyCopy.confirmBtn}
        cancelLabel={t.confirm.cancel}
        onCancel={() => setConfirmApifyRemove(false)}
        onConfirm={() => {
          setConfirmApifyRemove(false);
          handleRemoveApify();
        }}
      />
    </section>
  );
}
