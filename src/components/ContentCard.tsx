import { Bookmark, CheckCircle2 } from 'lucide-react';
import type { ContentItem, UserProgress } from '../types';
import {
  CONTENT_TYPE_LABELS,
  formatDuration,
  formatScheduleLabel,
  getLiveClassStatus,
} from '../utils/contentHelpers';
import { CoverMedia } from './CoverMedia';

interface ContentCardProps {
  item: ContentItem;
  courseTitle: string;
  progress?: UserProgress;
  isAdmin?: boolean;
  onOpen: (item: ContentItem) => void;
  onToggleBookmark: (item: ContentItem) => void;
}

export function ContentCard({
  item,
  courseTitle,
  progress,
  isAdmin,
  onOpen,
  onToggleBookmark,
}: ContentCardProps) {
  const isCompleted = Boolean(progress?.completed);
  const isBookmarked = Boolean(progress?.bookmarked);
  const liveStatus =
    item.type === 'live' ? getLiveClassStatus(item.scheduledAt, item.durationMinutes) : null;

  return (
    <article className="group bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden flex flex-col transition-colors hover:border-[#CBD5E1]">
      <button
        type="button"
        onClick={() => onOpen(item)}
        className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-inset flex-1 flex flex-col cursor-pointer"
        aria-label={`Open ${item.title}`}
      >
        <div className="relative w-full">
          <CoverMedia
            coverKey={item.coverKey}
            title={item.title}
            contentType={item.type}
            className="aspect-[16/10] w-full"
          />
        </div>

        <div className="p-4 flex-1 flex flex-col">
          {/* Zero-pill unboxed metadata line */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#64748B]">
            <span className="font-medium text-[#1D4ED8]">{CONTENT_TYPE_LABELS[item.type]}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate max-w-[140px]">{courseTitle}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatDuration(item.durationMinutes)}</span>
          </div>

          <h3 className="mt-2 font-display text-base font-bold text-[#0F172A] leading-snug line-clamp-2 group-hover:text-[#1D4ED8] transition-colors">
            {item.title}
          </h3>

          {item.summary && (
            <p className="mt-1.5 text-sm text-[#475569] leading-relaxed line-clamp-2">
              {item.summary}
            </p>
          )}

          <div className="mt-auto pt-3 flex items-center justify-between gap-2 text-xs text-[#64748B]">
            <div className="flex items-center gap-2 truncate">
              {item.type === 'live' && liveStatus === 'live' ? (
                <span className="font-semibold text-[#B45309]">Live now</span>
              ) : item.type === 'live' && item.scheduledAt ? (
                <span className="tabular-nums">{formatScheduleLabel(item.scheduledAt)}</span>
              ) : (
                <span className="truncate">{item.instructor}</span>
              )}

              {isAdmin && !item.published && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#B45309]">Draft</span>
                </>
              )}
            </div>

            {isCompleted && (
              <span className="inline-flex items-center gap-1 text-[#047857] font-medium shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Done</span>
              </span>
            )}
          </div>
        </div>
      </button>

      <div className="px-4 py-2 border-t border-[#F1F5F9] flex items-center justify-between">
        <button
          type="button"
          onClick={() => onOpen(item)}
          className="text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF] min-h-[36px] flex items-center cursor-pointer"
        >
          {item.type === 'live'
            ? 'Open class details'
            : item.type === 'quiz'
              ? 'Start quiz'
              : item.type === 'pdf'
                ? 'Open notes'
                : 'View lesson'}
        </button>

        <button
          type="button"
          onClick={() => onToggleBookmark(item)}
          aria-label={isBookmarked ? `Remove bookmark for ${item.title}` : `Bookmark ${item.title}`}
          aria-pressed={isBookmarked}
          className={`min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
            isBookmarked
              ? 'text-[#1D4ED8] bg-[#EFF6FF]'
              : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
          }`}
        >
          <Bookmark
            className="w-4 h-4"
            fill={isBookmarked ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
        </button>
      </div>
    </article>
  );
}
