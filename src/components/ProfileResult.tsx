import { useState } from 'react';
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
  User,
} from 'lucide-react';
import type { AppLocale, ExtractedProfile } from '../../shared/types.ts';
import type { Translations } from '../i18n/translations.ts';
import { formatBytes, formatCompactCount, isValidHttpUrl } from '../utils/format.ts';

interface ProfileResultProps {
  profile: ExtractedProfile;
  locale: AppLocale;
  t: Translations;
  onSelectPost: (canonicalUrl: string) => void;
}

type DownloadState = 'idle' | 'downloading' | 'done' | 'error';

export function ProfileResult({ profile, locale, t, onSelectPost }: ProfileResultProps) {
  const [avatarStatus, setAvatarStatus] = useState<DownloadState>('idle');
  const [avatarImgFailed, setAvatarImgFailed] = useState(false);
  const [failedPosts, setFailedPosts] = useState<Record<string, boolean>>({});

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
