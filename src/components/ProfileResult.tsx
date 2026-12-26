import { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Check,
  Download,
  ExternalLink,
  Film,
  Heart,
  Image as ImageIcon,
  Info,
  Loader2,
  Sparkles,
  User,
} from 'lucide-react';
import type {
  AppLocale,
  ExtractedProfile,
  HighlightMediaItem,
  ProfileHighlightSummary,
} from '../../shared/types.ts';
import type { Translations } from '../i18n/translations.ts';
import { formatBytes, formatCompactCount, isValidHttpUrl, safeReadJson } from '../utils/format.ts';

interface ProfileResultProps {
  profile: ExtractedProfile;
  locale: AppLocale;
  t: Translations;
  scrapeCreatorsKey?: string;
  onSelectPost: (canonicalUrl: string) => void;
}

type DownloadState = 'idle' | 'downloading' | 'done' | 'error';

export function ProfileResult({
  profile,
  locale,
  t,
  scrapeCreatorsKey,
  onSelectPost,
}: ProfileResultProps) {
  const [avatarStatus, setAvatarStatus] = useState<DownloadState>('idle');
  const [avatarImgFailed, setAvatarImgFailed] = useState(false);
  const [failedPosts, setFailedPosts] = useState<Record<string, boolean>>({});
  const [failedHighlightCovers, setFailedHighlightCovers] = useState<Record<string, boolean>>({});
  const [failedHighlightItems, setFailedHighlightItems] = useState<Record<string, boolean>>({});
  const [activeHighlight, setActiveHighlight] = useState<ProfileHighlightSummary | null>(null);
  const [highlightLoading, setHighlightLoading] = useState(false);
  const [highlightError, setHighlightError] = useState<string | null>(null);
  const [highlightItems, setHighlightItems] = useState<HighlightMediaItem[]>([]);
  const [highlightDownloadStatus, setHighlightDownloadStatus] = useState<
    Record<string, DownloadState>
  >({});

  useEffect(() => {
    setAvatarStatus('idle');
    setAvatarImgFailed(false);
    setActiveHighlight(null);
    setHighlightLoading(false);
    setHighlightError(null);
    setHighlightItems([]);
    setHighlightDownloadStatus({});
  }, [profile.username]);

  const highlights = profile.highlights ?? [];

  const avatarThumbUrl = profile.avatarToken
    ? `/api/thumb/${encodeURIComponent(profile.avatarToken)}`
    : null;
  const safeProfileUrl = isValidHttpUrl(profile.canonicalUrl) ? profile.canonicalUrl : null;
  const safeStoriesUrl = `https://www.instagram.com/stories/${encodeURIComponent(profile.username)}/`;

  async function handleDownloadAvatar() {
    if (!profile.avatarToken || avatarStatus === 'downloading') return;
    setAvatarStatus('downloading');
    try {
      const response = await fetch(`/api/media/${encodeURIComponent(profile.avatarToken)}`);
      if (!response.ok) throw new Error('AVATAR_DOWNLOAD_FAILED');
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = profile.avatarFilename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
      setAvatarStatus('done');
    } catch {
      setAvatarStatus('error');
    }
  }

  async function handleSelectHighlight(highlight: ProfileHighlightSummary) {
    if (highlightLoading && activeHighlight?.id === highlight.id) return;
    setActiveHighlight(highlight);
    setHighlightError(null);
    setHighlightItems([]);
    setHighlightLoading(true);
    try {
      const response = await fetch('/api/extract/highlight', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(scrapeCreatorsKey?.trim()
            ? { 'X-ScrapeCreators-Key': scrapeCreatorsKey.trim() }
            : {}),
        },
        body: JSON.stringify({ id: highlight.id }),
      });
      if (response.status === 405) {
        setHighlightError(t.error.apiUnavailable);
        return;
      }
      const payload = await safeReadJson<{
        items?: HighlightMediaItem[];
        error?: string;
        code?: string;
      }>(response);
      if (!payload || !response.ok || !Array.isArray(payload.items)) {
        const msg =
          payload?.code === 'SCRAPECREATORS_REQUIRED'
            ? t.error.byCode.SCRAPECREATORS_REQUIRED
            : payload?.error || (response.ok ? t.error.apiUnavailable : t.profile.highlightError);
        setHighlightError(msg);
        return;
      }
      setHighlightItems(payload.items);
    } catch {
      setHighlightError(t.profile.highlightError);
    } finally {
      setHighlightLoading(false);
    }
  }

  async function handleDownloadHighlightItem(item: HighlightMediaItem) {
    if (highlightDownloadStatus[item.id] === 'downloading') return;
    setHighlightDownloadStatus((prev) => ({ ...prev, [item.id]: 'downloading' }));
    try {
      const response = await fetch(`/api/media/${encodeURIComponent(item.mediaToken)}`);
      if (!response.ok) throw new Error('HIGHLIGHT_DOWNLOAD_FAILED');
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = item.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
      setHighlightDownloadStatus((prev) => ({ ...prev, [item.id]: 'done' }));
    } catch {
      setHighlightDownloadStatus((prev) => ({ ...prev, [item.id]: 'error' }));
    }
  }

  return (
    <section className="space-y-6">
      {/* Profile Header Card */}
      <div className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4 sm:gap-5 min-w-0">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full p-0.5 brand-gradient shrink-0">
              <div className="w-full h-full rounded-full overflow-hidden bg-white dark:bg-[#191C24] flex items-center justify-center">
                {avatarThumbUrl && !avatarImgFailed ? (
                  <img
                    src={avatarThumbUrl}
                    alt={`@${profile.username}`}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-8 h-8 text-[#9CA3B2]" />
                )}
              </div>
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#111216] dark:text-white truncate">
                  @{profile.username}
                </h2>
                {profile.isVerified && (
                  <BadgeCheck className="w-4.5 h-4.5 text-[#3B82F6] shrink-0" />
                )}
              </div>
              {profile.fullName && (
                <p className="text-sm text-[#5C6472] dark:text-[#9CA3B2] truncate">
                  {profile.fullName}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5C6472] dark:text-[#9CA3B2] tabular-nums pt-0.5">
                {profile.followersCount !== null && (
                  <span>
                    <strong className="font-semibold text-[#111216] dark:text-white">
                      {formatCompactCount(profile.followersCount, locale, t)}
                    </strong>{' '}
                    {t.profile.followers}
                  </span>
                )}
                {profile.postsCount !== null && (
                  <span>
                    <strong className="font-semibold text-[#111216] dark:text-white">
                      {formatCompactCount(profile.postsCount, locale, t)}
                    </strong>{' '}
                    {t.profile.posts}
                  </span>
                )}
                {profile.avatarSizeBytes !== null && (
                  <span className="font-mono">
                    {formatBytes(profile.avatarSizeBytes, locale)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:items-end gap-2.5 shrink-0">
            <button
              type="button"
              disabled={!profile.avatarToken || avatarStatus === 'downloading'}
              onClick={() => void handleDownloadAvatar()}
              className="min-h-[46px] px-5 py-2.5 rounded-xl brand-gradient text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:brightness-95 disabled:opacity-60 transition-all cursor-pointer whitespace-nowrap"
            >
              {avatarStatus === 'downloading' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t.profile.downloadingAvatar}
                </>
              ) : avatarStatus === 'done' ? (
                <>
                  <Check className="w-4 h-4" />
                  {t.profile.avatarSaved}
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  {t.profile.downloadAvatar}
                </>
              )}
            </button>

            {safeProfileUrl && (
              <a
                href={safeProfileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-[#5C6472] dark:text-[#9CA3B2] hover:text-[#111216] dark:hover:text-white inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                {t.profile.viewProfileOnInstagram}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>

        {avatarStatus === 'error' && (
          <p role="alert" className="mt-4 text-xs text-[#B42318] dark:text-[#FCA5A5]">
            {t.profile.avatarFailed}
          </p>
        )}

        {profile.hasPublicStory && (
          <div className="mt-5 pt-4 border-t border-[#ECEEF3] dark:border-[#232733] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#5C6472] dark:text-[#9CA3B2]">
            <div className="flex items-start gap-2.5">
              <Info className="w-4 h-4 brand-accent-text shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#111216] dark:text-white">
                  {t.profile.publicStoryTitle}
                </p>
                <p className="mt-0.5">{t.profile.publicStoryNote}</p>
              </div>
            </div>
            <a
              href={safeStoriesUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-lg border border-[#D4D7DF] dark:border-[#2F3443] hover:bg-[#F6F6F8] dark:hover:bg-[#1B1E28] text-xs font-semibold text-[#111216] dark:text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              {t.downloader.storiesOpenInstagram}
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}
      </div>

      {/* Public Story Highlights (when loaded via ScrapeCreators API) */}
      {highlights.length > 0 && (
        <div className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="space-y-1">
            <h3 className="font-display text-base sm:text-lg font-bold text-[#111216] dark:text-white flex items-center gap-2">
              <Sparkles className="w-4.5 h-4.5 brand-accent-text shrink-0" />
              {t.profile.highlightsTitle}
            </h3>
            <p className="text-xs sm:text-sm text-[#5C6472] dark:text-[#9CA3B2]">
              {t.profile.highlightsSubtitle}
            </p>
          </div>

          <div className="flex items-start gap-3 overflow-x-auto pb-2">
            {highlights.map((hl) => {
              const coverUrl = hl.coverToken
                ? `/api/thumb/${encodeURIComponent(hl.coverToken)}`
                : null;
              const isSelected = activeHighlight?.id === hl.id;
              return (
                <button
                  key={hl.id}
                  type="button"
                  onClick={() => void handleSelectHighlight(hl)}
                  className="flex flex-col items-center gap-2 w-20 shrink-0 group cursor-pointer"
                >
                  <div
                    className={`w-16 h-16 rounded-full p-0.5 transition-all ${
                      isSelected
                        ? 'brand-gradient scale-[1.03]'
                        : 'bg-[#D4D7DF] dark:bg-[#2F3443] group-hover:bg-[#E1306C]'
                    }`}
                  >
                    <div className="w-full h-full rounded-full overflow-hidden bg-[#F1F2F6] dark:bg-[#191C24] flex items-center justify-center">
                      {coverUrl && !failedHighlightCovers[hl.id] ? (
                        <img
                          src={coverUrl}
                          alt={hl.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedHighlightCovers((prev) => ({ ...prev, [hl.id]: true }))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Sparkles className="w-5 h-5 text-[#9CA3B2]" />
                      )}
                    </div>
                  </div>
                  <span
                    className={`text-xs text-center line-clamp-2 leading-tight ${
                      isSelected
                        ? 'font-semibold text-[#111216] dark:text-white'
                        : 'text-[#5C6472] dark:text-[#9CA3B2]'
                    }`}
                  >
                    {hl.title}
                  </span>
                </button>
              );
            })}
          </div>

          {activeHighlight && (
            <div className="pt-4 border-t border-[#ECEEF3] dark:border-[#232733] space-y-4">
              {highlightLoading && (
                <div className="flex items-center gap-2 text-sm text-[#5C6472] dark:text-[#9CA3B2]">
                  <Loader2 className="w-4 h-4 animate-spin brand-accent-text" />
                  <span>{t.profile.highlightLoading}</span>
                </div>
              )}

              {!highlightLoading && highlightError && (
                <p role="alert" className="text-xs text-[#B42318] dark:text-[#FCA5A5]">
                  {highlightError}
                </p>
              )}

              {!highlightLoading && !highlightError && highlightItems.length === 0 && (
                <p className="text-xs text-[#5C6472] dark:text-[#9CA3B2]">
                  {t.profile.highlightEmpty}
                </p>
              )}

              {!highlightLoading && !highlightError && highlightItems.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {highlightItems.map((item) => {
                    const thumbUrl = item.thumbnailToken
                      ? `/api/thumb/${encodeURIComponent(item.thumbnailToken)}`
                      : null;
                    const itemState = highlightDownloadStatus[item.id] || 'idle';
                    return (
                      <div
                        key={item.id}
                        className="bg-[#F6F6F8] dark:bg-[#191C24] border border-[#E4E6EC] dark:border-[#242834] rounded-xl overflow-hidden flex flex-col"
                      >
                        <div className="relative aspect-[9/16] bg-[#0F1117] flex items-center justify-center overflow-hidden">
                          {thumbUrl && !failedHighlightItems[item.id] ? (
                            <img
                              src={thumbUrl}
                              alt={activeHighlight.title}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setFailedHighlightItems((prev) => ({ ...prev, [item.id]: true }))
                              }
                              className="w-full h-full object-cover"
                            />
                          ) : item.kind === 'video' ? (
                            <Film className="w-6 h-6 text-[#6B7280]" />
                          ) : (
                            <ImageIcon className="w-6 h-6 text-[#6B7280]" />
                          )}
                          <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] font-medium inline-flex items-center gap-1">
                            {item.kind === 'video' ? (
                              <>
                                <Film className="w-2.5 h-2.5" />
                                {t.profile.videoLabel}
                              </>
                            ) : (
                              <>
                                <ImageIcon className="w-2.5 h-2.5" />
                                {t.profile.photoLabel}
                              </>
                            )}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={itemState === 'downloading'}
                          onClick={() => void handleDownloadHighlightItem(item)}
                          className="min-h-[38px] px-3 py-2 text-xs font-semibold text-[#111216] dark:text-white hover:bg-[#ECEEF3] dark:hover:bg-[#232733] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {itemState === 'downloading' ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : itemState === 'done' ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                              {t.profile.highlightSaved}
                            </>
                          ) : (
                            <>
                              <Download className="w-3.5 h-3.5" />
                              {t.profile.highlightDownload}
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Recent Public Posts Grid */}
      <div className="space-y-4">
        <div>
          <h3 className="font-display text-base sm:text-lg font-bold text-[#111216] dark:text-white">
            {t.profile.recentPostsTitle}
          </h3>
          <p className="text-xs sm:text-sm text-[#5C6472] dark:text-[#9CA3B2]">
            {t.profile.recentPostsSubtitle}
          </p>
        </div>

        {profile.recentPosts.length === 0 ? (
          <div className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl p-6 text-sm text-[#5C6472] dark:text-[#9CA3B2]">
            {t.profile.noRecentPosts}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {profile.recentPosts.map((item) => {
              const thumbUrl = item.thumbnailToken
                ? `/api/thumb/${encodeURIComponent(item.thumbnailToken)}`
                : null;
              return (
                <button
                  key={item.shortcode}
                  type="button"
                  onClick={() => onSelectPost(item.canonicalUrl)}
                  className="group text-left bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] hover:border-[#E1306C] rounded-2xl overflow-hidden transition-colors cursor-pointer flex flex-col"
                >
                  <div className="relative aspect-[4/5] bg-[#0F1117] w-full overflow-hidden flex items-center justify-center">
                    {thumbUrl && !failedPosts[item.shortcode] ? (
                      <img
                        src={thumbUrl}
                        alt={item.captionPreview || item.shortcode}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedPosts((prev) => ({ ...prev, [item.shortcode]: true }))
                        }
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : item.isVideo ? (
                      <Film className="w-7 h-7 text-[#6B7280]" />
                    ) : (
                      <ImageIcon className="w-7 h-7 text-[#6B7280]" />
                    )}

                    <span className="absolute top-2.5 right-2.5 px-2 py-1 rounded-md bg-black/70 text-white text-[11px] font-medium inline-flex items-center gap-1 backdrop-blur-xs">
                      {item.isVideo ? (
                        <>
                          <Film className="w-3 h-3" />
                          {t.profile.videoLabel}
                        </>
                      ) : (
                        <>
                          <ImageIcon className="w-3 h-3" />
                          {t.profile.photoLabel}
                        </>
                      )}
                    </span>
                  </div>

                  <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                    <p className="text-xs text-[#343A46] dark:text-[#D3D7E0] line-clamp-2 min-h-[2rem]">
                      {item.captionPreview || `@${profile.username}`}
                    </p>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#6B7280] dark:text-[#8E96A6]">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        {item.likesCount !== null && (
                          <>
                            <Heart className="w-3 h-3" />
                            {formatCompactCount(item.likesCount, locale, t)}
                          </>
                        )}
                      </span>
                      <span className="font-semibold brand-accent-text whitespace-nowrap">
                        {t.profile.openPost}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
