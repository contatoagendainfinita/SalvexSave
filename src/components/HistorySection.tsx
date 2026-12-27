import { useMemo, useState } from 'react';
import { Download, ExternalLink, Search, Trash2 } from 'lucide-react';
import type { AppLocale, DownloadHistoryEntry } from '../../shared/types.ts';
import type { Translations } from '../i18n/translations.ts';
import {
  formatBytes,
  formatDimensions,
  formatDuration,
  formatRelativeTime,
  isValidHttpUrl,
} from '../utils/format.ts';
import { ConfirmModal } from './ConfirmModal.tsx';

interface HistorySectionProps {
  entries: DownloadHistoryEntry[];
  locale: AppLocale;
  t: Translations;
  onReloadEntry: (url: string, autoDownload: boolean) => void;
  onRemoveEntry: (id: string) => void;
  onClearAll: () => void;
  onTryReference: () => void;
}

type HistoryFilter = 'all' | 'video' | 'image';

export function HistorySection({
  entries,
  locale,
  t,
  onReloadEntry,
  onRemoveEntry,
  onClearAll,
  onTryReference,
}: HistorySectionProps) {
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [query, setQuery] = useState('');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (filter !== 'all' && entry.primaryKind !== filter) return false;
      if (!q) return true;
      return (
        entry.authorUsername.toLowerCase().includes(q) ||
        entry.shortcode.toLowerCase().includes(q) ||
        entry.captionPreview.toLowerCase().includes(q)
      );
    });
  }, [entries, filter, query]);

  return (
    <section id="historico" className="scroll-mt-24 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E4E6EC] dark:border-[#242834] pb-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#111216] dark:text-[#F4F5F7] tracking-tight">
            {t.history.title}
          </h2>
          <p className="text-sm text-[#5C6472] dark:text-[#9CA3B2] mt-1">{t.history.subtitle}</p>
        </div>

        {entries.length > 0 && (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#EAECEF] dark:bg-[#191C24] rounded-lg">
              {(
                [
                  { id: 'all', label: t.history.filterAll },
                  { id: 'video', label: t.history.filterVideos },
                  { id: 'image', label: t.history.filterPhotos },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    filter === tab.id
                      ? 'bg-white dark:bg-[#262B37] text-[#111216] dark:text-white shadow-xs'
                      : 'text-[#5C6472] dark:text-[#9CA3B2] hover:text-[#111216] dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="text-xs font-medium text-[#5C6472] dark:text-[#9CA3B2] hover:text-[#B42318] dark:hover:text-[#FCA5A5] transition-colors cursor-pointer whitespace-nowrap px-2 py-1.5"
            >
              {t.history.clearAll}
            </button>
          </div>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-colors">
          <div>
            <p className="text-sm font-medium text-[#111216] dark:text-[#F4F5F7]">
              {t.history.emptyTitle}
            </p>
            <p className="text-sm text-[#5C6472] dark:text-[#9CA3B2] mt-0.5">
              {t.history.emptySubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onTryReference}
            className="px-4 py-2.5 rounded-lg border border-[#D4D7DF] dark:border-[#2F3443] hover:bg-[#F6F6F8] dark:hover:bg-[#1B1E28] text-sm font-medium text-[#111216] dark:text-[#F4F5F7] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {t.history.tryReference}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {entries.length >= 3 && (
            <div className="relative max-w-xs">
              <Search className="w-4 h-4 text-[#6B7280] dark:text-[#8E96A6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.history.searchPlaceholder}
                aria-label={t.history.searchAria}
                className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] text-[#111216] dark:text-[#F4F5F7] rounded-lg focus:outline-none focus:border-[#E1306C] placeholder:text-[#9CA3B2] dark:placeholder:text-[#666E80]"
              />
            </div>
          )}

          {filtered.length === 0 ? (
            <p className="text-sm text-[#5C6472] dark:text-[#9CA3B2] py-6">{t.history.noMatches}</p>
          ) : (
            <div className="bg-white dark:bg-[#13151B] border border-[#E4E6EC] dark:border-[#242834] rounded-2xl overflow-x-auto transition-colors">
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="border-b border-[#ECEEF3] dark:border-[#232733] text-xs font-medium text-[#6B7280] dark:text-[#8E96A6]">
                    <th className="py-3 px-4 font-medium">{t.history.colPost}</th>
                    <th className="py-3 px-4 font-medium">{t.history.colType}</th>
                    <th className="py-3 px-4 font-medium text-right">{t.history.colResolution}</th>
                    <th className="py-3 px-4 font-medium text-right">{t.history.colSize}</th>
                    <th className="py-3 px-4 font-medium text-right">{t.history.colWhen}</th>
                    <th className="py-3 px-4 font-medium text-right">{t.history.colActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F2F6] dark:divide-[#1E222D] text-sm">
                  {filtered.map((entry) => {
                    const safeUrl = isValidHttpUrl(entry.canonicalUrl) ? entry.canonicalUrl : null;
                    return (
                      <tr
                        key={entry.id}
                        className="hover:bg-[#F9FAFB] dark:hover:bg-[#181B23] transition-colors"
                      >
                        <td className="py-3.5 px-4 max-w-[300px]">
                          <button
                            type="button"
                            onClick={() => onReloadEntry(entry.canonicalUrl, false)}
                            className="text-left group cursor-pointer w-full"
                          >
                            <p className="font-medium text-[#111216] dark:text-[#F4F5F7] group-hover:text-[#E1306C] transition-colors truncate">
                              @{entry.authorUsername}
                              <span className="ml-2 font-mono text-xs font-normal text-[#6B7280] dark:text-[#8E96A6]">
                                {entry.shortcode}
                              </span>
                            </p>
                            {entry.captionPreview && (
                              <p className="text-xs text-[#5C6472] dark:text-[#9CA3B2] truncate mt-0.5">
                                {entry.captionPreview}
                              </p>
                            )}
                          </button>
                        </td>
                        <td className="py-3.5 px-4 text-[#5C6472] dark:text-[#9CA3B2] whitespace-nowrap">
                          {t.result.postTypes[entry.postType]}
                          {entry.durationSec ? (
                            <span className="ml-1.5 font-mono text-xs text-[#6B7280] dark:text-[#8E96A6] tabular-nums">
                              · {formatDuration(entry.durationSec)}
                            </span>
                          ) : null}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-xs text-[#343A46] dark:text-[#D3D7E0] tabular-nums whitespace-nowrap">
                          {formatDimensions(entry.width, entry.height, t.result.originalDimension)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-xs text-[#343A46] dark:text-[#D3D7E0] tabular-nums whitespace-nowrap">
                          {formatBytes(entry.fileSizeBytes, locale)}
                        </td>
                        <td className="py-3.5 px-4 text-right text-xs text-[#6B7280] dark:text-[#8E96A6] tabular-nums whitespace-nowrap">
                          {formatRelativeTime(entry.downloadedAt, locale, t)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => onReloadEntry(entry.canonicalUrl, true)}
                              title={t.history.actionReload}
                              aria-label={`${t.history.actionReload} ${entry.shortcode}`}
                              className="p-2 rounded-lg text-[#343A46] dark:text-[#D3D7E0] hover:text-[#E1306C] hover:bg-[#FDF2F6] dark:hover:bg-[#2A1620] transition-colors cursor-pointer"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                            {safeUrl && (
                              <a
                                href={safeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={t.history.actionOpen}
                                aria-label={`${t.history.actionOpen} ${entry.shortcode}`}
                                className="p-2 rounded-lg text-[#5C6472] dark:text-[#9CA3B2] hover:text-[#111216] dark:hover:text-white hover:bg-[#F2F4F7] dark:hover:bg-[#222633] transition-colors"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => onRemoveEntry(entry.id)}
                              title={t.history.actionRemove}
                              aria-label={`${t.history.actionRemove} ${entry.shortcode}`}
                              className="p-2 rounded-lg text-[#5C6472] dark:text-[#9CA3B2] hover:text-[#B42318] dark:hover:text-[#FCA5A5] hover:bg-[#FEF3F2] dark:hover:bg-[#2A1517] transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <ConfirmModal
        open={confirmClearOpen}
        title={t.confirm.clearHistoryTitle}
        body={t.confirm.clearHistoryBody}
        confirmLabel={t.confirm.clearHistoryConfirm}
        cancelLabel={t.confirm.cancel}
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          setConfirmClearOpen(false);
          onClearAll();
        }}
      />
    </section>
  );
}
