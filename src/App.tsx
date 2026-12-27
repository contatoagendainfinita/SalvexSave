import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ClipboardPaste,
  Download,
  ExternalLink,
  HelpCircle,
  History,
  Home,
  Info,
  KeyRound,
  Layers,
  LifeBuoy,
  Loader2,
  LogOut,
  Menu,
  Music2,
  Plug,
  UserCheck,
  UserCircle2,
  Video,
  X,
} from 'lucide-react';
import type {
  AppLocale,
  AppView,
  DownloadHistoryEntry,
  DownloaderTab,
  ExtractErrorPayload,
  ExtractedPost,
  ExtractedProfile,
  PublicAppConfig,
  ThemePreference,
  VerifyKeyResponse,
} from '../shared/types.ts';
import { AccountView } from './components/AccountView.tsx';
import { AudioPreviewModal } from './components/AudioPreviewModal.tsx';
import { AudioView } from './components/AudioView.tsx';
import { BatchDownloader } from './components/BatchDownloader.tsx';
import { BrandMark } from './components/BrandMark.tsx';
import { useFirebase } from './components/FirebaseContext.tsx';
import { FlagIcon } from './components/FlagIcon.tsx';
import { HistorySection } from './components/HistorySection.tsx';
import { IntegrationsView } from './components/IntegrationsView.tsx';
import { LegalModal } from './components/LegalModal.tsx';
import type { LegalDocType } from './components/LegalModal.tsx';
import { MediaResult } from './components/MediaResult.tsx';
import { ProfileResult } from './components/ProfileResult.tsx';
import { SalesLanding } from './components/SalesLanding.tsx';
import { SupportModal } from './components/SupportModal.tsx';
import { ThemeToggle } from './components/ThemeToggle.tsx';
import { ToastHost } from './components/ToastHost.tsx';
import type { ToastItem, ToastTone } from './components/ToastHost.tsx';
import { LOCALE_OPTIONS, TRANSLATIONS } from './i18n/translations.ts';
import { extractMp3FromMediaToken, triggerBlobDownload } from './utils/audioExtractor.ts';
import type { AudioExtractionResult, AudioExtractionStage } from './utils/audioExtractor.ts';
import {
  DEFAULT_REFERENCE_URL,
  buildHistoryEntry,
  formatShortReference,
  isValidHttpUrl,
  loadHistory,
  safeReadJson,
  saveHistory,
} from './utils/format.ts';

const LANG_STORAGE_KEY = 'riosave_lang_v1';
const THEME_STORAGE_KEY = 'riosave_theme_v1';
const SC_KEY_STORAGE_KEY = 'salvex_sc_key_v1';
const APIFY_TOKEN_STORAGE_KEY = 'salvex_apify_token_v1';

function readStoredScKey(): string {
  try {
    return window.localStorage.getItem(SC_KEY_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function readStoredApifyToken(): string {
  try {
    return window.localStorage.getItem(APIFY_TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

const FALLBACK_CONFIG: PublicAppConfig = {
  appName: 'Salvex Save',
  tagline: '',
  description: '',
  filePrefix: 'salvex',
  supportEmail: 'contato@salvex.site',
  supportWhatsapp: '',
  supportUrl: '',
  footerNote: '',
  defaultLang: 'pt-BR',
  defaultTheme: 'light',
  accentColor: '#E1306C',
  accentSecondary: '#8134AF',
  accentWarm: '#F58529',
  referenceUrl: DEFAULT_REFERENCE_URL,
  referenceProfile: 'https://www.instagram.com/gustavosalvador.r/',
  autoLoadReference: true,
  showHistory: true,
  showHowItWorks: true,
  maxBatchUrls: 10,
  proPlan: {
    price: '9,99',
    originalPrice: '29,90',
    currency: 'R$',
    billingPeriod: '/mês',
    launchOfferLabel: '',
    launchUrgencyText: '',
    checkoutUrl: '',
  },
  freeAds: {
    enabled: true,
    title: '',
    text: '',
    url: '',
  },
  accessKeyConfigured: true,
};

function parseClientUsername(raw: string): string | null {
  const cleaned = raw.trim().replace(/^@+/, '');
  if (!cleaned) return null;
  if (/^[A-Za-z0-9._]{1,30}$/.test(cleaned)) {
    return cleaned.toLowerCase();
  }
  try {
    const withProto = /^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`;
    const parsed = new URL(withProto);
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (parts[0]?.toLowerCase() === 'stories' && parts[1]) {
      return parts[1].toLowerCase();
    }
    if (parts[0] && !['p', 'reel', 'reels', 'tv', 's', 'explore', 'accounts'].includes(parts[0].toLowerCase())) {
      return parts[0].toLowerCase();
    }
  } catch {
    return null;
  }
  return null;
}

function looksLikePostUrl(raw: string): boolean {
  return /instagram\.com\/(?:p|reel|reels|tv|share)\//i.test(raw) || /instagr\.am\//i.test(raw);
}

function looksLikeStoryUrl(raw: string): boolean {
  return /instagram\.com\/(?:stories|s)\//i.test(raw);
}

function looksLikeAudioUrl(raw: string): boolean {
  return /instagram\.com\/reels?\/audio\//i.test(raw);
}

function readStoredLocale(): AppLocale | null {
  try {
    const value = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (value === 'pt-BR' || value === 'en' || value === 'es') return value;
  } catch {
    // Ignore storage read errors.
  }
  return null;
}

function readStoredTheme(): 'light' | 'dark' | null {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (value === 'light' || value === 'dark') return value;
  } catch {
    // Ignore storage read errors.
  }
  return null;
}

function resolveTheme(preference: ThemePreference): 'light' | 'dark' {
  if (preference === 'dark') return 'dark';
  if (preference === 'light') return 'light';
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

function applyBrandVariables(config: PublicAppConfig): void {
  const root = document.documentElement;
  root.style.setProperty('--brand-accent', config.accentColor);
  root.style.setProperty('--brand-secondary', config.accentSecondary);
  root.style.setProperty('--brand-warm', config.accentWarm);
}

function ResultSkeleton({ ariaLabel }: { ariaLabel: string }) {
  return (
    <div
      aria-busy="true"
      aria-label={ariaLabel}
      className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl overflow-hidden"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 bg-[#0F1117] p-6">
          <div className="w-full min-h-[340px] max-h-[460px] aspect-[9/16] mx-auto rounded-xl bg-[#1D212B] animate-pulse" />
        </div>
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-8">
          <div className="space-y-6">
            <div className="flex items-center gap-3.5 pb-5 border-b border-[#ECEEF3] dark:border-[#232733]">
              <div className="w-11 h-11 rounded-full bg-[#E8EAF0] dark:bg-[#232733] animate-pulse shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="h-4 w-36 bg-[#E8EAF0] dark:bg-[#232733] rounded animate-pulse" />
                <div className="h-3 w-56 bg-[#F1F2F6] dark:bg-[#1C1F2A] rounded animate-pulse" />
              </div>
            </div>
            <div className="space-y-2.5">
              <div className="h-3.5 w-full bg-[#F1F2F6] dark:bg-[#1C1F2A] rounded animate-pulse" />
              <div className="h-3.5 w-5/6 bg-[#F1F2F6] dark:bg-[#1C1F2A] rounded animate-pulse" />
              <div className="h-3.5 w-2/3 bg-[#F1F2F6] dark:bg-[#1C1F2A] rounded animate-pulse" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-y border-[#ECEEF3] dark:border-[#232733]">
              {[0, 1, 2, 3].map((slot) => (
                <div key={slot} className="space-y-2">
                  <div className="h-3 w-14 bg-[#F1F2F6] dark:bg-[#1C1F2A] rounded animate-pulse" />
                  <div className="h-4 w-20 bg-[#E8EAF0] dark:bg-[#232733] rounded animate-pulse" />
                </div>
              ))}
            </div>
          </div>
          <div className="h-12 w-full bg-[#E8EAF0] dark:bg-[#232733] rounded-xl animate-pulse" />
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [config, setConfig] = useState<PublicAppConfig>(FALLBACK_CONFIG);
  const [locale, setLocale] = useState<AppLocale>(() => readStoredLocale() ?? 'pt-BR');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const stored = readStoredTheme();
    if (stored) return stored;
    if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
      return 'dark';
    }
    return 'light';
  });

  const [view, setView] = useState<AppView>('home');
  const [verifyingUrlKey, setVerifyingUrlKey] = useState<boolean>(() => {
    try {
      return new URLSearchParams(window.location.search).has('key');
    } catch {
      return false;
    }
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null);

  // Server-verified Pro session token held strictly in memory (never localStorage)
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const isPro = Boolean(sessionToken);

  const {
    user: fbUser,
    authReady: fbAuthReady,
    emailVerified: fbEmailVerified,
    pendingEmailLinkPrompt,
    ensureUserProfile,
    saveUserPreferences,
    loadCloudIntegrations,
    saveCloudIntegrations,
    loadCloudHistory,
    saveCloudHistoryEntry,
    deleteCloudHistoryEntry,
    clearCloudHistory,
  } = useFirebase();

  // User-supplied ScrapeCreators and Apify credentials (synced to Firestore when signed in & verified)
  const [scKey, setScKey] = useState<string>(() => readStoredScKey());
  const [scCredits, setScCredits] = useState<number | null>(null);
  const [apifyToken, setApifyToken] = useState<string>(() => readStoredApifyToken());
  const [apifyUsername, setApifyUsername] = useState<string | null>(null);
  const cloudSyncActive = Boolean(fbUser && fbEmailVerified);
  const syncedUidRef = useRef<string | null>(null);

  const [downloaderTab, setDownloaderTab] = useState<DownloaderTab>('post');
  const [urlInput, setUrlInput] = useState(DEFAULT_REFERENCE_URL);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<ExtractErrorPayload | null>(null);
  const [post, setPost] = useState<ExtractedPost | null>(null);
  const [autoDownloadTrigger, setAutoDownloadTrigger] = useState(0);

  const [profileInput, setProfileInput] = useState('https://www.instagram.com/gustavosalvador.r/');
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<ExtractErrorPayload | null>(null);
  const [profileData, setProfileData] = useState<ExtractedProfile | null>(null);
  const [storiesInput, setStoriesInput] = useState('');
  const [storiesUsername, setStoriesUsername] = useState<string | null>(null);

  const [history, setHistory] = useState<DownloadHistoryEntry[]>(() => loadHistory());
  const [clipboardNotice, setClipboardNotice] = useState<string | null>(null);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastIdRef = useRef(0);
  const toastTimersRef = useRef<Map<number, number>>(new Map());

  const [audioModal, setAudioModal] = useState<{
    open: boolean;
    title: string;
    subtitle: string;
    stage: AudioExtractionStage | null;
    progress: number;
    error: string | null;
    result: AudioExtractionResult | null;
  }>({
    open: false,
    title: '',
    subtitle: '',
    stage: null,
    progress: 0,
    error: null,
    result: null,
  });
  const audioRunIdRef = useRef(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const initRef = useRef(false);
  const didAutoLoadPostRef = useRef(false);

  const t = TRANSLATIONS[locale];

  const dismissToast = useCallback((id: number) => {
    const timer = toastTimersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (message: string, tone: ToastTone = 'info') => {
      toastIdRef.current += 1;
      const id = toastIdRef.current;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      const timer = window.setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3800);
      toastTimersRef.current.set(id, timer);
    },
    []
  );

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const handleExtractMp3 = useCallback(
    (token: string, filename: string, title: string, subtitle: string) => {
      audioRunIdRef.current += 1;
      const runId = audioRunIdRef.current;

      setAudioModal({
        open: true,
        title,
        subtitle,
        stage: 'downloading',
        progress: 5,
        error: null,
        result: null,
      });

      void (async () => {
        try {
          const result = await extractMp3FromMediaToken(
            token,
            filename,
            128,
            (stage, percent) => {
              if (audioRunIdRef.current !== runId) return;
              setAudioModal((prev) => ({
                ...prev,
                stage,
                progress: percent,
              }));
            }
          );
          if (audioRunIdRef.current !== runId) return;
          setAudioModal((prev) => ({
            ...prev,
            stage: 'done',
            progress: 100,
            result,
            error: null,
          }));
          pushToast(TRANSLATIONS[locale].toast.mp3Ready, 'success');
        } catch (err) {
          if (audioRunIdRef.current !== runId) return;
          const code = err instanceof Error ? err.message : '';
          const message =
            code === 'AUDIO_FETCH_FAILED'
              ? TRANSLATIONS[locale].audio.errorFetch
              : code === 'AUDIO_DECODE_FAILED'
                ? TRANSLATIONS[locale].audio.errorDecode
                : code === 'AUDIO_CONTEXT_UNSUPPORTED'
                  ? TRANSLATIONS[locale].audio.errorUnsupported
                  : TRANSLATIONS[locale].audio.errorDecode;
          setAudioModal((prev) => ({
            ...prev,
            stage: null,
            error: message,
            result: null,
          }));
          pushToast(message, 'error');
        }
      })();
    },
    [locale, pushToast]
  );

  const handleCloseAudioModal = useCallback(() => {
    audioRunIdRef.current += 1;
    setAudioModal((prev) => ({ ...prev, open: false }));
  }, []);

  const handleDownloadMp3Result = useCallback(() => {
    if (!audioModal.result) return;
    triggerBlobDownload(audioModal.result.blob, audioModal.result.filename);
    pushToast(TRANSLATIONS[locale].toast.mp3Saved, 'success');
  }, [audioModal.result, locale, pushToast]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = `${config.appName} — ${t.meta.titleSuffix}`;
  }, [locale, config.appName, t.meta.titleSuffix]);

  useEffect(() => {
    applyBrandVariables(config);
  }, [config]);

  const verifyKey = useCallback(
    async (rawKey: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch('/api/auth/verify-key', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ key: rawKey.trim() }),
        });
        if (res.status === 405) {
          return { ok: false, error: TRANSLATIONS[locale].error.apiUnavailable };
        }
        const data = await safeReadJson<VerifyKeyResponse>(res);
        if (!res.ok) {
          return { ok: false, error: TRANSLATIONS[locale].sales.keyInvalid };
        }
        if (data?.ok && data.token) {
          setSessionToken(data.token);
          return { ok: true };
        }
        return { ok: false, error: TRANSLATIONS[locale].sales.keyInvalid };
      } catch {
        return { ok: false, error: TRANSLATIONS[locale].error.networkError };
      }
    },
    [locale]
  );

  const handleSignOut = useCallback(() => {
    setSessionToken(null);
    setMobileMenuOpen(false);
    setView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (pendingEmailLinkPrompt && !fbUser) {
      setView('account');
    }
  }, [pendingEmailLinkPrompt, fbUser]);

  // Sync user profile, API tokens, and download history with Firestore when a verified user signs in
  useEffect(() => {
    if (!fbAuthReady || !fbUser || !fbEmailVerified) {
      if (!fbUser) syncedUidRef.current = null;
      return;
    }
    if (syncedUidRef.current === fbUser.uid) return;
    syncedUidRef.current = fbUser.uid;

    void (async () => {
      try {
        await ensureUserProfile(locale, theme);

        const cloudKeys = await loadCloudIntegrations();
        const localSc = readStoredScKey().trim();
        const localApify = readStoredApifyToken().trim();

        const nextSc = cloudKeys?.scrapeCreatorsKey?.trim() || localSc;
        const nextApify = cloudKeys?.apifyToken?.trim() || localApify;

        if (nextSc && nextSc !== localSc) {
          setScKey(nextSc);
          try {
            window.localStorage.setItem(SC_KEY_STORAGE_KEY, nextSc);
          } catch {
            // Ignore.
          }
        }
        if (nextApify && nextApify !== localApify) {
          setApifyToken(nextApify);
          try {
            window.localStorage.setItem(APIFY_TOKEN_STORAGE_KEY, nextApify);
          } catch {
            // Ignore.
          }
        }
        if (
          !cloudKeys ||
          cloudKeys.scrapeCreatorsKey !== nextSc ||
          cloudKeys.apifyToken !== nextApify
        ) {
          if (nextSc || nextApify) {
            await saveCloudIntegrations({ scrapeCreatorsKey: nextSc, apifyToken: nextApify });
          }
        }

        const cloudHistory = await loadCloudHistory();
        if (cloudHistory.length > 0) {
          setHistory((prev) => {
            const byCode = new Map<string, DownloadHistoryEntry>();
            for (const item of [...cloudHistory, ...prev]) {
              const existing = byCode.get(item.shortcode);
              if (!existing || item.downloadedAt > existing.downloadedAt) {
                byCode.set(item.shortcode, item);
              }
            }
            const merged = Array.from(byCode.values())
              .sort((a, b) => b.downloadedAt - a.downloadedAt)
              .slice(0, 40);
            saveHistory(merged);
            return merged;
          });
        }
      } catch {
        // Non-fatal: structured Firestore error already logged by handleFirestoreError.
      }
    })();
  }, [
    fbAuthReady,
    fbUser,
    fbEmailVerified,
    ensureUserProfile,
    loadCloudIntegrations,
    saveCloudIntegrations,
    loadCloudHistory,
    locale,
    theme,
  ]);

  const handleSaveScKey = useCallback(
    (nextKey: string, credits: number | null) => {
      const cleaned = nextKey.trim();
      setScKey(cleaned);
      setScCredits(credits);
      try {
        window.localStorage.setItem(SC_KEY_STORAGE_KEY, cleaned);
      } catch {
        // Ignore storage write errors.
      }
      if (cloudSyncActive) {
        void saveCloudIntegrations({ scrapeCreatorsKey: cleaned, apifyToken }).catch(() => {});
      }
      pushToast(TRANSLATIONS[locale].toast.keySaved, 'success');
    },
    [apifyToken, cloudSyncActive, locale, pushToast, saveCloudIntegrations]
  );

  const handleRemoveScKey = useCallback(() => {
    setScKey('');
    setScCredits(null);
    try {
      window.localStorage.removeItem(SC_KEY_STORAGE_KEY);
    } catch {
      // Ignore storage write errors.
    }
    if (cloudSyncActive) {
      void saveCloudIntegrations({ scrapeCreatorsKey: '', apifyToken }).catch(() => {});
    }
    pushToast(TRANSLATIONS[locale].toast.keyRemoved, 'info');
  }, [apifyToken, cloudSyncActive, locale, pushToast, saveCloudIntegrations]);

  const handleSaveApifyToken = useCallback(
    (nextToken: string, username: string | null) => {
      const cleaned = nextToken.trim();
      setApifyToken(cleaned);
      setApifyUsername(username);
      try {
        window.localStorage.setItem(APIFY_TOKEN_STORAGE_KEY, cleaned);
      } catch {
        // Ignore storage write errors.
      }
      if (cloudSyncActive) {
        void saveCloudIntegrations({ scrapeCreatorsKey: scKey, apifyToken: cleaned }).catch(
          () => {}
        );
      }
      pushToast(
        locale === 'en'
          ? 'Apify token saved!'
          : locale === 'es'
            ? '¡Token de Apify guardado!'
            : 'Token da Apify salvo!',
        'success'
      );
    },
    [cloudSyncActive, locale, pushToast, saveCloudIntegrations, scKey]
  );

  const handleRemoveApifyToken = useCallback(() => {
    setApifyToken('');
    setApifyUsername(null);
    try {
      window.localStorage.removeItem(APIFY_TOKEN_STORAGE_KEY);
    } catch {
      // Ignore storage write errors.
    }
    if (cloudSyncActive) {
      void saveCloudIntegrations({ scrapeCreatorsKey: scKey, apifyToken: '' }).catch(() => {});
    }
    pushToast(
      locale === 'en'
        ? 'Apify token removed.'
        : locale === 'es'
          ? 'Token de Apify eliminado.'
          : 'Token da Apify removido.',
      'info'
    );
  }, [cloudSyncActive, locale, pushToast, saveCloudIntegrations, scKey]);

  const extractProfile = useCallback(
    async (rawInput: string) => {
      const cleaned = rawInput.trim();
      if (!cleaned) {
        setProfileError({
          error: TRANSLATIONS[locale].downloader.profileEmptyError,
          code: 'INVALID_URL',
        });
        return;
      }

      setProfileError(null);
      setProfileLoading(true);
      try {
        const response = await fetch('/api/extract/profile', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(scKey.trim() ? { 'X-ScrapeCreators-Key': scKey.trim() } : {}),
          },
          body: JSON.stringify({ url: cleaned }),
        });
        if (response.status === 405) {
          setProfileData(null);
          setProfileError({
            error: TRANSLATIONS[locale].error.apiUnavailable,
            code: 'UPSTREAM_ERROR',
          });
          return;
        }
        const payload = await safeReadJson<ExtractedProfile | ExtractErrorPayload>(response);
        if (!payload || !response.ok || 'error' in payload) {
          const errPayload: ExtractErrorPayload =
            payload && 'error' in payload
              ? payload
              : {
                  error:
                    !payload && response.ok
                      ? TRANSLATIONS[locale].error.apiUnavailable
                      : TRANSLATIONS[locale].error.fallback,
                  code: 'UPSTREAM_ERROR',
                };
          setProfileData(null);
          setProfileError(errPayload);
          return;
        }
        setProfileData(payload);
        setStoriesUsername(payload.username);
      } catch {
        setProfileData(null);
        setProfileError({
          error: TRANSLATIONS[locale].error.networkError,
          code: 'UPSTREAM_ERROR',
        });
      } finally {
        setProfileLoading(false);
      }
    },
    [locale, scKey]
  );

  const extractUrl = useCallback(
    async (rawUrl: string, shouldAutoDownload = false) => {
      const cleaned = rawUrl.trim();
      if (!cleaned) {
        setError({
          error: TRANSLATIONS[locale].hero.emptyUrlError,
          code: 'INVALID_URL',
        });
        inputRef.current?.focus();
        return;
      }

      // If user pastes an audio catalog link on the post tab, route to the Audio / MP3 tab
      if (looksLikeAudioUrl(cleaned)) {
        setDownloaderTab('audio');
        setError({
          error: TRANSLATIONS[locale].error.byCode.AUDIO_NOT_SUPPORTED,
          code: 'AUDIO_NOT_SUPPORTED',
          canonicalUrl: cleaned,
        });
        return;
      }

      // If user pastes a profile URL or @username on the post tab, route seamlessly to profile view
      if (!looksLikePostUrl(cleaned) && !looksLikeStoryUrl(cleaned) && parseClientUsername(cleaned)) {
        setDownloaderTab('profile');
        setProfileInput(cleaned);
        void extractProfile(cleaned);
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setUrlInput(cleaned);
      setError(null);
      setIsLoading(true);

      try {
        const response = await fetch('/api/extract', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(scKey.trim() ? { 'X-ScrapeCreators-Key': scKey.trim() } : {}),
          },
          body: JSON.stringify({ url: cleaned }),
          signal: controller.signal,
        });

        if (response.status === 405) {
          setPost(null);
          setError({
            error: TRANSLATIONS[locale].error.apiUnavailable,
            code: 'UPSTREAM_ERROR',
          });
          return;
        }

        const payload = await safeReadJson<ExtractedPost | ExtractErrorPayload>(response);

        if (!payload || !response.ok || 'error' in payload) {
          const errPayload: ExtractErrorPayload =
            payload && 'error' in payload
              ? payload
              : {
                  error:
                    !payload && response.ok
                      ? TRANSLATIONS[locale].error.apiUnavailable
                      : TRANSLATIONS[locale].error.fallback,
                  code: 'UPSTREAM_ERROR',
                };
          setPost(null);
          setError(errPayload);
          return;
        }

        setPost(payload);
        setError(null);
        if (shouldAutoDownload) {
          setAutoDownloadTrigger((prev) => prev + 1);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setPost(null);
        setError({
          error: TRANSLATIONS[locale].error.networkError,
          code: 'UPSTREAM_ERROR',
        });
      } finally {
        if (abortRef.current === controller) {
          setIsLoading(false);
        }
      }
    },
    [locale, scKey, extractProfile]
  );

  // Boot: load centralized .env config and check ?key=... query parameter on the server
  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    void (async () => {
      const params = new URLSearchParams(window.location.search);
      const rawUrlKey = params.get('key');
      const cleanedKey = rawUrlKey ? rawUrlKey.replace(/[´`'"]/g, '').trim() : '';

      if (rawUrlKey !== null) {
        params.delete('key');
        const newSearch = params.toString();
        const nextUrl = `${window.location.pathname}${newSearch ? `?${newSearch}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
      }

      const configPromise = (async () => {
        let resolvedConfig = FALLBACK_CONFIG;
        try {
          const response = await fetch('/api/config', { cache: 'no-store' });
          if (response.ok) {
            const serverConfig = await safeReadJson<PublicAppConfig>(response);
            if (serverConfig) {
              resolvedConfig = { ...FALLBACK_CONFIG, ...serverConfig };
              setConfig(resolvedConfig);

              if (!readStoredLocale()) {
                setLocale(resolvedConfig.defaultLang);
              }
              if (!readStoredTheme()) {
                setTheme(resolveTheme(resolvedConfig.defaultTheme));
              }
            }
          }
        } catch {
          // Keep fallback config.
        }
        setUrlInput(resolvedConfig.referenceUrl);
        if (resolvedConfig.referenceProfile) {
          setProfileInput(resolvedConfig.referenceProfile);
        }
        return resolvedConfig;
      })();

      const verifyPromise = cleanedKey ? verifyKey(cleanedKey) : null;

      if (verifyPromise) {
        const [verified, resolvedConfig] = await Promise.all([verifyPromise, configPromise]);
        if (verified.ok) {
          setView('downloader');
          setVerifyingUrlKey(false);
          pushToast(
            locale === 'en'
              ? 'Pro access unlocked!'
              : locale === 'es'
                ? '¡Acceso Pro desbloqueado!'
                : 'Acesso Pro liberado!',
            'success'
          );
          if (resolvedConfig.autoLoadReference && resolvedConfig.referenceUrl) {
            didAutoLoadPostRef.current = true;
            void extractUrl(resolvedConfig.referenceUrl, false);
          }
        } else {
          setVerifyingUrlKey(false);
          pushToast(verified.error || TRANSLATIONS[locale].sales.keyInvalid, 'error');
        }
      } else {
        setVerifyingUrlKey(false);
        await configPromise;
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load reference post automatically the first time user enters Downloader view
  useEffect(() => {
    if (
      view === 'downloader' &&
      !didAutoLoadPostRef.current &&
      !post &&
      !isLoading &&
      config.autoLoadReference &&
      config.referenceUrl
    ) {
      didAutoLoadPostRef.current = true;
      void extractUrl(config.referenceUrl, false);
    }
  }, [view, post, isLoading, config.autoLoadReference, config.referenceUrl, extractUrl]);

  const handleSelectLocale = useCallback(
    (nextLocale: AppLocale) => {
      setLocale(nextLocale);
      try {
        window.localStorage.setItem(LANG_STORAGE_KEY, nextLocale);
      } catch {
        // Ignore storage write errors.
      }
      if (cloudSyncActive) {
        void saveUserPreferences(nextLocale, theme).catch(() => {});
      }
    },
    [cloudSyncActive, saveUserPreferences, theme]
  );

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage write errors.
      }
      if (cloudSyncActive) {
        void saveUserPreferences(locale, next).catch(() => {});
      }
      return next;
    });
  }, [cloudSyncActive, locale, saveUserPreferences]);

  const navigateTo = useCallback((target: AppView, anchorId?: string) => {
    setView(target);
    setMobileMenuOpen(false);
    if (anchorId) {
      window.setTimeout(() => {
        document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void extractUrl(urlInput, false);
  };

  const handleProfileSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void extractProfile(profileInput);
  };

  const handleStoriesSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = storiesInput.trim();
    if (!cleaned) {
      setProfileError({
        error: t.downloader.storiesEmptyError,
        code: 'INVALID_URL',
      });
      return;
    }
    const parsedUser = parseClientUsername(cleaned);
    setStoriesUsername(parsedUser);
    if (parsedUser) {
      void extractProfile(`https://www.instagram.com/${parsedUser}/`);
    } else {
      setProfileData(null);
      setProfileError({
        error: t.error.byCode.STORIES_REQUIRE_LOGIN,
        code: 'STORIES_REQUIRE_LOGIN',
      });
    }
  };

  const handleSelectPostFromProfile = useCallback(
    (canonicalUrl: string) => {
      setDownloaderTab('post');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      void extractUrl(canonicalUrl, false);
    },
    [extractUrl]
  );

  const handlePasteFromClipboard = useCallback(async () => {
    setClipboardNotice(null);
    if (view !== 'downloader') {
      setView('downloader');
    }
    try {
      if (!navigator.clipboard || !navigator.clipboard.readText) {
        inputRef.current?.focus();
        setClipboardNotice(t.hero.clipboardFallback);
        return;
      }
      const text = (await navigator.clipboard.readText()).trim();
      if (!text) {
        inputRef.current?.focus();
        setClipboardNotice(t.hero.emptyClipboard);
        return;
      }
      setUrlInput(text);
      if (/instagram\.com|instagr\.am/i.test(text)) {
        void extractUrl(text, false);
      } else {
        inputRef.current?.focus();
      }
    } catch {
      inputRef.current?.focus();
      setClipboardNotice(t.hero.clipboardDenied);
    }
  }, [extractUrl, t.hero, view]);

  const handleDownloadComplete = useCallback(
    (downloadedPost: ExtractedPost) => {
      setHistory((prev) => {
        const entry = buildHistoryEntry(downloadedPost);
        const deduped = prev.filter((item) => item.shortcode !== downloadedPost.shortcode);
        const next = [entry, ...deduped].slice(0, 40);
        saveHistory(next);
        return next;
      });
      if (cloudSyncActive) {
        void saveCloudHistoryEntry(downloadedPost).catch(() => {});
      }
    },
    [cloudSyncActive, saveCloudHistoryEntry]
  );

  const handleRemoveHistoryEntry = useCallback(
    (id: string) => {
      setHistory((prev) => {
        const removed = prev.find((item) => item.id === id);
        if (cloudSyncActive && removed?.shortcode) {
          void deleteCloudHistoryEntry(removed.shortcode).catch(() => {});
        }
        const next = prev.filter((item) => item.id !== id);
        saveHistory(next);
        return next;
      });
      pushToast(TRANSLATIONS[locale].toast.historyItemRemoved, 'info');
    },
    [cloudSyncActive, deleteCloudHistoryEntry, locale, pushToast]
  );

  const handleClearHistory = useCallback(() => {
    setHistory([]);
    saveHistory([]);
    if (cloudSyncActive) {
      void clearCloudHistory().catch(() => {});
    }
    pushToast(TRANSLATIONS[locale].toast.historyCleared, 'info');
  }, [clearCloudHistory, cloudSyncActive, locale, pushToast]);

  const handleReloadEntry = useCallback(
    (url: string, autoDownload: boolean) => {
      setView('downloader');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      void extractUrl(url, autoDownload);
    },
    [extractUrl]
  );

  if (verifyingUrlKey) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#F6F6F8] dark:bg-[#0B0C10] text-[#111216] dark:text-white px-4">
        <BrandMark />
        <div className="flex items-center gap-2.5 text-sm font-medium text-[#5C6472] dark:text-[#9CA3B2]">
          <Loader2 className="w-4 h-4 animate-spin brand-accent-text" />
          <span>
            {locale === 'en'
              ? 'Unlocking access...'
              : locale === 'es'
                ? 'Desbloqueando acceso...'
                : 'Liberando seu acesso...'}
          </span>
        </div>
      </div>
    );
  }

  // Standalone Sales Landing Page (NO sidebar)
  if (view === 'home') {
    return (
      <>
        <SalesLanding
          config={config}
          locale={locale}
          theme={theme}
          t={t}
          isPro={isPro}
          onSelectLocale={handleSelectLocale}
          onToggleTheme={handleToggleTheme}
          onEnterFreeApp={() => navigateTo('downloader')}
          onOpenProApp={() => navigateTo('downloader')}
          onSignOut={handleSignOut}
          onSubmitKey={async (key) => {
            const result = await verifyKey(key);
            if (result.ok) {
              window.setTimeout(() => navigateTo('downloader'), 350);
            }
            return result;
          }}
          onOpenSupport={() => setSupportOpen(true)}
          onOpenLegal={(doc) => setLegalDoc(doc)}
        />
        <SupportModal
          open={supportOpen}
          config={config}
          t={t}
          onClose={() => setSupportOpen(false)}
        />
        <LegalModal
          docType={legalDoc}
          appName={config.appName}
          supportEmail={config.supportEmail}
          t={t}
          onClose={() => setLegalDoc(null)}
        />
        <ToastHost toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // Internal App Dashboard (WITH responsive Sidebar)
  const safeErrorUrl =
    error?.canonicalUrl && isValidHttpUrl(error.canonicalUrl) ? error.canonicalUrl : null;
  const localizedErrorMessage = error
    ? (error.code === 'INVALID_URL' && error.error === t.hero.emptyUrlError) ||
      error.error === t.error.apiUnavailable
      ? error.error
      : t.error.byCode[error.code] || error.error
    : null;

  const accountNavLabel =
    fbUser?.displayName?.split(' ')[0] ||
    (locale === 'en' ? 'My account' : locale === 'es' ? 'Mi cuenta' : 'Minha conta');

  const dashboardNavItems: Array<{ id: AppView; label: string; icon: typeof Download; show: boolean }> = [
    { id: 'downloader', label: t.nav.download, icon: Download, show: true },
    { id: 'batch', label: t.nav.batch, icon: Layers, show: true },
    { id: 'history', label: t.nav.history, icon: History, show: config.showHistory },
    { id: 'integrations', label: t.nav.integrations, icon: Plug, show: true },
    { id: 'account', label: accountNavLabel, icon: UserCheck, show: true },
    { id: 'guide', label: t.nav.howItWorks, icon: HelpCircle, show: config.showHowItWorks },
  ];

  const currentViewTitle =
    dashboardNavItems.find((item) => item.id === view)?.label || config.appName;

  const adTitle = config.freeAds.title || t.ads.defaultTitle;
  const adText = config.freeAds.text || t.ads.defaultText;
  const safeAdUrl =
    config.freeAds.url && isValidHttpUrl(config.freeAds.url) ? config.freeAds.url : null;

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full justify-between">
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-2 px-2">
          <button
            type="button"
            onClick={() => navigateTo('downloader')}
            className="inline-flex items-center gap-2.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E1306C] rounded-lg"
          >
            <BrandMark />
            <span className="font-display text-lg font-bold tracking-tight text-[#111216] dark:text-white">
              {config.appName}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label={t.nav.closeMenu}
            className="lg:hidden p-2 rounded-lg text-[#5C6472] dark:text-[#9CA3B2] hover:bg-[#F2F4F7] dark:hover:bg-[#1E222D] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav aria-label="Menu do painel" className="space-y-1">
          {dashboardNavItems
            .filter((item) => item.show)
            .map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`w-full min-h-[44px] px-3 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#FDF2F6] dark:bg-[#241620] text-[#E1306C] dark:text-[#FF6B9C]'
                      : 'text-[#4B5363] dark:text-[#A0A7B8] hover:bg-[#F2F4F7] dark:hover:bg-[#1A1D26] hover:text-[#111216] dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}

          <div className="pt-3 mt-3 border-t border-[#ECEEF3] dark:border-[#1E222D]">
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl flex items-center gap-3 text-sm font-medium text-[#4B5363] dark:text-[#A0A7B8] hover:bg-[#F2F4F7] dark:hover:bg-[#1A1D26] hover:text-[#111216] dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Home className="w-[18px] h-[18px] shrink-0" />
              <span className="truncate">{t.nav.backToSite}</span>
            </button>
          </div>
        </nav>

        <div className="px-3 pt-4 border-t border-[#ECEEF3] dark:border-[#1E222D] space-y-2">
          <p className="text-xs font-medium text-[#5C6472] dark:text-[#9CA3B2]">
            {isPro ? t.nav.planPro : t.nav.planFree}
          </p>
          {!isPro && (
            <button
              type="button"
              onClick={() => navigateTo('home', 'ativar-chave')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold brand-accent-text hover:opacity-80 transition-opacity cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              {t.nav.unlockPro}
            </button>
          )}
        </div>
      </div>

      {/* Bottom Utility Block */}
      <div className="space-y-3 pt-5 border-t border-[#ECEEF3] dark:border-[#1E222D]">
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            setSupportOpen(true);
          }}
          className="w-full min-h-[40px] px-3 py-2 rounded-xl flex items-center gap-3 text-sm font-medium text-[#4B5363] dark:text-[#A0A7B8] hover:bg-[#F2F4F7] dark:hover:bg-[#1A1D26] hover:text-[#111216] dark:hover:text-white transition-colors cursor-pointer"
        >
          <LifeBuoy className="w-[18px] h-[18px] shrink-0" />
          <span>{t.nav.support}</span>
        </button>

        <div
          role="group"
          aria-label={t.controls.languageLabel}
          className="grid grid-cols-3 gap-1 p-1 bg-[#F1F2F6] dark:bg-[#171A23] rounded-xl border border-[#E4E6EC] dark:border-[#242834]"
        >
          {LOCALE_OPTIONS.map((opt) => {
            const active = locale === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => handleSelectLocale(opt.code)}
                title={opt.label}
                aria-label={opt.label}
                aria-pressed={active}
                className={`min-h-[36px] px-1.5 py-1 rounded-lg inline-flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#262B37] text-[#111216] dark:text-white shadow-xs'
                    : 'text-[#5C6472] dark:text-[#9CA3B2] hover:text-[#111216] dark:hover:text-white'
                }`}
              >
                <FlagIcon locale={opt.code} className="w-4 h-3" />
                <span>{opt.short}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between px-2">
          <span className="text-xs font-medium text-[#5C6472] dark:text-[#9CA3B2]">
            {theme === 'dark' ? t.controls.dark : t.controls.light}
          </span>
          <ThemeToggle
            theme={theme}
            onToggle={handleToggleTheme}
            lightLabel={t.controls.switchToLight}
            darkLabel={t.controls.switchToDark}
          />
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="w-full min-h-[40px] px-3 py-2 rounded-xl flex items-center gap-3 text-sm font-medium text-[#5C6472] dark:text-[#9CA3B2] hover:text-[#B42318] dark:hover:text-[#FCA5A5] hover:bg-[#FEF3F2] dark:hover:bg-[#2A1517] transition-colors cursor-pointer"
        >
          <LogOut className="w-[18px] h-[18px] shrink-0" />
          <span>{t.nav.signOut}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F6F8] dark:bg-[#0B0C10] text-[#111216] dark:text-[#F4F5F7] transition-colors duration-200 overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-white dark:bg-[#101218] border-r border-[#E4E6EC] dark:border-[#1E222D] p-4">
        {renderSidebarContent()}
      </aside>

      {/* Mobile / Tablet Slide-over Sidebar */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[280px] max-w-[85vw] h-full bg-white dark:bg-[#101218] border-r border-[#E4E6EC] dark:border-[#1E222D] p-4 shadow-xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-[#F6F6F8]/92 dark:bg-[#0B0C10]/90 backdrop-blur-md border-b border-[#E4E6EC] dark:border-[#1E222D] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={t.nav.openMenu}
              className="lg:hidden min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-[#111216] dark:text-white hover:bg-[#EAECEF] dark:hover:bg-[#1A1D26] transition-colors cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => navigateTo('downloader')}
              className="lg:hidden inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BrandMark size="sm" />
              <span className="font-display text-base font-bold tracking-tight text-[#111216] dark:text-white">
                {config.appName}
              </span>
            </button>

            <p className="hidden lg:block font-display text-sm font-semibold text-[#111216] dark:text-white truncate">
              {currentViewTitle}
            </p>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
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
                    onClick={() => handleSelectLocale(opt.code)}
                    title={opt.label}
                    aria-label={opt.label}
                    aria-pressed={active}
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-[#262B37] shadow-xs'
                        : 'opacity-65 hover:opacity-100'
                    }`}
                  >
                    <FlagIcon locale={opt.code} className="w-5 h-3.5" />
                  </button>
                );
              })}
            </div>

            <ThemeToggle
              theme={theme}
              onToggle={handleToggleTheme}
              lightLabel={t.controls.switchToLight}
              darkLabel={t.controls.switchToDark}
            />

            <button
              type="button"
              onClick={() => void handlePasteFromClipboard()}
              className="hidden sm:inline-flex items-center px-3.5 py-2 text-xs font-semibold text-white bg-[#111216] dark:bg-white dark:text-[#111216] hover:opacity-90 rounded-lg transition-opacity cursor-pointer whitespace-nowrap shrink-0"
            >
              {t.nav.pasteLink}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
          {view === 'downloader' && (
            <div className="space-y-8">
              {!isPro && config.freeAds.enabled && (
                <aside
                  aria-label={t.ads.label}
                  className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-[11px] font-medium text-[#6B7280] dark:text-[#8E96A6]">
                      {t.ads.label}
                    </p>
                    <p className="text-sm font-semibold text-[#111216] dark:text-white truncate">
                      {adTitle}
                    </p>
                    <p className="text-xs text-[#5C6472] dark:text-[#9CA3B2]">{adText}</p>
                  </div>
                  {safeAdUrl ? (
                    <a
                      href={safeAdUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] px-4 py-2 rounded-lg brand-gradient text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:brightness-95 transition-all whitespace-nowrap shrink-0"
                    >
                      {t.ads.cta}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => navigateTo('home', 'planos')}
                      className="min-h-[40px] px-4 py-2 rounded-lg brand-gradient text-white text-xs font-semibold hover:brightness-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {t.ads.cta}
                    </button>
                  )}
                </aside>
              )}

              {/* Format Tabs: Post/Reel, Profile HD, Stories & Highlights */}
              <div
                role="tablist"
                aria-label="Tipo de mídia"
                className="flex flex-wrap gap-2 border-b border-[#E4E6EC] dark:border-[#242834] pb-3"
              >
                {(
                  [
                    { id: 'post', label: t.downloader.tabPost, icon: Video },
                    { id: 'audio', label: t.downloader.tabAudio, icon: Music2 },
                    { id: 'profile', label: t.downloader.tabProfile, icon: UserCircle2 },
                    { id: 'stories', label: t.downloader.tabStories, icon: Info },
                  ] as Array<{ id: DownloaderTab; label: string; icon: typeof Video }>
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = downloaderTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setDownloaderTab(tab.id)}
                      className={`min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'brand-gradient text-white'
                          : 'bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] text-[#4B5363] dark:text-[#A0A7B8] hover:text-[#111216] dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {downloaderTab === 'post' && (
                <section className="space-y-6">
                  <div className="max-w-2xl space-y-2">
                    <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111216] dark:text-white">
                      {t.hero.headline}
                    </h1>
                    <p className="text-sm sm:text-[15px] text-[#5C6472] dark:text-[#9CA3B2] leading-relaxed">
                      {t.hero.subtitle}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <form
                      onSubmit={handleSubmit}
                      className="bg-white dark:bg-[#13151B] border border-[#D4D7DF] dark:border-[#282C39] focus-within:border-[#E1306C] focus-within:ring-3 focus-within:ring-[#E1306C]/15 rounded-2xl p-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 transition-all"
                    >
                      <div className="relative flex-1 flex items-center min-w-0">
                        <input
                          ref={inputRef}
                          type="text"
                          inputMode="url"
                          value={urlInput}
                          onChange={(e) => {
                            setUrlInput(e.target.value);
                            setClipboardNotice(null);
                          }}
                          placeholder={t.hero.inputPlaceholder}
                          aria-label={t.hero.inputAriaLabel}
                          className="w-full min-h-[46px] pl-3.5 pr-20 text-sm sm:text-[15px] text-[#111216] dark:text-white bg-transparent placeholder:text-[#9CA3B2] dark:placeholder:text-[#666E80] focus:outline-none truncate font-mono"
                        />

                        <div className="absolute right-1.5 flex items-center gap-1">
                          {urlInput && (
                            <button
                              type="button"
                              onClick={() => {
                                setUrlInput('');
                                setClipboardNotice(null);
                                inputRef.current?.focus();
                              }}
                              title={t.hero.clearTitle}
                              aria-label={t.hero.clearTitle}
                              className="p-2 rounded-lg text-[#6B7280] dark:text-[#8E96A6] hover:text-[#111216] dark:hover:text-white hover:bg-[#F2F4F7] dark:hover:bg-[#1E222D] transition-colors cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handlePasteFromClipboard()}
                            title={t.hero.pasteTitle}
                            aria-label={t.hero.pasteTitle}
                            className="p-2 rounded-lg text-[#6B7280] dark:text-[#8E96A6] hover:text-[#111216] dark:hover:text-white hover:bg-[#F2F4F7] dark:hover:bg-[#1E222D] transition-colors cursor-pointer"
                          >
                            <ClipboardPaste className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={isLoading}
                        className="min-h-[46px] px-6 py-2.5 rounded-xl brand-gradient text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all hover:brightness-95 disabled:opacity-75 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E1306C]"
                      >
                        {isLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            {t.hero.submitLoading}
                          </>
                        ) : (
                          <>
                            {t.hero.submitIdle}
                            <ArrowRight className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    </form>

                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-1 text-xs text-[#5C6472] dark:text-[#9CA3B2]">
                      <p className="flex items-center gap-2 flex-wrap">
                        <span>{t.hero.referenceLabel}</span>
                        <button
                          type="button"
                          onClick={() => void extractUrl(config.referenceUrl, false)}
                          className="font-mono brand-accent-text hover:opacity-80 underline underline-offset-2 transition-opacity cursor-pointer"
                        >
                          {formatShortReference(config.referenceUrl)}
                        </button>
                      </p>
                      <span>{t.hero.supportedFormats}</span>
                    </div>

                    {clipboardNotice && (
                      <p className="px-1 text-xs text-[#5C6472] dark:text-[#9CA3B2]" role="status">
                        {clipboardNotice}
                      </p>
                    )}
                  </div>

                  <div className="pt-1">
                    {isLoading && <ResultSkeleton ariaLabel={t.hero.loadingAria} />}

                    {!isLoading && error && localizedErrorMessage && (
                      <div
                        role="alert"
                        className="bg-white dark:bg-[#13151B] border border-[#FECDCA] dark:border-[#5E2326] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
                      >
                        <div className="flex items-start gap-3.5">
                          <AlertCircle className="w-5 h-5 text-[#B42318] dark:text-[#F87171] shrink-0 mt-0.5" />
                          <div className="space-y-1">
                            <p className="text-sm font-semibold text-[#111216] dark:text-white">
                              {t.error.title}
                            </p>
                            <p className="text-sm text-[#5C6472] dark:text-[#9CA3B2] leading-relaxed">
                              {localizedErrorMessage}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => void extractUrl(urlInput, false)}
                            className="px-4 py-2 text-xs font-semibold text-white bg-[#111216] dark:bg-white dark:text-[#111216] hover:opacity-90 rounded-lg transition-opacity cursor-pointer whitespace-nowrap"
                          >
                            {t.error.retry}
                          </button>
                          {safeErrorUrl && (
                            <a
                              href={safeErrorUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-4 py-2 text-xs font-medium text-[#343A46] dark:text-[#D3D7E0] border border-[#D4D7DF] dark:border-[#2F3443] hover:bg-[#F6F6F8] dark:hover:bg-[#1B1E28] rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                            >
                              {t.error.openInstagram}
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    )}

                    {!isLoading && !error && post && (
                      <MediaResult
                        post={post}
                        filePrefix={config.filePrefix}
                        locale={locale}
                        t={t}
                        onDownloadComplete={handleDownloadComplete}
                        onExtractMp3={handleExtractMp3}
                        onToast={pushToast}
                        autoDownloadTrigger={autoDownloadTrigger}
                      />
                    )}
                  </div>
                </section>
              )}

              {downloaderTab === 'audio' && (
                <AudioView
                  scrapeCreatorsKey={scKey}
                  apifyToken={apifyToken}
                  filePrefix={config.filePrefix}
                  locale={locale}
                  t={t}
                  onRouteToPost={(url) => {
                    setDownloaderTab('post');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                    void extractUrl(url, false);
                  }}
                  onExtractMp3={handleExtractMp3}
                  onOpenIntegrations={() => navigateTo('integrations')}
                  onToast={pushToast}
                />
              )}

              {downloaderTab === 'profile' && (
                <section className="space-y-6">
                  <div className="max-w-2xl space-y-2">
                    <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111216] dark:text-white">
                      {t.downloader.profileHeadline}
                    </h1>
                    <p className="text-sm sm:text-[15px] text-[#5C6472] dark:text-[#9CA3B2] leading-relaxed">
                      {t.downloader.profileSubtitle}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <form
                      onSubmit={handleProfileSubmit}
                      className="bg-white dark:bg-[#13151B] border border-[#D4D7DF] dark:border-[#282C39] focus-within:border-[#E1306C] focus-within:ring-3 focus-within:ring-[#E1306C]/15 rounded-2xl p-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 transition-all"
                    >
                      <input
                        type="text"
                        value={profileInput}
                        onChange={(e) => setProfileInput(e.target.value)}
                        placeholder={t.downloader.profilePlaceholder}
                        aria-label={t.downloader.profilePlaceholder}
                        className="flex-1 min-h-[46px] px-3.5 text-sm sm:text-[15px] text-[#111216] dark:text-white bg-transparent placeholder:text-[#9CA3B2] dark:placeholder:text-[#666E80] focus:outline-none font-mono truncate"
                      />
                      <button
                        type="submit"
                        disabled={profileLoading}
                        className="min-h-[46px] px-6 py-2.5 rounded-xl brand-gradient text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all hover:brightness-95 disabled:opacity-75 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {profileLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            {t.downloader.profileLoading}
                          </>
                        ) : (
                          <>
                            {t.downloader.profileSubmit}
                            <ArrowRight className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    </form>

                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-1 text-xs text-[#5C6472] dark:text-[#9CA3B2]">
                      <p className="flex items-center gap-2 flex-wrap">
                        <span>{t.downloader.profileReferenceLabel}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileInput(config.referenceProfile);
                            void extractProfile(config.referenceProfile);
                          }}
                          className="font-mono brand-accent-text hover:opacity-80 underline underline-offset-2 transition-opacity cursor-pointer"
                        >
                          {formatShortReference(config.referenceProfile)}
                        </button>
                      </p>
                      <span>{t.downloader.profileSupportedFormats}</span>
                    </div>
                  </div>

                  {profileLoading && <ResultSkeleton ariaLabel={t.downloader.profileLoading} />}

                  {!profileLoading && profileError && (
                    <div
                      role="alert"
                      className="bg-white dark:bg-[#13151B] border border-[#FECDCA] dark:border-[#5E2326] rounded-2xl p-6 flex items-start gap-3.5"
                    >
                      <AlertCircle className="w-5 h-5 text-[#B42318] dark:text-[#F87171] shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-[#111216] dark:text-white">
                          {t.error.title}
                        </p>
                        <p className="text-sm text-[#5C6472] dark:text-[#9CA3B2] leading-relaxed">
                          {profileError.error === t.error.apiUnavailable
                            ? profileError.error
                            : t.error.byCode[profileError.code] || profileError.error}
                        </p>
                      </div>
                    </div>
                  )}

                  {!profileLoading && !profileError && profileData && (
                    <ProfileResult
                      profile={profileData}
                      locale={locale}
                      t={t}
                      scrapeCreatorsKey={scKey}
                      onSelectPost={handleSelectPostFromProfile}
                    />
                  )}
                </section>
              )}

              {downloaderTab === 'stories' && (
                <section className="space-y-6">
                  <div className="max-w-2xl space-y-2">
                    <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111216] dark:text-white">
                      {t.downloader.storiesHeadline}
                    </h1>
                    <p className="text-sm sm:text-[15px] text-[#5C6472] dark:text-[#9CA3B2] leading-relaxed">
                      {t.downloader.storiesSubtitle}
                    </p>
                  </div>

                  {!scKey.trim() && (
                    <div className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-5 sm:p-6 space-y-4">
                      <div className="flex items-start gap-3.5">
                        <Plug className="w-5 h-5 brand-accent-text shrink-0 mt-0.5" />
                        <div className="space-y-1.5 text-sm">
                          <p className="font-semibold text-[#111216] dark:text-white">
                            {t.integrations.bannerTitle}
                          </p>
                          <p className="text-[#5C6472] dark:text-[#9CA3B2] leading-relaxed">
                            {t.integrations.bannerBody}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2.5 sm:pl-8">
                        <button
                          type="button"
                          onClick={() => navigateTo('integrations')}
                          className="min-h-[42px] px-4 py-2 rounded-xl brand-gradient text-white text-xs font-semibold hover:brightness-95 transition-all cursor-pointer whitespace-nowrap"
                        >
                          {t.integrations.bannerConfigureCta}
                        </button>
                        <a
                          href="https://scrapecreators.com/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[42px] px-4 py-2 rounded-xl border border-[#D4D7DF] dark:border-[#2F3443] hover:bg-[#F6F6F8] dark:hover:bg-[#1B1E28] text-xs font-semibold text-[#111216] dark:text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          {t.integrations.bannerSignupCta}
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  )}

                  <div className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-5 sm:p-6 flex items-start gap-3.5">
                    <Info className="w-5 h-5 brand-accent-text shrink-0 mt-0.5" />
                    <div className="space-y-1.5 text-sm">
                      <p className="font-semibold text-[#111216] dark:text-white">
                        {t.downloader.storiesNoticeTitle}
                      </p>
                      <p className="text-[#5C6472] dark:text-[#9CA3B2] leading-relaxed">
                        {t.downloader.storiesNoticeBody}
                      </p>
                    </div>
                  </div>

                  <form
                    onSubmit={handleStoriesSubmit}
                    className="bg-white dark:bg-[#13151B] border border-[#D4D7DF] dark:border-[#282C39] focus-within:border-[#E1306C] focus-within:ring-3 focus-within:ring-[#E1306C]/15 rounded-2xl p-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 transition-all"
                  >
                    <input
                      type="text"
                      value={storiesInput}
                      onChange={(e) => setStoriesInput(e.target.value)}
                      placeholder={t.downloader.storiesPlaceholder}
                      aria-label={t.downloader.storiesPlaceholder}
                      className="flex-1 min-h-[46px] px-3.5 text-sm sm:text-[15px] text-[#111216] dark:text-white bg-transparent placeholder:text-[#9CA3B2] dark:placeholder:text-[#666E80] focus:outline-none font-mono truncate"
                    />
                    <button
                      type="submit"
                      disabled={profileLoading}
                      className="min-h-[46px] px-6 py-2.5 rounded-xl brand-gradient text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all hover:brightness-95 disabled:opacity-75 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {profileLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          {t.downloader.profileLoading}
                        </>
                      ) : (
                        <>
                          {t.downloader.storiesSubmit}
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>

                  {storiesUsername && (
                    <div className="flex items-center gap-2">
                      <a
                        href={`https://www.instagram.com/stories/${encodeURIComponent(storiesUsername)}/`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-xl border border-[#D4D7DF] dark:border-[#2F3443] hover:bg-white dark:hover:bg-[#13151B] text-xs font-semibold text-[#111216] dark:text-white inline-flex items-center gap-2 transition-colors"
                      >
                        {t.downloader.storiesOpenInstagram} (@{storiesUsername})
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}

                  {profileLoading && <ResultSkeleton ariaLabel={t.downloader.profileLoading} />}

                  {!profileLoading && profileError && (
                    <div
                      role="alert"
                      className="bg-white dark:bg-[#13151B] border border-[#FECDCA] dark:border-[#5E2326] rounded-2xl p-6 flex items-start gap-3.5"
                    >
                      <AlertCircle className="w-5 h-5 text-[#B42318] dark:text-[#F87171] shrink-0 mt-0.5" />
                      <p className="text-sm text-[#5C6472] dark:text-[#9CA3B2] leading-relaxed">
                        {profileError.error === t.error.apiUnavailable
                          ? profileError.error
                          : t.error.byCode[profileError.code] || profileError.error}
                      </p>
                    </div>
                  )}

                  {!profileLoading && !profileError && profileData && (
                    <ProfileResult
                      profile={profileData}
                      locale={locale}
                      t={t}
                      scrapeCreatorsKey={scKey}
                      onSelectPost={handleSelectPostFromProfile}
                    />
                  )}
                </section>
              )}
            </div>
          )}

          {view === 'batch' && (
            <BatchDownloader
              isPro={isPro}
              sessionToken={sessionToken}
              scrapeCreatorsKey={scKey}
              filePrefix={config.filePrefix}
              maxUrls={config.maxBatchUrls}
              referenceUrl={config.referenceUrl}
              locale={locale}
              t={t}
              onUnlockClick={() => navigateTo('home', 'ativar-chave')}
              onDownloadComplete={handleDownloadComplete}
              onExtractMp3={handleExtractMp3}
              onToast={pushToast}
            />
          )}

          {view === 'integrations' && (
            <IntegrationsView
              apiKey={scKey}
              creditsRemaining={scCredits}
              apifyToken={apifyToken}
              apifyUsername={apifyUsername}
              cloudSyncActive={cloudSyncActive}
              locale={locale}
              t={t}
              onSaveKey={handleSaveScKey}
              onRemoveKey={handleRemoveScKey}
              onSaveApifyToken={handleSaveApifyToken}
              onRemoveApifyToken={handleRemoveApifyToken}
              onOpenAccount={() => navigateTo('account')}
            />
          )}

          {view === 'account' && (
            <AccountView
              locale={locale}
              onOpenIntegrations={() => navigateTo('integrations')}
              onToast={pushToast}
            />
          )}

          {view === 'history' && config.showHistory && (
            <HistorySection
              entries={history}
              locale={locale}
              t={t}
              onReloadEntry={handleReloadEntry}
              onRemoveEntry={handleRemoveHistoryEntry}
              onClearAll={handleClearHistory}
              onTryReference={() => {
                setView('downloader');
                window.scrollTo({ top: 0, behavior: 'smooth' });
                void extractUrl(config.referenceUrl, false);
              }}
            />
          )}

          {view === 'guide' && config.showHowItWorks && (
            <section className="space-y-8">
              <div className="border-b border-[#E4E6EC] dark:border-[#242834] pb-4">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#111216] dark:text-white tracking-tight">
                  {t.howItWorks.title}
                </h1>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {t.howItWorks.steps.map((step) => (
                  <div
                    key={step.title}
                    className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-6 space-y-2"
                  >
                    <p className="font-display text-sm font-semibold text-[#111216] dark:text-white">
                      {step.title}
                    </p>
                    <p className="text-sm text-[#5C6472] dark:text-[#9CA3B2] leading-relaxed">
                      {step.body}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </main>

        <footer className="border-t border-[#E4E6EC] dark:border-[#1E222D] bg-white dark:bg-[#0F1117] transition-colors mt-auto">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#6B7280] dark:text-[#8E96A6]">
            <p className="inline-flex items-center gap-2 flex-wrap">
              <BrandMark size="sm" />
              <span className="font-display font-semibold text-[#111216] dark:text-white">
                {config.appName}
              </span>
              <span aria-hidden="true">·</span>
              <span>{config.footerNote || t.footer.tagline}</span>
            </p>
            <nav className="flex flex-wrap items-center gap-x-4 gap-y-1 font-medium">
              <button
                type="button"
                onClick={() => setLegalDoc('disclaimer')}
                className="hover:text-[#111216] dark:hover:text-white transition-colors cursor-pointer"
              >
                {t.legal.disclaimerLink}
              </button>
              <button
                type="button"
                onClick={() => setLegalDoc('privacy')}
                className="hover:text-[#111216] dark:hover:text-white transition-colors cursor-pointer"
              >
                {t.legal.privacyLink}
              </button>
              <button
                type="button"
                onClick={() => setLegalDoc('terms')}
                className="hover:text-[#111216] dark:hover:text-white transition-colors cursor-pointer"
              >
                {t.legal.termsLink}
              </button>
              <button
                type="button"
                onClick={() => setSupportOpen(true)}
                className="hover:text-[#111216] dark:hover:text-white transition-colors cursor-pointer"
              >
                {t.footer.supportLabel}
              </button>
            </nav>
          </div>
        </footer>
      </div>

      <SupportModal
        open={supportOpen}
        config={config}
        t={t}
        onClose={() => setSupportOpen(false)}
      />
      <LegalModal
        docType={legalDoc}
        appName={config.appName}
        supportEmail={config.supportEmail}
        t={t}
        onClose={() => setLegalDoc(null)}
      />
      <AudioPreviewModal
        open={audioModal.open}
        title={audioModal.title}
        subtitle={audioModal.subtitle}
        stage={audioModal.stage}
        progress={audioModal.progress}
        error={audioModal.error}
        result={audioModal.result}
        locale={locale}
        t={t}
        onDownload={handleDownloadMp3Result}
        onClose={handleCloseAudioModal}
      />
      <ToastHost toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
