import React from 'react';
import type { QAInteraction } from '@/types/consultation';
import { AvatarVideo } from './AvatarVideo';

interface AvatarResponsePanelSimpleProps {
  currentQuestion: string;
  currentAnswer: string | null;
  isResponseComplete: boolean;
  onClose: () => void;
  transcriptHistory: QAInteraction[];
  // Video props
  guidedVideoSrc?: string;
  showGuidedVideo?: boolean;
  onVideoEnd?: () => void;
  videoId?: string;
  onVideoCompleted?: (videoId: string) => void;
}

export const AvatarResponsePanelSimple: React.FC<AvatarResponsePanelSimpleProps> = ({
  currentQuestion,
  currentAnswer,
  isResponseComplete,
  onClose,
  transcriptHistory,
  // Video props
  guidedVideoSrc,
  showGuidedVideo,
  onVideoEnd,
  videoId,
  onVideoCompleted
}) => {
  const previousTranscripts = transcriptHistory
    .filter(qa => qa.questionText !== currentQuestion)
    .slice(-5)
    .reverse();
  const hasCurrentAnswer = Boolean(currentAnswer && currentAnswer.trim().length > 0);

  return (
    <div className="h-full flex flex-col bg-white rounded-3xl overflow-hidden">
      {/* Header - Fixed */}
      <div className="flex-shrink-0 bg-gradient-to-r from-blue-500 via-cyan-500 to-sky-500 p-3 sm:p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-white/20 backdrop-blur rounded-xl flex items-center justify-center">
              <svg className="w-5 h-5 sm:w-6 sm:h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            </div>
            <div>
              <h3 className="font-bold text-white text-sm sm:text-base">Dr. Dexter 의사</h3>
              <p className="text-white/80 text-xs sm:text-sm">
                {isResponseComplete ? '답변 완료' : '음성 추출 중...'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 sm:w-8 sm:h-8 bg-white/20 hover:bg-white/30 rounded-lg flex items-center justify-center transition-colors"
            aria-label="닫기"
          >
            <svg className="w-4 h-4 sm:w-5 sm:h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col xl:flex-row min-h-0 bg-white">
        {/* Video Area */}
        <div className="relative flex-1 bg-gradient-to-br from-slate-50 to-slate-100 min-h-[220px]">
          {showGuidedVideo && guidedVideoSrc ? (
            <AvatarVideo
              guidedVideoSrc={guidedVideoSrc}
              showGuidedVideo={showGuidedVideo}
              onVideoEnd={onVideoEnd}
              videoId={videoId}
              onVideoCompleted={onVideoCompleted}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-6">
              <div className="text-center">
                <div className="w-20 h-20 sm:w-24 sm:h-24 mx-auto mb-4 bg-gradient-to-br from-blue-100 to-cyan-100 rounded-full flex items-center justify-center">
                  <svg className="w-12 h-12 sm:w-14 sm:h-14 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h4 className="font-bold text-slate-800 text-lg sm:text-xl mb-2">Dr. Dexter 의사</h4>
                <p className="text-slate-600 text-sm sm:text-base mb-3">
                  {isResponseComplete ? '답변 완료' : '답변을 준비하고 있습니다'}
                </p>
                {!isResponseComplete && (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Transcript Area */}
        <div className="w-full xl:w-[38%] flex flex-col border-t xl:border-t-0 xl:border-l border-slate-200 bg-slate-50/80 backdrop-blur-sm">
          <div className="p-4 sm:p-5 border-b border-slate-200 bg-white/70">
            <div className="text-[11px] sm:text-xs font-semibold text-slate-500 uppercase tracking-wider">현재 질문</div>
            <div className="mt-1 text-sm sm:text-base font-semibold text-slate-800 leading-relaxed">
              {currentQuestion}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
            <section>
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 uppercase tracking-wider">
                <span className={`inline-flex h-2 w-2 rounded-full ${isResponseComplete && hasCurrentAnswer ? 'bg-emerald-500' : 'bg-blue-400 animate-pulse'}`}></span>
                실시간 자막
              </div>
              <div className="mt-3 rounded-2xl bg-white shadow-inner shadow-slate-200/60 border border-slate-100 p-4">
                {isResponseComplete && hasCurrentAnswer ? (
                  <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-wrap">
                    {currentAnswer}
                  </p>
                ) : !isResponseComplete ? (
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                    <span>음성을 텍스트로 변환하는 중입니다...</span>
                  </div>
                ) : (
                  <p className="text-sm text-slate-400 italic">아직 전사된 텍스트가 없습니다.</p>
                )}
              </div>
            </section>

            <section>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">이전 상담 기록</div>
              {previousTranscripts.length > 0 ? (
                <ul className="mt-3 space-y-3">
                  {previousTranscripts.map(qa => (
                    <li key={qa.id} className="rounded-2xl border border-slate-100 bg-white/80 p-3 sm:p-4">
                      <p className="text-[11px] sm:text-xs text-slate-500 font-medium">{qa.questionText}</p>
                      <p className="mt-2 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{qa.answerText}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-slate-400">아직 저장된 상담 기록이 없습니다.</p>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};