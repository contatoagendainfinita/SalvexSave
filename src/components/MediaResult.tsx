import { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Film,
  Image as ImageIcon,
  Loader2,
  Music2,
  Share2,
} from 'lucide-react';
import type { AppLocale, ExtractedMediaItem, ExtractedPost } from '../../shared/types.ts';
import type { Translations } from '../i18n/translations.ts';
import {
  formatBytes,
  formatCompactCount,
  formatDimensions,
  formatDuration,
  formatQualityLabel,
  isValidHttpUrl,
} from '../utils/format.ts';
import type { ToastTone } from './ToastHost.tsx';

interface MediaResultProps {
  post: ExtractedPost;
  filePrefix: string;
  locale: AppLocale;
  t: Translations;
  onDownloadComplete: (post: ExtractedPost) => void;
  onExtractMp3?: (token: string, filename: string, title: string, subtitle: string) => void;
  onToast?: (message: string, tone?: ToastTone) => void;
  autoDownloadTrigger: number;
}

interface DownloadState {
  status: 'idle' | 'downloading' | 'done' | 'error';
  progress: number | null;
  activeToken: string | null;
  message: string | null;
}

export function MediaResult({
  post,
  filePrefix,
  locale,
  t,
  onDownloadComplete,
  onExtractMp3,
  onToast,
  autoDownloadTrigger,
}: MediaResultProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [captionExpanded, setCaptionExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [captionCopied, setCaptionCopied] = useState(false);
  const [thumbFailed, setThumbFailed] = useState<Record<string, boolean>>({});
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [videoFailed, setVideoFailed] = useState<Record<string, boolean>>({});
  const [downloadState, setDownloadState] = useState<DownloadState>({
    status: 'idle',
    progress: null,
    activeToken: null,
    message: null,
  });

  useEffect(() => {
    setSelectedIndex(0);
    setCaptionExpanded(false);
    setAvatarFailed(false);
    setThumbFailed({});
    setVideoFailed({});
    setDownloadState({ status: 'idle', progress: null, activeToken: null, message: null });
  }, [post.shortcode, post.fetchedAt]);

  const currentItem: ExtractedMediaItem = post.items[selectedIndex] ?? post.items[0];
  const isCarousel = post.items.length > 1;
  const mediaPreviewUrl = `/api/media/${encodeURIComponent(currentItem.mediaToken)}?inline=1`;
  const thumbUrl = currentItem.thumbnailToken
    ? `/api/thumb/${encodeURIComponent(currentItem.thumbnailToken)}`
    : null;
  const avatarUrl = post.author.avatarToken
    ? `/api/thumb/${encodeURIComponent(post.author.avatarToken)}`
    : null;

  async function triggerFileDownload(token: string, filename: string, knownSize: number | null) {
    setDownloadState({
      status: 'downloading',
      progress: 0,
      activeToken: token,
      message: null,
    });

    const downloadUrl = `/api/media/${encodeURIComponent(token)}`;

    try {
      const response = await fetch(downloadUrl, { method: 'GET' });
      if (!response.ok) {
        let errText = t.result.downloadFailed;
        try {
          const data = (await response.json()) as { error?: string };
          if (data.error && locale === 'pt-BR') errText = data.error;
        } catch {
          // Keep localized fallback.
        }
        setDownloadState({ status: 'error', progress: null, activeToken: null, message: errText });
        return;
      }

      const headerLen = Number(response.headers.get('content-length') || 0);
      const totalBytes = headerLen > 0 ? headerLen : knownSize || 0;

      if (response.body) {
        const reader = response.body.getReader();
        const chunks: BlobPart[] = [];
        let received = 0;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            received += value.byteLength;
            if (totalBytes > 0) {
              setDownloadState({
                status: 'downloading',
                progress: Math.min(99, Math.round((received / totalBytes) * 100)),
                activeToken: token,
                message: t.result.bytesProgress(
                  formatBytes(received, locale),
                  formatBytes(totalBytes, locale)
                ),
              });
            } else {
              setDownloadState({
                status: 'downloading',
                progress: null,
                activeToken: token,
                message: t.result.bytesDownloaded(formatBytes(received, locale)),
              });
            }
          }
        }

        const blob = new Blob(chunks, {
          type: response.headers.get('content-type') || currentItem.mimeType,
        });
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
      } else {
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
      }

      onDownloadComplete(post);
      onToast?.(t.toast.videoSaved, 'success');
      setDownloadState({
        status: 'done',
        progress: 100,
        activeToken: null,
        message: t.result.downloadDone,
      });

      window.setTimeout(() => {
        setDownloadState((prev) =>
          prev.status === 'done'
            ? { status: 'idle', progress: null, activeToken: null, message: null }
            : prev
        );
      }, 3500);
    } catch {
      setDownloadState({
        status: 'error',
        progress: null,
        activeToken: null,
        message: t.result.connectionLost,
      });
    }
  }

  async function handleDownloadAll() {
    for (let i = 0; i < post.items.length; i += 1) {
      const item = post.items[i];
      await triggerFileDownload(item.mediaToken, item.filename, item.fileSizeBytes);
    }
  }

  useEffect(() => {
    if (autoDownloadTrigger > 0 && currentItem) {
      void triggerFileDownload(
        currentItem.mediaToken,
        currentItem.filename,
        currentItem.fileSizeBytes
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoDownloadTrigger]);

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(post.canonicalUrl);
      setCopied(true);
      onToast?.(t.toast.linkCopied, 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function handleCopyCaption() {
    if (!post.caption) return;
    try {
      await navigator.clipboard.writeText(post.caption);
      setCaptionCopied(true);
      onToast?.(t.toast.captionCopied, 'success');
      window.setTimeout(() => setCaptionCopied(false), 2000);
    } catch {
      setCaptionCopied(false);
    }
  }

  async function handleShare() {
    const shareUrl = post.canonicalUrl;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `@${post.author.username}`,
          text: post.caption ? post.caption.slice(0, 120) : `@${post.author.username}`,
          url: shareUrl,
        });
        return;
      } catch {
        // User canceled share sheet or fallback to clipboard.
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      onToast?.(t.toast.copiedShare, 'info');
    } catch {
      onToast?.(t.toast.shareUnavailable, 'info');
    }
  }

  const qualityLabel = formatQualityLabel(currentItem.width, currentItem.height);
  const viewsFormatted = formatCompactCount(post.viewsCount, locale, t);
  const likesFormatted = formatCompactCount(post.likesCount, locale, t);
  const commentsFormatted = formatCompactCount(post.commentsCount, locale, t);
  const isDownloadingCurrent =
    downloadState.status === 'downloading' && downloadState.activeToken === currentItem.mediaToken;
  const shouldTruncateCaption = post.caption.length > 220;
  const safeCanonicalUrl = isValidHttpUrl(post.canonicalUrl) ? post.canonicalUrl : null;
  const coverFilename = `${filePrefix}-${post.shortcode}-capa.jpg`;

  return (
    <section
      aria-label={t.result.regionAria}
      className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl overflow-hidden transition-colors"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Media Preview Column */}
        <div className="lg:col-span-5 bg-[#0F1117] flex flex-col justify-between p-5 sm:p-6">
          <div className="relative flex items-center justify-center flex-1 min-h-[320px] max-h-[540px] rounded-xl overflow-hidden bg-[#171A23]">
            {currentItem.kind === 'video' && !videoFailed[currentItem.mediaToken] ? (
              <video
                key={currentItem.mediaToken}
                src={mediaPreviewUrl}
                poster={thumbUrl && !thumbFailed[currentItem.mediaToken] ? thumbUrl : undefined}
                controls
                playsInline
                preload="metadata"
                onError={() =>
                  setVideoFailed((prev) => ({ ...prev, [currentItem.mediaToken]: true }))
                }
                className="w-full h-full max-h-[520px] object-contain"
              />
            ) : thumbUrl && !thumbFailed[currentItem.mediaToken] ? (
              <img
                src={thumbUrl}
                alt={currentItem.altText || `@${post.author.username}`}
                referrerPolicy="no-referrer"
                onError={() =>
                  setThumbFailed((prev) => ({ ...prev, [currentItem.mediaToken]: true }))
                }
                className="w-full h-full max-h-[520px] object-contain"
              />
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-[#9CA3AF] text-center">
                {currentItem.kind === 'video' ? (
                  <Film className="w-10 h-10 stroke-[1.5]" />
                ) : (
                  <ImageIcon className="w-10 h-10 stroke-[1.5]" />
                )}
                <p className="text-sm text-[#D1D5DB]">{t.result.previewUnavailable}</p>
              </div>
            )}

            {isCarousel && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedIndex((prev) => (prev - 1 + post.items.length) % post.items.length)
                  }
                  aria-label={t.result.prevMedia}
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-black/85 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIndex((prev) => (prev + 1) % post.items.length)}
                  aria-label={t.result.nextMedia}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-black/85 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {isCarousel && (
            <div className="mt-4 flex items-center justify-between gap-3">
              <p className="text-xs text-[#D1D5DB] font-mono tabular-nums whitespace-nowrap">
                {t.result.itemCounter(selectedIndex + 1, post.items.length)}
              </p>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {post.items.map((item, idx) => {
                  const isActive = idx === selectedIndex;
                  const itemThumb = item.thumbnailToken
                    ? `/api/thumb/${encodeURIComponent(item.thumbnailToken)}`
                    : null;
                  return (
                    <button
                      key={item.mediaToken}
                      type="button"
                      onClick={() => setSelectedIndex(idx)}
                      aria-label={t.result.selectItem(idx + 1)}
                      className={`relative w-11 h-11 rounded-lg overflow-hidden shrink-0 border transition-all cursor-pointer ${
                        isActive
                          ? 'border-[#E1306C] opacity-100'
                          : 'border-white/20 opacity-60 hover:opacity-90'
                      }`}
                    >
                      {itemThumb && !thumbFailed[item.mediaToken] ? (
                        <img
                          src={itemThumb}
                          alt=""
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setThumbFailed((prev) => ({ ...prev, [item.mediaToken]: true }))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-[#242936] flex items-center justify-center text-[#9CA3AF]">
                          {item.kind === 'video' ? (
                            <Film className="w-4 h-4" />
                          ) : (
                            <ImageIcon className="w-4 h-4" />
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Metadata & Download Controls Column */}
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-7">
          <div className="space-y-6">
            {/* Author Row */}
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#ECEEF3] dark:border-[#232733]">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="p-[2px] rounded-full brand-gradient shrink-0">
                  {avatarUrl && !avatarFailed ? (
                    <img
                      src={avatarUrl}
                      alt={`@${post.author.username}`}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarFailed(true)}
                      className="w-10 h-10 rounded-full object-cover bg-white dark:bg-[#13151B] block border-2 border-white dark:border-[#13151B]"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-white dark:bg-[#1A1D26] text-[#111216] dark:text-[#F4F5F7] font-display font-semibold text-xs flex items-center justify-center border-2 border-white dark:border-[#13151B]">
                      {post.author.username.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-display font-semibold text-[#111216] dark:text-[#F4F5F7] text-base truncate">
                    @{post.author.username}
                  </p>
                  <p className="text-xs text-[#5C6472] dark:text-[#9CA3B2] flex items-center gap-2 flex-wrap mt-0.5">
                    <span>{t.result.postTypes[post.postType]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{post.shortcode}</span>
                    {viewsFormatted && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {viewsFormatted} {t.result.views}
                        </span>
                      </>
                    )}
                    {likesFormatted && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {likesFormatted} {t.result.likes}
                        </span>
                      </>
                    )}
                    {commentsFormatted && !viewsFormatted && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {commentsFormatted} {t.result.comments}
                        </span>
                      </>
                    )}
                  </p>
                </div>
              </div>

              {safeCanonicalUrl && (
                <a
                  href={safeCanonicalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-[#5C6472] dark:text-[#9CA3B2] hover:text-[#111216] dark:hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1.5 transition-colors"
                >
                  {t.result.viewOnInstagram}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>

            {/* Caption */}
            {post.caption && (
              <div className="space-y-2">
                <p className="text-[15px] leading-relaxed text-[#343A46] dark:text-[#D3D7E0] whitespace-pre-line">
                  {shouldTruncateCaption && !captionExpanded
                    ? `${post.caption.slice(0, 220).trimEnd()}…`
                    : post.caption}
                </p>
                {shouldTruncateCaption && (
                  <button
                    type="button"
                    onClick={() => setCaptionExpanded((prev) => !prev)}
                    className="text-xs font-semibold brand-accent-text hover:opacity-80 transition-opacity cursor-pointer"
                  >
                    {captionExpanded ? t.result.showLess : t.result.showFullCaption}
                  </button>
                )}
              </div>
            )}

            {/* Audio Attribution */}
            {post.musicAttribution && (
              <p className="text-xs text-[#5C6472] dark:text-[#9CA3B2] flex items-center gap-2 min-w-0">
                <Music2 className="w-3.5 h-3.5 shrink-0 text-[#6B7280] dark:text-[#8E96A6]" />
                <span className="truncate">
                  {t.result.originalAudio}
                  {post.musicAttribution.artistName
                    ? ` · ${post.musicAttribution.artistName}`
                    : ''}
                  {post.musicAttribution.songName ? ` — ${post.musicAttribution.songName}` : ''}
                </span>
              </p>
            )}

            {/* Technical Specs Row */}
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-y border-[#ECEEF3] dark:border-[#232733]">
              <div>
                <dt className="text-xs text-[#6B7280] dark:text-[#8E96A6]">{t.result.quality}</dt>
                <dd className="mt-1 text-sm font-semibold text-[#111216] dark:text-[#F4F5F7]">
                  {qualityLabel}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7280] dark:text-[#8E96A6]">
                  {t.result.resolution}
                </dt>
                <dd className="mt-1 text-sm font-mono font-medium text-[#111216] dark:text-[#F4F5F7] tabular-nums">
                  {formatDimensions(
                    currentItem.width,
                    currentItem.height,
                    t.result.originalDimension
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7280] dark:text-[#8E96A6]">
                  {currentItem.kind === 'video' ? t.result.duration : t.result.mediaType}
                </dt>
                <dd className="mt-1 text-sm font-mono font-medium text-[#111216] dark:text-[#F4F5F7] tabular-nums">
                  {currentItem.kind === 'video'
                    ? formatDuration(currentItem.durationSec)
                    : t.result.imageValue}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7280] dark:text-[#8E96A6]">{t.result.size}</dt>
                <dd className="mt-1 text-sm font-mono font-medium text-[#111216] dark:text-[#F4F5F7] tabular-nums">
                  {formatBytes(currentItem.fileSizeBytes, locale)}
                </dd>
              </div>
            </dl>
          </div>

          {/* Action Zone */}
          <div className="space-y-3.5">
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                disabled={downloadState.status === 'downloading'}
                onClick={() =>
                  void triggerFileDownload(
                    currentItem.mediaToken,
                    currentItem.filename,
                    currentItem.fileSizeBytes
                  )
                }
                className="flex-1 min-h-[48px] px-6 py-3 rounded-xl brand-gradient text-white font-semibold text-sm inline-flex items-center justify-center gap-2.5 transition-all hover:brightness-95 disabled:opacity-75 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E1306C] whitespace-nowrap"
              >
                {isDownloadingCurrent ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {downloadState.progress !== null
                      ? t.result.downloadingPercent(downloadState.progress)
                      : t.result.downloading}
                  </>
                ) : downloadState.status === 'done' ? (
                  <>
                    <Check className="w-4 h-4" />
                    {t.result.downloadDone}
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    {currentItem.kind === 'video'
                      ? t.result.downloadVideo(qualityLabel)
                      : t.result.downloadPhoto(qualityLabel)}
                    {currentItem.fileSizeBytes ? (
                      <span className="font-mono font-normal opacity-90 tabular-nums">
                        ({formatBytes(currentItem.fileSizeBytes, locale)})
                      </span>
                    ) : null}
                  </>
                )}
              </button>

              {currentItem.kind === 'video' && onExtractMp3 && (
                <button
                  type="button"
                  onClick={() =>
                    onExtractMp3(
                      currentItem.mediaToken,
                      `${filePrefix}-${post.shortcode}-audio.mp3`,
                      post.musicAttribution?.songName || `@${post.author.username}`,
                      post.musicAttribution?.artistName || post.shortcode
                    )
                  }
                  className="min-h-[48px] px-5 py-3 rounded-xl border border-[#D4D7DF] dark:border-[#2F3443] hover:border-[#E1306C] hover:bg-[#FDF2F6] dark:hover:bg-[#241620] text-[#111216] dark:text-[#F4F5F7] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Music2 className="w-4 h-4 brand-accent-text" />
                  {t.result.downloadMp3}
                </button>
              )}

              {isCarousel && (
                <button
                  type="button"
                  disabled={downloadState.status === 'downloading'}
                  onClick={() => void handleDownloadAll()}
                  className="min-h-[48px] px-5 py-3 rounded-xl border border-[#D4D7DF] dark:border-[#2F3443] hover:bg-[#F6F6F8] dark:hover:bg-[#1B1E28] text-[#111216] dark:text-[#F4F5F7] font-medium text-sm transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                >
                  {t.result.downloadAll(post.items.length)}
                </button>
              )}
            </div>

            {/* Real Download Progress Bar */}
            {downloadState.status === 'downloading' && (
              <div className="space-y-1.5" aria-live="polite">
                <div className="h-1.5 w-full bg-[#ECEEF3] dark:bg-[#232733] rounded-full overflow-hidden">
                  <div
                    className="h-full brand-gradient rounded-full transition-transform duration-150 ease-out origin-left"
                    style={{
                      transform: `scaleX(${
                        downloadState.progress !== null ? downloadState.progress / 100 : 0.45
                      })`,
                    }}
                  />
                </div>
                {downloadState.message && (
                  <p className="text-xs text-[#5C6472] dark:text-[#9CA3B2] font-mono tabular-nums">
                    {downloadState.message}
                  </p>
                )}
              </div>
            )}

            {downloadState.status === 'error' && downloadState.message && (
              <p
                role="alert"
                className="text-xs text-[#B42318] dark:text-[#FCA5A5] bg-[#FEF3F2] dark:bg-[#2A1517] border border-[#FECDCA] dark:border-[#5E2326] rounded-lg px-3.5 py-2.5"
              >
                {downloadState.message}
              </p>
            )}

            {/* Secondary Utility Row */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs font-medium text-[#5C6472] dark:text-[#9CA3B2]">
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                className="min-h-[36px] inline-flex items-center gap-1.5 hover:text-[#111216] dark:hover:text-white transition-colors cursor-pointer py-1 whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                    {t.result.copied}
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    {t.result.copyLink}
                  </>
                )}
              </button>

              {post.caption && (
                <button
                  type="button"
                  onClick={() => void handleCopyCaption()}
                  className="min-h-[36px] inline-flex items-center gap-1.5 hover:text-[#111216] dark:hover:text-white transition-colors cursor-pointer py-1 whitespace-nowrap"
                >
                  {captionCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                      {t.result.captionCopied}
                    </>
                  ) : (
                    <>
                      <FileText className="w-3.5 h-3.5" />
                      {t.result.copyCaption}
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleShare()}
                className="min-h-[36px] inline-flex items-center gap-1.5 hover:text-[#111216] dark:hover:text-white transition-colors cursor-pointer py-1 whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5" />
                {t.result.share}
              </button>

              {currentItem.kind === 'video' && currentItem.thumbnailToken && (
                <button
                  type="button"
                  disabled={downloadState.status === 'downloading'}
                  onClick={() =>
                    void triggerFileDownload(currentItem.thumbnailToken!, coverFilename, null)
                  }
                  className="min-h-[36px] inline-flex items-center gap-1.5 hover:text-[#111216] dark:hover:text-white transition-colors cursor-pointer py-1 whitespace-nowrap disabled:opacity-50"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  {t.result.downloadCover}
                </button>
              )}

              <span className="text-[#6B7280] dark:text-[#8E96A6] ml-auto font-mono">
                {currentItem.kind === 'video' ? t.result.videoBadgeNote : t.result.imageBadgeNote}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
