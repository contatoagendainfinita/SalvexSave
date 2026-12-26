import type { AppLocale, DownloadHistoryEntry, ExtractedPost } from '../../shared/types.ts';
import type { Translations } from '../i18n/translations.ts';

const HISTORY_STORAGE_KEY = 'riosave_history_v1';
const LEGACY_HISTORY_KEY = 'reelsave_history_v1';
const MAX_HISTORY_ITEMS = 40;

export const DEFAULT_REFERENCE_URL = 'https://www.instagram.com/reel/DgnwG29IlNL/';

export function formatBytes(bytes: number | null, locale: AppLocale = 'pt-BR'): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '—';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  const decimalSep = locale === 'en' ? '.' : ',';
  const formatted =
    unitIndex >= 2 ? value.toFixed(1).replace('.', decimalSep) : Math.round(value).toString();
  return `${formatted} ${units[unitIndex]}`;
}

export function formatDuration(seconds: number | null): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return '—';
  const total = Math.round(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatCompactCount(
  count: number | null,
  locale: AppLocale,
  t: Translations
): string | null {
  if (count === null || !Number.isFinite(count) || count < 0) return null;
  const decimalSep = locale === 'en' ? '.' : ',';
  if (count >= 1_000_000) {
    return `${(count / 1_000_000).toFixed(1).replace('.', decimalSep)} ${t.units.million}`;
  }
  if (count >= 1_000) {
    const val = (count / 1_000).toFixed(count >= 10_000 ? 0 : 1).replace('.', decimalSep);
    return locale === 'en' ? `${val}${t.units.thousand}` : `${val} ${t.units.thousand}`;
  }
  return count.toLocaleString(locale);
}

export function formatDimensions(
  width: number | null,
  height: number | null,
  fallbackLabel: string
): string {
  if (!width || !height) return fallbackLabel;
  return `${width} × ${height}`;
}

export function formatQualityLabel(width: number | null, height: number | null): string {
  if (!width || !height) return 'HD';
  const longSide = Math.max(width, height);
  const shortSide = Math.min(width, height);
  if (shortSide >= 1080 || longSide >= 1920) return 'Full HD';
  if (shortSide >= 720 || longSide >= 1280) return 'HD';
  return `${shortSide}p`;
}

export function formatRelativeTime(timestamp: number, locale: AppLocale, t: Translations): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return t.history.justNow;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return t.history.minutesAgo(diffMin);
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return t.history.hoursAgo(diffHours);
  const date = new Date(timestamp);
  return date.toLocaleDateString(locale, { day: '2-digit', month: '2-digit' });
}

export function formatShortReference(url: string): string {
  return url.replace(/^https?:\/\/(?:www\.)?/i, '').replace(/\/$/, '') + '/';
}

export function loadHistory(): DownloadHistoryEntry[] {
  try {
    const raw =
      window.localStorage.getItem(HISTORY_STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is DownloadHistoryEntry =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as DownloadHistoryEntry).shortcode === 'string' &&
          typeof (item as DownloadHistoryEntry).canonicalUrl === 'string'
      )
      .slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

export function saveHistory(entries: DownloadHistoryEntry[]): void {
  try {
    window.localStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(entries.slice(0, MAX_HISTORY_ITEMS))
    );
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

export function buildHistoryEntry(post: ExtractedPost): DownloadHistoryEntry {
  const primary = post.items[0];
  return {
    id: `${post.shortcode}-${Date.now()}`,
    shortcode: post.shortcode,
    canonicalUrl: post.canonicalUrl,
    postType: post.postType,
    authorUsername: post.author.username,
    captionPreview: post.caption.replace(/\s+/g, ' ').trim().slice(0, 110),
    itemCount: post.items.length,
    primaryKind: primary.kind,
    width: primary.width,
    height: primary.height,
    durationSec: primary.durationSec,
    fileSizeBytes: primary.fileSizeBytes,
    downloadedAt: Date.now(),
  };
}

export function isValidHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function safeReadJson<T>(response: Response): Promise<T | null> {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return null;
  }
  try {
    const text = await response.text();
    if (!text.trim()) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}
