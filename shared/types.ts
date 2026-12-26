export type MediaKind = 'video' | 'image';
export type AppLocale = 'pt-BR' | 'en' | 'es';
export type ThemePreference = 'light' | 'dark' | 'system';
export type AppView = 'home' | 'downloader' | 'batch' | 'history' | 'guide';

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
  autoLoadReference: boolean;
  showHistory: boolean;
  showHowItWorks: boolean;
  maxBatchUrls: number;
  proPlan: {
    price: string;
    currency: string;
    billingPeriod: string;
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
}

export interface ExtractErrorPayload {
  error: string;
  code:
    | 'INVALID_URL'
    | 'NOT_FOUND'
    | 'PRIVATE_OR_RESTRICTED'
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
