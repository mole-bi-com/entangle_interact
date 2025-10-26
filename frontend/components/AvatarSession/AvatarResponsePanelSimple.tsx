import React from 'react';
import { AvatarVideo } from './AvatarVideo';

interface AvatarResponsePanelSimpleProps {
  currentQuestion: string;
  currentAnswer: string | null;
  isResponseComplete: boolean;
  onClose: () => void;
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
  // Video props
  guidedVideoSrc,
  showGuidedVideo,
  onVideoEnd,
  videoId,
  onVideoCompleted
}) => {
  return (
    <div className="h-full flex flex-col bg-white">
      {/* Header - Fixed */}
      <div className="flex-shrink-0 bg-gradient-to-r from-blue-500 to-cyan-500 p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-white/20 backdrop-blur rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            </div>
            <div>
              <h3 className="font-bold text-white text-sm">Dr. Dexter 의사</h3>
              <p className="text-white/80 text-xs">
                {isResponseComplete ? '답변 완료' : '답변 준비 중...'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-6 h-6 bg-white/20 hover:bg-white/30 rounded-lg flex items-center justify-center transition-colors"
            aria-label="닫기"
          >
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Avatar Area - 60% of remaining space */}
      <div className="flex-grow-[6] relative bg-gradient-to-br from-slate-50 to-slate-100 min-h-0">
        {showGuidedVideo && guidedVideoSrc ? (
          <AvatarVideo
            guidedVideoSrc={guidedVideoSrc}
            showGuidedVideo={showGuidedVideo}
            onVideoEnd={onVideoEnd}
            videoId={videoId}
            onVideoCompleted={onVideoCompleted}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-center p-4">
              <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-blue-100 to-cyan-100 rounded-full flex items-center justify-center">
                <svg className="w-12 h-12 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h4 className="font-bold text-slate-800 mb-2">Dr. Dexter 의사</h4>
              <p className="text-slate-600 text-sm mb-3">
                {isResponseComplete ? '답변 완료' : '답변을 준비하고 있습니다'}
              </p>
              {!isResponseComplete && (
                <div className="flex items-center justify-center gap-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Question + Answer Area - 40% of remaining space */}
      <div className="flex-grow-[4] flex flex-col bg-white border-t border-slate-200 min-h-0">
        {/* Question Section */}
        <div className="flex-shrink-0 p-3 bg-slate-50 border-b border-slate-200">
          <div className="text-xs font-medium text-slate-500 mb-1">질문:</div>
          <div className="text-sm font-medium text-slate-800 leading-relaxed">
            {currentQuestion}
          </div>
        </div>

        {/* Answer Section */}
        <div className="flex-1 overflow-y-auto p-3">
          <div className="text-xs font-medium text-slate-500 mb-2">답변:</div>

          {isResponseComplete && currentAnswer ? (
            <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
              {currentAnswer}
            </div>
          ) : !isResponseComplete ? (
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
              <span>답변을 생성하고 있습니다...</span>
            </div>
          ) : (
            <div className="text-sm text-slate-400 italic">
              답변을 기다리고 있습니다...
            </div>
          )}

          {/* Response Status Indicator */}
          {isResponseComplete && currentAnswer && (
            <div className="mt-3 p-2 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-2 text-xs text-green-700">
                <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="font-medium">답변 완료</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};