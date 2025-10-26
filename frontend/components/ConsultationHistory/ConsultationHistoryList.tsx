/**
 * ConsultationHistoryList Component
 *
 * Displays list of consultation sessions with completion status
 * Used in patient profile and doctor's patient detail pages
 */

'use client';

import { ConsultationHistoryItem, ConsultationStatus } from '@/types/consultation';
import { CheckCircle, Clock, XCircle, Calendar, MessageSquare, TrendingUp } from 'lucide-react';

interface Props {
  sessions: ConsultationHistoryItem[];
  onSelectSession?: (sessionId: string) => void;
}

export function ConsultationHistoryList({ sessions, onSelectSession }: Props) {
  const getStatusIcon = (status: ConsultationStatus) => {
    switch (status) {
      case ConsultationStatus.COMPLETED:
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case ConsultationStatus.IN_PROGRESS:
        return <Clock className="w-5 h-5 text-blue-600" />;
      case ConsultationStatus.ABANDONED:
        return <XCircle className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusText = (status: ConsultationStatus) => {
    switch (status) {
      case ConsultationStatus.COMPLETED:
        return '완료';
      case ConsultationStatus.IN_PROGRESS:
        return '진행중';
      case ConsultationStatus.ABANDONED:
        return '중단';
    }
  };

  const getStatusColor = (status: ConsultationStatus) => {
    switch (status) {
      case ConsultationStatus.COMPLETED:
        return 'bg-green-100 text-green-700';
      case ConsultationStatus.IN_PROGRESS:
        return 'bg-blue-100 text-blue-700';
      case ConsultationStatus.ABANDONED:
        return 'bg-gray-100 text-gray-600';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (sessions.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="text-6xl mb-4">📋</div>
        <p className="text-gray-500 text-lg">아직 상담 이력이 없습니다</p>
        <p className="text-gray-400 text-sm mt-2">AI 상담을 시작해보세요</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {sessions.map((session) => (
        <div
          key={session.sessionId}
          onClick={() => onSelectSession?.(session.sessionId)}
          className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-lg hover:border-blue-300 transition-all cursor-pointer group"
        >
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              {getStatusIcon(session.status)}
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  <span className="font-semibold text-gray-900">
                    {formatDate(session.startedAt)}
                  </span>
                </div>
                {session.completedAt && (
                  <p className="text-xs text-gray-500">
                    완료: {formatDate(session.completedAt)}
                  </p>
                )}
              </div>
            </div>
            <span className={`px-4 py-1.5 rounded-full text-sm font-semibold ${getStatusColor(session.status)}`}>
              {getStatusText(session.status)}
            </span>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600 mb-1">
                {session.stepsCompleted} / 5
              </div>
              <p className="text-xs text-blue-700 font-medium">완료 단계</p>
            </div>

            <div className="text-center p-3 bg-purple-50 rounded-lg">
              <div className="flex items-center justify-center gap-1 mb-1">
                <MessageSquare className="w-4 h-4 text-purple-600" />
                <span className="text-2xl font-bold text-purple-600">{session.questionsAsked}</span>
              </div>
              <p className="text-xs text-purple-700 font-medium">질문 수</p>
            </div>

            <div className="text-center p-3 bg-green-50 rounded-lg">
              <div className="flex items-center justify-center gap-1 mb-1">
                <TrendingUp className="w-4 h-4 text-green-600" />
                <span className="text-2xl font-bold text-green-600">{session.completionPercentage}%</span>
              </div>
              <p className="text-xs text-green-700 font-medium">진행도</p>
            </div>

            <div className="text-center p-3 bg-orange-50 rounded-lg">
              <div className="flex items-center justify-center gap-1 mb-1">
                <Clock className="w-4 h-4 text-orange-600" />
                <span className="text-2xl font-bold text-orange-600">{session.duration}</span>
              </div>
              <p className="text-xs text-orange-700 font-medium">분</p>
            </div>
          </div>

          {/* Summary */}
          {session.summary && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed">
                {session.summary}
              </p>
            </div>
          )}

          {/* AI Summary (from backend patient record) */}
          {session.aiSummary && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <h3 className="text-sm font-semibold text-gray-800 mb-2">📋 AI 종합 소견</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {session.aiSummary.current_status && (
                  <div className="bg-blue-50 rounded-lg p-3">
                    <p className="text-xs font-semibold text-blue-700 mb-1">현재 상태 요약</p>
                    <p className="text-xs text-blue-600 line-clamp-3">{session.aiSummary.current_status}</p>
                  </div>
                )}
                {session.aiSummary.surgery_preparation && (
                  <div className="bg-purple-50 rounded-lg p-3">
                    <p className="text-xs font-semibold text-purple-700 mb-1">수술 필요성</p>
                    <p className="text-xs text-purple-600 line-clamp-3">{session.aiSummary.surgery_preparation}</p>
                  </div>
                )}
                {session.aiSummary.post_operative_care && (
                  <div className="bg-green-50 rounded-lg p-3">
                    <p className="text-xs font-semibold text-green-700 mb-1">수술 후 주의사항</p>
                    <p className="text-xs text-green-600 line-clamp-3">{session.aiSummary.post_operative_care}</p>
                  </div>
                )}
                {session.aiSummary.recovery_expectations && (
                  <div className="bg-orange-50 rounded-lg p-3">
                    <p className="text-xs font-semibold text-orange-700 mb-1">회복 과정</p>
                    <p className="text-xs text-orange-600 line-clamp-3">{session.aiSummary.recovery_expectations}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Progress Bar */}
          <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-gray-600">전체 진행도</span>
              <span className="text-xs font-bold text-blue-600">{session.completionPercentage}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
              <div
                className="bg-gradient-to-r from-blue-500 to-cyan-500 h-3 rounded-full transition-all duration-500 group-hover:from-blue-600 group-hover:to-cyan-600"
                style={{ width: `${session.completionPercentage}%` }}
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
