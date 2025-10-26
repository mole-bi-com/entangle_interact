import React from 'react';
import { StepContentProps } from './types';

export const StepContent: React.FC<StepContentProps> = ({
  step,
  onQuestionClick,
  isAvatarSpeaking
}) => {
  return (
    <div className="bg-white rounded-3xl shadow-xl flex flex-col h-full max-h-[calc(100vh-2rem)] overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-500 to-cyan-500 p-4 sm:p-6 lg:p-8 flex-shrink-0">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 bg-white/20 backdrop-blur rounded-lg sm:rounded-xl flex items-center justify-center">
            <span className="text-2xl sm:text-3xl lg:text-4xl">{step.icon}</span>
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-white truncate">
              Step {step.id}
            </h2>
            <p className="text-white/90 text-sm sm:text-base lg:text-lg truncate">
              {step.title}
            </p>
          </div>
        </div>
      </div>

      {/* Description */}
      <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-5 lg:py-6 border-b border-slate-200 flex-shrink-0">
        <p className="text-slate-600 text-base sm:text-lg lg:text-xl leading-relaxed">
          {step.description}
        </p>
      </div>

      {/* Questions - Scrollable content area */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        <div className="p-4 sm:p-6 lg:p-8">
          <div className="space-y-3 sm:space-y-4 lg:space-y-5">
            <div className="mb-4 sm:mb-6">
              <p className="text-sm sm:text-base lg:text-lg text-slate-500">
                아래 질문을 클릭하여 AI 의사에게 물어보세요
              </p>
            </div>

            {step.questions.map((question) => (
              <button
                key={question.id}
                onClick={() => !isAvatarSpeaking && onQuestionClick(question.question)}
                disabled={isAvatarSpeaking}
                className={`w-full text-left p-4 sm:p-5 lg:p-6 rounded-xl sm:rounded-2xl transition-all duration-200 group border ${
                  question.isAsked
                    ? "bg-green-50 border-2 border-green-200 hover:bg-green-100 cursor-pointer shadow-sm"
                    : isAvatarSpeaking
                    ? "bg-slate-100 border-slate-200 cursor-not-allowed opacity-50"
                    : "bg-gradient-to-r from-slate-50 to-slate-100 border-slate-200 hover:from-blue-50 hover:to-cyan-50 hover:border-blue-200 hover:shadow-lg"
                }`}
              >
                <div className="flex items-start gap-3 sm:gap-4">
                  <span className={`mt-1 sm:mt-1.5 flex-shrink-0 ${
                    question.isAsked
                      ? "text-green-500"
                      : isAvatarSpeaking
                      ? "text-slate-400"
                      : "text-blue-500 group-hover:text-blue-600"
                  }`}>
                    {question.isAsked ? (
                      <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    )}
                  </span>
                  <div className="flex-1 min-w-0">
                    <h3 className={`text-base sm:text-lg lg:text-xl font-medium leading-tight ${
                      question.isAsked
                        ? "text-green-700"
                        : isAvatarSpeaking
                        ? "text-slate-500"
                        : "text-slate-700 group-hover:text-slate-900"
                    }`}>
                      {question.question}
                    </h3>
                    {question.isAsked && (
                      <div className="mt-2 sm:mt-3 text-sm sm:text-base text-green-600 font-medium flex items-center gap-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        질문 완료
                      </div>
                    )}
                  </div>
                </div>
              </button>
            ))}

            {isAvatarSpeaking && (
              <div className="mt-6 p-4 sm:p-6 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl sm:rounded-2xl text-center border border-blue-200">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <div className="animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 border-b-2 border-blue-600"></div>
                  <p className="text-blue-600 font-medium text-base sm:text-lg">
                    AI 의사가 답변을 준비하고 있습니다
                  </p>
                </div>
                <p className="text-blue-500 text-sm sm:text-base">
                  잠시만 기다려주세요...
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

    </div>
  );
};