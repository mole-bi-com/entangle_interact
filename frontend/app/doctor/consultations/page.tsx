'use client';

import { useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import useAuthStore from '@/stores/authStore';
import { FileText, Search, Filter, Calendar, Clock, User, Download, ChevronRight, CheckCircle, AlertCircle } from 'lucide-react';

export default function DoctorConsultationsPage() {
  const { user } = useAuthStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'completed' | 'pending_review'>('all');
  const [filterDate, setFilterDate] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [selectedConsultation, setSelectedConsultation] = useState<string | null>(null);

  // No consultations available yet (backend integration pending)
  const consultations: any[] = [];
  const filteredConsultations: any[] = [];

  // Statistics
  const stats = {
    total: 0,
    completed: 0,
    pendingReview: 0,
    todayConsultations: 0
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'high':
        return <span className="inline-block w-2 h-2 bg-red-500 rounded-full"></span>;
      case 'medium':
        return <span className="inline-block w-2 h-2 bg-yellow-500 rounded-full"></span>;
      case 'low':
        return <span className="inline-block w-2 h-2 bg-green-500 rounded-full"></span>;
      default:
        return null;
    }
  };

  return (
    <ProtectedRoute requireAuth={true} requireRole="doctor">
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50">
        {/* 헤더 */}
        <div className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">상담 이력</h1>
                <p className="text-gray-600 mt-1">
                  전체 AI 상담 기록 관리
                </p>
              </div>
              <button className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center gap-2">
                <Download className="w-5 h-5" />
                전체 내보내기
              </button>
            </div>
          </div>
        </div>

        {/* 통계 카드 */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">전체 상담</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                </div>
                <FileText className="w-8 h-8 text-blue-500" />
              </div>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">완료됨</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.completed}</p>
                </div>
                <CheckCircle className="w-8 h-8 text-green-500" />
              </div>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">검토 필요</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.pendingReview}</p>
                </div>
                <AlertCircle className="w-8 h-8 text-orange-500" />
              </div>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">오늘 상담</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.todayConsultations}</p>
                </div>
                <Calendar className="w-8 h-8 text-purple-500" />
              </div>
            </div>
          </div>

          {/* 검색 및 필터 */}
          <div className="bg-white rounded-lg shadow p-4 mb-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="환자명 또는 상담 내용으로 검색..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as any)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">전체 상태</option>
                  <option value="completed">완료됨</option>
                  <option value="pending_review">검토 필요</option>
                </select>
                <select
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value as any)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">전체 기간</option>
                  <option value="today">오늘</option>
                  <option value="week">최근 1주일</option>
                  <option value="month">최근 1개월</option>
                </select>
              </div>
            </div>
          </div>

          {/* 상담 목록 */}
          <div className="bg-white rounded-lg shadow">
            {filteredConsultations.length === 0 ? (
              <div className="p-12 text-center">
                <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 text-lg mb-2">등록된 상담 기록이 없습니다</p>
                <p className="text-gray-400 text-sm">환자들의 AI 상담 기록이 여기에 표시됩니다</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {filteredConsultations.map((consultation) => (
                <div
                  key={consultation.id}
                  className="p-6 hover:bg-gray-50 transition-colors cursor-pointer"
                  onClick={() => setSelectedConsultation(consultation.id === selectedConsultation ? null : consultation.id)}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        {getSeverityBadge(consultation.severity)}
                        <h3 className="text-lg font-semibold text-gray-900">
                          {consultation.patientName}
                        </h3>
                        <span className="text-sm text-gray-500">
                          {consultation.date} {consultation.time}
                        </span>
                        {consultation.status === 'completed' ? (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            완료
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                            <AlertCircle className="w-3 h-3 mr-1" />
                            검토 필요
                          </span>
                        )}
                      </div>
                      <p className="text-gray-700 mb-2">{consultation.summary}</p>
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {consultation.duration}
                        </span>
                        <span className="flex items-center gap-1">
                          <FileText className="w-4 h-4" />
                          {consultation.type}
                        </span>
                        {consultation.hasNotes && (
                          <span className="text-blue-600">의사 메모 있음</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/doctor/patients/${consultation.patientId}`}
                        onClick={(e) => e.stopPropagation()}
                        className="p-2 hover:bg-white rounded-lg transition-colors"
                      >
                        <User className="w-5 h-5 text-gray-600" />
                      </Link>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          // TODO: Implement export consultation functionality
                        }}
                        className="p-2 hover:bg-white rounded-lg transition-colors"
                      >
                        <Download className="w-5 h-5 text-gray-600" />
                      </button>
                      <ChevronRight 
                        className={`w-5 h-5 text-gray-400 transition-transform ${
                          selectedConsultation === consultation.id ? 'rotate-90' : ''
                        }`}
                      />
                    </div>
                  </div>

                  {/* 상세 내용 */}
                  {selectedConsultation === consultation.id && (
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <h4 className="font-medium text-gray-900 mb-2">상담 요약</h4>
                          <p className="text-gray-600 text-sm">
                            {consultation.summary || '상담 요약 정보가 없습니다.'}
                          </p>
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900 mb-2">후속 조치</h4>
                          {consultation.followUpActions && consultation.followUpActions.length > 0 ? (
                            <ul className="space-y-1 text-sm text-gray-600">
                              {consultation.followUpActions.map((action: string, index: number) => (
                                <li key={index}>• {action}</li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-gray-500 text-sm">후속 조치 정보가 없습니다.</p>
                          )}
                        </div>
                      </div>
                      {consultation.status === 'pending_review' && (
                        <div className="mt-4 flex justify-end gap-2">
                          <button className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                            상세 보기
                          </button>
                          <button className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors">
                            검토 완료
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}