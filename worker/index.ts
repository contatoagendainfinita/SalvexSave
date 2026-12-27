import type {
  AppLocale,
  ApifyAudioResult,
  ApifyAudioTrack,
  AudioReelItem,
  AuthSessionResponse,
  BatchExtractItemResult,
  ExtractErrorPayload,
  ExtractedAudioReels,
  ExtractedMediaItem,
  ExtractedPost,
  ExtractedProfile,
  HighlightMediaItem,
  MediaKind,
  ProfileHighlightSummary,
  ProfileRecentPost,
  PublicAppConfig,
  ThemePreference,
} from '../shared/types.ts';

interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

export interface WorkerEnv {
  ASSETS: AssetsBinding;
  APP_NAME?: string;
  APP_TAGLINE?: string;
  APP_DESCRIPTION?: string;
  APP_FILE_PREFIX?: string;
  APP_SUPPORT_EMAIL?: string;
  APP_SUPPORT_WHATSAPP?: string;
  APP_SUPPORT_URL?: string;
  APP_FOOTER_NOTE?: string;
  APP_DEFAULT_LANG?: string;
  APP_DEFAULT_THEME?: string;
  APP_ACCENT_COLOR?: string;
  APP_ACCENT_SECONDARY?: string;
  APP_ACCENT_WARM?: string;
  APP_PRO_PRICE?: string;
  APP_PRO_ORIGINAL_PRICE?: string;
  APP_PRO_CURRENCY?: string;
  APP_PRO_BILLING_PERIOD?: string;
  APP_LAUNCH_OFFER_LABEL?: string;
  APP_LAUNCH_URGENCY_TEXT?: string;
  APP_CHECKOUT_URL?: string;
  APP_FREE_ADS_ENABLED?: string;
  APP_AD_BANNER_TITLE?: string;
  APP_AD_BANNER_TEXT?: string;
  APP_AD_BANNER_URL?: string;
  APP_ACCESS_KEYS?: string;
  APP_SESSION_SECRET?: string;
  APP_MAX_BATCH_URLS?: string;
  APP_REFERENCE_URL?: string;
  APP_REFERENCE_PROFILE?: string;
  APP_AUTO_LOAD_REFERENCE?: string;
  APP_SHOW_HISTORY?: string;
  APP_SHOW_HOW_IT_WORKS?: string;
  APP_MAX_VIDEO_MB?: string;
  APP_MAX_IMAGE_MB?: string;
  APP_RATE_LIMIT_EXTRACT?: string;
  APP_RATE_LIMIT_MEDIA?: string;
  APP_TOKEN_TTL_MINUTES?: string;
  SCRAPECREATORS_API_KEY?: string;
  APIFY_API_TOKEN?: string;
}

const APIFY_API_BASE = 'https://api.apify.com';
const APIFY_AUDIO_ACTOR = 'memo23~instagram-audio-scraper';

const SCRAPECREATORS_API_BASE = 'https://api.scrapecreators.com';
const DEFAULT_REFERENCE_URL = 'https://www.instagram.com/reel/DgnwG29IlNL/';
const DEFAULT_REFERENCE_PROFILE = 'https://www.instagram.com/gustavosalvador.r/';

const INSTAGRAM_HOSTS = new Set([
  'instagram.com',
  'www.instagram.com',
  'm.instagram.com',
  'instagr.am',
  'www.instagr.am',
]);

const RESERVED_IG_PATHS = new Set([
  'p',
  'reel',
  'reels',
  'tv',
  'stories',
  's',
  'explore',
  'accounts',
  'direct',
  'about',
  'developer',
  'legal',
]);

const SHORTCODE_PATH_RE =
  /^\/(?:[A-Za-z0-9._-]+\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]{5,32})(?:\/|$)/;

const EMBED_USER_AGENTS = [
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
  'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
];

const EMBED_USER_AGENT = EMBED_USER_AGENTS[0];
const MAX_HTML_BYTES = 3 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 12_000;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const AUTH_RATE_LIMIT = 15;
const RATE_LIMIT_WINDOW_MS = 60_000;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

// Lazily generated once per isolate inside a request handler when APP_SESSION_SECRET is not set.
let fallbackIsolateSecret: string | null = null;

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function getSessionSecret(env: WorkerEnv): string {
  const configured = env.APP_SESSION_SECRET?.trim() || '';
  if (configured.length >= 16) return configured;
  if (!fallbackIsolateSecret) {
    const fallbackBytes = new Uint8Array(32);
    crypto.getRandomValues(fallbackBytes);
    fallbackIsolateSecret = Array.from(fallbackBytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return fallbackIsolateSecret;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    for (let j = 0; j < slice.length; j += 1) {
      binary += String.fromCharCode(slice[j]);
    }
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(input.length / 4) * 4, '=');
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.byteLength !== b.byteLength) return false;
  let diff = 0;
  for (let i = 0; i < a.byteLength; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function hmacSign(payloadB64: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, textEncoder.encode(payloadB64));
  return bytesToBase64Url(new Uint8Array(sigBuf));
}

async function sha256Bytes(value: string): Promise<Uint8Array> {
  const buf = await crypto.subtle.digest('SHA-256', textEncoder.encode(value));
  return new Uint8Array(buf);
}

function parseEnvBool(raw: string | undefined, fallback: boolean): boolean {
  if (!raw) return fallback;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
  if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
  return fallback;
}

function parseEnvNumber(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const parsed = Number(raw.trim());
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.round(parsed)));
}

function parseEnvHex(raw: string | undefined, fallback: string): string {
  const trimmed = raw?.trim() || '';
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed : fallback;
}

function parseEnvLocale(raw: string | undefined): AppLocale {
  const trimmed = raw?.trim().toLowerCase() || '';
  if (trimmed === 'en' || trimmed.startsWith('en-')) return 'en';
  if (trimmed === 'es' || trimmed.startsWith('es-')) return 'es';
  return 'pt-BR';
}

function parseEnvTheme(raw: string | undefined): ThemePreference {
  const trimmed = raw?.trim().toLowerCase() || '';
  if (trimmed === 'dark') return 'dark';
  if (trimmed === 'system') return 'system';
  return 'light';
}

function sanitizeFilePrefix(raw: string | undefined): string {
  const cleaned = (raw || 'salvex').trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32);
  return cleaned || 'salvex';
}

function sanitizeFilename(input: string, filePrefix: string): string {
  const cleaned = input.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 80);
  return cleaned || `${filePrefix}-media.mp4`;
}

function parseSafeExternalUrl(raw: string | undefined): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Reject invalid URLs.
  }
  return '';
}

function getPublicConfig(env: WorkerEnv): PublicAppConfig {
  const accessKeys = (env.APP_ACCESS_KEYS || '')
    .split(',')
    .map((item) => item.trim().replace(/^["']|["']$/g, '').trim())
    .filter((item) => item.length >= 4 && item.length <= 64);

  return {
    appName: (env.APP_NAME || 'Salvex Save').trim().slice(0, 48) || 'Salvex Save',
    tagline: (env.APP_TAGLINE || '').trim().slice(0, 140),
    description: (env.APP_DESCRIPTION || '').trim().slice(0, 260),
    filePrefix: sanitizeFilePrefix(env.APP_FILE_PREFIX),
    supportEmail: (() => {
      const email = (env.APP_SUPPORT_EMAIL || '').trim().slice(0, 120);
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : '';
    })(),
    supportWhatsapp: parseSafeExternalUrl(env.APP_SUPPORT_WHATSAPP),
    supportUrl: parseSafeExternalUrl(env.APP_SUPPORT_URL),
    footerNote: (env.APP_FOOTER_NOTE || '').trim().slice(0, 180),
    defaultLang: parseEnvLocale(env.APP_DEFAULT_LANG),
    defaultTheme: parseEnvTheme(env.APP_DEFAULT_THEME),
    accentColor: parseEnvHex(env.APP_ACCENT_COLOR, '#E1306C'),
    accentSecondary: parseEnvHex(env.APP_ACCENT_SECONDARY, '#8134AF'),
    accentWarm: parseEnvHex(env.APP_ACCENT_WARM, '#F58529'),
    referenceUrl: (() => {
      const candidate = (env.APP_REFERENCE_URL || DEFAULT_REFERENCE_URL).trim();
      try {
        const parsed = new URL(candidate);
        if (parsed.protocol === 'https:' && INSTAGRAM_HOSTS.has(parsed.hostname.toLowerCase())) {
          return parsed.toString();
        }
      } catch {
        // Fallback below.
      }
      return DEFAULT_REFERENCE_URL;
    })(),
    referenceProfile: (() => {
      const candidate = (env.APP_REFERENCE_PROFILE || DEFAULT_REFERENCE_PROFILE).trim();
      try {
        const parsed = new URL(candidate);
        if (parsed.protocol === 'https:' && INSTAGRAM_HOSTS.has(parsed.hostname.toLowerCase())) {
          return parsed.toString();
        }
      } catch {
        // Fallback below.
      }
      return DEFAULT_REFERENCE_PROFILE;
    })(),
    autoLoadReference: parseEnvBool(env.APP_AUTO_LOAD_REFERENCE, true),
    showHistory: parseEnvBool(env.APP_SHOW_HISTORY, true),
    showHowItWorks: parseEnvBool(env.APP_SHOW_HOW_IT_WORKS, true),
    maxBatchUrls: parseEnvNumber(env.APP_MAX_BATCH_URLS, 10, 2, 25),
    proPlan: {
      price: (env.APP_PRO_PRICE || '9,99').trim().slice(0, 16) || '9,99',
      originalPrice: (env.APP_PRO_ORIGINAL_PRICE ?? '29,90').trim().slice(0, 16),
      currency: (env.APP_PRO_CURRENCY || 'R$').trim().slice(0, 8) || 'R$',
      billingPeriod: (env.APP_PRO_BILLING_PERIOD || '/mês').trim().slice(0, 20) || '/mês',
      launchOfferLabel: (env.APP_LAUNCH_OFFER_LABEL || '').trim().slice(0, 120),
      launchUrgencyText: (env.APP_LAUNCH_URGENCY_TEXT || '').trim().slice(0, 180),
      checkoutUrl: parseSafeExternalUrl(env.APP_CHECKOUT_URL),
    },
    freeAds: {
      enabled: parseEnvBool(env.APP_FREE_ADS_ENABLED, true),
      title: (env.APP_AD_BANNER_TITLE || '').trim().slice(0, 120),
      text: (env.APP_AD_BANNER_TEXT || '').trim().slice(0, 220),
      url: parseSafeExternalUrl(env.APP_AD_BANNER_URL),
    },
    accessKeyConfigured: accessKeys.length > 0,
  };
}

function getClientIp(request: Request): string {
  return (
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

function checkRateLimit(bucketPrefix: string, ip: string, limit: number): boolean {
  const now = Date.now();
  const key = `${bucketPrefix}:${ip}`;
  const current = rateBuckets.get(key);
  if (!current || current.resetAt <= now) {
    if (rateBuckets.size > 2000) {
      for (const [k, v] of rateBuckets) {
        if (v.resetAt <= now) rateBuckets.delete(k);
      }
    }
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (current.count >= limit) {
    return false;
  }
  current.count += 1;
  return true;
}

function jsonResponse(body: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    ...extraHeaders,
  });
  return new Response(JSON.stringify(body), { status, headers });
}

async function readJsonBody<T extends Record<string, unknown>>(request: Request): Promise<T | null> {
  try {
    const text = await request.text();
    if (text.length > 16_384) return null;
    if (!text.trim()) return {} as T;
    const parsed = JSON.parse(text) as unknown;
    return typeof parsed === 'object' && parsed !== null ? (parsed as T) : null;
  } catch {
    return null;
  }
}

async function verifyAccessKey(candidate: string, env: WorkerEnv): Promise<boolean> {
  const cleaned = candidate.trim();
  const keys = (env.APP_ACCESS_KEYS || '')
    .split(',')
    .map((item) => item.trim().replace(/^["']|["']$/g, '').trim())
    .filter((item) => item.length >= 4 && item.length <= 64);
  if (!cleaned || cleaned.length > 64 || keys.length === 0) {
    return false;
  }
  const candidateHash = await sha256Bytes(cleaned);
  let matched = false;
  for (const configuredKey of keys) {
    const storedHash = await sha256Bytes(configuredKey);
    if (timingSafeEqualBytes(storedHash, candidateHash)) {
      matched = true;
    }
  }
  return matched;
}

async function createSignedSessionToken(env: WorkerEnv): Promise<{ token: string; expiresAt: number }> {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payload = bytesToBase64Url(textEncoder.encode(JSON.stringify({ tier: 'pro', exp: expiresAt })));
  const sig = await hmacSign(payload, getSessionSecret(env));
  return { token: `${payload}.${sig}`, expiresAt };
}

async function verifyBearerSession(
  request: Request,
  env: WorkerEnv
): Promise<{ active: boolean; expiresAt: number | null }> {
  const auth = request.headers.get('authorization');
  if (!auth || !auth.startsWith('Bearer ')) {
    return { active: false, expiresAt: null };
  }
  const token = auth.slice(7).trim();
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return { active: false, expiresAt: null };
  const payload = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!payload || !sig) return { active: false, expiresAt: null };

  const expectedSig = await hmacSign(payload, getSessionSecret(env));
  if (!timingSafeEqualBytes(textEncoder.encode(sig), textEncoder.encode(expectedSig))) {
    return { active: false, expiresAt: null };
  }

  try {
    const parsed = JSON.parse(textDecoder.decode(base64UrlToBytes(payload))) as {
      tier?: string;
      exp?: number;
    };
    if (parsed.tier === 'pro' && typeof parsed.exp === 'number' && parsed.exp > Date.now()) {
      return { active: true, expiresAt: parsed.exp };
    }
  } catch {
    return { active: false, expiresAt: null };
  }
  return { active: false, expiresAt: null };
}

interface SignedMediaPayload {
  u: string; // URL
  k: MediaKind; // kind
  f: string; // filename
  m: string; // fallbackMime
  e: number; // expiresAt
}

async function createMediaToken(
  env: WorkerEnv,
  url: string,
  kind: MediaKind,
  filename: string,
  fallbackMime: string
): Promise<string> {
  const filePrefix = sanitizeFilePrefix(env.APP_FILE_PREFIX);
  const ttlMs = parseEnvNumber(env.APP_TOKEN_TTL_MINUTES, 30, 5, 180) * 60 * 1000;
  const payloadObj: SignedMediaPayload = {
    u: url,
    k: kind,
    f: sanitizeFilename(filename, filePrefix),
    m: fallbackMime,
    e: Date.now() + ttlMs,
  };
  const payload = bytesToBase64Url(textEncoder.encode(JSON.stringify(payloadObj)));
  const sig = await hmacSign(payload, getSessionSecret(env));
  return `${payload}.${sig}`;
}

async function verifyMediaToken(env: WorkerEnv, token: string): Promise<SignedMediaPayload | null> {
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0 || token.length > 4096) return null;
  const payload = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!payload || !sig) return null;

  const expectedSig = await hmacSign(payload, getSessionSecret(env));
  if (!timingSafeEqualBytes(textEncoder.encode(sig), textEncoder.encode(expectedSig))) {
    return null;
  }

  try {
    const parsed = JSON.parse(textDecoder.decode(base64UrlToBytes(payload))) as Partial<SignedMediaPayload>;
    if (
      typeof parsed.u !== 'string' ||
      (parsed.k !== 'video' && parsed.k !== 'image') ||
      typeof parsed.f !== 'string' ||
      typeof parsed.m !== 'string' ||
      typeof parsed.e !== 'number' ||
      parsed.e <= Date.now()
    ) {
      return null;
    }
    if (!isSafeHttpsCdnCandidate(parsed.u)) return null;
    return parsed as SignedMediaPayload;
  } catch {
    return null;
  }
}

function isIpLiteral(hostname: string): boolean {
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname)) return true;
  if (hostname.includes(':') || hostname.startsWith('[')) return true;
  return false;
}

function isAllowedInstagramCdnHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (isIpLiteral(lower)) return false;
  if (lower.endsWith('.cdninstagram.com') || lower === 'cdninstagram.com') return true;
  if (lower.endsWith('.fbcdn.net') || lower === 'fbcdn.net') return true;
  return false;
}

function isSafeHttpsCdnCandidate(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    if (parsed.port && parsed.port !== '443') return false;
    return isAllowedInstagramCdnHost(parsed.hostname);
  } catch {
    return false;
  }
}

async function fetchSafeCdn(rawUrl: string, init: RequestInit): Promise<Response> {
  let currentUrl = rawUrl;
  for (let hop = 0; hop <= 2; hop += 1) {
    if (!isSafeHttpsCdnCandidate(currentUrl)) {
      throw new Error('DISALLOWED_CDN_URL');
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const response = await fetch(currentUrl, {
        ...init,
        redirect: 'manual',
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location || hop === 2) {
          throw new Error('TOO_MANY_REDIRECTS');
        }
        currentUrl = new URL(location, currentUrl).toString();
        continue;
      }
      return response;
    } catch (err) {
      clearTimeout(timer);
      throw err;
    }
  }
  throw new Error('TOO_MANY_REDIRECTS');
}

function cleanRawInstagramText(rawInput: string): string {
  return rawInput.trim().replace(/^[\s"'<]+|[\s"'>.,;]+$/g, '');
}

function isStoryOrHighlightUrl(rawInput: string): { isStory: boolean; canonicalUrl?: string } {
  const cleaned = cleanRawInstagramText(rawInput);
  if (!cleaned) return { isStory: false };
  const candidate =
    !/^https?:\/\//i.test(cleaned) && /^(?:www\.|m\.)?(?:instagram\.com|instagr\.am)\//i.test(cleaned)
      ? `https://${cleaned}`
      : cleaned;
  try {
    const parsed = new URL(candidate);
    if (!INSTAGRAM_HOSTS.has(parsed.hostname.toLowerCase())) return { isStory: false };
    if (/^\/(?:stories|s)\//i.test(parsed.pathname)) {
      return { isStory: true, canonicalUrl: `https://www.instagram.com${parsed.pathname}` };
    }
  } catch {
    // Not a URL.
  }
  return { isStory: false };
}

function parseInstagramUsername(rawInput: string): string | null {
  const cleaned = cleanRawInstagramText(rawInput);
  if (!cleaned || cleaned.length > 500) return null;

  const atMatch = /^@([A-Za-z0-9._]{1,30})$/.exec(cleaned);
  if (atMatch && !RESERVED_IG_PATHS.has(atMatch[1].toLowerCase())) {
    return atMatch[1];
  }
  if (/^[A-Za-z0-9._]{1,30}$/.test(cleaned) && !RESERVED_IG_PATHS.has(cleaned.toLowerCase())) {
    return cleaned;
  }

  const candidate =
    !/^https?:\/\//i.test(cleaned) && /^(?:www\.|m\.)?(?:instagram\.com|instagr\.am)\//i.test(cleaned)
      ? `https://${cleaned}`
      : cleaned;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (!INSTAGRAM_HOSTS.has(parsed.hostname.toLowerCase())) return null;

    const storyUserMatch = /^\/stories\/([A-Za-z0-9._]{1,30})(?:\/|$)/i.exec(parsed.pathname);
    if (storyUserMatch && storyUserMatch[1].toLowerCase() !== 'highlights') {
      return storyUserMatch[1];
    }

    const profileMatch = /^\/([A-Za-z0-9._]{1,30})(?:\/|$)/.exec(parsed.pathname);
    if (profileMatch && !RESERVED_IG_PATHS.has(profileMatch[1].toLowerCase())) {
      return profileMatch[1];
    }
  } catch {
    return null;
  }
  return null;
}

interface ParsedInstagramInput {
  shortcode: string;
  pathType: 'p' | 'reel' | 'tv';
  canonicalUrl: string;
}

function parseInstagramInput(rawInput: string): ParsedInstagramInput | null {
  const trimmed = cleanRawInstagramText(rawInput);
  if (!trimmed || trimmed.length > 1000) return null;

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    if (/^(?:www\.|m\.)?(?:instagram\.com|instagr\.am)\//i.test(candidate)) {
      candidate = `https://${candidate}`;
    } else if (/^[A-Za-z0-9_-]{8,20}$/.test(candidate)) {
      return {
        shortcode: candidate,
        pathType: 'p',
        canonicalUrl: `https://www.instagram.com/p/${candidate}/`,
      };
    } else {
      return null;
    }
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  if (!INSTAGRAM_HOSTS.has(parsed.hostname.toLowerCase())) return null;

  const match = SHORTCODE_PATH_RE.exec(parsed.pathname);
  if (!match) return null;

  const rawType = match[1].toLowerCase();
  const shortcode = match[2];
  const pathType: 'p' | 'reel' | 'tv' =
    rawType === 'reel' || rawType === 'reels' ? 'reel' : rawType === 'tv' ? 'tv' : 'p';

  return {
    shortcode,
    pathType,
    canonicalUrl: `https://www.instagram.com/${pathType}/${shortcode}/`,
  };
}

interface EmbedNode {
  __typename?: string;
  is_video?: boolean;
  shortcode?: string;
  video_url?: string;
  display_url?: string;
  thumbnail_src?: string;
  display_resources?: Array<{ src?: string; config_width?: number; config_height?: number }>;
  thumbnail_resources?: Array<{ src?: string; config_width?: number; config_height?: number }>;
  dimensions?: { width?: number; height?: number };
  video_duration?: number;
  video_view_count?: number;
  accessibility_caption?: string;
  product_type?: string;
  edge_media_to_caption?: { edges?: Array<{ node?: { text?: string } }> };
  edge_media_to_comment?: { count?: number };
  edge_liked_by?: { count?: number };
  edge_media_preview_like?: { count?: number };
  edge_sidecar_to_children?: { edges?: Array<{ node?: EmbedNode }> };
  clips_music_attribution_info?: { artist_name?: string; song_name?: string };
  owner?: { username?: string; is_verified?: boolean; profile_pic_url?: string };
}

interface ProfileEmbedContext {
  username?: string;
  full_name?: string;
  is_verified?: boolean;
  verified?: boolean;
  profile_pic_url?: string;
  followers_count?: number;
  posts_count?: number;
  has_public_story?: boolean;
  graphql_media?: Array<{ shortcode_media?: EmbedNode } | EmbedNode>;
}

function extractContextJsonString(html: string): string | null {
  const marker = '"contextJSON":';
  let searchPos = 0;
  while (searchPos < html.length) {
    const idx = html.indexOf(marker, searchPos);
    if (idx === -1) break;
    let cursor = idx + marker.length;
    while (cursor < html.length && html[cursor] === ' ') cursor += 1;
    if (html[cursor] === '"') {
      let literal = '';
      cursor += 1;
      let closed = false;
      while (cursor < html.length) {
        const ch = html[cursor];
        if (ch === '\\' && cursor + 1 < html.length) {
          literal += ch + html[cursor + 1];
          cursor += 2;
        } else if (ch === '"') {
          closed = true;
          break;
        } else {
          literal += ch;
          cursor += 1;
        }
      }
      if (closed && literal.length > 2) {
        return literal;
      }
    }
    searchPos = idx + marker.length;
  }
  return null;
}

function extractContextJsonFromHtml(html: string): {
  context?: { copyright_blocked?: boolean; type?: string };
  gql_data?: { shortcode_media?: EmbedNode };
} | null {
  const literal = extractContextJsonString(html);
  if (!literal) return null;
  try {
    const decoded = JSON.parse(`"${literal}"`) as string;
    const parsed = JSON.parse(decoded) as {
      context?: { copyright_blocked?: boolean; type?: string };
      gql_data?: { shortcode_media?: EmbedNode };
    };
    if (parsed && (parsed.gql_data || parsed.context)) return parsed;
  } catch {
    return null;
  }
  return null;
}

function extractProfileContextFromHtml(html: string): ProfileEmbedContext | null {
  const literal = extractContextJsonString(html);
  if (!literal) return null;
  try {
    const decoded = JSON.parse(`"${literal}"`) as string;
    const parsed = JSON.parse(decoded) as { context?: ProfileEmbedContext };
    if (parsed?.context && (parsed.context.username || parsed.context.profile_pic_url)) {
      return parsed.context;
    }
  } catch {
    return null;
  }
  return null;
}

function pickBestResourceUrl(
  primaryUrl: string | undefined,
  resources: Array<{ src?: string; config_width?: number }> | undefined
): string | null {
  if (resources && resources.length > 0) {
    let best: { src: string; width: number } | null = null;
    for (const item of resources) {
      if (item.src && isSafeHttpsCdnCandidate(item.src)) {
        const w = item.config_width ?? 0;
        if (!best || w > best.width) best = { src: item.src, width: w };
      }
    }
    if (best) return best.src;
  }
  if (primaryUrl && isSafeHttpsCdnCandidate(primaryUrl)) return primaryUrl;
  return null;
}

async function readBoundedText(response: Response, maxBytes: number): Promise<string> {
  if (!response.body) return '';
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error('RESPONSE_TOO_LARGE');
      }
      chunks.push(value);
    }
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return textDecoder.decode(merged);
}

async function fetchMediaContentLength(url: string): Promise<number | null> {
  try {
    const response = await fetchSafeCdn(url, {
      method: 'HEAD',
      headers: { 'User-Agent': EMBED_USER_AGENT },
    });
    if (!response.ok) return null;
    const rawLength = response.headers.get('content-length');
    if (!rawLength) return null;
    const parsed = Number(rawLength);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

async function fetchEmbedHtml(
  shortcode: string,
  variant: 'embed' | 'captioned',
  userAgent: string
): Promise<{ status: number; html: string }> {
  const safeShortcode = encodeURIComponent(shortcode);
  const url =
    variant === 'captioned'
      ? `https://www.instagram.com/p/${safeShortcode}/embed/captioned/`
      : `https://www.instagram.com/p/${safeShortcode}/embed/`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: 'GET',
      redirect: 'manual',
      headers: {
        'User-Agent': userAgent,
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7',
      },
      signal: controller.signal,
    });
    const html = await readBoundedText(response, MAX_HTML_BYTES);
    return { status: response.status, html };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchProfileEmbedHtml(
  username: string,
  userAgent: string
): Promise<{ status: number; html: string }> {
  const url = `https://www.instagram.com/${encodeURIComponent(username)}/embed/`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: 'GET',
      redirect: 'manual',
      headers: {
        'User-Agent': userAgent,
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7',
      },
      signal: controller.signal,
    });
    const html = await readBoundedText(response, MAX_HTML_BYTES);
    return { status: response.status, html };
  } finally {
    clearTimeout(timer);
  }
}

function extractFallbackVideoAndThumbFromHtml(html: string): {
  videoUrl: string | null;
  thumbUrl: string | null;
} {
  let videoUrl: string | null = null;
  const unescapedMp4 = html.match(/https?:\\?\/\\?\/[^"'<>\s]*?\.mp4[^"'<>\s]*/i);
  if (unescapedMp4) {
    const cleaned = unescapedMp4[0]
      .replace(/\\\//g, '/')
      .replace(/\\u0026/g, '&')
      .replace(/&amp;/g, '&');
    if (isSafeHttpsCdnCandidate(cleaned)) videoUrl = cleaned;
  }

  let thumbUrl: string | null = null;
  const imgMatches = html.matchAll(/<img[^>]+src="([^"]+)"[^>]*>/gi);
  for (const m of imgMatches) {
    const src = m[1].replace(/&amp;/g, '&');
    if (isSafeHttpsCdnCandidate(src) && src.includes('t51.') && !src.includes('t51.82787-19')) {
      thumbUrl = src;
      break;
    }
  }
  return { videoUrl, thumbUrl };
}

function sanitizeApiKeyCandidate(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (trimmed.length < 8 || trimmed.length > 256) return null;
  if (!/^[\x21-\x7E]+$/.test(trimmed)) return null;
  return trimmed;
}

function resolveScrapeCreatorsKey(request: Request, env: WorkerEnv): string | null {
  const fromHeader = sanitizeApiKeyCandidate(request.headers.get('x-scrapecreators-key'));
  if (fromHeader) return fromHeader;
  return sanitizeApiKeyCandidate(env.SCRAPECREATORS_API_KEY);
}

function resolveApifyToken(request: Request, env: WorkerEnv): string | null {
  const fromHeader = sanitizeApiKeyCandidate(request.headers.get('x-apify-token'));
  if (fromHeader) return fromHeader;
  return sanitizeApiKeyCandidate(env.APIFY_API_TOKEN);
}

function parseAudioIdFromInput(rawInput: string): string | null {
  const cleaned = cleanRawInstagramText(rawInput);
  if (/^\d{5,32}$/.test(cleaned)) return cleaned;
  const match = /instagram\.com\/reels?\/audio\/(\d{5,32})/i.exec(cleaned);
  return match ? match[1] : null;
}

function isSafeApifyKvUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'api.apify.com' &&
      parsed.pathname.startsWith('/v2/key-value-stores/') &&
      !parsed.searchParams.has('token')
    );
  } catch {
    return false;
  }
}

function pickFirstString(obj: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'string' && val.trim()) return val.trim();
  }
  return '';
}

function pickFirstNumber(obj: Record<string, unknown>, keys: string[]): number | null {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    if (typeof val === 'string' && val.trim() && Number.isFinite(Number(val))) return Number(val);
  }
  return null;
}

async function fetchScrapeCreatorsJson<T>(
  apiPath: string,
  apiKey: string
): Promise<{ status: number; data: T | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(`${SCRAPECREATORS_API_BASE}${apiPath}`, {
      method: 'GET',
      headers: {
        'x-api-key': apiKey,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    const text = await readBoundedText(response, MAX_HTML_BYTES * 2);
    let parsed: T | null = null;
    try {
      parsed = JSON.parse(text) as T;
    } catch {
      parsed = null;
    }
    return { status: response.status, data: parsed };
  } finally {
    clearTimeout(timer);
  }
}

async function buildExtractedPost(
  env: WorkerEnv,
  input: ParsedInstagramInput,
  sm: EmbedNode
): Promise<ExtractedPost | null> {
  const filePrefix = sanitizeFilePrefix(env.APP_FILE_PREFIX);
  const sidecarEdges = sm.edge_sidecar_to_children?.edges ?? [];
  const rawNodes: EmbedNode[] =
    sidecarEdges.length > 0
      ? sidecarEdges.map((edge) => edge.node).filter((n): n is EmbedNode => Boolean(n))
      : [sm];

  const itemsWithUrls: Array<{
    index: number;
    kind: MediaKind;
    mediaUrl: string;
    thumbUrl: string | null;
    width: number | null;
    height: number | null;
    durationSec: number | null;
    altText: string | null;
    filename: string;
    mimeType: string;
  }> = [];

  for (let i = 0; i < rawNodes.length; i += 1) {
    const node = rawNodes[i];
    const isVideo = Boolean(node.is_video && node.video_url);
    const suffix = rawNodes.length > 1 ? `-${i + 1}` : '';

    if (isVideo && node.video_url && isSafeHttpsCdnCandidate(node.video_url)) {
      const thumbUrl = pickBestResourceUrl(
        node.display_url || node.thumbnail_src,
        node.display_resources || node.thumbnail_resources
      );
      itemsWithUrls.push({
        index: i,
        kind: 'video',
        mediaUrl: node.video_url,
        thumbUrl,
        width: node.dimensions?.width ?? null,
        height: node.dimensions?.height ?? null,
        durationSec:
          typeof node.video_duration === 'number' && Number.isFinite(node.video_duration)
            ? node.video_duration
            : null,
        altText: node.accessibility_caption || null,
        filename: `${filePrefix}-${input.shortcode}${suffix}.mp4`,
        mimeType: 'video/mp4',
      });
    } else {
      const imageUrl = pickBestResourceUrl(
        node.display_url || node.thumbnail_src,
        node.display_resources || node.thumbnail_resources
      );
      if (!imageUrl) continue;
      itemsWithUrls.push({
        index: i,
        kind: 'image',
        mediaUrl: imageUrl,
        thumbUrl: imageUrl,
        width: node.dimensions?.width ?? null,
        height: node.dimensions?.height ?? null,
        durationSec: null,
        altText: node.accessibility_caption || null,
        filename: `${filePrefix}-${input.shortcode}${suffix}.jpg`,
        mimeType: 'image/jpeg',
      });
    }
  }

  if (itemsWithUrls.length === 0) return null;

  const sizes = await Promise.all(itemsWithUrls.map((item) => fetchMediaContentLength(item.mediaUrl)));
  const items: ExtractedMediaItem[] = await Promise.all(
    itemsWithUrls.map(async (item, idx) => {
      const mediaToken = await createMediaToken(env, item.mediaUrl, item.kind, item.filename, item.mimeType);
      const thumbnailToken = item.thumbUrl
        ? await createMediaToken(
            env,
            item.thumbUrl,
            'image',
            `${filePrefix}-${input.shortcode}${rawNodes.length > 1 ? `-${idx + 1}` : ''}-capa.jpg`,
            'image/jpeg'
          )
        : null;
      return {
        index: item.index,
        kind: item.kind,
        mediaToken,
        thumbnailToken,
        width: item.width,
        height: item.height,
        durationSec: item.durationSec,
        fileSizeBytes: sizes[idx],
        mimeType: item.mimeType,
        filename: item.filename,
        altText: item.altText,
      };
    })
  );

  const avatarUrl =
    sm.owner?.profile_pic_url && isSafeHttpsCdnCandidate(sm.owner.profile_pic_url)
      ? sm.owner.profile_pic_url
      : null;
  const avatarToken = avatarUrl
    ? await createMediaToken(env, avatarUrl, 'image', `avatar-${input.shortcode}.jpg`, 'image/jpeg')
    : null;

  const caption = sm.edge_media_to_caption?.edges?.[0]?.node?.text?.trim() ?? '';
  const likesRaw = sm.edge_liked_by?.count ?? sm.edge_media_preview_like?.count;
  const likesCount = typeof likesRaw === 'number' && Number.isFinite(likesRaw) ? likesRaw : null;
  const viewsCount =
    typeof sm.video_view_count === 'number' && Number.isFinite(sm.video_view_count)
      ? sm.video_view_count
      : null;
  const commentsCount =
    typeof sm.edge_media_to_comment?.count === 'number' &&
    Number.isFinite(sm.edge_media_to_comment.count)
      ? sm.edge_media_to_comment.count
      : null;

  const isCarousel = items.length > 1 || sm.__typename === 'GraphSidecar';
  const postType: ExtractedPost['postType'] = isCarousel
    ? 'carousel'
    : items[0].kind === 'video'
      ? sm.product_type === 'clips' || input.pathType === 'reel'
        ? 'reel'
        : 'video'
      : 'photo';

  const artistName = sm.clips_music_attribution_info?.artist_name?.trim() || '';
  const songName = sm.clips_music_attribution_info?.song_name?.trim() || '';

  return {
    shortcode: input.shortcode,
    canonicalUrl: input.canonicalUrl,
    postType,
    caption,
    author: {
      username: sm.owner?.username?.trim() || 'instagram',
      isVerified: Boolean(sm.owner?.is_verified),
      avatarToken,
    },
    likesCount,
    viewsCount,
    commentsCount,
    musicAttribution: artistName || songName ? { artistName, songName } : null,
    items,
    fetchedAt: Date.now(),
  };
}

async function extractHighlightsList(
  env: WorkerEnv,
  username: string,
  apiKey: string
): Promise<ProfileHighlightSummary[]> {
  const filePrefix = sanitizeFilePrefix(env.APP_FILE_PREFIX);
  try {
    const res = await fetchScrapeCreatorsJson<{
      highlights?: Array<{
        id?: string;
        title?: string;
        cover_media_cropped_thumbnail?: { url?: string };
        cover_media?: { thumbnail_src?: string | null };
      }>;
    }>(`/v1/instagram/user/highlights?handle=${encodeURIComponent(username)}`, apiKey);
    if (res.status !== 200 || !Array.isArray(res.data?.highlights)) return [];
    const list: ProfileHighlightSummary[] = [];
    for (const h of res.data.highlights.slice(0, 10)) {
      const rawId = typeof h.id === 'string' ? h.id.trim() : '';
      if (!rawId) continue;
      const normalizedId = rawId.startsWith('highlight:') ? rawId : `highlight:${rawId}`;
      const coverCandidate =
        h.cover_media_cropped_thumbnail?.url || h.cover_media?.thumbnail_src || null;
      const coverUrl =
        coverCandidate && isSafeHttpsCdnCandidate(coverCandidate) ? coverCandidate : null;
      const coverToken = coverUrl
        ? await createMediaToken(env, coverUrl, 'image', `${filePrefix}-highlight-cover.jpg`, 'image/jpeg')
        : null;
      list.push({
        id: normalizedId,
        title: (h.title || '').trim().slice(0, 60) || 'Destaque',
        coverToken,
      });
    }
    return list;
  } catch {
    return [];
  }
}

async function extractHighlightItems(
  env: WorkerEnv,
  rawId: string,
  apiKey: string
): Promise<{ status: 200; items: HighlightMediaItem[] } | { status: number; error: ExtractErrorPayload }> {
  const filePrefix = sanitizeFilePrefix(env.APP_FILE_PREFIX);
  const cleaned = rawId.trim();
  const normalized = cleaned.startsWith('highlight:') ? cleaned : `highlight:${cleaned}`;
  if (!/^highlight:\d{5,32}$/.test(normalized)) {
    return {
      status: 400,
      error: { error: 'Identificador de destaque inválido.', code: 'INVALID_URL' },
    };
  }
  try {
    const res = await fetchScrapeCreatorsJson<{
      items?: Array<{
        id?: string;
        pk?: string;
        code?: string;
        media_type?: number;
        original_width?: number;
        original_height?: number;
        video_duration?: number;
        video_versions?: Array<{ url?: string; width?: number; height?: number }>;
        image_versions2?: { candidates?: Array<{ url?: string; width?: number; height?: number }> };
      }>;
    }>(`/v1/instagram/user/highlight/detail?id=${encodeURIComponent(normalized)}`, apiKey);
    if (res.status === 401 || res.status === 403) {
      return {
        status: 401,
        error: {
          error: 'Chave da API ScrapeCreators inválida ou sem créditos.',
          code: 'SCRAPECREATORS_REQUIRED',
        },
      };
    }
    if (res.status !== 200 || !Array.isArray(res.data?.items)) {
      return {
        status: 502,
        error: {
          error: 'Não foi possível carregar os itens deste destaque.',
          code: 'UPSTREAM_ERROR',
        },
      };
    }
    const items: HighlightMediaItem[] = [];
    for (let i = 0; i < res.data.items.length; i += 1) {
      const entry = res.data.items[i];
      const videoBest = (entry.video_versions || [])
        .filter((v) => v.url && isSafeHttpsCdnCandidate(v.url))
        .sort((a, b) => (b.width || 0) * (b.height || 0) - (a.width || 0) * (a.height || 0))[0];
      const imageBest = (entry.image_versions2?.candidates || [])
        .filter((c) => c.url && isSafeHttpsCdnCandidate(c.url))
        .sort((a, b) => (b.width || 0) * (b.height || 0) - (a.width || 0) * (a.height || 0))[0];
      const isVideo = entry.media_type === 2 && Boolean(videoBest?.url);
      const mediaUrl = isVideo ? videoBest!.url! : imageBest?.url;
      if (!mediaUrl) continue;
      const slug = (entry.code || entry.pk || `item-${i + 1}`).replace(/[^A-Za-z0-9_-]/g, '');
      const filename = `${filePrefix}-destaque-${slug}.${isVideo ? 'mp4' : 'jpg'}`;
      const mimeType = isVideo ? 'video/mp4' : 'image/jpeg';
      const mediaToken = await createMediaToken(
        env,
        mediaUrl,
        isVideo ? 'video' : 'image',
        filename,
        mimeType
      );
      const thumbnailToken = imageBest?.url
        ? await createMediaToken(
            env,
            imageBest.url,
            'image',
            `${filePrefix}-destaque-${slug}-thumb.jpg`,
            'image/jpeg'
          )
        : null;
      items.push({
        id: entry.id || `${normalized}-${i}`,
        kind: isVideo ? 'video' : 'image',
        mediaToken,
        thumbnailToken,
        width: (isVideo ? videoBest?.width : imageBest?.width) ?? entry.original_width ?? null,
        height: (isVideo ? videoBest?.height : imageBest?.height) ?? entry.original_height ?? null,
        durationSec: typeof entry.video_duration === 'number' ? entry.video_duration : null,
        mimeType,
        filename,
      });
    }
    return { status: 200, items };
  } catch {
    return {
      status: 502,
      error: { error: 'Falha de comunicação com a API ScrapeCreators.', code: 'UPSTREAM_ERROR' },
    };
  }
}

async function extractProfileViaScrapeCreators(
  env: WorkerEnv,
  username: string,
  apiKey: string
): Promise<ExtractedProfile | null> {
  const filePrefix = sanitizeFilePrefix(env.APP_FILE_PREFIX);
  try {
    const res = await fetchScrapeCreatorsJson<{
      data?: {
        user?: {
          username?: string;
          full_name?: string;
          is_verified?: boolean;
          verified?: boolean;
          profile_pic_url_hd?: string;
          profile_pic_url?: string;
          hd_profile_pic_url_info?: { url?: string };
          edge_followed_by?: { count?: number };
          edge_owner_to_timeline_media?: {
            count?: number;
            edges?: Array<{ node?: EmbedNode }>;
          };
        };
      };
    }>(`/v1/instagram/profile?handle=${encodeURIComponent(username)}`, apiKey);
    const user = res.data?.data?.user;
    if (res.status !== 200 || !user?.username) return null;

    const resolvedUsername = user.username.trim();
    const avatarCandidate =
      user.hd_profile_pic_url_info?.url ||
      user.profile_pic_url_hd ||
      user.profile_pic_url ||
      null;
    const avatarUrl =
      avatarCandidate && isSafeHttpsCdnCandidate(avatarCandidate) ? avatarCandidate : null;
    const avatarFilename = `${filePrefix}-${resolvedUsername}-perfil.jpg`;
    const [avatarSizeBytes, highlights] = await Promise.all([
      avatarUrl ? fetchMediaContentLength(avatarUrl) : Promise.resolve(null),
      extractHighlightsList(env, resolvedUsername, apiKey),
    ]);
    const avatarToken = avatarUrl
      ? await createMediaToken(env, avatarUrl, 'image', avatarFilename, 'image/jpeg')
      : null;

    const rawEdges = user.edge_owner_to_timeline_media?.edges || [];
    const recentPosts: ProfileRecentPost[] = [];
    for (const edge of rawEdges.slice(0, 6)) {
      const node = edge?.node;
      if (!node?.shortcode) continue;
      const thumbUrl = pickBestResourceUrl(
        node.display_url || node.thumbnail_src,
        node.display_resources || node.thumbnail_resources
      );
      const thumbnailToken = thumbUrl
        ? await createMediaToken(
            env,
            thumbUrl,
            'image',
            `${filePrefix}-${node.shortcode}-thumb.jpg`,
            'image/jpeg'
          )
        : null;
      const caption = node.edge_media_to_caption?.edges?.[0]?.node?.text?.trim() ?? '';
      const likesRaw = node.edge_liked_by?.count ?? node.edge_media_preview_like?.count;
      recentPosts.push({
        shortcode: node.shortcode,
        canonicalUrl: `https://www.instagram.com/p/${node.shortcode}/`,
        isVideo: Boolean(node.is_video),
        thumbnailToken,
        captionPreview: caption.replace(/\s+/g, ' ').slice(0, 90),
        likesCount: typeof likesRaw === 'number' ? likesRaw : null,
        commentsCount:
          typeof node.edge_media_to_comment?.count === 'number'
            ? node.edge_media_to_comment.count
            : null,
        width: node.dimensions?.width ?? null,
        height: node.dimensions?.height ?? null,
      });
    }

    return {
      username: resolvedUsername,
      fullName: user.full_name?.trim() || resolvedUsername,
      isVerified: Boolean(user.is_verified || user.verified),
      followersCount:
        typeof user.edge_followed_by?.count === 'number' ? user.edge_followed_by.count : null,
      postsCount:
        typeof user.edge_owner_to_timeline_media?.count === 'number'
          ? user.edge_owner_to_timeline_media.count
          : null,
      hasPublicStory: highlights.length > 0,
      canonicalUrl: `https://www.instagram.com/${resolvedUsername}/`,
      avatarToken,
      avatarFilename,
      avatarSizeBytes,
      recentPosts,
      highlights,
      source: 'scrapecreators',
      fetchedAt: Date.now(),
    };
  } catch {
    return null;
  }
}

async function extractInstagramProfile(
  env: WorkerEnv,
  rawInput: string,
  scrapeCreatorsKey?: string | null
): Promise<{ status: 200; profile: ExtractedProfile } | { status: number; error: ExtractErrorPayload }> {
  const filePrefix = sanitizeFilePrefix(env.APP_FILE_PREFIX);
  const username = parseInstagramUsername(rawInput);
  if (!username) {
    return {
      status: 400,
      error: {
        error: 'Usuário ou link de perfil inválido. Use @usuario ou https://www.instagram.com/usuario/.',
        code: 'INVALID_URL',
      },
    };
  }

  if (scrapeCreatorsKey) {
    const scProfile = await extractProfileViaScrapeCreators(env, username, scrapeCreatorsKey);
    if (scProfile) return { status: 200, profile: scProfile };
  }

  const canonicalUrl = `https://www.instagram.com/${username}/`;
  try {
    let status = 0;
    let ctx: ProfileEmbedContext | null = null;
    for (const ua of EMBED_USER_AGENTS) {
      const attempt = await fetchProfileEmbedHtml(username, ua);
      status = attempt.status;
      if (status === 429) {
        return {
          status: 429,
          error: {
            error: 'O Instagram limitou temporariamente as consultas. Tente novamente em instantes.',
            code: 'RATE_LIMITED',
            canonicalUrl,
          },
        };
      }
      ctx = extractProfileContextFromHtml(attempt.html);
      if (ctx && (ctx.profile_pic_url || ctx.username)) break;
    }

    if (!ctx || (!ctx.profile_pic_url && !ctx.username)) {
      return {
        status: 404,
        error: {
          error: 'Perfil não encontrado ou privado.',
          code: 'PRIVATE_OR_RESTRICTED',
          canonicalUrl,
        },
      };
    }

    const resolvedUsername = ctx.username?.trim() || username;
    const avatarUrl =
      ctx.profile_pic_url && isSafeHttpsCdnCandidate(ctx.profile_pic_url)
        ? ctx.profile_pic_url
        : null;
    const avatarFilename = `${filePrefix}-${resolvedUsername}-perfil.jpg`;
    const avatarSizeBytes = avatarUrl ? await fetchMediaContentLength(avatarUrl) : null;
    const avatarToken = avatarUrl
      ? await createMediaToken(env, avatarUrl, 'image', avatarFilename, 'image/jpeg')
      : null;

    const rawMediaList = Array.isArray(ctx.graphql_media) ? ctx.graphql_media : [];
    const recentPosts: ProfileRecentPost[] = [];
    for (const rawEntry of rawMediaList.slice(0, 6)) {
      const node: EmbedNode | undefined =
        'shortcode_media' in rawEntry && rawEntry.shortcode_media
          ? rawEntry.shortcode_media
          : (rawEntry as EmbedNode);
      if (!node?.shortcode) continue;
      const thumbUrl = pickBestResourceUrl(
        node.display_url || node.thumbnail_src,
        node.display_resources || node.thumbnail_resources
      );
      const thumbnailToken = thumbUrl
        ? await createMediaToken(
            env,
            thumbUrl,
            'image',
            `${filePrefix}-${node.shortcode}-thumb.jpg`,
            'image/jpeg'
          )
        : null;
      const caption = node.edge_media_to_caption?.edges?.[0]?.node?.text?.trim() ?? '';
      const likesRaw = node.edge_liked_by?.count ?? node.edge_media_preview_like?.count;
      recentPosts.push({
        shortcode: node.shortcode,
        canonicalUrl: `https://www.instagram.com/p/${node.shortcode}/`,
        isVideo: Boolean(node.is_video),
        thumbnailToken,
        captionPreview: caption.replace(/\s+/g, ' ').slice(0, 90),
        likesCount: typeof likesRaw === 'number' ? likesRaw : null,
        commentsCount:
          typeof node.edge_media_to_comment?.count === 'number'
            ? node.edge_media_to_comment.count
            : null,
        width: node.dimensions?.width ?? null,
        height: node.dimensions?.height ?? null,
      });
    }

    return {
      status: 200,
      profile: {
        username: resolvedUsername,
        fullName: ctx.full_name?.trim() || resolvedUsername,
        isVerified: Boolean(ctx.is_verified || ctx.verified),
        followersCount: typeof ctx.followers_count === 'number' ? ctx.followers_count : null,
        postsCount: typeof ctx.posts_count === 'number' ? ctx.posts_count : null,
        hasPublicStory: Boolean(ctx.has_public_story),
        canonicalUrl: `https://www.instagram.com/${resolvedUsername}/`,
        avatarToken,
        avatarFilename,
        avatarSizeBytes,
        recentPosts,
        source: 'embed',
        fetchedAt: Date.now(),
      },
    };
  } catch {
    return {
      status: 502,
      error: {
        error: 'Erro temporário ao buscar o perfil. Tente novamente em instantes.',
        code: 'UPSTREAM_ERROR',
        canonicalUrl,
      },
    };
  }
}

async function extractInstagramPost(
  env: WorkerEnv,
  rawUrl: string,
  scrapeCreatorsKey?: string | null
): Promise<{ status: 200; post: ExtractedPost } | { status: number; error: ExtractErrorPayload }> {
  if (/instagram\.com\/reels?\/audio\//i.test(rawUrl)) {
    return {
      status: 400,
      error: {
        error:
          'Links de página de música (/reels/audio/...) não disponibilizam o arquivo de áudio para download direto no Instagram.',
        code: 'AUDIO_NOT_SUPPORTED',
      },
    };
  }

  const filePrefix = sanitizeFilePrefix(env.APP_FILE_PREFIX);
  const storyCheck = isStoryOrHighlightUrl(rawUrl);
  if (storyCheck.isStory) {
    return {
      status: 403,
      error: {
        error:
          'Stories e Destaques do Instagram exigem login na plataforma e não ficam disponíveis publicamente sem autenticação.',
        code: 'STORIES_REQUIRE_LOGIN',
        canonicalUrl: storyCheck.canonicalUrl,
      },
    };
  }

  const parsed = parseInstagramInput(rawUrl);
  if (!parsed) {
    return {
      status: 400,
      error: {
        error:
          'Link inválido. Cole a URL completa de um vídeo, Reel ou publicação pública do Instagram (ex.: https://www.instagram.com/reel/DgnwG29IlNL/).',
        code: 'INVALID_URL',
      },
    };
  }

  if (scrapeCreatorsKey) {
    try {
      const scRes = await fetchScrapeCreatorsJson<{ data?: { xdt_shortcode_media?: EmbedNode } }>(
        `/v1/instagram/post?url=${encodeURIComponent(parsed.canonicalUrl)}`,
        scrapeCreatorsKey
      );
      const scNode = scRes.data?.data?.xdt_shortcode_media;
      if (scRes.status === 200 && scNode) {
        const extracted = await buildExtractedPost(env, parsed, scNode);
        if (extracted) {
          return { status: 200, post: { ...extracted, source: 'scrapecreators' } };
        }
      }
    } catch {
      // Fall back gracefully to public embed extraction.
    }
  }

  try {
    let status = 0;
    let html = '';
    let contextData: ReturnType<typeof extractContextJsonFromHtml> = null;

    for (const ua of EMBED_USER_AGENTS) {
      const attempt = await fetchEmbedHtml(parsed.shortcode, 'embed', ua);
      status = attempt.status;
      html = attempt.html;
      if (status === 429) {
        return {
          status: 429,
          error: {
            error: 'O Instagram limitou temporariamente as consultas. Tente novamente em instantes.',
            code: 'RATE_LIMITED',
            canonicalUrl: parsed.canonicalUrl,
          },
        };
      }
      contextData = extractContextJsonFromHtml(html);
      if (contextData?.gql_data?.shortcode_media || contextData?.context?.copyright_blocked) break;
      if (status === 404 || html.includes('The link to this photo or video may be broken')) break;
    }

    if (
      !contextData?.gql_data?.shortcode_media &&
      !contextData?.context?.copyright_blocked &&
      status !== 404
    ) {
      for (const ua of EMBED_USER_AGENTS) {
        const retry = await fetchEmbedHtml(parsed.shortcode, 'captioned', ua);
        if (retry.status === 200) {
          status = retry.status;
          html = retry.html;
          contextData = extractContextJsonFromHtml(html);
          if (contextData?.gql_data?.shortcode_media || contextData?.context?.copyright_blocked) {
            break;
          }
        }
      }
    }

    if (contextData?.context?.copyright_blocked) {
      return {
        status: 403,
        error: {
          error:
            'Este vídeo possui áudio ou conteúdo protegido por direitos autorais no Instagram e não é liberado no embed público.',
          code: 'COPYRIGHT_RESTRICTED',
          canonicalUrl: parsed.canonicalUrl,
        },
      };
    }

    const shortcodeMedia = contextData?.gql_data?.shortcode_media;
    if (shortcodeMedia) {
      const extracted = await buildExtractedPost(env, parsed, shortcodeMedia);
      if (extracted) return { status: 200, post: { ...extracted, source: 'embed' } };
    }

    const fallback = extractFallbackVideoAndThumbFromHtml(html);
    if (fallback.videoUrl) {
      const sizeBytes = await fetchMediaContentLength(fallback.videoUrl);
      const mediaToken = await createMediaToken(
        env,
        fallback.videoUrl,
        'video',
        `${filePrefix}-${parsed.shortcode}.mp4`,
        'video/mp4'
      );
      const thumbnailToken = fallback.thumbUrl
        ? await createMediaToken(
            env,
            fallback.thumbUrl,
            'image',
            `${filePrefix}-${parsed.shortcode}-capa.jpg`,
            'image/jpeg'
          )
        : null;

      return {
        status: 200,
        post: {
          shortcode: parsed.shortcode,
          canonicalUrl: parsed.canonicalUrl,
          postType: parsed.pathType === 'reel' ? 'reel' : 'video',
          caption: '',
          author: { username: 'instagram', isVerified: false, avatarToken: null },
          likesCount: null,
          viewsCount: null,
          commentsCount: null,
          musicAttribution: null,
          items: [
            {
              index: 0,
              kind: 'video',
              mediaToken,
              thumbnailToken,
              width: null,
              height: null,
              durationSec: null,
              fileSizeBytes: sizeBytes,
              mimeType: 'video/mp4',
              filename: `${filePrefix}-${parsed.shortcode}.mp4`,
              altText: null,
            },
          ],
          source: 'embed',
          fetchedAt: Date.now(),
        },
      };
    }

    if (html.includes('The link to this photo or video may be broken') || status === 404) {
      return {
        status: 404,
        error: {
          error: 'Publicação não encontrada. O link pode estar incorreto ou ter sido excluído.',
          code: 'NOT_FOUND',
          canonicalUrl: parsed.canonicalUrl,
        },
      };
    }

    return {
      status: 403,
      error: {
        error:
          'Não foi possível acessar esta mídia. Verifique se o perfil e a publicação são públicos.',
        code: 'PRIVATE_OR_RESTRICTED',
        canonicalUrl: parsed.canonicalUrl,
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'UNKNOWN';
    if (message.includes('abort')) {
      return {
        status: 504,
        error: {
          error: 'O Instagram demorou demais para responder. Tente novamente.',
          code: 'UPSTREAM_ERROR',
          canonicalUrl: parsed.canonicalUrl,
        },
      };
    }
    return {
      status: 502,
      error: {
        error: 'Erro temporário ao buscar os dados da publicação. Tente novamente em instantes.',
        code: 'UPSTREAM_ERROR',
        canonicalUrl: parsed.canonicalUrl,
      },
    };
  }
}

async function handleMediaProxy(
  request: Request,
  env: WorkerEnv,
  rawToken: string,
  imageOnly: boolean
): Promise<Response> {
  const ip = getClientIp(request);
  const mediaRateLimit = parseEnvNumber(env.APP_RATE_LIMIT_MEDIA, 160, 20, 600);
  if (!checkRateLimit('media', ip, mediaRateLimit)) {
    return jsonResponse({ error: 'Limite temporário de requisições atingido.' }, 429);
  }

  let token = '';
  try {
    token = decodeURIComponent(rawToken);
  } catch {
    return jsonResponse({ error: 'Identificador de mídia inválido.' }, 400);
  }

  const cached = await verifyMediaToken(env, token);
  if (!cached) {
    return jsonResponse({ error: 'Link temporário expirado. Busque o vídeo novamente.' }, 404);
  }

  if (imageOnly && cached.k !== 'image') {
    return jsonResponse({ error: 'Tipo de mídia inválido.' }, 400);
  }

  const urlObj = new URL(request.url);
  const inline = imageOnly || urlObj.searchParams.get('inline') === '1';
  const headers: Record<string, string> = { 'User-Agent': EMBED_USER_AGENT };
  const rangeHeader = request.headers.get('range');
  if (!imageOnly && inline && rangeHeader && /^bytes=\d*-\d*$/.test(rangeHeader)) {
    headers.Range = rangeHeader;
  }

  try {
    const upstream = await fetchSafeCdn(cached.u, { method: 'GET', headers });
    if (!upstream.ok && upstream.status !== 206) {
      return jsonResponse(
        { error: 'O servidor de mídia do Instagram recusou a transferência. Busque o link novamente.' },
        upstream.status === 404 ? 404 : 502
      );
    }

    const rawContentType = (upstream.headers.get('content-type') || cached.m)
      .split(';')[0]
      .trim()
      .toLowerCase();
    const validType = imageOnly
      ? rawContentType.startsWith('image/')
      : rawContentType.startsWith('video/') || rawContentType.startsWith('image/');
    if (!validType) {
      return jsonResponse({ error: 'Formato de arquivo inesperado recebido do servidor.' }, 502);
    }

    const maxBytes =
      cached.k === 'video'
        ? parseEnvNumber(env.APP_MAX_VIDEO_MB, 180, 10, 500) * 1024 * 1024
        : parseEnvNumber(env.APP_MAX_IMAGE_MB, 20, 2, 100) * 1024 * 1024;
    const rawLength = upstream.headers.get('content-length');
    const contentLength = rawLength ? Number(rawLength) : null;
    if (contentLength && contentLength > maxBytes) {
      return jsonResponse({ error: 'Arquivo excede o limite suportado para download direto.' }, 413);
    }

    const resHeaders = new Headers({
      'Content-Type': rawContentType,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Cache-Control': imageOnly
        ? 'private, max-age=1800'
        : inline
          ? 'private, max-age=600'
          : 'no-store',
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${cached.f}"`,
    });
    if (rawLength && Number.isFinite(contentLength)) {
      resHeaders.set('Content-Length', rawLength);
    }
    const acceptRanges = upstream.headers.get('accept-ranges');
    if (acceptRanges && inline && !imageOnly) {
      resHeaders.set('Accept-Ranges', acceptRanges);
    }
    const contentRange = upstream.headers.get('content-range');
    if (contentRange && upstream.status === 206) {
      resHeaders.set('Content-Range', contentRange);
    }

    return new Response(upstream.body, {
      status: upstream.status === 206 ? 206 : 200,
      headers: resHeaders,
    });
  } catch {
    return jsonResponse({ error: 'Falha ao transferir o arquivo de mídia.' }, 502);
  }
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const method = request.method.toUpperCase();

    if (!pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    const extractRateLimit = parseEnvNumber(env.APP_RATE_LIMIT_EXTRACT, 45, 5, 300);
    const ip = getClientIp(request);

    if (pathname === '/api/health' && method === 'GET') {
      return jsonResponse({ ok: true, runtime: 'cloudflare-worker' });
    }

    if (pathname === '/api/config' && method === 'GET') {
      return jsonResponse(getPublicConfig(env), 200, { 'Cache-Control': 'no-store' });
    }

    if (pathname === '/api/auth/session' && method === 'GET') {
      const session = await verifyBearerSession(request, env);
      const body: AuthSessionResponse = {
        active: session.active,
        tier: session.active ? 'pro' : 'free',
        expiresAt: session.expiresAt,
      };
      return jsonResponse(body, 200, { 'Cache-Control': 'no-store' });
    }

    if (pathname === '/api/auth/verify-key' && method === 'POST') {
      if (!checkRateLimit('auth', ip, AUTH_RATE_LIMIT)) {
        return jsonResponse(
          { error: 'Muitas tentativas de chave. Aguarde um minuto e tente novamente.' },
          429,
          { 'Cache-Control': 'no-store' }
        );
      }
      const body = await readJsonBody<{ key?: unknown }>(request);
      const key = typeof body?.key === 'string' ? body.key : '';
      if (!(await verifyAccessKey(key, env))) {
        return jsonResponse({ error: 'Chave de acesso inválida.' }, 401, {
          'Cache-Control': 'no-store',
        });
      }
      const session = await createSignedSessionToken(env);
      return jsonResponse(
        { ok: true, tier: 'pro', token: session.token, expiresAt: session.expiresAt },
        200,
        { 'Cache-Control': 'no-store' }
      );
    }

    if (pathname === '/api/integrations/scrapecreators/verify' && method === 'POST') {
      if (!checkRateLimit('extract', ip, extractRateLimit)) {
        return jsonResponse(
          {
            ok: false,
            creditsRemaining: null,
            error: 'Muitas tentativas em sequência. Aguarde alguns segundos.',
          },
          429
        );
      }
      const body = await readJsonBody<{ apiKey?: unknown }>(request);
      const apiKey = sanitizeApiKeyCandidate(body?.apiKey);
      if (!apiKey) {
        return jsonResponse(
          {
            ok: false,
            creditsRemaining: null,
            error: 'Informe uma chave válida da API ScrapeCreators.',
          },
          400
        );
      }
      try {
        const check = await fetchScrapeCreatorsJson<{
          creditCount?: number;
          credits?: number;
          credits_remaining?: number;
          remaining?: number;
        }>('/v1/account/credit-balance', apiKey);
        if (check.status === 401 || check.status === 403) {
          return jsonResponse(
            {
              ok: false,
              creditsRemaining: null,
              error: 'Chave da API ScrapeCreators inválida ou revogada.',
            },
            401
          );
        }
        if (check.status !== 200) {
          return jsonResponse(
            {
              ok: false,
              creditsRemaining: null,
              error: 'Não foi possível validar a chave agora. Tente novamente em instantes.',
            },
            502
          );
        }
        const d = check.data || {};
        const balance =
          typeof d.creditCount === 'number'
            ? d.creditCount
            : typeof d.credits_remaining === 'number'
              ? d.credits_remaining
              : typeof d.credits === 'number'
                ? d.credits
                : typeof d.remaining === 'number'
                  ? d.remaining
                  : null;
        return jsonResponse({ ok: true, creditsRemaining: balance });
      } catch {
        return jsonResponse(
          {
            ok: false,
            creditsRemaining: null,
            error: 'Falha de conexão com a ScrapeCreators.',
          },
          502
        );
      }
    }

    if (pathname === '/api/extract' && method === 'POST') {
      if (!checkRateLimit('extract', ip, extractRateLimit)) {
        return jsonResponse(
          {
            error: 'Muitas tentativas em sequência. Aguarde alguns segundos e tente novamente.',
            code: 'RATE_LIMITED',
          },
          429
        );
      }
      const body = await readJsonBody<{ url?: unknown }>(request);
      const rawUrl = typeof body?.url === 'string' ? body.url : '';
      const scKey = resolveScrapeCreatorsKey(request, env);
      const result = await extractInstagramPost(env, rawUrl, scKey);
      if ('post' in result) return jsonResponse(result.post);
      return jsonResponse(result.error, result.status);
    }

    if (pathname === '/api/extract/profile' && method === 'POST') {
      if (!checkRateLimit('extract', ip, extractRateLimit)) {
        return jsonResponse(
          {
            error: 'Muitas tentativas em sequência. Aguarde alguns segundos e tente novamente.',
            code: 'RATE_LIMITED',
          },
          429
        );
      }
      const body = await readJsonBody<{ input?: unknown; url?: unknown }>(request);
      const rawInput =
        typeof body?.input === 'string'
          ? body.input
          : typeof body?.url === 'string'
            ? body.url
            : '';
      const scKey = resolveScrapeCreatorsKey(request, env);
      const result = await extractInstagramProfile(env, rawInput, scKey);
      if ('profile' in result) return jsonResponse(result.profile);
      return jsonResponse(result.error, result.status);
    }

    if (pathname === '/api/extract/highlight' && method === 'POST') {
      if (!checkRateLimit('extract', ip, extractRateLimit)) {
        return jsonResponse(
          {
            error: 'Muitas tentativas em sequência. Aguarde alguns segundos e tente novamente.',
            code: 'RATE_LIMITED',
          },
          429
        );
      }
      const scKey = resolveScrapeCreatorsKey(request, env);
      if (!scKey) {
        return jsonResponse(
          {
            error: 'Conecte sua chave da API ScrapeCreators no menu para baixar Destaques.',
            code: 'SCRAPECREATORS_REQUIRED',
          },
          401
        );
      }
      const body = await readJsonBody<{ id?: unknown }>(request);
      const rawId = typeof body?.id === 'string' ? body.id : '';
      const result = await extractHighlightItems(env, rawId, scKey);
      if ('items' in result) return jsonResponse({ items: result.items });
      return jsonResponse(result.error, result.status);
    }

    if (pathname === '/api/extract/audio-reels' && method === 'POST') {
      if (!checkRateLimit('extract', ip, extractRateLimit)) {
        return jsonResponse(
          {
            error: 'Muitas tentativas em sequência. Aguarde alguns segundos e tente novamente.',
            code: 'RATE_LIMITED',
          },
          429
        );
      }
      const scKey = resolveScrapeCreatorsKey(request, env);
      if (!scKey) {
        return jsonResponse(
          {
            error: 'Conecte sua chave da API ScrapeCreators no menu para listar Reels de um áudio viral.',
            code: 'SCRAPECREATORS_REQUIRED',
          },
          401
        );
      }
      const body = await readJsonBody<{ input?: unknown; url?: unknown }>(request);
      const rawInput =
        typeof body?.input === 'string'
          ? body.input
          : typeof body?.url === 'string'
            ? body.url
            : '';
      const audioId = parseAudioIdFromInput(rawInput);
      if (!audioId) {
        return jsonResponse(
          {
            error: 'Link de áudio inválido. Use https://www.instagram.com/reels/audio/ID/ ou apenas o ID numérico.',
            code: 'INVALID_URL',
          },
          400
        );
      }
      const filePrefix = sanitizeFilePrefix(env.APP_FILE_PREFIX);
      try {
        const apiRes = await fetchScrapeCreatorsJson<Record<string, unknown>>(
          `/v1/instagram/audio/reels?audio_id=${encodeURIComponent(audioId)}`,
          scKey
        );
        if (apiRes.status === 401 || apiRes.status === 403) {
          return jsonResponse(
            {
              error: 'Chave da API ScrapeCreators inválida ou sem créditos.',
              code: 'SCRAPECREATORS_REQUIRED',
            },
            401
          );
        }
        if (apiRes.status !== 200 || !apiRes.data) {
          return jsonResponse(
            { error: 'Não foi possível carregar os Reels deste áudio agora.', code: 'UPSTREAM_ERROR' },
            502
          );
        }

        const root = apiRes.data as {
          data?: {
            items?: unknown[];
            reels?: unknown[];
            metadata?: { music_info?: { music_asset_info?: { title?: string; display_artist?: string } } };
          };
          items?: unknown[];
          reels?: unknown[];
          metadata?: { music_info?: { music_asset_info?: { title?: string; display_artist?: string } } };
        };
        const rawList = Array.isArray(root.data?.items)
          ? root.data!.items
          : Array.isArray(root.data?.reels)
            ? root.data!.reels
            : Array.isArray(root.items)
              ? root.items
              : Array.isArray(root.reels)
                ? root.reels
                : [];
        const musicInfo =
          root.data?.metadata?.music_info?.music_asset_info ||
          root.metadata?.music_info?.music_asset_info;

        const reels: AudioReelItem[] = [];
        for (const entry of rawList.slice(0, 12)) {
          if (!entry || typeof entry !== 'object') continue;
          const e = entry as Record<string, unknown>;
          const m = (e.media && typeof e.media === 'object' ? e.media : e) as Record<string, unknown>;
          const shortcode = String(m.code || m.shortcode || '').trim();
          if (!shortcode || !/^[A-Za-z0-9_-]{5,32}$/.test(shortcode)) continue;

          const userObj = (m.user || m.owner || {}) as { username?: string };
          const authorUsername = String(userObj.username || 'instagram').trim();
          const capObj = m.caption as { text?: string } | string | undefined;
          const captionPreview = (typeof capObj === 'string' ? capObj : capObj?.text || '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 110);

          const videoVersions = Array.isArray(m.video_versions)
            ? (m.video_versions as Array<{ url?: string; width?: number; height?: number }>)
            : [];
          const bestVideoVersion = videoVersions
            .filter((v) => v?.url && isSafeHttpsCdnCandidate(v.url))
            .sort((a, b) => (b.width || 0) * (b.height || 0) - (a.width || 0) * (a.height || 0))[0];
          const videoCandidate =
            (typeof m.progressive_download_url === 'string' &&
              isSafeHttpsCdnCandidate(m.progressive_download_url) &&
              m.progressive_download_url) ||
            (typeof m.video_url === 'string' &&
              isSafeHttpsCdnCandidate(m.video_url) &&
              m.video_url) ||
            bestVideoVersion?.url ||
            null;

          const imgCandidates =
            (m.image_versions2 as { candidates?: Array<{ url?: string; width?: number; height?: number }> } | undefined)
              ?.candidates || [];
          const bestImg = imgCandidates
            .filter((c) => c?.url && isSafeHttpsCdnCandidate(c.url))
            .sort((a, b) => (b.width || 0) * (b.height || 0) - (a.width || 0) * (a.height || 0))[0];
          const thumbCandidate =
            (typeof m.display_url === 'string' && isSafeHttpsCdnCandidate(m.display_url) && m.display_url) ||
            (typeof m.thumbnail_src === 'string' && isSafeHttpsCdnCandidate(m.thumbnail_src) && m.thumbnail_src) ||
            bestImg?.url ||
            null;

          const videoFilename = `${filePrefix}-${shortcode}.mp4`;
          const videoToken = videoCandidate
            ? await createMediaToken(env, videoCandidate, 'video', videoFilename, 'video/mp4')
            : null;
          const thumbnailToken = thumbCandidate
            ? await createMediaToken(env, thumbCandidate, 'image', `${filePrefix}-${shortcode}-capa.jpg`, 'image/jpeg')
            : null;

          reels.push({
            shortcode,
            canonicalUrl: `https://www.instagram.com/reel/${shortcode}/`,
            authorUsername,
            captionPreview,
            thumbnailToken,
            videoToken,
            videoFilename,
            durationSec: typeof m.video_duration === 'number' ? m.video_duration : null,
            likesCount:
              typeof m.like_count === 'number'
                ? m.like_count
                : typeof m.edge_liked_by === 'object' && m.edge_liked_by !== null
                  ? Number((m.edge_liked_by as { count?: number }).count ?? null) || null
                  : null,
            viewsCount:
              typeof m.play_count === 'number'
                ? m.play_count
                : typeof m.video_view_count === 'number'
                  ? m.video_view_count
                  : null,
          });
        }

        const payload: ExtractedAudioReels = {
          audioId,
          canonicalUrl: `https://www.instagram.com/reels/audio/${audioId}/`,
          title: (musicInfo?.title || '').trim(),
          artistName: (musicInfo?.display_artist || '').trim(),
          reels,
          fetchedAt: Date.now(),
        };
        return jsonResponse(payload);
      } catch {
        return jsonResponse(
          { error: 'Falha de comunicação com a API ScrapeCreators.', code: 'UPSTREAM_ERROR' },
          502
        );
      }
    }

    if (pathname === '/api/integrations/apify/verify' && method === 'POST') {
      if (!checkRateLimit('extract', ip, extractRateLimit)) {
        return jsonResponse(
          { ok: false, error: 'Muitas tentativas. Aguarde alguns segundos.' },
          429
        );
      }
      const body = await readJsonBody<{ token?: unknown; apiToken?: unknown }>(request);
      const candidate = sanitizeApiKeyCandidate(
        typeof body?.token === 'string' ? body.token : body?.apiToken
      );
      if (!candidate) {
        return jsonResponse({ ok: false, error: 'Informe um token Apify válido.' }, 400);
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10_000);
      try {
        const response = await fetch(`${APIFY_API_BASE}/v2/users/me`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${candidate}`,
            Accept: 'application/json',
          },
          signal: controller.signal,
        });
        if (response.status === 401 || response.status === 403) {
          return jsonResponse({ ok: false, error: 'Token Apify inválido ou sem permissão.' }, 401);
        }
        if (!response.ok) {
          return jsonResponse(
            { ok: false, error: 'Não foi possível validar o token na Apify agora.' },
            502
          );
        }
        const json = (await response.json().catch(() => null)) as {
          data?: { username?: string; plan?: { id?: string } };
        } | null;
        return jsonResponse({
          ok: true,
          username: typeof json?.data?.username === 'string' ? json.data.username : null,
          plan: typeof json?.data?.plan?.id === 'string' ? json.data.plan.id : null,
        });
      } catch {
        return jsonResponse({ ok: false, error: 'Falha de comunicação com a API Apify.' }, 502);
      } finally {
        clearTimeout(timer);
      }
    }

    if (pathname === '/api/extract/apify-audio' && method === 'POST') {
      if (!checkRateLimit('extract', ip, extractRateLimit)) {
        return jsonResponse(
          {
            error: 'Muitas tentativas em sequência. Aguarde alguns segundos e tente novamente.',
            code: 'RATE_LIMITED',
          },
          429
        );
      }
      const token = resolveApifyToken(request, env);
      if (!token) {
        return jsonResponse(
          {
            error: 'Conecte seu token da Apify no menu de integrações para consultar áudios via memo23.',
            code: 'SCRAPECREATORS_REQUIRED',
          },
          401
        );
      }
      const body = await readJsonBody<{
        input?: unknown;
        url?: unknown;
        trackId?: unknown;
        downloadAudio?: unknown;
        includeReelsUsingSound?: unknown;
      }>(request);
      const rawInput =
        typeof body?.input === 'string'
          ? body.input
          : typeof body?.url === 'string'
            ? body.url
            : typeof body?.trackId === 'string'
              ? body.trackId
              : '';
      const audioId = parseAudioIdFromInput(rawInput);
      if (!audioId) {
        return jsonResponse(
          {
            error: 'Link de áudio inválido. Use https://www.instagram.com/reels/audio/ID/ ou apenas o ID numérico.',
            code: 'INVALID_URL',
          },
          400
        );
      }

      const filePrefix = sanitizeFilePrefix(env.APP_FILE_PREFIX);
      const actorInput = {
        compact: false,
        downloadAudio: Boolean(body?.downloadAudio),
        excludeEmptyFields: false,
        includeReelsUsingSound: Boolean(body?.includeReelsUsingSound),
        newItemsOnly: false,
        saveAudio: false,
        trackIds: [audioId],
      };

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 55_000);
      try {
        const response = await fetch(
          `${APIFY_API_BASE}/v2/actors/${APIFY_AUDIO_ACTOR}/run-sync-get-dataset-items?timeout=50`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify(actorInput),
            signal: controller.signal,
          }
        );

        if (response.status === 401 || response.status === 403) {
          return jsonResponse(
            {
              error: 'Token Apify inválido ou sem permissão para executar o ator memo23.',
              code: 'SCRAPECREATORS_REQUIRED',
            },
            401
          );
        }
        if (response.status === 408 || response.status === 504) {
          return jsonResponse(
            {
              error: 'O ator da Apify demorou além do limite. Tente novamente sem incluir Reels.',
              code: 'UPSTREAM_ERROR',
            },
            504
          );
        }
        if (!response.ok) {
          return jsonResponse(
            { error: 'A Apify não conseguiu consultar este áudio no momento.', code: 'UPSTREAM_ERROR' },
            502
          );
        }

        const rawItems = (await response.json().catch(() => null)) as unknown;
        const rows = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : [];

        const tracks: ApifyAudioTrack[] = [];
        for (const rawRow of rows.slice(0, 10)) {
          if (!rawRow || typeof rawRow !== 'object') continue;
          const row = rawRow as Record<string, unknown>;
          const nestedTrack =
            row.track && typeof row.track === 'object'
              ? (row.track as Record<string, unknown>)
              : row.metadata && typeof row.metadata === 'object'
                ? (row.metadata as Record<string, unknown>)
                : row.music_asset_info && typeof row.music_asset_info === 'object'
                  ? (row.music_asset_info as Record<string, unknown>)
                  : row;
          const igArtistObj =
            nestedTrack.ig_artist && typeof nestedTrack.ig_artist === 'object'
              ? (nestedTrack.ig_artist as Record<string, unknown>)
              : row.igArtist && typeof row.igArtist === 'object'
                ? (row.igArtist as Record<string, unknown>)
                : null;

          const id =
            pickFirstString(nestedTrack, [
              'audio_cluster_id',
              'audioClusterId',
              'audio_id',
              'audioId',
              'id',
              'trackId',
            ]) ||
            pickFirstString(row, ['trackId', 'audioId', 'id']) ||
            audioId;
          const title =
            pickFirstString(nestedTrack, ['title', 'song_name', 'songName', 'displayTitle', 'name']) ||
            pickFirstString(row, ['title', 'song_name', 'name']);
          const artistName =
            pickFirstString(nestedTrack, [
              'display_artist',
              'displayArtist',
              'artist_name',
              'artistName',
              'artist',
            ]) ||
            (igArtistObj ? pickFirstString(igArtistObj, ['full_name', 'username']) : '') ||
            pickFirstString(row, ['artist', 'artistName', 'display_artist']);

          const durationMs =
            pickFirstNumber(nestedTrack, ['duration_in_ms', 'durationInMs']) ??
            pickFirstNumber(row, ['duration_in_ms', 'durationInMs']);
          const durationSecRaw =
            pickFirstNumber(nestedTrack, ['durationSec', 'duration_sec', 'duration']) ??
            pickFirstNumber(row, ['durationSec', 'duration']);
          const durationSec = durationMs
            ? Math.round(durationMs / 1000)
            : durationSecRaw !== null
              ? Math.round(durationSecRaw)
              : null;

          const coverCandidate =
            pickFirstString(nestedTrack, [
              'cover_artwork_uri',
              'coverArtworkUri',
              'cover_artwork_thumbnail_uri',
              'coverUrl',
              'thumbnailUrl',
              'thumbnail',
            ]) || pickFirstString(row, ['coverUrl', 'cover_artwork_uri', 'thumbnailUrl']);
          const coverToken =
            coverCandidate && isSafeHttpsCdnCandidate(coverCandidate)
              ? await createMediaToken(
                  env,
                  coverCandidate,
                  'image',
                  `${filePrefix}-audio-${id}-capa.jpg`,
                  'image/jpeg'
                )
              : null;

          const audioCandidate =
            pickFirstString(nestedTrack, [
              'progressive_download_url',
              'progressiveDownloadUrl',
              'audio_url',
              'audioUrl',
              'downloadedAudioUrl',
              'downloadUrl',
              'fast_start_progressive_download_url',
            ]) ||
            pickFirstString(row, [
              'audioUrl',
              'downloadedAudioUrl',
              'downloadUrl',
              'progressive_download_url',
            ]);

          const audioFilename = `${filePrefix}-audio-${sanitizeFilePrefix(id)}.mp3`;
          let audioToken: string | null = null;
          let audioExternalUrl: string | null = null;
          if (audioCandidate) {
            if (isSafeHttpsCdnCandidate(audioCandidate)) {
              audioToken = await createMediaToken(env, audioCandidate, 'video', audioFilename, 'audio/mpeg');
            } else if (isSafeApifyKvUrl(audioCandidate)) {
              audioExternalUrl = audioCandidate;
            }
          }

          const rawReelList = Array.isArray(row.reels)
            ? row.reels
            : Array.isArray(row.reelsUsingSound)
              ? row.reelsUsingSound
              : Array.isArray(row.clips)
                ? row.clips
                : Array.isArray(row.items)
                  ? row.items
                  : [];

          const rawReels: AudioReelItem[] = [];
          for (const reelEntry of rawReelList.slice(0, 12)) {
            if (!reelEntry || typeof reelEntry !== 'object') continue;
            const r = reelEntry as Record<string, unknown>;
            const shortcode = pickFirstString(r, ['shortcode', 'shortCode', 'code']);
            if (!shortcode) continue;
            const ownerObj =
              r.owner && typeof r.owner === 'object' ? (r.owner as Record<string, unknown>) : null;
            const authorUsername =
              pickFirstString(r, ['ownerUsername', 'username', 'authorUsername']) ||
              (ownerObj ? pickFirstString(ownerObj, ['username']) : '') ||
              'instagram';
            const captionPreview = pickFirstString(r, ['caption', 'captionPreview'])
              .replace(/\s+/g, ' ')
              .slice(0, 110);
            const videoUrl = pickFirstString(r, ['videoUrl', 'video_url', 'progressive_download_url']);
            const thumbUrl = pickFirstString(r, [
              'displayUrl',
              'thumbnailUrl',
              'display_url',
              'thumbnail_src',
            ]);
            rawReels.push({
              shortcode,
              canonicalUrl: `https://www.instagram.com/reel/${shortcode}/`,
              authorUsername,
              captionPreview,
              thumbnailToken:
                thumbUrl && isSafeHttpsCdnCandidate(thumbUrl)
                  ? await createMediaToken(
                      env,
                      thumbUrl,
                      'image',
                      `${filePrefix}-${shortcode}-capa.jpg`,
                      'image/jpeg'
                    )
                  : null,
              videoToken:
                videoUrl && isSafeHttpsCdnCandidate(videoUrl)
                  ? await createMediaToken(env, videoUrl, 'video', `${filePrefix}-${shortcode}.mp4`, 'video/mp4')
                  : null,
              videoFilename: `${filePrefix}-${shortcode}.mp4`,
              durationSec: pickFirstNumber(r, ['videoDuration', 'video_duration', 'durationSec']),
              likesCount: pickFirstNumber(r, ['likesCount', 'like_count']),
              viewsCount: pickFirstNumber(r, [
                'videoPlayCount',
                'play_count',
                'viewsCount',
                'videoViewCount',
              ]),
            });
          }

          const usesCount =
            pickFirstNumber(row, ['reelsCount', 'usesCount', 'clipsCount']) ??
            pickFirstNumber(nestedTrack, ['clips_count', 'reelsCount']);

          tracks.push({
            audioId: id,
            title: title || `Audio ${id}`,
            artistName,
            durationSec,
            isExplicit: Boolean(nestedTrack.is_explicit ?? nestedTrack.isExplicit ?? row.isExplicit),
            usesCount: usesCount !== null && usesCount >= 0 ? usesCount : null,
            coverToken,
            audioToken,
            audioExternalUrl,
            audioFilename,
            igUrl: `https://www.instagram.com/reels/audio/${id}/`,
            rawReels,
          });
        }

        const result: ApifyAudioResult = {
          audioId,
          canonicalUrl: `https://www.instagram.com/reels/audio/${audioId}/`,
          tracks,
          source: 'apify',
          fetchedAt: Date.now(),
        };
        return jsonResponse(result);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return jsonResponse(
            { error: 'Tempo limite atingido ao consultar o ator Apify.', code: 'UPSTREAM_ERROR' },
            504
          );
        }
        return jsonResponse(
          { error: 'Falha de comunicação com a API Apify.', code: 'UPSTREAM_ERROR' },
          502
        );
      } finally {
        clearTimeout(timer);
      }
    }

    if (pathname === '/api/extract/batch' && method === 'POST') {
      if (!checkRateLimit('extract', ip, extractRateLimit)) {
        return jsonResponse(
          { error: 'Muitas tentativas em sequência. Aguarde alguns segundos e tente novamente.' },
          429
        );
      }
      const session = await verifyBearerSession(request, env);
      if (!session.active) {
        return jsonResponse(
          {
            error: 'Sua sessão Pro expirou ou ainda não foi ativada. Informe sua chave de acesso novamente.',
            code: 'SESSION_EXPIRED',
          },
          403
        );
      }
      const body = await readJsonBody<{ urls?: unknown }>(request);
      const rawUrls = body?.urls;
      if (!Array.isArray(rawUrls) || rawUrls.length === 0) {
        return jsonResponse({ error: 'Envie pelo menos um link válido do Instagram.' }, 400);
      }
      const maxBatchUrls = parseEnvNumber(env.APP_MAX_BATCH_URLS, 10, 2, 25);
      const uniqueUrls = Array.from(
        new Set(
          rawUrls
            .filter((u): u is string => typeof u === 'string')
            .map((u) => cleanRawInstagramText(u))
            .filter((u) => u.length > 0)
        )
      ).slice(0, maxBatchUrls);

      const scKey = resolveScrapeCreatorsKey(request, env);
      const results: BatchExtractItemResult[] = [];
      for (const inputUrl of uniqueUrls) {
        const resItem = await extractInstagramPost(env, inputUrl, scKey);
        if ('post' in resItem) {
          results.push({ inputUrl, ok: true, post: resItem.post });
        } else {
          results.push({ inputUrl, ok: false, error: resItem.error });
        }
      }
      return jsonResponse({ results });
    }

    if (pathname.startsWith('/api/media/') && method === 'GET') {
      return handleMediaProxy(request, env, pathname.slice('/api/media/'.length), false);
    }

    if (pathname.startsWith('/api/thumb/') && method === 'GET') {
      return handleMediaProxy(request, env, pathname.slice('/api/thumb/'.length), true);
    }

    return jsonResponse({ error: 'Rota não encontrada.' }, 404);
  },
};
