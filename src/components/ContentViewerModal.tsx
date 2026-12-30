import { useEffect, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ExternalLink,
  Pencil,
  Radio,
  RotateCcw,
  X,
} from 'lucide-react';
import type { ContentItem, UserProgress } from '../types';
import {
  calculateQuizResult,
  CONTENT_TYPE_LABELS,
  formatDuration,
  formatScheduleLabel,
  getGoogleDrivePreviewUrl,
  getLiveClassStatus,
  getVideoEmbedUrl,
  isSafeHttpUrl,
} from '../utils/contentHelpers';

interface ContentViewerModalProps {
  item: ContentItem | null;
  courseTitle: string;
  progress?: UserProgress;
  isAdmin: boolean;
  onClose: () => void;
  onToggleBookmark: (item: ContentItem) => void;
  onToggleComplete: (item: ContentItem) => void;
  onSaveQuizScore: (item: ContentItem, percent: number) => void;
  onEdit: (item: ContentItem) => void;
}

export function ContentViewerModal({
  item,
  courseTitle,
  progress,
  isAdmin,
  onClose,
  onToggleBookmark,
  onToggleComplete,
  onSaveQuizScore,
  onEdit,
}: ContentViewerModalProps) {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  useEffect(() => {
    setSelectedAnswers({});
    setQuizSubmitted(false);
  }, [item?.id]);

  if (!item) return null;

  const safeUrl = isSafeHttpUrl(item.resourceUrl) && item.resourceUrl.trim() ? item.resourceUrl.trim() : '';
  const videoEmbed = item.type === 'video' ? getVideoEmbedUrl(safeUrl) : null;
  const pdfPreview = item.type === 'pdf' ? getGoogleDrivePreviewUrl(safeUrl) : null;
  const liveStatus = item.type === 'live' ? getLiveClassStatus(item.scheduledAt, item.durationMinutes) : null;
  const quizResult =
    item.type === 'quiz' ? calculateQuizResult(item.quizQuestions, selectedAnswers) : null;

  const handleSubmitQuiz = () => {
    if (!quizResult) return;
    setQuizSubmitted(true);
    onSaveQuizScore(item, quizResult.percent);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F172A]/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="viewer-title"
    >
      <div className="w-full sm:max-w-3xl max-h-[94vh] bg-white rounded-t-3xl sm:rounded-2xl border border-[#E5E7EB] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#64748B]">
              <span className="font-semibold text-[#1D4ED8]">{CONTENT_TYPE_LABELS[item.type]}</span>
              <span aria-hidden="true">·</span>
              <span>{courseTitle}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatDuration(item.durationMinutes)}</span>
              {!item.published && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#B45309]">Draft</span>
                </>
              )}
            </div>
            <h2 id="viewer-title" className="mt-1 font-display text-lg sm:text-xl font-bold text-[#0F172A] leading-snug">
              {item.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close lesson viewer"
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A] shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* LIVE CLASS */}
          {item.type === 'live' && (
            <div className="rounded-2xl border border-[#E5E7EB] bg-[#F7F8FA] p-5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#B45309]">
                <Radio className="w-4 h-4" aria-hidden="true" />
                <span>
                  {liveStatus === 'live'
                    ? 'Live session in progress'
                    : liveStatus === 'upcoming'
                      ? 'Upcoming live session'
                      : liveStatus === 'ended'
                        ? 'Session completed'
                        : 'Scheduled live session'}
                </span>
              </div>
              <p className="mt-2 font-display text-lg font-bold text-[#0F172A] tabular-nums">
                {formatScheduleLabel(item.scheduledAt)}
              </p>
              <p className="mt-1 text-sm text-[#475569]">Instructor: {item.instructor}</p>
              {safeUrl && (
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] transition-colors"
                >
                  <span>Join Live Class</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              )}
            </div>
          )}

          {/* VIDEO LECTURE */}
          {item.type === 'video' && (
            <div className="rounded-2xl overflow-hidden bg-[#0F172A] border border-[#E5E7EB]">
              {videoEmbed?.kind === 'youtube' ? (
                <div className="aspect-video w-full">
                  <iframe
                    src={videoEmbed.url}
                    title={item.title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : videoEmbed?.kind === 'direct' ? (
                <video
                  src={videoEmbed.url}
                  controls
                  className="w-full aspect-video bg-black"
                />
              ) : safeUrl ? (
                <div className="p-8 text-center text-white">
                  <p className="text-sm text-slate-300">
                    This lecture opens in its external video platform.
                  </p>
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF]"
                  >
                    <span>Watch Video</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                </div>
              ) : null}
            </div>
          )}

          {/* PDF NOTES */}
          {item.type === 'pdf' && safeUrl && (
            <div className="space-y-3">
              {pdfPreview && (
                <div className="rounded-2xl overflow-hidden border border-[#E5E7EB] bg-[#F7F8FA] h-[380px]">
                  <iframe
                    src={pdfPreview}
                    title={`Preview of ${item.title}`}
                    className="w-full h-full border-0"
                  />
                </div>
              )}
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] transition-colors"
              >
                <span>Open PDF in New Tab</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          )}

          {/* AUDIO LECTURE */}
          {item.type === 'audio' && safeUrl && (
            <div className="rounded-2xl border border-[#E5E7EB] bg-[#F7F8FA] p-5 space-y-3">
              <p className="text-sm font-semibold text-[#0F172A]">Audio Playback</p>
              <audio controls src={safeUrl} className="w-full" />
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline"
              >
                <span>Open direct audio link</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          )}

          {/* VISUAL NOTE / IMAGE */}
          {item.type === 'image' && safeUrl && (
            <div className="space-y-3">
              <div className="rounded-2xl overflow-hidden border border-[#E5E7EB] bg-[#F7F8FA]">
                <img
                  src={safeUrl}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[520px] object-contain mx-auto"
                />
              </div>
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline"
              >
                <span>Open full resolution image</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          )}

          {/* PRACTICE QUIZ */}
          {item.type === 'quiz' && item.quizQuestions.length > 0 && (
            <div className="space-y-4">
              {quizSubmitted && quizResult && (
                <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-display text-base font-bold text-[#1E3A8A] tabular-nums">
                      Score: {quizResult.correct} / {quizResult.total} ({quizResult.percent}%)
                    </p>
                    <p className="text-xs text-[#1E40AF] mt-0.5">
                      Result saved to your learning progress.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAnswers({});
                      setQuizSubmitted(false);
                    }}
                    className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-white border border-[#BFDBFE] text-xs font-semibold text-[#1D4ED8] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Retry</span>
                  </button>
                </div>
              )}

              {progress && progress.quizScore >= 0 && !quizSubmitted && (
                <p className="text-xs font-medium text-[#475569] tabular-nums">
                  Previous best score: {progress.quizScore}%
                </p>
              )}

              {item.quizQuestions.map((q, qIdx) => {
                const picked = selectedAnswers[qIdx];
                return (
                  <fieldset
                    key={qIdx}
                    className="rounded-2xl border border-[#E5E7EB] p-4 space-y-3"
                  >
                    <legend className="px-1 font-display text-sm font-bold text-[#0F172A]">
                      {qIdx + 1}. {q.question}
                    </legend>
                    <div className="space-y-2">
                      {q.options.map((option, oIdx) => {
                        const isSelected = picked === oIdx;
                        const isRight = quizSubmitted && oIdx === q.correctIndex;
                        const isWrong = quizSubmitted && isSelected && oIdx !== q.correctIndex;
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            disabled={quizSubmitted}
                            onClick={() =>
                              setSelectedAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                            }
                            className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-colors cursor-pointer ${
                              isRight
                                ? 'bg-[#ECFDF5] border-[#10B981] text-[#065F46] font-medium'
                                : isWrong
                                  ? 'bg-[#FEF2F2] border-[#EF4444] text-[#991B1B]'
                                  : isSelected
                                    ? 'bg-[#EFF6FF] border-[#1D4ED8] text-[#1E3A8A] font-medium'
                                    : 'bg-white border-[#E5E7EB] text-[#334155] hover:bg-[#F8FAFC]'
                            }`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                    {quizSubmitted && q.explanation && (
                      <p className="text-xs text-[#475569] bg-[#F7F8FA] rounded-xl px-3.5 py-2.5">
                        {q.explanation}
                      </p>
                    )}
                  </fieldset>
                );
              })}

              {!quizSubmitted && (
                <button
                  type="button"
                  onClick={handleSubmitQuiz}
                  disabled={Object.keys(selectedAnswers).length < item.quizQuestions.length}
                  className="h-11 px-6 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  Submit Quiz
                </button>
              )}
            </div>
          )}

          {/* Summary & Lesson Body */}
          {item.summary && (
            <p className="text-sm sm:text-base text-[#334155] leading-relaxed font-medium">
              {item.summary}
            </p>
          )}

          {item.body && (
            <div className="border-t border-[#E5E7EB] pt-4 text-sm sm:text-[15px] text-[#334155] leading-relaxed whitespace-pre-line max-w-[70ch]">
              {item.body}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-[#E5E7EB] bg-[#F7F8FA] flex flex-wrap items-center justify-between gap-2 shrink-0 pb-safe">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleComplete(item)}
              className={`inline-flex items-center gap-2 h-11 px-4 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                progress?.completed
                  ? 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]'
                  : 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF]'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>{progress?.completed ? 'Completed' : 'Mark Complete'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleBookmark(item)}
              aria-pressed={Boolean(progress?.bookmarked)}
              className={`inline-flex items-center gap-2 h-11 px-4 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                progress?.bookmarked
                  ? 'bg-[#EFF6FF] border-[#93C5FD] text-[#1D4ED8]'
                  : 'bg-white border-[#CBD5E1] text-[#334155] hover:bg-[#F1F5F9]'
              }`}
            >
              <Bookmark
                className="w-4 h-4"
                fill={progress?.bookmarked ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{progress?.bookmarked ? 'Saved' : 'Save'}</span>
            </button>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => onEdit(item)}
              className="inline-flex items-center gap-1.5 h-11 px-4 rounded-xl border border-[#CBD5E1] bg-white text-sm font-medium text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
            >
              <Pencil className="w-4 h-4" aria-hidden="true" />
              <span>Edit</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
