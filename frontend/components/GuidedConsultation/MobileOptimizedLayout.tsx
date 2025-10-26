import React, { useState } from 'react';
import { GuidedConsultation } from './GuidedConsultation';

interface MobileOptimizedLayoutProps {
  onQuestionClick: (question: string) => void;
  isAvatarSpeaking?: boolean;
}

export const MobileOptimizedLayout: React.FC<MobileOptimizedLayoutProps> = ({
  onQuestionClick,
  isAvatarSpeaking = false,
}) => {
  const [isMobileView, setIsMobileView] = useState(false);

  return (
    <div className="h-full">
      {/* Mobile Detection - automatically switch to mobile layout on smaller screens */}
      <div className="block lg:hidden">
        {/* Mobile: Single column with toggle */}
        <div className="h-full flex flex-col">
          <div className="mb-3 flex gap-2">
            <button
              onClick={() => setIsMobileView(false)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                !isMobileView
                  ? 'bg-blue-500 text-white'
                  : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
              }`}
            >
              단계별 진행
            </button>
            <button
              onClick={() => setIsMobileView(true)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                isMobileView
                  ? 'bg-blue-500 text-white'
                  : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
              }`}
            >
              전체 보기
            </button>
          </div>

          <div className="flex-1 min-h-0">
            <GuidedConsultation
              onQuestionClick={onQuestionClick}
              isAvatarSpeaking={isAvatarSpeaking}
            />
          </div>
        </div>
      </div>

      {/* Desktop: Full guided consultation */}
      <div className="hidden lg:block h-full">
        <GuidedConsultation
          onQuestionClick={onQuestionClick}
          isAvatarSpeaking={isAvatarSpeaking}
        />
      </div>
    </div>
  );
};