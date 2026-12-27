import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Download,
  Film,
  Image as ImageIcon,
  Layers,
  Loader2,
  Lock,
  Music2,
  Trash2,
} from 'lucide-react';
import type {
  AppLocale,
  BatchExtractItemResult,
  ExtractedPost,
} from '../../shared/types.ts';
import type { Translations } from '../i18n/translations.ts';
import { formatBytes, formatDimensions, formatDuration, safeReadJson } from '../utils/format.ts';
import type { ToastTone } from './ToastHost.tsx';

interface BatchDownloaderProps {
  isPro: boolean;
  sessionToken: string | null;
  scrapeCreatorsKey?: string;
  filePrefix?: string;
  maxUrls: number;
  referenceUrl: string;
  locale: AppLocale;
  t: Translations;
  onUnlockClick: () => void;
  onDownloadComplete: (post: ExtractedPost) => void;
  onExtractMp3?: (token: string, filename: string, title: string, subtitle: string) => void;
  onToast?: (message: string, tone?: ToastTone) => void;
}

type RowDownloadState = 'idle' | 'downloading' | 'done' | 'error';

export function BatchDownloader({
  isPro,
  sessionToken,
  scrapeCreatorsKey,
  filePrefix,
  maxUrls,
  referenceUrl,
  locale,
  t,
  onUnlockClick,
  onDownloadComplete,
  onExtractMp3,
  onToast,
}: BatchDownloaderProps) {
  const [rawText, setRawText] = useState('');
  const [fetching, setFetching] = useState(false);
  const [fetchProgress, setFetchProgress] = useState<{ current: number; total: number } | null>(
    null
  );
  const [sessionExpired, setSessionExpired] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [results, setResults] = useState<BatchExtractItemResult[]>([]);
  const [selectedUrls, setSelectedUrls] = useState<Set<string>>(new Set());
  const [rowStatus, setRowStatus] = useState<Record<string, RowDownloadState>>({});
  const [queueProgress, setQueueProgress] = useState<{ current: number; total: number } | null>(
    null
  );
  const [thumbFailed, setThumbFailed] = useState<Record<string, boolean>>({});

  const parsedUrls = useMemo(() => {
    const unique = new Set<string>();
    for (const line of rawText.split(/\r?\n/)) {
      const cleaned = line
        .trim()
        .replace(/^[<"'(]+/, '')
        .replace(/[>"'`,;.)]+$/, '')
        .trim();
      if (cleaned) unique.add(cleaned);
    }
    return Array.from(unique).slice(0, maxUrls);
  }, [rawText, maxUrls]);

  const readyItems = useMemo(
    () => results.filter((item): item is BatchExtractItemResult & { post: ExtractedPost } =>
      Boolean(item.ok && item.post)
    ),
    [results]
  );

  const selectedReady = useMemo(
    () => readyItems.filter((item) => selectedUrls.has(item.inputUrl)),
    [readyItems, selectedUrls]
  );

  if (!isPro) {
    return (
      <section className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-8 sm:p-12 text-center space-y-5">
        <div className="w-12 h-12 rounded-2xl brand-gradient text-white mx-auto flex items-center justify-center">
          <Lock className="w-5 h-5" />
        </div>
        <div className="max-w-md mx-auto space-y-2">
          <h1 className="font-display text-xl sm:text-2xl font-bold text-[#111216] dark:text-white">
            {t.batch.lockedTitle}
          </h1>
          <p className="text-sm text-[#5C6472] dark:text-[#9CA3B2] leading-relaxed">
            {t.batch.lockedSubtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={onUnlockClick}
          className="min-h-[46px] px-6 py-2.5 rounded-xl brand-gradient text-white text-sm font-semibold hover:brightness-95 transition-all cursor-pointer whitespace-nowrap"
        >
          {t.batch.lockedCta}
        </button>
      </section>
    );
  }

  async function sleep(ms: number) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  async function handleFetchBatch() {
    if (parsedUrls.length === 0) {
      setErrorMsg(t.batch.emptyNotice);
      return;
    }

    setErrorMsg(null);
    setSessionExpired(false);
    setFetching(true);
    setResults([]);
    setSelectedUrls(new Set());
    setRowStatus({});
    setThumbFailed({});

    const collected: BatchExtractItemResult[] = [];
    const nextSelected = new Set<string>();

    try {
      for (let i = 0; i < parsedUrls.length; i += 1) {
        const singleUrl = parsedUrls[i];
        setFetchProgress({ current: i + 1, total: parsedUrls.length });

        const response = await fetch('/api/extract/batch', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {}),
            ...(scrapeCreatorsKey?.trim()
              ? { 'X-ScrapeCreators-Key': scrapeCreatorsKey.trim() }
              : {}),
          },
          body: JSON.stringify({ urls: [singleUrl] }),
        });

        if (response.status === 405) {
          setErrorMsg(t.error.apiUnavailable);
          return;
        }

        const payload = await safeReadJson<{
          results?: BatchExtractItemResult[];
          error?: string;
          code?: string;
        }>(response);

        if (response.status === 403 || payload?.code === 'SESSION_EXPIRED') {
          setSessionExpired(true);
          setErrorMsg(null);
          return;
        }

        if (!response.ok || !payload?.results || payload.results.length === 0) {
          collected.push({
            inputUrl: singleUrl,
            ok: false,
            error: {
              error: payload?.error || (response.ok ? t.error.apiUnavailable : t.error.fallback),
              code: 'UPSTREAM_ERROR',
            },
          });
        } else {
          const item = payload.results[0];
          collected.push(item);
          if (item.ok && item.post) {
            nextSelected.add(item.inputUrl);
          }
        }

        setResults([...collected]);
        setSelectedUrls(new Set(nextSelected));
      }
    } catch {
      setErrorMsg(t.error.networkError);
    } finally {
      setFetchProgress(null);
      setFetching(false);
    }
  }

  async function downloadPostPrimary(inputUrl: string, post: ExtractedPost) {
    setRowStatus((prev) => ({ ...prev, [inputUrl]: 'downloading' }));
    try {
      for (let idx = 0; idx < post.items.length; idx += 1) {
        const item = post.items[idx];
        if (idx > 0) {
          await sleep(450);
        }
        const res = await fetch(`/api/media/${encodeURIComponent(item.mediaToken)}`);
        if (!res.ok) {
          throw new Error('DOWNLOAD_FAILED');
        }
        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = item.filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
      }
      onDownloadComplete(post);
      setRowStatus((prev) => ({ ...prev, [inputUrl]: 'done' }));
      onToast?.(t.toast.videoSaved, 'success');
    } catch {
      setRowStatus((prev) => ({ ...prev, [inputUrl]: 'error' }));
    }
  }

  async function handleDownloadSelected() {
    if (selectedReady.length === 0) return;
    for (let i = 0; i < selectedReady.length; i += 1) {
      const target = selectedReady[i];
      if (i > 0) {
        await sleep(450);
      }
      setQueueProgress({ current: i + 1, total: selectedReady.length });
      await downloadPostPrimary(target.inputUrl, target.post);
    }
    setQueueProgress(null);
  }

  function toggleSelect(url: string) {
    setSelectedUrls((prev) => {
      const next = new Set(prev);
      if (next.has(url)) next.delete(url);
      else next.add(url);
      return next;
    });
  }

  const allSelected = readyItems.length > 0 && selectedReady.length === readyItems.length;

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111216] dark:text-white flex items-center gap-2.5">
          <Layers className="w-6 h-6 brand-accent-text shrink-0" />
          {t.batch.title}
        </h1>
        <p className="text-sm sm:text-[15px] text-[#5C6472] dark:text-[#9CA3B2] max-w-[65ch]">
          {t.batch.subtitle(maxUrls)}
        </p>
      </div>

      {/* Input Card */}
      <div className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-5 sm:p-6 space-y-4">
        <textarea
          rows={5}
          value={rawText}
          onChange={(e) => {
            setRawText(e.target.value);
            setErrorMsg(null);
          }}
          placeholder={t.batch.placeholder}
          aria-label={t.batch.textareaAria}
          className="w-full rounded-xl bg-[#F6F6F8] dark:bg-[#191C24] border border-[#D4D7DF] dark:border-[#2A2E3B] p-4 text-sm font-mono text-[#111216] dark:text-white placeholder:text-[#9CA3B2] dark:placeholder:text-[#666E80] focus:outline-none focus:border-[#E1306C] resize-y"
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#5C6472] dark:text-[#9CA3B2]">
            <span className="font-mono tabular-nums">
              {t.batch.limitNote(parsedUrls.length, maxUrls)}
            </span>
            <button
              type="button"
              onClick={() => setRawText(referenceUrl)}
              className="brand-accent-text font-medium hover:opacity-80 cursor-pointer"
            >
              {t.batch.loadSample}
            </button>
            {rawText && (
              <button
                type="button"
                onClick={() => {
                  setRawText('');
                  setResults([]);
                  setSelectedUrls(new Set());
                  setErrorMsg(null);
                }}
                className="inline-flex items-center gap-1 hover:text-[#B42318] dark:hover:text-[#FCA5A5] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t.batch.clearList}
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={fetching}
            onClick={() => void handleFetchBatch()}
            className="min-h-[46px] px-6 py-2.5 rounded-xl brand-gradient text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:brightness-95 disabled:opacity-70 transition-all cursor-pointer whitespace-nowrap"
          >
            {fetching ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {fetchProgress
                  ? t.batch.fetchingItem(fetchProgress.current, fetchProgress.total)
                  : t.batch.fetching}
              </>
            ) : (
              t.batch.fetchAll
            )}
          </button>
        </div>

        {sessionExpired && (
          <div
            role="alert"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FEF3F2] dark:bg-[#2A1517] border border-[#FECDCA] dark:border-[#5E2326] rounded-xl p-4"
          >
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-[#B42318] dark:text-[#FCA5A5]">
                {t.batch.sessionExpiredTitle}
              </p>
              <p className="text-xs text-[#7A271A] dark:text-[#FDA4AF]">
                {t.batch.sessionExpiredSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={onUnlockClick}
              className="min-h-[38px] px-4 py-2 rounded-lg brand-gradient text-white text-xs font-semibold hover:brightness-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              {t.batch.sessionExpiredCta}
            </button>
          </div>
        )}

        {errorMsg && (
          <p
            role="alert"
            className="text-xs text-[#B42318] dark:text-[#FCA5A5] bg-[#FEF3F2] dark:bg-[#2A1517] border border-[#FECDCA] dark:border-[#5E2326] rounded-lg px-3.5 py-2.5"
          >
            {errorMsg}
          </p>
        )}
      </div>

      {/* Results List */}
      {results.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                if (allSelected) {
                  setSelectedUrls(new Set());
                } else {
                  setSelectedUrls(new Set(readyItems.map((i) => i.inputUrl)));
                }
              }}
              className="text-xs font-semibold text-[#343A46] dark:text-[#D3D7E0] hover:text-[#E1306C] transition-colors cursor-pointer"
            >
              {allSelected ? t.batch.deselectAll : t.batch.selectAll}
            </button>

            <button
              type="button"
              disabled={selectedReady.length === 0 || queueProgress !== null}
              onClick={() => void handleDownloadSelected()}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#111216] dark:bg-white text-white dark:text-[#111216] text-xs font-semibold inline-flex items-center gap-2 hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer whitespace-nowrap"
            >
              {queueProgress ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {t.batch.downloadingQueue(queueProgress.current, queueProgress.total)}
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  {t.batch.downloadSelected(selectedReady.length)}
                </>
              )}
            </button>
          </div>

          <div className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl divide-y divide-[#ECEEF3] dark:divide-[#232733] overflow-hidden">
            {results.map((entry) => {
              if (!entry.ok || !entry.post) {
                return (
                  <div
                    key={entry.inputUrl}
                    className="p-4 flex items-start gap-3 text-sm"
                  >
                    <AlertCircle className="w-4 h-4 text-[#B42318] dark:text-[#F87171] shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-xs text-[#343A46] dark:text-[#D3D7E0] truncate">
                        {entry.inputUrl}
                      </p>
                      <p className="text-xs text-[#B42318] dark:text-[#FCA5A5] mt-0.5">
                        {entry.error ? t.error.byCode[entry.error.code] || entry.error.error : t.batch.statusError}
                      </p>
                    </div>
                  </div>
                );
              }

              const primary = entry.post.items[0];
              const thumbUrl = primary.thumbnailToken
                ? `/api/thumb/${encodeURIComponent(primary.thumbnailToken)}`
                : null;
              const status = rowStatus[entry.inputUrl] || 'idle';
              const checked = selectedUrls.has(entry.inputUrl);

              return (
                <div
                  key={entry.inputUrl}
                  className="p-4 flex flex-col sm:flex-row sm:items-center gap-4 hover:bg-[#F9FAFB] dark:hover:bg-[#181B23] transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSelect(entry.inputUrl)}
                      aria-label={`@${entry.post.author.username} ${entry.post.shortcode}`}
                      className="w-4 h-4 rounded accent-[#E1306C] cursor-pointer shrink-0"
                    />

                    <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#171A23] shrink-0 flex items-center justify-center">
                      {thumbUrl && !thumbFailed[primary.mediaToken] ? (
                        <img
                          src={thumbUrl}
                          alt=""
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setThumbFailed((prev) => ({ ...prev, [primary.mediaToken]: true }))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : primary.kind === 'video' ? (
                        <Film className="w-5 h-5 text-[#9CA3AF]" />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-[#9CA3AF]" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#111216] dark:text-white truncate">
                        @{entry.post.author.username}
                        <span className="ml-2 font-mono text-xs font-normal text-[#6B7280] dark:text-[#8E96A6]">
                          {entry.post.shortcode}
                        </span>
                      </p>
                      <p className="text-xs text-[#5C6472] dark:text-[#9CA3B2] mt-0.5 flex flex-wrap items-center gap-2 font-mono tabular-nums">
                        <span>{t.result.postTypes[entry.post.postType]}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {formatDimensions(primary.width, primary.height, t.result.originalDimension)}
                        </span>
                        {primary.durationSec ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{formatDuration(primary.durationSec)}</span>
                          </>
                        ) : null}
                        <span aria-hidden="true">·</span>
                        <span>{formatBytes(primary.fileSizeBytes, locale)}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {primary.kind === 'video' && onExtractMp3 && (
                      <button
                        type="button"
                        onClick={() => {
                          const baseName = filePrefix
                            ? `${filePrefix}-${entry.post!.author.username}-${entry.post!.shortcode}.mp3`
                            : primary.filename.replace(/\.[^.]+$/, '') + '.mp3';
                          onExtractMp3(
                            primary.mediaToken,
                            baseName,
                            `@${entry.post!.author.username} · ${entry.post!.shortcode}`,
                            t.result.postTypes[entry.post!.postType]
                          );
                        }}
                        className="min-h-[40px] px-3 py-2 rounded-lg border border-[#D4D7DF] dark:border-[#2F3443] hover:border-[#E1306C] hover:text-[#E1306C] dark:hover:text-[#FF6B9C] text-xs font-semibold text-[#111216] dark:text-white inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Music2 className="w-3.5 h-3.5" />
                        MP3
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={status === 'downloading'}
                      onClick={() => void downloadPostPrimary(entry.inputUrl, entry.post!)}
                      className="min-h-[40px] px-4 py-2 rounded-lg border border-[#D4D7DF] dark:border-[#2F3443] hover:border-[#E1306C] text-xs font-semibold text-[#111216] dark:text-white inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-60 whitespace-nowrap"
                    >
                      {status === 'downloading' ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          {t.batch.statusDownloading}
                        </>
                      ) : status === 'done' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                          {t.batch.statusDone}
                        </>
                      ) : (
                        <>
                          <Download className="w-3.5 h-3.5" />
                          {t.batch.downloadOne}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
