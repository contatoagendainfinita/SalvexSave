import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Disc3,
  Download,
  ExternalLink,
  Film,
  Heart,
  Loader2,
  Music2,
  Play,
  Plug,
} from 'lucide-react';
import type {
  ApifyAudioResult,
  AppLocale,
  AudioReelItem,
  ExtractedAudioReels,
} from '../../shared/types.ts';
import type { Translations } from '../i18n/translations.ts';
import { formatCompactCount, formatDuration, safeReadJson } from '../utils/format.ts';
import type { ToastTone } from './ToastHost.tsx';

interface AudioViewProps {
  scrapeCreatorsKey: string;
  apifyToken: string;
  filePrefix: string;
  locale: AppLocale;
  t: Translations;
  onRouteToPost: (url: string) => void;
  onExtractMp3: (token: string, filename: string, title: string, subtitle: string) => void;
  onOpenIntegrations: () => void;
  onToast: (message: string, tone?: ToastTone) => void;
}

const SAMPLE_AUDIO_URL = 'https://www.instagram.com/reels/audio/444416492801171/';

const PROVIDER_COPY = {
  'pt-BR': {
    apifyTab: 'Apify (memo23)',
    scTab: 'ScrapeCreators (Reels)',
    includeReels: 'Incluir Reels que usam o áudio',
    downloadAudioFlag: 'Tentar baixar áudio',
    apifyEmpty: 'Nenhum detalhe retornado pela Apify para este ID.',
    downloadAudioBtn: 'Baixar áudio',
    openIg: 'Abrir no Instagram',
    openExternal: 'Abrir áudio',
    usesLabel: (n: string) => `${n} usos`,
    explicit: 'Explícito',
    apifyMissing: 'Configure seu token da Apify no menu de integrações para usar memo23.',
  },
  en: {
    apifyTab: 'Apify (memo23)',
    scTab: 'ScrapeCreators (Reels)',
    includeReels: 'Include Reels using sound',
    downloadAudioFlag: 'Try downloading audio',
    apifyEmpty: 'No details returned by Apify for this track ID.',
    downloadAudioBtn: 'Download audio',
    openIg: 'Open on Instagram',
    openExternal: 'Open audio',
    usesLabel: (n: string) => `${n} uses`,
    explicit: 'Explicit',
    apifyMissing: 'Configure your Apify token in Integrations to use memo23.',
  },
  es: {
    apifyTab: 'Apify (memo23)',
    scTab: 'ScrapeCreators (Reels)',
    includeReels: 'Incluir Reels con este audio',
    downloadAudioFlag: 'Intentar descargar audio',
    apifyEmpty: 'Apify no devolvió detalles para este ID.',
    downloadAudioBtn: 'Descargar audio',
    openIg: 'Abrir en Instagram',
    openExternal: 'Abrir audio',
    usesLabel: (n: string) => `${n} usos`,
    explicit: 'Explícito',
    apifyMissing: 'Configura tu token de Apify en Integraciones para usar memo23.',
  },
} as const;

export function AudioView({
  scrapeCreatorsKey,
  apifyToken,
  filePrefix,
  locale,
  t,
  onRouteToPost,
  onExtractMp3,
  onOpenIntegrations,
  onToast,
}: AudioViewProps) {
  const pCopy = PROVIDER_COPY[locale];
  const [provider, setProvider] = useState<'apify' | 'scrapecreators'>(() =>
    apifyToken.trim() || !scrapeCreatorsKey.trim() ? 'apify' : 'scrapecreators'
  );
  const [input, setInput] = useState('');
  const [includeReels, setIncludeReels] = useState(false);
  const [downloadAudio, setDownloadAudio] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [needsKey, setNeedsKey] = useState(false);
  const [result, setResult] = useState<ExtractedAudioReels | null>(null);
  const [apifyResult, setApifyResult] = useState<ApifyAudioResult | null>(null);
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});
  const [downloadingCode, setDownloadingCode] = useState<string | null>(null);

  async function runLookup(raw: string, targetProvider = provider) {
    const cleaned = raw.trim();
    if (!cleaned) {
      setErrorMsg(t.audio.emptyError);
      return;
    }

    // If user pastes a regular Reel/video link, route smoothly to post view for instant MP3 extraction
    if (/instagram\.com\/(?:p|reel|reels|tv)\/(?!audio\/)/i.test(cleaned)) {
      onRouteToPost(cleaned);
      return;
    }

    setErrorMsg(null);
    setNeedsKey(false);
    setLoading(true);
    setFailedThumbs({});

    try {
      if (targetProvider === 'apify') {
        const response = await fetch('/api/extract/apify-audio', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(apifyToken.trim() ? { 'X-Apify-Token': apifyToken.trim() } : {}),
          },
          body: JSON.stringify({
            url: cleaned,
            downloadAudio,
            includeReelsUsingSound: includeReels,
          }),
        });

        if (response.status === 405) {
          setApifyResult(null);
          setErrorMsg(t.error.apiUnavailable);
          return;
        }

        const payload = await safeReadJson<ApifyAudioResult & { error?: string; code?: string }>(
          response
        );
        if (!payload || !response.ok || 'error' in payload) {
          if (payload?.code === 'SCRAPECREATORS_REQUIRED' || response.status === 401) {
            setNeedsKey(true);
          }
          setApifyResult(null);
          setErrorMsg(
            payload?.error || (response.ok ? t.error.apiUnavailable : pCopy.apifyMissing)
          );
          return;
        }

        setResult(null);
        setApifyResult(payload);
        return;
      }

      const response = await fetch('/api/extract/audio-reels', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(scrapeCreatorsKey.trim()
            ? { 'X-ScrapeCreators-Key': scrapeCreatorsKey.trim() }
            : {}),
        },
        body: JSON.stringify({ url: cleaned }),
      });

      if (response.status === 405) {
        setResult(null);
        setErrorMsg(t.error.apiUnavailable);
        return;
      }

      const payload = await safeReadJson<ExtractedAudioReels & { error?: string; code?: string }>(
        response
      );

      if (!payload || !response.ok || 'error' in payload) {
        if (payload?.code === 'SCRAPECREATORS_REQUIRED' || response.status === 401) {
          setNeedsKey(true);
        }
        setResult(null);
        setErrorMsg(
          payload?.code === 'SCRAPECREATORS_REQUIRED'
            ? t.error.byCode.SCRAPECREATORS_REQUIRED
            : payload?.error || (response.ok ? t.error.apiUnavailable : t.error.fallback)
        );
        return;
      }

      setApifyResult(null);
      setResult(payload);
    } catch {
      setResult(null);
      setApifyResult(null);
      setErrorMsg(t.error.networkError);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void runLookup(input);
  }

  async function handleDownloadToken(token: string, filename: string, key: string) {
    if (downloadingCode === key) return;
    setDownloadingCode(key);
    try {
      const res = await fetch(`/api/media/${encodeURIComponent(token)}`);
      if (!res.ok) throw new Error('VIDEO_DOWNLOAD_FAILED');
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
      onToast(t.toast.videoSaved, 'success');
    } catch {
      onToast(t.result.downloadFailed, 'error');
    } finally {
      setDownloadingCode(null);
    }
  }

  const activeReelsList: AudioReelItem[] = result?.reels || [];
  const hasAnyProviderKey = Boolean(apifyToken.trim() || scrapeCreatorsKey.trim());

  const renderReelCard = (item: AudioReelItem, titleContext: string) => {
    const thumbUrl = item.thumbnailToken
      ? `/api/thumb/${encodeURIComponent(item.thumbnailToken)}`
      : null;
    const views = formatCompactCount(item.viewsCount, locale, t);
    const likes = formatCompactCount(item.likesCount, locale, t);
    return (
      <article
        key={item.shortcode}
        className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl overflow-hidden flex flex-col"
      >
        <div className="relative aspect-[9/14] bg-[#0F1117] flex items-center justify-center overflow-hidden">
          {thumbUrl && !failedThumbs[item.shortcode] ? (
            <img
              src={thumbUrl}
              alt={`@${item.authorUsername}`}
              referrerPolicy="no-referrer"
              onError={() => setFailedThumbs((prev) => ({ ...prev, [item.shortcode]: true }))}
              className="w-full h-full object-cover"
            />
          ) : (
            <Film className="w-8 h-8 text-[#6B7280]" />
          )}

          {item.durationSec ? (
            <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/75 text-white text-[11px] font-mono tabular-nums">
              {formatDuration(item.durationSec)}
            </span>
          ) : null}
        </div>

        <div className="p-3.5 space-y-3 flex-1 flex flex-col justify-between">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#111216] dark:text-white truncate">
              @{item.authorUsername}
            </p>
            {item.captionPreview && (
              <p className="text-xs text-[#5C6472] dark:text-[#9CA3B2] line-clamp-2">
                {item.captionPreview}
              </p>
            )}
            <div className="flex items-center gap-3 text-[11px] text-[#6B7280] dark:text-[#8E96A6] tabular-nums pt-0.5">
              {views && (
                <span className="inline-flex items-center gap-1">
                  <Play className="w-3 h-3" />
                  {views}
                </span>
              )}
              {likes && (
                <span className="inline-flex items-center gap-1">
                  <Heart className="w-3 h-3" />
                  {likes}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 pt-1">
            <button
              type="button"
              disabled={!item.videoToken || downloadingCode === item.shortcode}
              onClick={() =>
                item.videoToken &&
                void handleDownloadToken(item.videoToken, item.videoFilename, item.shortcode)
              }
              className="min-h-[38px] px-2 rounded-lg brand-gradient text-white text-xs font-semibold inline-flex items-center justify-center gap-1 hover:brightness-95 disabled:opacity-50 transition-all cursor-pointer"
            >
              {downloadingCode === item.shortcode ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              {t.audio.downloadMp4}
            </button>
            <button
              type="button"
              disabled={!item.videoToken}
              onClick={() =>
                item.videoToken &&
                onExtractMp3(
                  item.videoToken,
                  `${filePrefix}-${item.shortcode}-audio.mp3`,
                  `@${item.authorUsername}`,
                  titleContext || item.shortcode
                )
              }
              className="min-h-[38px] px-2 rounded-lg border border-[#D4D7DF] dark:border-[#2F3443] hover:border-[#E1306C] text-xs font-semibold text-[#111216] dark:text-white inline-flex items-center justify-center gap-1 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Music2 className="w-3.5 h-3.5 brand-accent-text" />
              {t.audio.extractMp3}
            </button>
            <button
              type="button"
              onClick={() => onRouteToPost(item.canonicalUrl)}
              className="min-h-[38px] px-2 rounded-lg border border-[#D4D7DF] dark:border-[#2F3443] hover:bg-[#F6F6F8] dark:hover:bg-[#1B1E28] text-xs font-semibold text-[#343A46] dark:text-[#D3D7E0] inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              {t.audio.openReel}
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <section className="space-y-6">
      <div className="max-w-2xl space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111216] dark:text-white flex items-center gap-2.5">
          <Music2 className="w-6 h-6 brand-accent-text shrink-0" />
          {t.audio.headline}
        </h1>
        <p className="text-sm sm:text-[15px] text-[#5C6472] dark:text-[#9CA3B2] leading-relaxed">
          {t.audio.subtitle}
        </p>
      </div>

      {/* Provider Switcher */}
      <div className="inline-flex p-1 bg-[#EAECEF] dark:bg-[#171A23] rounded-xl border border-[#E0E2E9] dark:border-[#242834]">
        <button
          type="button"
          onClick={() => {
            setProvider('apify');
            setErrorMsg(null);
            setNeedsKey(false);
          }}
          className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            provider === 'apify'
              ? 'bg-white dark:bg-[#262B37] text-[#111216] dark:text-white shadow-xs'
              : 'text-[#5C6472] dark:text-[#9CA3B2]'
          }`}
        >
          {pCopy.apifyTab}
        </button>
        <button
          type="button"
          onClick={() => {
            setProvider('scrapecreators');
            setErrorMsg(null);
            setNeedsKey(false);
          }}
          className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            provider === 'scrapecreators'
              ? 'bg-white dark:bg-[#262B37] text-[#111216] dark:text-white shadow-xs'
              : 'text-[#5C6472] dark:text-[#9CA3B2]'
          }`}
        >
          {pCopy.scTab}
        </button>
      </div>

      <div className="space-y-3">
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-[#13151B] border border-[#D4D7DF] dark:border-[#282C39] focus-within:border-[#E1306C] focus-within:ring-3 focus-within:ring-[#E1306C]/15 rounded-2xl p-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 transition-all"
        >
          <input
            type="text"
            inputMode="url"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setErrorMsg(null);
            }}
            placeholder={t.audio.placeholder}
            aria-label={t.audio.placeholder}
            className="flex-1 min-h-[46px] px-3.5 text-sm sm:text-[15px] text-[#111216] dark:text-white bg-transparent placeholder:text-[#9CA3B2] dark:placeholder:text-[#666E80] focus:outline-none font-mono truncate"
          />
          <button
            type="submit"
            disabled={loading}
            className="min-h-[46px] px-6 py-2.5 rounded-xl brand-gradient text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all hover:brightness-95 disabled:opacity-75 cursor-pointer whitespace-nowrap shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {t.audio.loading}
              </>
            ) : (
              <>
                {t.audio.submit}
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {provider === 'apify' && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-1 text-xs text-[#4B5363] dark:text-[#A0A7B8]">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={downloadAudio}
                onChange={(e) => setDownloadAudio(e.target.checked)}
                className="w-4 h-4 rounded accent-[#E1306C]"
              />
              {pCopy.downloadAudioFlag}
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeReels}
                onChange={(e) => setIncludeReels(e.target.checked)}
                className="w-4 h-4 rounded accent-[#E1306C]"
              />
              {pCopy.includeReels}
            </label>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#5C6472] dark:text-[#9CA3B2]">
          <p className="flex items-center gap-2 flex-wrap">
            <span>{t.audio.sampleLabel}</span>
            <button
              type="button"
              onClick={() => {
                setInput(SAMPLE_AUDIO_URL);
                void runLookup(SAMPLE_AUDIO_URL);
              }}
              className="font-mono brand-accent-text hover:opacity-80 underline underline-offset-2 transition-opacity cursor-pointer"
            >
              instagram.com/reels/audio/444416492801171/
            </button>
          </p>
        </div>
      </div>

      {/* Setup Card when selected provider has no token */}
      {!hasAnyProviderKey && (
        <div className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-start gap-3.5">
            <Plug className="w-5 h-5 brand-accent-text shrink-0 mt-0.5" />
            <div className="space-y-1.5 text-sm">
              <p className="font-semibold text-[#111216] dark:text-white">{t.audio.noteTitle}</p>
              <p className="text-[#5C6472] dark:text-[#9CA3B2] leading-relaxed">
                {t.audio.noteBody}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5 sm:pl-8">
            <button
              type="button"
              onClick={onOpenIntegrations}
              className="min-h-[42px] px-4 py-2 rounded-xl brand-gradient text-white text-xs font-semibold hover:brightness-95 transition-all cursor-pointer whitespace-nowrap"
            >
              {t.integrations.bannerConfigureCta}
            </button>
            <a
              href="https://console.apify.com/settings/integrations"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#D4D7DF] dark:border-[#2F3443] hover:bg-[#F6F6F8] dark:hover:bg-[#1B1E28] text-xs font-semibold text-[#111216] dark:text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              Apify
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href="https://scrapecreators.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#D4D7DF] dark:border-[#2F3443] hover:bg-[#F6F6F8] dark:hover:bg-[#1B1E28] text-xs font-semibold text-[#111216] dark:text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              ScrapeCreators
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="bg-white dark:bg-[#13151B] border border-[#FECDCA] dark:border-[#5E2326] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#B42318] dark:text-[#F87171] shrink-0 mt-0.5" />
            <p className="text-sm text-[#5C6472] dark:text-[#9CA3B2] leading-relaxed">{errorMsg}</p>
          </div>
          {needsKey && (
            <button
              type="button"
              onClick={onOpenIntegrations}
              className="min-h-[40px] px-4 py-2 rounded-xl brand-gradient text-white text-xs font-semibold hover:brightness-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              {t.integrations.bannerConfigureCta}
            </button>
          )}
        </div>
      )}

      {/* Apify Result */}
      {apifyResult && (
        <div className="space-y-5">
          {apifyResult.tracks.length === 0 ? (
            <div className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-6 text-sm text-[#5C6472] dark:text-[#9CA3B2]">
              {pCopy.apifyEmpty}
            </div>
          ) : (
            apifyResult.tracks.map((track) => {
              const coverUrl = track.coverToken
                ? `/api/thumb/${encodeURIComponent(track.coverToken)}`
                : null;
              const uses = formatCompactCount(track.usesCount, locale, t);
              return (
                <div key={track.audioId} className="space-y-4">
                  <div className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-5 flex flex-col sm:flex-row gap-5 items-start sm:items-center">
                    <div className="w-24 h-24 rounded-xl overflow-hidden bg-[#171A23] shrink-0 flex items-center justify-center">
                      {coverUrl && !failedThumbs[`track-${track.audioId}`] ? (
                        <img
                          src={coverUrl}
                          alt={track.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedThumbs((prev) => ({
                              ...prev,
                              [`track-${track.audioId}`]: true,
                            }))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Disc3 className="w-8 h-8 text-[#9CA3AF]" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0 space-y-1.5">
                      <h2 className="font-display text-lg font-bold text-[#111216] dark:text-white truncate">
                        {track.title}
                      </h2>
                      {track.artistName && (
                        <p className="text-sm text-[#5C6472] dark:text-[#9CA3B2]">
                          {track.artistName}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#6B7280] dark:text-[#8E96A6] font-mono tabular-nums">
                        <span>#{track.audioId}</span>
                        {track.durationSec ? <span>{formatDuration(track.durationSec)}</span> : null}
                        {uses ? <span>{pCopy.usesLabel(uses)}</span> : null}
                        {track.isExplicit ? <span>{pCopy.explicit}</span> : null}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 shrink-0">
                      {track.audioToken && (
                        <button
                          type="button"
                          disabled={downloadingCode === `track-${track.audioId}`}
                          onClick={() =>
                            void handleDownloadToken(
                              track.audioToken!,
                              track.audioFilename,
                              `track-${track.audioId}`
                            )
                          }
                          className="min-h-[42px] px-4 py-2 rounded-xl brand-gradient text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:brightness-95 transition-all cursor-pointer"
                        >
                          {downloadingCode === `track-${track.audioId}` ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                          {pCopy.downloadAudioBtn}
                        </button>
                      )}
                      {track.audioExternalUrl && !track.audioToken && (
                        <a
                          href={track.audioExternalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[42px] px-4 py-2 rounded-xl brand-gradient text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:brightness-95 transition-all"
                        >
                          {pCopy.openExternal}
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <a
                        href={track.igUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[42px] px-4 py-2 rounded-xl border border-[#D4D7DF] dark:border-[#2F3443] text-xs font-semibold text-[#111216] dark:text-white inline-flex items-center gap-1.5 hover:bg-[#F6F6F8] dark:hover:bg-[#1B1E28]"
                      >
                        {pCopy.openIg}
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>

                  {track.rawReels.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {track.rawReels.map((reel) => renderReelCard(reel, track.title))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ScrapeCreators Result */}
      {result && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E6EC] dark:border-[#242834] pb-3">
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#111216] dark:text-white truncate">
                {result.title || `Áudio #${result.audioId}`}
              </h2>
              {result.artistName && (
                <p className="text-xs text-[#5C6472] dark:text-[#9CA3B2]">{result.artistName}</p>
              )}
            </div>
            <span className="text-xs font-mono text-[#6B7280] dark:text-[#8E96A6] tabular-nums">
              {t.audio.reelsCount(activeReelsList.length)}
            </span>
          </div>

          {activeReelsList.length === 0 ? (
            <div className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-6 text-sm text-[#5C6472] dark:text-[#9CA3B2]">
              {t.audio.noReels}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeReelsList.map((item) => renderReelCard(item, result.title))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
