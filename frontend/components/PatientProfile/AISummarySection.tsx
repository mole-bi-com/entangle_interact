import type { AISummary } from '@/types/patient';
import { useEffect, useState } from 'react';

interface AISummarySectionProps {
  summary: AISummary | null;
  isLoading?: boolean;
  isGenerating?: boolean;
}

export function AISummarySection({ summary, isLoading, isGenerating }: AISummarySectionProps) {
  const [progress, setProgress] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);

  // 프로그레스바 애니메이션 (AI 생성 중일 때)
  useEffect(() => {
    if (!isGenerating) {
      setProgress(0);
      setElapsedTime(0);
      return;
    }

    // 15초 동안 0% → 90%까지 진행
    const progressInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 90) return 90;
        return prev + 1;
      });
    }, 150); // 15초 / 90 = 166ms

    // 경과 시간 카운터
    const timeInterval = setInterval(() => {
      setElapsedTime(prev => prev + 1);
    }, 1000);

    return () => {
      clearInterval(progressInterval);
      clearInterval(timeInterval);
    };
  }, [isGenerating]);

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">
          AI 종합 소견
        </h2>
        <div className="animate-pulse space-y-4" aria-label="AI 소견 로딩 중">
          <div className="h-24 bg-gray-200 rounded-xl"></div>
          <div className="h-24 bg-gray-200 rounded-xl"></div>
          <div className="h-24 bg-gray-200 rounded-xl"></div>
          <div className="h-24 bg-gray-200 rounded-xl"></div>
        </div>
      </div>
    );
  }

  // AI 소견 생성 중 프로그레스바 표시
  if (!summary || isGenerating) {
    return (
      <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">
          AI 종합 소견
        </h2>

        <div className="space-y-6">
          {/* AI 아바타 아이콘 */}
          <div className="flex justify-center">
            <div className="relative">
              <div className="w-24 h-24 bg-gradient-to-br from-blue-400 to-cyan-500 rounded-full flex items-center justify-center">
                <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              {/* 펄스 애니메이션 */}
              <div className="absolute inset-0 w-24 h-24 bg-blue-400 rounded-full animate-ping opacity-20"></div>
            </div>
          </div>

          {/* 메시지 */}
          <div className="text-center space-y-2">
            <h3 className="text-xl font-semibold text-gray-900">
              AI가 환자님의 의료 정보를 분석하고 있습니다
            </h3>
            <p className="text-gray-600">
              잠시만 기다려 주세요. 곧 맞춤형 종합 소견을 제공해 드립니다.
            </p>
          </div>

          {/* 프로그레스바 */}
          <div className="space-y-2">
            <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full transition-all duration-300 ease-out"
                style={{ width: `${progress}%` }}
              >
                <div className="h-full w-full bg-white/30 animate-pulse"></div>
              </div>
            </div>
            <div className="flex justify-between text-sm text-gray-600">
              <span>분석 진행 중... {progress}%</span>
              <span>{elapsedTime}초 경과</span>
            </div>
          </div>

          {/* 진행 상태 표시 */}
          <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
              <span className="text-gray-700">진단 정보 분석 중...</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-cyan-500 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
              <span className="text-gray-700">수술 필요성 평가 중...</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
              <span className="text-gray-700">주의사항 정리 중...</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse" style={{ animationDelay: '0.6s' }}></div>
              <span className="text-gray-700">예상 경과 작성 중...</span>
            </div>
          </div>

          {/* 예상 소요 시간 안내 */}
          <div className="text-center">
            <p className="text-sm text-gray-500">
              평균 소요 시간: 10-20초 • 환자 정보에 따라 다를 수 있습니다
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-6">
        <h2 className="text-2xl font-bold text-gray-800">
          AI 종합 소견
        </h2>
        <span className="text-sm text-gray-500">
          생성일: {new Date(summary.generatedAt).toLocaleDateString('ko-KR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          })}
        </span>
      </div>

      <div className="space-y-6">
        {/* 현재 상태 요약 */}
        <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-3">현재 상태 요약</h3>
          <p className="text-gray-700 leading-relaxed">{summary.currentStatus}</p>
        </div>

        {/* 수술 필요성 */}
        <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-3">수술 필요성</h3>
          <p className="text-gray-700 leading-relaxed">{summary.surgeryNecessity}</p>
        </div>

        {/* 주의사항 */}
        <div className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-3">주의사항</h3>
          <ul className="space-y-2" role="list">
            {summary.precautions.map((precaution, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="text-yellow-600 mt-1 flex-shrink-0">•</span>
                <span className="text-gray-700 flex-1">{precaution}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* 예상 경과 */}
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-3">예상 경과</h3>
          <p className="text-gray-700 leading-relaxed">{summary.prognosis}</p>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="mt-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
        <p className="text-xs text-gray-600">
          * 이 소견은 AI가 생성한 참고 정보입니다. 정확한 진단과 치료는 담당 의사와 상담하시기 바랍니다.
        </p>
      </div>
    </div>
  );
}
