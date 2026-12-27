import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { Readable } from 'node:stream';
import type { ReadableStream as NodeReadableStream } from 'node:stream/web';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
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
} from './shared/types.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const INSTAGRAM_HOSTS = new Set([
  'instagram.com',
  'www.instagram.com',
  'm.instagram.com',
  'instagr.am',
  'www.instagr.am',
]);

const SHORTCODE_PATH_RE =
  /^\/(?:[A-Za-z0-9._-]+\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]{5,32})(?:\/|$)/;

const EMBED_USER_AGENTS = [
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
  'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
];

const EMBED_USER_AGENT = EMBED_USER_AGENTS[0];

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

const DEFAULT_REFERENCE_URL = 'https://www.instagram.com/reel/DgnwG29IlNL/';
const DEFAULT_REFERENCE_PROFILE = 'https://www.instagram.com/gustavosalvador.r/';

const FILE_PREFIX = sanitizeFilePrefix(process.env.APP_FILE_PREFIX);
const MAX_CACHE_ENTRIES = 600;
const TOKEN_TTL_MS = parseEnvNumber(process.env.APP_TOKEN_TTL_MINUTES, 30, 5, 180) * 60 * 1000;
const MAX_VIDEO_BYTES = parseEnvNumber(process.env.APP_MAX_VIDEO_MB, 180, 10, 500) * 1024 * 1024;
const MAX_IMAGE_BYTES = parseEnvNumber(process.env.APP_MAX_IMAGE_MB, 20, 2, 100) * 1024 * 1024;
const MAX_HTML_BYTES = 3 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 12_000;
const STREAM_TIMEOUT_MS = 90_000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const EXTRACT_RATE_LIMIT = parseEnvNumber(process.env.APP_RATE_LIMIT_EXTRACT, 45, 5, 300);
const MEDIA_RATE_LIMIT = parseEnvNumber(process.env.APP_RATE_LIMIT_MEDIA, 160, 20, 600);
const AUTH_RATE_LIMIT = 15;
const MAX_BATCH_URLS = parseEnvNumber(process.env.APP_MAX_BATCH_URLS, 10, 2, 25);
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

const SESSION_SECRET =
  process.env.APP_SESSION_SECRET && process.env.APP_SESSION_SECRET.trim().length >= 16
    ? process.env.APP_SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const CONFIGURED_ACCESS_KEY_HASHES: Buffer[] = (process.env.APP_ACCESS_KEYS || '')
  .split(',')
  .map((item) => item.trim().replace(/^["']|["']$/g, '').trim())
  .filter((item) => item.length >= 4 && item.length <= 64)
  .map((key) => crypto.createHash('sha256').update(key).digest());

const PUBLIC_APP_CONFIG: PublicAppConfig = {
  appName: (process.env.APP_NAME || 'Salvex Save').trim().slice(0, 48) || 'Salvex Save',
  tagline: (process.env.APP_TAGLINE || '').trim().slice(0, 140),
  description: (process.env.APP_DESCRIPTION || '').trim().slice(0, 260),
  filePrefix: FILE_PREFIX,
  supportEmail: (() => {
    const email = (process.env.APP_SUPPORT_EMAIL || '').trim().slice(0, 120);
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : '';
  })(),
  supportWhatsapp: parseSafeExternalUrl(process.env.APP_SUPPORT_WHATSAPP),
  supportUrl: parseSafeExternalUrl(process.env.APP_SUPPORT_URL),
  footerNote: (process.env.APP_FOOTER_NOTE || '').trim().slice(0, 180),
  defaultLang: parseEnvLocale(process.env.APP_DEFAULT_LANG),
  defaultTheme: parseEnvTheme(process.env.APP_DEFAULT_THEME),
  accentColor: parseEnvHex(process.env.APP_ACCENT_COLOR, '#E1306C'),
  accentSecondary: parseEnvHex(process.env.APP_ACCENT_SECONDARY, '#8134AF'),
  accentWarm: parseEnvHex(process.env.APP_ACCENT_WARM, '#F58529'),
  referenceUrl: (() => {
    const candidate = (process.env.APP_REFERENCE_URL || DEFAULT_REFERENCE_URL).trim();
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'https:' && INSTAGRAM_HOSTS.has(parsed.hostname.toLowerCase())) {
        return parsed.toString();
      }
    } catch {
      // Fall back to default reference URL.
    }
    return DEFAULT_REFERENCE_URL;
  })(),
  referenceProfile: (() => {
    const candidate = (process.env.APP_REFERENCE_PROFILE || DEFAULT_REFERENCE_PROFILE).trim();
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'https:' && INSTAGRAM_HOSTS.has(parsed.hostname.toLowerCase())) {
        return parsed.toString();
      }
    } catch {
      // Fall back to default profile URL.
    }
    return DEFAULT_REFERENCE_PROFILE;
  })(),
  autoLoadReference: parseEnvBool(process.env.APP_AUTO_LOAD_REFERENCE, true),
  showHistory: parseEnvBool(process.env.APP_SHOW_HISTORY, true),
  showHowItWorks: parseEnvBool(process.env.APP_SHOW_HOW_IT_WORKS, true),
  maxBatchUrls: MAX_BATCH_URLS,
  proPlan: {
    price: (process.env.APP_PRO_PRICE || '9,99').trim().slice(0, 16) || '9,99',
    originalPrice: (process.env.APP_PRO_ORIGINAL_PRICE ?? '29,90').trim().slice(0, 16),
    currency: (process.env.APP_PRO_CURRENCY || 'R$').trim().slice(0, 8) || 'R$',
    billingPeriod: (process.env.APP_PRO_BILLING_PERIOD || '/mês').trim().slice(0, 20) || '/mês',
    launchOfferLabel: (process.env.APP_LAUNCH_OFFER_LABEL || '').trim().slice(0, 120),
    launchUrgencyText: (process.env.APP_LAUNCH_URGENCY_TEXT || '').trim().slice(0, 180),
    checkoutUrl: parseSafeExternalUrl(process.env.APP_CHECKOUT_URL),
  },
  freeAds: {
    enabled: parseEnvBool(process.env.APP_FREE_ADS_ENABLED, true),
    title: (process.env.APP_AD_BANNER_TITLE || '').trim().slice(0, 120),
    text: (process.env.APP_AD_BANNER_TEXT || '').trim().slice(0, 220),
    url: parseSafeExternalUrl(process.env.APP_AD_BANNER_URL),
  },
  accessKeyConfigured: CONFIGURED_ACCESS_KEY_HASHES.length > 0,
};

function verifyAccessKey(candidate: string): boolean {
  const cleaned = candidate.trim();
  if (!cleaned || cleaned.length > 64 || CONFIGURED_ACCESS_KEY_HASHES.length === 0) {
    return false;
  }
  const digest = crypto.createHash('sha256').update(cleaned).digest();
  let matched = false;
  for (const storedHash of CONFIGURED_ACCESS_KEY_HASHES) {
    if (storedHash.byteLength === digest.byteLength && crypto.timingSafeEqual(storedHash, digest)) {
      matched = true;
    }
  }
  return matched;
}

function createSignedSessionToken(): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payload = Buffer.from(JSON.stringify({ tier: 'pro', exp: expiresAt })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

function verifyBearerSession(req: Request): { active: boolean; expiresAt: number | null } {
  const auth = req.headers.authorization;
  if (typeof auth !== 'string' || !auth.startsWith('Bearer ')) {
    return { active: false, expiresAt: null };
  }
  const token = auth.slice(7).trim();
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return { active: false, expiresAt: null };
  const payload = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!payload || !sig) return { active: false, expiresAt: null };

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.byteLength !== b.byteLength || !crypto.timingSafeEqual(a, b)) {
    return { active: false, expiresAt: null };
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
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

interface CachedMedia {
  url: string;
  kind: MediaKind;
  filename: string;
  fallbackMime: string;
  expiresAt: number;
}

interface ParsedInstagramInput {
  shortcode: string;
  pathType: 'p' | 'reel' | 'tv';
  canonicalUrl: string;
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
  clips_music_attribution_info?: {
    artist_name?: string;
    song_name?: string;
  };
  owner?: {
    username?: string;
    is_verified?: boolean;
    profile_pic_url?: string;
  };
}

const mediaCache = new Map<string, CachedMedia>();
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function pruneMediaCache(): void {
  const now = Date.now();
  for (const [key, entry] of mediaCache) {
    if (entry.expiresAt <= now) {
      mediaCache.delete(key);
    }
  }
  while (mediaCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = mediaCache.keys().next().value;
    if (!oldestKey) break;
    mediaCache.delete(oldestKey);
  }
}

function registerMediaToken(
  url: string,
  kind: MediaKind,
  filename: string,
  fallbackMime: string
): string {
  pruneMediaCache();
  const token = crypto.randomBytes(18).toString('base64url');
  mediaCache.set(token, {
    url,
    kind,
    filename: sanitizeFilename(filename),
    fallbackMime,
    expiresAt: Date.now() + TOKEN_TTL_MS,
  });
  return token;
}

function sanitizeFilename(input: string): string {
  const cleaned = input.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 80);
  return cleaned || `${FILE_PREFIX}-media.mp4`;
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

function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.trim().toLowerCase();
  const mappedIpv4 = normalized.startsWith('::ffff:') ? normalized.slice(7) : null;
  const target = mappedIpv4 && net.isIPv4(mappedIpv4) ? mappedIpv4 : normalized;

  if (net.isIPv4(target)) {
    const parts = target.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 192 && b === 0) return true;
    if (a >= 224) return true;
    return false;
  }

  if (net.isIPv6(target)) {
    if (target === '::' || target === '::1') return true;
    if (target.startsWith('fc') || target.startsWith('fd')) return true;
    if (
      target.startsWith('fe8') ||
      target.startsWith('fe9') ||
      target.startsWith('fea') ||
      target.startsWith('feb')
    ) {
      return true;
    }
    if (target.startsWith('ff')) return true;
    return false;
  }

  return true;
}

function isAllowedInstagramCdnHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (lower.endsWith('.cdninstagram.com') || lower === 'cdninstagram.com') return true;
  if (lower.endsWith('.fbcdn.net') || lower === 'fbcdn.net') return true;
  return false;
}

async function assertSafeCdnUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('INVALID_CDN_URL');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('INVALID_CDN_PROTOCOL');
  }
  if (parsed.username || parsed.password) {
    throw new Error('INVALID_CDN_CREDENTIALS');
  }
  if (parsed.port && parsed.port !== '443') {
    throw new Error('INVALID_CDN_PORT');
  }
  if (!isAllowedInstagramCdnHost(parsed.hostname)) {
    throw new Error('DISALLOWED_CDN_HOST');
  }

  if (net.isIP(parsed.hostname)) {
    if (isPrivateOrReservedIp(parsed.hostname)) {
      throw new Error('BLOCKED_IP');
    }
  } else {
    const records = await dns.lookup(parsed.hostname, { all: true });
    if (records.length === 0 || records.some((r) => isPrivateOrReservedIp(r.address))) {
      throw new Error('BLOCKED_IP');
    }
  }
  return parsed;
}

async function fetchSafeCdn(
  rawUrl: string,
  init: RequestInit,
  timeoutMs: number
): Promise<globalThis.Response> {
  let currentUrl = rawUrl;
  for (let hop = 0; hop <= 2; hop += 1) {
    const safeUrl = await assertSafeCdnUrl(currentUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(safeUrl.toString(), {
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
        currentUrl = new URL(location, safeUrl).toString();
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
      return {
        isStory: true,
        canonicalUrl: `https://www.instagram.com${parsed.pathname}`,
      };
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
    rawType === 'reel' || rawType === 'reels'
      ? 'reel'
      : rawType === 'tv'
        ? 'tv'
        : 'p';

  return {
    shortcode,
    pathType,
    canonicalUrl: `https://www.instagram.com/${pathType}/${shortcode}/`,
  };
}

function extractContextJsonFromHtml(html: string): {
  context?: { copyright_blocked?: boolean; type?: string };
  gql_data?: { shortcode_media?: EmbedNode };
} | null {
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
        try {
          const decodedString = JSON.parse(`"${literal}"`) as string;
          const parsed = JSON.parse(decodedString) as {
            context?: { copyright_blocked?: boolean; type?: string };
            gql_data?: { shortcode_media?: EmbedNode };
          };
          if (parsed && (parsed.gql_data || parsed.context)) {
            return parsed;
          }
        } catch {
          // Continue checking if another contextJSON marker appears.
        }
      }
    }
    searchPos = idx + marker.length;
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
        if (!best || w > best.width) {
          best = { src: item.src, width: w };
        }
      }
    }
    if (best) return best.src;
  }
  if (primaryUrl && isSafeHttpsCdnCandidate(primaryUrl)) {
    return primaryUrl;
  }
  return null;
}

function isSafeHttpsCdnCandidate(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && isAllowedInstagramCdnHost(parsed.hostname);
  } catch {
    return false;
  }
}

async function fetchMediaContentLength(url: string): Promise<number | null> {
  try {
    const response = await fetchSafeCdn(
      url,
      {
        method: 'HEAD',
        headers: { 'User-Agent': EMBED_USER_AGENT },
      },
      6000
    );
    if (!response.ok) return null;
    const rawLength = response.headers.get('content-length');
    if (!rawLength) return null;
    const parsed = Number(rawLength);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

async function readBoundedText(response: globalThis.Response, maxBytes: number): Promise<string> {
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

  return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf8');
}

async function fetchEmbedHtml(
  shortcode: string,
  variant: 'embed' | 'captioned',
  userAgent: string = EMBED_USER_AGENT
): Promise<{
  status: number;
  html: string;
}> {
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
    if (isSafeHttpsCdnCandidate(cleaned)) {
      videoUrl = cleaned;
    }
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

async function buildExtractedPost(
  input: ParsedInstagramInput,
  sm: EmbedNode
): Promise<ExtractedPost | null> {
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
        filename: `${FILE_PREFIX}-${input.shortcode}${suffix}.mp4`,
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
        filename: `${FILE_PREFIX}-${input.shortcode}${suffix}.jpg`,
        mimeType: 'image/jpeg',
      });
    }
  }

  if (itemsWithUrls.length === 0) return null;

  const sizes = await Promise.all(
    itemsWithUrls.map((item) => fetchMediaContentLength(item.mediaUrl))
  );

  const items: ExtractedMediaItem[] = itemsWithUrls.map((item, idx) => {
    const mediaToken = registerMediaToken(
      item.mediaUrl,
      item.kind,
      item.filename,
      item.mimeType
    );
    const thumbnailToken = item.thumbUrl
      ? registerMediaToken(
          item.thumbUrl,
          'image',
          `${FILE_PREFIX}-${input.shortcode}${rawNodes.length > 1 ? `-${idx + 1}` : ''}-capa.jpg`,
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
  });

  const avatarUrl =
    sm.owner?.profile_pic_url && isSafeHttpsCdnCandidate(sm.owner.profile_pic_url)
      ? sm.owner.profile_pic_url
      : null;
  const avatarToken = avatarUrl
    ? registerMediaToken(avatarUrl, 'image', `avatar-${input.shortcode}.jpg`, 'image/jpeg')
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

function sendExtractError(res: Response, status: number, payload: ExtractErrorPayload): void {
  res.status(status).json(payload);
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '16kb' }));

app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.get('/api/config', (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json(PUBLIC_APP_CONFIG);
});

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

function extractProfileContextFromHtml(html: string): ProfileEmbedContext | null {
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
        try {
          const decoded = JSON.parse(`"${literal}"`) as string;
          const parsed = JSON.parse(decoded) as { context?: ProfileEmbedContext };
          if (parsed?.context && (parsed.context.username || parsed.context.profile_pic_url)) {
            return parsed.context;
          }
        } catch {
          // Keep scanning.
        }
      }
    }
    searchPos = idx + marker.length;
  }
  return null;
}

async function fetchProfileEmbedHtml(
  username: string,
  userAgent: string = EMBED_USER_AGENT
): Promise<{ status: number; html: string }> {
  const safeUser = encodeURIComponent(username);
  const url = `https://www.instagram.com/${safeUser}/embed/`;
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

const SCRAPECREATORS_API_BASE = 'https://api.scrapecreators.com';

function sanitizeApiKeyCandidate(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (trimmed.length < 8 || trimmed.length > 256) return null;
  if (!/^[\x21-\x7E]+$/.test(trimmed)) return null;
  return trimmed;
}

function resolveScrapeCreatorsKey(req: Request): string | null {
  const headerVal = req.headers['x-scrapecreators-key'];
  const fromHeader = sanitizeApiKeyCandidate(Array.isArray(headerVal) ? headerVal[0] : headerVal);
  if (fromHeader) return fromHeader;
  return sanitizeApiKeyCandidate(process.env.SCRAPECREATORS_API_KEY);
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

interface ScrapeCreatorsPostPayload {
  data?: {
    xdt_shortcode_media?: EmbedNode;
  };
  success?: boolean;
  message?: string;
}

interface ScrapeCreatorsProfilePayload {
  success?: boolean;
  credits_remaining?: number;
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
}

interface ScrapeCreatorsHighlightsPayload {
  success?: boolean;
  highlights?: Array<{
    id?: string;
    title?: string;
    cover_media_cropped_thumbnail?: { url?: string };
    cover_media?: { thumbnail_src?: string | null };
  }>;
}

interface ScrapeCreatorsHighlightDetailPayload {
  success?: boolean;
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
}

async function extractHighlightsList(
  username: string,
  apiKey: string
): Promise<ProfileHighlightSummary[]> {
  try {
    const res = await fetchScrapeCreatorsJson<ScrapeCreatorsHighlightsPayload>(
      `/v1/instagram/user/highlights?handle=${encodeURIComponent(username)}`,
      apiKey
    );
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
        ? registerMediaToken(
            coverUrl,
            'image',
            `${FILE_PREFIX}-highlight-cover.jpg`,
            'image/jpeg'
          )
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
  rawId: string,
  apiKey: string
): Promise<
  { status: 200; items: HighlightMediaItem[] } | { status: number; error: ExtractErrorPayload }
> {
  const cleaned = rawId.trim();
  const normalized = cleaned.startsWith('highlight:') ? cleaned : `highlight:${cleaned}`;
  if (!/^highlight:\d{5,32}$/.test(normalized)) {
    return {
      status: 400,
      error: {
        error: 'Identificador de destaque inválido.',
        code: 'INVALID_URL',
      },
    };
  }
  try {
    const res = await fetchScrapeCreatorsJson<ScrapeCreatorsHighlightDetailPayload>(
      `/v1/instagram/user/highlight/detail?id=${encodeURIComponent(normalized)}`,
      apiKey
    );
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
      const filename = `${FILE_PREFIX}-destaque-${slug}.${isVideo ? 'mp4' : 'jpg'}`;
      const mimeType = isVideo ? 'video/mp4' : 'image/jpeg';
      const mediaToken = registerMediaToken(
        mediaUrl,
        isVideo ? 'video' : 'image',
        filename,
        mimeType
      );
      const thumbnailToken = imageBest?.url
        ? registerMediaToken(
            imageBest.url,
            'image',
            `${FILE_PREFIX}-destaque-${slug}-thumb.jpg`,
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
      error: {
        error: 'Falha de comunicação com a API ScrapeCreators.',
        code: 'UPSTREAM_ERROR',
      },
    };
  }
}

async function extractProfileViaScrapeCreators(
  username: string,
  apiKey: string
): Promise<ExtractedProfile | null> {
  try {
    const res = await fetchScrapeCreatorsJson<ScrapeCreatorsProfilePayload>(
      `/v1/instagram/profile?handle=${encodeURIComponent(username)}`,
      apiKey
    );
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
    const avatarFilename = `${FILE_PREFIX}-${resolvedUsername}-perfil.jpg`;
    const [avatarSizeBytes, highlights] = await Promise.all([
      avatarUrl ? fetchMediaContentLength(avatarUrl) : Promise.resolve(null),
      extractHighlightsList(resolvedUsername, apiKey),
    ]);
    const avatarToken = avatarUrl
      ? registerMediaToken(avatarUrl, 'image', avatarFilename, 'image/jpeg')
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
        ? registerMediaToken(
            thumbUrl,
            'image',
            `${FILE_PREFIX}-${node.shortcode}-thumb.jpg`,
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
  rawInput: string,
  scrapeCreatorsKey?: string | null
): Promise<
  { status: 200; profile: ExtractedProfile } | { status: number; error: ExtractErrorPayload }
> {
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
    const scProfile = await extractProfileViaScrapeCreators(username, scrapeCreatorsKey);
    if (scProfile) {
      return { status: 200, profile: scProfile };
    }
  }

  const canonicalUrl = `https://www.instagram.com/${username}/`;
  try {
    let status = 0;
    let html = '';
    let ctx: ReturnType<typeof extractProfileContextFromHtml> = null;

    for (const ua of EMBED_USER_AGENTS) {
      const attempt = await fetchProfileEmbedHtml(username, ua);
      status = attempt.status;
      html = attempt.html;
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
      ctx = extractProfileContextFromHtml(html);
      if (ctx && (ctx.profile_pic_url || ctx.username)) {
        break;
      }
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
    const avatarFilename = `${FILE_PREFIX}-${resolvedUsername}-perfil.jpg`;
    const avatarSizeBytes = avatarUrl ? await fetchMediaContentLength(avatarUrl) : null;
    const avatarToken = avatarUrl
      ? registerMediaToken(avatarUrl, 'image', avatarFilename, 'image/jpeg')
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
        ? registerMediaToken(
            thumbUrl,
            'image',
            `${FILE_PREFIX}-${node.shortcode}-thumb.jpg`,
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
        fetchedAt: Date.now(),
      },
    };
  } catch (err) {
    console.warn('Profile extract error:', err instanceof Error ? err.message : 'unknown');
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
      const scRes = await fetchScrapeCreatorsJson<ScrapeCreatorsPostPayload>(
        `/v1/instagram/post?url=${encodeURIComponent(parsed.canonicalUrl)}`,
        scrapeCreatorsKey
      );
      const scNode = scRes.data?.data?.xdt_shortcode_media;
      if (scRes.status === 200 && scNode) {
        const extracted = await buildExtractedPost(parsed, scNode);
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

    // Try reliable embed User-Agents in order (desktop Chrome UAs often receive an empty shell).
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
      if (contextData?.gql_data?.shortcode_media || contextData?.context?.copyright_blocked) {
        break;
      }
      if (status === 404 || html.includes('The link to this photo or video may be broken')) {
        break;
      }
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
      const extracted = await buildExtractedPost(parsed, shortcodeMedia);
      if (extracted) {
        return { status: 200, post: extracted };
      }
    }

    const fallback = extractFallbackVideoAndThumbFromHtml(html);
    if (fallback.videoUrl) {
      const sizeBytes = await fetchMediaContentLength(fallback.videoUrl);
      const mediaToken = registerMediaToken(
        fallback.videoUrl,
        'video',
        `${FILE_PREFIX}-${parsed.shortcode}.mp4`,
        'video/mp4'
      );
      const thumbnailToken = fallback.thumbUrl
        ? registerMediaToken(
            fallback.thumbUrl,
            'image',
            `${FILE_PREFIX}-${parsed.shortcode}-capa.jpg`,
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
              filename: `${FILE_PREFIX}-${parsed.shortcode}.mp4`,
              altText: null,
            },
          ],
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

app.get('/api/auth/session', (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  const session = verifyBearerSession(req);
  const body: AuthSessionResponse = {
    active: session.active,
    tier: session.active ? 'pro' : 'free',
    expiresAt: session.expiresAt,
  };
  res.json(body);
});

app.post('/api/auth/verify-key', (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  const ip = req.ip || 'unknown';
  if (!checkRateLimit('auth', ip, AUTH_RATE_LIMIT)) {
    res.status(429).json({
      error: 'Muitas tentativas de chave. Aguarde um minuto e tente novamente.',
    });
    return;
  }

  const key = typeof req.body?.key === 'string' ? req.body.key : '';
  if (!verifyAccessKey(key)) {
    res.status(401).json({
      error: 'Chave de acesso inválida.',
    });
    return;
  }

  const session = createSignedSessionToken();
  res.json({
    ok: true,
    tier: 'pro',
    token: session.token,
    expiresAt: session.expiresAt,
  });
});

app.post('/api/integrations/scrapecreators/verify', async (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit('extract', ip, EXTRACT_RATE_LIMIT)) {
    res.status(429).json({
      ok: false,
      creditsRemaining: null,
      error: 'Muitas tentativas em sequência. Aguarde alguns segundos.',
    });
    return;
  }

  const apiKey = sanitizeApiKeyCandidate(req.body?.apiKey);
  if (!apiKey) {
    res.status(400).json({
      ok: false,
      creditsRemaining: null,
      error: 'Informe uma chave válida da API ScrapeCreators.',
    });
    return;
  }

  try {
    const check = await fetchScrapeCreatorsJson<{
      creditCount?: number;
      credits?: number;
      credits_remaining?: number;
      remaining?: number;
      success?: boolean;
    }>('/v1/account/credit-balance', apiKey);

    if (check.status === 401 || check.status === 403) {
      res.status(401).json({
        ok: false,
        creditsRemaining: null,
        error: 'Chave da API ScrapeCreators inválida ou revogada.',
      });
      return;
    }

    if (check.status !== 200) {
      res.status(502).json({
        ok: false,
        creditsRemaining: null,
        error: 'Não foi possível validar a chave agora. Tente novamente em instantes.',
      });
      return;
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

    res.json({ ok: true, creditsRemaining: balance });
  } catch {
    res.status(502).json({
      ok: false,
      creditsRemaining: null,
      error: 'Falha de conexão com a ScrapeCreators.',
    });
  }
});

app.post('/api/extract', async (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit('extract', ip, EXTRACT_RATE_LIMIT)) {
    sendExtractError(res, 429, {
      error: 'Muitas tentativas em sequência. Aguarde alguns segundos e tente novamente.',
      code: 'RATE_LIMITED',
    });
    return;
  }

  const rawUrl = typeof req.body?.url === 'string' ? req.body.url : '';
  const scKey = resolveScrapeCreatorsKey(req);
  const result = await extractInstagramPost(rawUrl, scKey);
  if ('post' in result) {
    res.json(result.post);
  } else {
    sendExtractError(res, result.status, result.error);
  }
});

app.post('/api/extract/profile', async (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit('extract', ip, EXTRACT_RATE_LIMIT)) {
    sendExtractError(res, 429, {
      error: 'Muitas tentativas em sequência. Aguarde alguns segundos e tente novamente.',
      code: 'RATE_LIMITED',
    });
    return;
  }

  const rawInput =
    typeof req.body?.input === 'string'
      ? req.body.input
      : typeof req.body?.url === 'string'
        ? req.body.url
        : '';
  const scKey = resolveScrapeCreatorsKey(req);
  const result = await extractInstagramProfile(rawInput, scKey);
  if ('profile' in result) {
    res.json(result.profile);
  } else {
    sendExtractError(res, result.status, result.error);
  }
});

app.post('/api/extract/highlight', async (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit('extract', ip, EXTRACT_RATE_LIMIT)) {
    sendExtractError(res, 429, {
      error: 'Muitas tentativas em sequência. Aguarde alguns segundos e tente novamente.',
      code: 'RATE_LIMITED',
    });
    return;
  }

  const scKey = resolveScrapeCreatorsKey(req);
  if (!scKey) {
    sendExtractError(res, 401, {
      error: 'Conecte sua chave da API ScrapeCreators no menu para baixar Destaques.',
      code: 'SCRAPECREATORS_REQUIRED',
    });
    return;
  }

  const rawId = typeof req.body?.id === 'string' ? req.body.id : '';
  const result = await extractHighlightItems(rawId, scKey);
  if ('items' in result) {
    res.json({ items: result.items });
  } else {
    sendExtractError(res, result.status, result.error);
  }
});

function parseAudioIdFromInput(rawInput: string): string | null {
  const cleaned = cleanRawInstagramText(rawInput);
  if (!cleaned) return null;
  if (/^\d{5,32}$/.test(cleaned)) return cleaned;
  const match = /instagram\.com\/reels?\/audio\/(\d{5,32})/i.exec(cleaned);
  return match ? match[1] : null;
}

app.post('/api/extract/audio-reels', async (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit('extract', ip, EXTRACT_RATE_LIMIT)) {
    sendExtractError(res, 429, {
      error: 'Muitas tentativas em sequência. Aguarde alguns segundos e tente novamente.',
      code: 'RATE_LIMITED',
    });
    return;
  }

  const scKey = resolveScrapeCreatorsKey(req);
  if (!scKey) {
    sendExtractError(res, 401, {
      error: 'Conecte sua chave da API ScrapeCreators no menu para listar Reels de um áudio viral.',
      code: 'SCRAPECREATORS_REQUIRED',
    });
    return;
  }

  const rawInput = typeof req.body?.input === 'string' ? req.body.input : typeof req.body?.url === 'string' ? req.body.url : '';
  const audioId = parseAudioIdFromInput(rawInput);
  if (!audioId) {
    sendExtractError(res, 400, {
      error: 'Link de áudio inválido. Use https://www.instagram.com/reels/audio/ID/ ou apenas o ID numérico.',
      code: 'INVALID_URL',
    });
    return;
  }

  try {
    const apiRes = await fetchScrapeCreatorsJson<Record<string, unknown>>(
      `/v1/instagram/audio/reels?audio_id=${encodeURIComponent(audioId)}`,
      scKey
    );

    if (apiRes.status === 401 || apiRes.status === 403) {
      sendExtractError(res, 401, {
        error: 'Chave da API ScrapeCreators inválida ou sem créditos.',
        code: 'SCRAPECREATORS_REQUIRED',
      });
      return;
    }

    if (apiRes.status !== 200 || !apiRes.data) {
      sendExtractError(res, 502, {
        error: 'Não foi possível carregar os Reels deste áudio agora.',
        code: 'UPSTREAM_ERROR',
      });
      return;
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
      const captionPreview = (
        typeof capObj === 'string' ? capObj : capObj?.text || ''
      )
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

      const imgCandidates = (m.image_versions2 as { candidates?: Array<{ url?: string; width?: number; height?: number }> } | undefined)?.candidates || [];
      const bestImg = imgCandidates
        .filter((c) => c?.url && isSafeHttpsCdnCandidate(c.url))
        .sort((a, b) => (b.width || 0) * (b.height || 0) - (a.width || 0) * (a.height || 0))[0];
      const thumbCandidate =
        (typeof m.display_url === 'string' && isSafeHttpsCdnCandidate(m.display_url) && m.display_url) ||
        (typeof m.thumbnail_src === 'string' && isSafeHttpsCdnCandidate(m.thumbnail_src) && m.thumbnail_src) ||
        bestImg?.url ||
        null;

      const videoFilename = `${FILE_PREFIX}-${shortcode}.mp4`;
      const videoToken = videoCandidate
        ? registerMediaToken(videoCandidate, 'video', videoFilename, 'video/mp4')
        : null;
      const thumbnailToken = thumbCandidate
        ? registerMediaToken(thumbCandidate, 'image', `${FILE_PREFIX}-${shortcode}-capa.jpg`, 'image/jpeg')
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
    res.json(payload);
  } catch {
    sendExtractError(res, 502, {
      error: 'Falha de comunicação com a API ScrapeCreators.',
      code: 'UPSTREAM_ERROR',
    });
  }
});

const APIFY_API_BASE = 'https://api.apify.com';
const APIFY_AUDIO_ACTOR = 'memo23~instagram-audio-scraper';

function resolveApifyToken(req: Request): string | null {
  const headerVal = req.headers['x-apify-token'];
  const fromHeader = sanitizeApiKeyCandidate(Array.isArray(headerVal) ? headerVal[0] : headerVal);
  if (fromHeader) return fromHeader;
  return sanitizeApiKeyCandidate(process.env.APIFY_API_TOKEN);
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

app.post('/api/integrations/apify/verify', async (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit('extract', ip, EXTRACT_RATE_LIMIT)) {
    res.status(429).json({ ok: false, error: 'Muitas tentativas. Aguarde alguns segundos.' });
    return;
  }

  const candidate = sanitizeApiKeyCandidate(
    typeof req.body?.token === 'string' ? req.body.token : req.body?.apiToken
  );
  if (!candidate) {
    res.status(400).json({ ok: false, error: 'Informe um token Apify válido.' });
    return;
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
      res.status(401).json({ ok: false, error: 'Token Apify inválido ou sem permissão.' });
      return;
    }
    if (!response.ok) {
      res.status(502).json({ ok: false, error: 'Não foi possível validar o token na Apify agora.' });
      return;
    }
    const json = (await response.json().catch(() => null)) as {
      data?: { username?: string; plan?: { id?: string } };
    } | null;
    res.json({
      ok: true,
      username: typeof json?.data?.username === 'string' ? json.data.username : null,
      plan: typeof json?.data?.plan?.id === 'string' ? json.data.plan.id : null,
    });
  } catch {
    res.status(502).json({ ok: false, error: 'Falha de comunicação com a API Apify.' });
  } finally {
    clearTimeout(timer);
  }
});

app.post('/api/extract/apify-audio', async (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit('extract', ip, EXTRACT_RATE_LIMIT)) {
    sendExtractError(res, 429, {
      error: 'Muitas tentativas em sequência. Aguarde alguns segundos e tente novamente.',
      code: 'RATE_LIMITED',
    });
    return;
  }

  const token = resolveApifyToken(req);
  if (!token) {
    res.status(401).json({
      error: 'Conecte seu token da Apify no menu de integrações para consultar áudios via memo23.',
      code: 'SCRAPECREATORS_REQUIRED',
    });
    return;
  }

  const rawInput =
    typeof req.body?.input === 'string'
      ? req.body.input
      : typeof req.body?.url === 'string'
        ? req.body.url
        : typeof req.body?.trackId === 'string'
          ? req.body.trackId
          : '';
  const audioId = parseAudioIdFromInput(rawInput);
  if (!audioId) {
    sendExtractError(res, 400, {
      error: 'Link de áudio inválido. Use https://www.instagram.com/reels/audio/ID/ ou apenas o ID numérico.',
      code: 'INVALID_URL',
    });
    return;
  }

  const downloadAudio = Boolean(req.body?.downloadAudio);
  const includeReelsUsingSound = Boolean(req.body?.includeReelsUsingSound);

  const actorInput = {
    compact: false,
    downloadAudio,
    excludeEmptyFields: false,
    includeReelsUsingSound,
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
      res.status(401).json({
        error: 'Token Apify inválido ou sem permissão para executar o ator memo23.',
        code: 'SCRAPECREATORS_REQUIRED',
      });
      return;
    }
    if (response.status === 408 || response.status === 504) {
      sendExtractError(res, 504, {
        error: 'O ator da Apify demorou além do limite. Tente novamente sem incluir Reels.',
        code: 'UPSTREAM_ERROR',
      });
      return;
    }
    if (!response.ok) {
      sendExtractError(res, 502, {
        error: 'A Apify não conseguiu consultar este áudio no momento.',
        code: 'UPSTREAM_ERROR',
      });
      return;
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
        pickFirstString(nestedTrack, ['audio_cluster_id', 'audioClusterId', 'audio_id', 'audioId', 'id', 'trackId']) ||
        pickFirstString(row, ['trackId', 'audioId', 'id']) ||
        audioId;
      const title =
        pickFirstString(nestedTrack, ['title', 'song_name', 'songName', 'displayTitle', 'name']) ||
        pickFirstString(row, ['title', 'song_name', 'name']);
      const artistName =
        pickFirstString(nestedTrack, ['display_artist', 'displayArtist', 'artist_name', 'artistName', 'artist']) ||
        (igArtistObj ? pickFirstString(igArtistObj, ['full_name', 'username']) : '') ||
        pickFirstString(row, ['artist', 'artistName', 'display_artist']);

      const durationMs = pickFirstNumber(nestedTrack, ['duration_in_ms', 'durationInMs']) ??
        pickFirstNumber(row, ['duration_in_ms', 'durationInMs']);
      const durationSecRaw = pickFirstNumber(nestedTrack, ['durationSec', 'duration_sec', 'duration']) ??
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
          ? registerMediaToken(coverCandidate, 'image', `${FILE_PREFIX}-audio-${id}-capa.jpg`, 'image/jpeg')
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

      const audioFilename = `${FILE_PREFIX}-audio-${sanitizeFilePrefix(id)}.mp3`;
      let audioToken: string | null = null;
      let audioExternalUrl: string | null = null;
      if (audioCandidate) {
        if (isSafeHttpsCdnCandidate(audioCandidate)) {
          audioToken = registerMediaToken(audioCandidate, 'video', audioFilename, 'audio/mpeg');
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
        const ownerObj = r.owner && typeof r.owner === 'object' ? (r.owner as Record<string, unknown>) : null;
        const authorUsername =
          pickFirstString(r, ['ownerUsername', 'username', 'authorUsername']) ||
          (ownerObj ? pickFirstString(ownerObj, ['username']) : '') ||
          'instagram';
        const captionPreview = pickFirstString(r, ['caption', 'captionPreview']).replace(/\s+/g, ' ').slice(0, 110);
        const videoUrl = pickFirstString(r, ['videoUrl', 'video_url', 'progressive_download_url']);
        const thumbUrl = pickFirstString(r, ['displayUrl', 'thumbnailUrl', 'display_url', 'thumbnail_src']);
        rawReels.push({
          shortcode,
          canonicalUrl: `https://www.instagram.com/reel/${shortcode}/`,
          authorUsername,
          captionPreview,
          thumbnailToken:
            thumbUrl && isSafeHttpsCdnCandidate(thumbUrl)
              ? registerMediaToken(thumbUrl, 'image', `${FILE_PREFIX}-${shortcode}-capa.jpg`, 'image/jpeg')
              : null,
          videoToken:
            videoUrl && isSafeHttpsCdnCandidate(videoUrl)
              ? registerMediaToken(videoUrl, 'video', `${FILE_PREFIX}-${shortcode}.mp4`, 'video/mp4')
              : null,
          videoFilename: `${FILE_PREFIX}-${shortcode}.mp4`,
          durationSec: pickFirstNumber(r, ['videoDuration', 'video_duration', 'durationSec']),
          likesCount: pickFirstNumber(r, ['likesCount', 'like_count']),
          viewsCount: pickFirstNumber(r, ['videoPlayCount', 'play_count', 'viewsCount', 'videoViewCount']),
        });
      }

      const usesCount =
        pickFirstNumber(row, ['reelsCount', 'usesCount', 'audioAssetStartTimeInMs', 'clipsCount']) ??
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
    res.json(result);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      sendExtractError(res, 504, {
        error: 'Tempo limite atingido ao consultar o ator Apify.',
        code: 'UPSTREAM_ERROR',
      });
      return;
    }
    sendExtractError(res, 502, {
      error: 'Falha de comunicação com a API Apify.',
      code: 'UPSTREAM_ERROR',
    });
  } finally {
    clearTimeout(timer);
  }
});

app.post('/api/extract/batch', async (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit('extract', ip, EXTRACT_RATE_LIMIT)) {
    res.status(429).json({
      error: 'Muitas tentativas em sequência. Aguarde alguns segundos e tente novamente.',
    });
    return;
  }

  const session = verifyBearerSession(req);
  if (!session.active) {
    res.status(403).json({
      error: 'Sua sessão Pro expirou ou ainda não foi ativada. Informe sua chave de acesso novamente.',
      code: 'SESSION_EXPIRED',
    });
    return;
  }

  const rawUrls: unknown = req.body?.urls;
  if (!Array.isArray(rawUrls) || rawUrls.length === 0) {
    res.status(400).json({ error: 'Envie pelo menos um link válido do Instagram.' });
    return;
  }

  const uniqueUrls = Array.from(
    new Set(
      rawUrls
        .filter((u): u is string => typeof u === 'string')
        .map((u) => cleanRawInstagramText(u))
        .filter((u) => u.length > 0)
    )
  ).slice(0, MAX_BATCH_URLS);

  const scKey = resolveScrapeCreatorsKey(req);
  const results: BatchExtractItemResult[] = [];
  for (const inputUrl of uniqueUrls) {
    const resItem = await extractInstagramPost(inputUrl, scKey);
    if ('post' in resItem) {
      results.push({ inputUrl, ok: true, post: resItem.post });
    } else {
      console.warn('Batch item failed:', resItem.status, resItem.error.code);
      results.push({ inputUrl, ok: false, error: resItem.error });
    }
  }

  res.json({ results });
});

async function handleMediaProxy(req: Request, res: Response, imageOnly: boolean): Promise<void> {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit('media', ip, MEDIA_RATE_LIMIT)) {
    res.status(429).json({ error: 'Limite temporário de requisições atingido.' });
    return;
  }

  const rawToken = req.params.token;
  const token = Array.isArray(rawToken) ? rawToken[0] : rawToken;
  if (!token || !/^[A-Za-z0-9_-]{16,48}$/.test(token)) {
    res.status(400).json({ error: 'Identificador de mídia inválido.' });
    return;
  }

  pruneMediaCache();
  const cached = mediaCache.get(token);
  if (!cached) {
    res.status(404).json({ error: 'Link temporário expirado. Busque o vídeo novamente.' });
    return;
  }

  if (imageOnly && cached.kind !== 'image') {
    res.status(400).json({ error: 'Tipo de mídia inválido.' });
    return;
  }

  const inline = imageOnly || req.query.inline === '1';
  const headers: Record<string, string> = {
    'User-Agent': EMBED_USER_AGENT,
  };

  const rangeHeader = req.headers.range;
  if (!imageOnly && inline && typeof rangeHeader === 'string' && /^bytes=\d*-\d*$/.test(rangeHeader)) {
    headers.Range = rangeHeader;
  }

  try {
    const upstream = await fetchSafeCdn(cached.url, { method: 'GET', headers }, STREAM_TIMEOUT_MS);
    if (!upstream.ok && upstream.status !== 206) {
      res.status(upstream.status === 404 ? 404 : 502).json({
        error: 'O servidor de mídia do Instagram recusou a transferência. Busque o link novamente.',
      });
      return;
    }

    const rawContentType = (upstream.headers.get('content-type') || cached.fallbackMime)
      .split(';')[0]
      .trim()
      .toLowerCase();

    const validType = imageOnly
      ? rawContentType.startsWith('image/')
      : rawContentType.startsWith('video/') || rawContentType.startsWith('image/');

    if (!validType) {
      res.status(502).json({ error: 'Formato de arquivo inesperado recebido do servidor.' });
      return;
    }

    const maxBytes = cached.kind === 'video' ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
    const rawLength = upstream.headers.get('content-length');
    const contentLength = rawLength ? Number(rawLength) : null;
    if (contentLength && contentLength > maxBytes) {
      res.status(413).json({ error: 'Arquivo excede o limite suportado para download direto.' });
      return;
    }

    res.status(upstream.status === 206 ? 206 : 200);
    res.setHeader('Content-Type', rawContentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Cache-Control',
      imageOnly ? 'private, max-age=1800' : inline ? 'private, max-age=600' : 'no-store'
    );

    if (rawLength && Number.isFinite(contentLength)) {
      res.setHeader('Content-Length', rawLength);
    }

    const acceptRanges = upstream.headers.get('accept-ranges');
    if (acceptRanges && inline && !imageOnly) {
      res.setHeader('Accept-Ranges', acceptRanges);
    }
    const contentRange = upstream.headers.get('content-range');
    if (contentRange && upstream.status === 206) {
      res.setHeader('Content-Range', contentRange);
    }

    if (!inline) {
      res.setHeader('Content-Disposition', `attachment; filename="${cached.filename}"`);
    } else {
      res.setHeader('Content-Disposition', `inline; filename="${cached.filename}"`);
    }

    if (!upstream.body) {
      res.end();
      return;
    }

    const nodeStream = Readable.fromWeb(upstream.body as unknown as NodeReadableStream);
    let transferred = 0;

    nodeStream.on('data', (chunk: Buffer) => {
      transferred += chunk.byteLength;
      if (transferred > maxBytes) {
        nodeStream.destroy(new Error('STREAM_LIMIT_EXCEEDED'));
      }
    });

    nodeStream.on('error', () => {
      if (!res.headersSent) {
        res.status(502).end();
      } else {
        res.destroy();
      }
    });

    req.on('close', () => {
      if (!res.writableEnded) {
        nodeStream.destroy();
      }
    });

    nodeStream.pipe(res);
  } catch {
    if (!res.headersSent) {
      res.status(502).json({ error: 'Falha ao transferir o arquivo de mídia.' });
    } else {
      res.destroy();
    }
  }
}

app.get('/api/media/:token', (req: Request, res: Response) => {
  void handleMediaProxy(req, res, false);
});

app.get('/api/thumb/:token', (req: Request, res: Response) => {
  void handleMediaProxy(req, res, true);
});

app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'Rota não encontrada.' });
});

async function startServer(): Promise<void> {
  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`${PUBLIC_APP_CONFIG.appName} server listening on http://localhost:${PORT}`);
  });
}

void startServer();
