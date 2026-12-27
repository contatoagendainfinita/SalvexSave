export type MediaKind = 'video' | 'image';
export type AppLocale = 'pt-BR' | 'en' | 'es';
export type ThemePreference = 'light' | 'dark' | 'system';
export type AppView = 'home' | 'downloader' | 'batch' | 'history' | 'integrations' | 'account' | 'guide';
export type DownloaderTab = 'post' | 'audio' | 'profile' | 'stories';

export interface PublicAppConfig {
  appName: string;
  tagline: string;
  description: string;
  filePrefix: string;
  supportEmail: string;
  supportWhatsapp: string;
  supportUrl: string;
  footerNote: string;
  defaultLang: AppLocale;
  defaultTheme: ThemePreference;
  accentColor: string;
  accentSecondary: string;
  accentWarm: string;
  referenceUrl: string;
  referenceProfile: string;
  autoLoadReference: boolean;
  showHistory: boolean;
  showHowItWorks: boolean;
  maxBatchUrls: number;
  proPlan: {
    price: string;
    originalPrice: string;
    currency: string;
    billingPeriod: string;
    launchOfferLabel: string;
    launchUrgencyText: string;
    checkoutUrl: string;
  };
  freeAds: {
    enabled: boolean;
    title: string;
    text: string;
    url: string;
  };
  accessKeyConfigured: boolean;
}

export interface AuthSessionResponse {
  active: boolean;
  tier: 'free' | 'pro';
  expiresAt: number | null;
}

export interface VerifyKeyResponse {
  ok: boolean;
  tier: 'pro';
  token: string;
  expiresAt: number;
}

export interface ExtractedMediaItem {
  index: number;
  kind: MediaKind;
  mediaToken: string;
  thumbnailToken: string | null;
  width: number | null;
  height: number | null;
  durationSec: number | null;
  fileSizeBytes: number | null;
  mimeType: string;
  filename: string;
  altText: string | null;
}

export interface PostAuthor {
  username: string;
  isVerified: boolean;
  avatarToken: string | null;
}

export interface ExtractedPost {
  shortcode: string;
  canonicalUrl: string;
  postType: 'reel' | 'video' | 'photo' | 'carousel';
  caption: string;
  author: PostAuthor;
  likesCount: number | null;
  viewsCount: number | null;
  commentsCount: number | null;
  musicAttribution: {
    artistName: string;
    songName: string;
  } | null;
  items: ExtractedMediaItem[];
  fetchedAt: number;
  source?: 'embed' | 'scrapecreators';
}

export interface ProfileRecentPost {
  shortcode: string;
  canonicalUrl: string;
  isVideo: boolean;
  thumbnailToken: string | null;
  captionPreview: string;
  likesCount: number | null;
  commentsCount: number | null;
  width: number | null;
  height: number | null;
}

export interface ProfileHighlightSummary {
  id: string;
  title: string;
  coverToken: string | null;
}

export interface HighlightMediaItem {
  id: string;
  kind: MediaKind;
  mediaToken: string;
  thumbnailToken: string | null;
  width: number | null;
  height: number | null;
  durationSec: number | null;
  mimeType: string;
  filename: string;
}

export interface ExtractedProfile {
  username: string;
  fullName: string;
  isVerified: boolean;
  followersCount: number | null;
  postsCount: number | null;
  hasPublicStory: boolean;
  canonicalUrl: string;
  avatarToken: string | null;
  avatarFilename: string;
  avatarSizeBytes: number | null;
  recentPosts: ProfileRecentPost[];
  highlights?: ProfileHighlightSummary[];
  source?: 'embed' | 'scrapecreators';
  fetchedAt: number;
}

export interface ScrapeCreatorsVerifyResponse {
  ok: boolean;
  creditsRemaining: number | null;
  error?: string;
}

export interface AudioReelItem {
  shortcode: string;
  canonicalUrl: string;
  authorUsername: string;
  captionPreview: string;
  thumbnailToken: string | null;
  videoToken: string | null;
  videoFilename: string;
  durationSec: number | null;
  likesCount: number | null;
  viewsCount: number | null;
}

export interface ExtractedAudioReels {
  audioId: string;
  canonicalUrl: string;
  title: string;
  artistName: string;
  reels: AudioReelItem[];
  fetchedAt: number;
}

export interface ApifyVerifyResponse {
  ok: boolean;
  username?: string | null;
  plan?: string | null;
  error?: string;
}

export interface ApifyAudioTrack {
  audioId: string;
  title: string;
  artistName: string;
  durationSec: number | null;
  isExplicit: boolean;
  usesCount: number | null;
  coverToken: string | null;
  audioToken: string | null;
  audioExternalUrl: string | null;
  audioFilename: string;
  igUrl: string;
  rawReels: AudioReelItem[];
}

export interface ApifyAudioResult {
  audioId: string;
  canonicalUrl: string;
  tracks: ApifyAudioTrack[];
  source: 'apify';
  fetchedAt: number;
}

export interface ExtractErrorPayload {
  error: string;
  code:
    | 'INVALID_URL'
    | 'NOT_FOUND'
    | 'PRIVATE_OR_RESTRICTED'
    | 'COPYRIGHT_RESTRICTED'
    | 'STORIES_REQUIRE_LOGIN'
    | 'SCRAPECREATORS_REQUIRED'
    | 'AUDIO_NOT_SUPPORTED'
    | 'RATE_LIMITED'
    | 'UPSTREAM_ERROR';
  canonicalUrl?: string;
}

export interface BatchExtractItemResult {
  inputUrl: string;
  ok: boolean;
  post?: ExtractedPost;
  error?: ExtractErrorPayload;
}

export interface DownloadHistoryEntry {
  id: string;
  shortcode: string;
  canonicalUrl: string;
  postType: ExtractedPost['postType'];
  authorUsername: string;
  captionPreview: string;
  itemCount: number;
  primaryKind: MediaKind;
  width: number | null;
  height: number | null;
  durationSec: number | null;
  fileSizeBytes: number | null;
  downloadedAt: number;
}
