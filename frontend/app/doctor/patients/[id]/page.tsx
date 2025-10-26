'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import { ArrowLeft, User, Calendar, FileText, Clock, MessageSquare, CheckCircle, AlertCircle, Download, TrendingUp, Trash2, Edit } from 'lucide-react';
import { useConsultationStore } from '@/stores/consultationStore';
import { StepProgressBar } from '@/components/ConsultationHistory/StepProgressBar';
import { stepData } from '@/components/GuidedConsultation/stepData';
import useAuthStore from '@/stores/authStore';
import { useToast } from '@/hooks/useToast';
import * as patientApi from '@/lib/api/patientApi';
import { AISummarySection } from '@/components/PatientProfile';
import ConfirmModal from '@/components/ConfirmModal';

// Format ISO date to readable Korean format
const formatDate = (isoDate: string | undefined): string => {
  if (!isoDate) return '-';
  try {
    const date = new Date(isoDate);
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  } catch {
    return '-';
  }
};

export default function PatientDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { idToken } = useAuthStore();
  const toast = useToast();
  const [selectedTab, setSelectedTab] = useState<'info' | 'consultations' | 'ai-consultations'>('info');
  const [selectedConsultation, setSelectedConsultation] = useState<string | null>(null);
  const { getPatientSessions, loadSessionHistory } = useConsultationStore();
  const [patient, setPatient] = useState<patientApi.PatientRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Load patient data from API
  useEffect(() => {
    const loadPatient = async () => {
      if (!params.id || !idToken) {
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        const patientData = await patientApi.getPatient(params.id as string, idToken);
        setPatient(patientData);

        // Check if AI summary is being generated
        if (!patientData.ai_summary && !patientData.aiSummary) {
          setIsGeneratingAI(true);
        } else {
          setIsGeneratingAI(false);
        }
      } catch (error: any) {
        toast.error(error.message || '환자 정보를 불러오는데 실패했습니다.');
        setPatient(null);
      } finally {
        setIsLoading(false);
      }
    };

    loadPatient();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id, idToken]);

  // AI 소견 생성 중일 때 polling으로 주기적 체크
  useEffect(() => {
    if (!isGeneratingAI || !patient || !idToken) {
      return;
    }

    const patientNumber = patient.patientNumber || patient.patient_number;
    if (!patientNumber) return;

    // 5초마다 AI 소견 생성 여부 체크
    const pollingInterval = setInterval(async () => {
      try {
        const updatedPatient = await patientApi.getPatient(patientNumber, idToken);

        // AI 소견이 생성되었으면 상태 업데이트 및 polling 중지
        if (updatedPatient.ai_summary || updatedPatient.aiSummary) {
          setPatient(updatedPatient);
          setIsGeneratingAI(false);
          toast.success('AI 종합 소견이 생성되었습니다!');
        }
      } catch (error) {
        console.error('Polling error:', error);
        // Polling 중 네트워크 오류 - 사용자에게 경고
        toast.warning('AI 소견 확인 중 일시적인 오류가 발생했습니다.');
      }
    }, 5000); // 5초마다 체크

    // 최대 60초 후 타임아웃 (12번 시도)
    const timeoutId = setTimeout(() => {
      if (isGeneratingAI) {
        setIsGeneratingAI(false);
        toast.warning('AI 소견 생성에 시간이 걸리고 있습니다. 잠시 후 페이지를 새로고침해주세요.');
      }
    }, 60000);

    return () => {
      clearInterval(pollingInterval);
      clearTimeout(timeoutId);
    };
  }, [isGeneratingAI, patient, idToken, toast]);

  // Load patient's AI consultation sessions from backend with real-time polling
  useEffect(() => {
    if (!patient) return;

    // IMPORTANT: Use userId (Cognito sub) instead of patient_number
    // Sessions are created with Cognito userId, not patient_number
    const patientUserId = patient.userId;
    if (!patientUserId) {
      console.warn('[Patient Detail] No user_id found for patient:', patient.patient_number);
      // Fallback to patient_number for backwards compatibility (shouldn't happen in production)
      const fallbackId = patient.patient_number || patient.patientNumber;
      if (!fallbackId) return;

      // Initial load with fallback
      loadSessionHistory(fallbackId);

      // Poll every 10 seconds for updates
      const pollingInterval = setInterval(() => {
        loadSessionHistory(fallbackId);
      }, 10000);

      return () => {
        clearInterval(pollingInterval);
      };
    }

    // Initial load with user_id
    loadSessionHistory(patientUserId);

    // Poll every 10 seconds for updates
    const pollingInterval = setInterval(() => {
      loadSessionHistory(patientUserId);
    }, 10000); // 10 seconds

    return () => {
      clearInterval(pollingInterval);
    };
  }, [patient, loadSessionHistory]);

  // Get patient's AI consultation sessions from store
  // IMPORTANT: Use userId to match sessions created with Cognito userId
  const patientSessions = patient ?
    getPatientSessions(patient.userId || patient.patient_number || patient.patientNumber || '') :
    [];

  const handleExportConsultation = (consultationId: string) => {
    // PDF 내보내기 기능 - 추후 구현
  };

  const handleDeletePatient = async () => {
    if (!patient || !idToken) {
      toast.error('환자 정보 또는 인증 정보가 없습니다.');
      return;
    }

    const patientNumber = patient.patientNumber || patient.patient_number;
    if (!patientNumber) {
      toast.error('환자 번호가 없습니다.');
      return;
    }

    setIsDeleting(true);
    try {
      await patientApi.deletePatient(patientNumber, idToken);
      toast.success('환자가 삭제되었습니다.');
      router.push('/doctor/patients');
    } catch (error: any) {
      toast.error(error.message || '환자 삭제에 실패했습니다.');
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  if (isLoading) {
    return (
      <ProtectedRoute requireAuth={true} requireRole="doctor">
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 flex items-center justify-center">
          <div className="flex flex-col items-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mb-4"></div>
            <p className="text-gray-600">환자 정보를 불러오는 중...</p>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  if (!patient) {
    return (
      <ProtectedRoute requireAuth={true} requireRole="doctor">
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 flex items-center justify-center">
          <div className="text-center">
            <AlertCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 text-lg mb-4">환자 정보를 찾을 수 없습니다</p>
            <button
              onClick={() => router.back()}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              돌아가기
            </button>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute requireAuth={true} requireRole="doctor">
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50">
        {/* 상단 헤더 */}
        <div className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => router.back()}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">환자 상세 정보</h1>
                  <p className="text-gray-600">{patient.fullName || patient.patient_name} 님의 상담 기록</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowDeleteModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  환자 삭제
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 환자 기본 정보 카드 */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                  <User className="w-8 h-8 text-blue-600" />
                </div>
                <div>
                  <p className="text-xl font-bold text-gray-900">{patient.fullName || patient.patient_name}</p>
                  <p className="text-gray-600">{patient.age}세 ({patient.birthDate || patient.birth_date}) {patient.gender}</p>
                </div>
              </div>
              
              <div>
                <p className="text-sm text-gray-500 mb-1">총 상담 횟수</p>
                <p className="text-2xl font-bold text-gray-900">{patient.totalConsultations || 0}회</p>
              </div>

              <div>
                <p className="text-sm text-gray-500 mb-1">마지막 상담</p>
                <p className="text-lg font-semibold text-gray-900">{patient.lastConsultation || '-'}</p>
              </div>

              <div>
                <p className="text-sm text-gray-500 mb-1">담당 시작일</p>
                <p className="text-lg font-semibold text-gray-900">{formatDate(patient.assignedDate || patient.created_at)}</p>
              </div>
            </div>
          </div>

          {/* 탭 네비게이션 */}
          <div className="bg-white rounded-xl shadow-lg overflow-hidden">
            <div className="border-b border-gray-200">
              <div className="flex">
                <button
                  onClick={() => setSelectedTab('info')}
                  className={`px-6 py-4 font-medium transition-colors ${
                    selectedTab === 'info'
                      ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-500'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <User className="inline-block w-5 h-5 mr-2" />
                  환자 정보
                </button>
                <button
                  onClick={() => setSelectedTab('ai-consultations')}
                  className={`px-6 py-4 font-medium transition-colors ${
                    selectedTab === 'ai-consultations'
                      ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-500'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <TrendingUp className="inline-block w-5 h-5 mr-2" />
                  AI 상담 진행도
                </button>
              </div>
            </div>

            <div className="p-6">
              {/* 상담 이력 탭 */}
              {selectedTab === 'consultations' && (
                <div className="space-y-4">
                  {patient.consultationHistory?.map((consultation: any) => (
                    <div
                      key={consultation.id}
                      className="border border-gray-200 rounded-lg overflow-hidden"
                    >
                      <div
                        className="p-4 bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors"
                        onClick={() => setSelectedConsultation(
                          selectedConsultation === consultation.id ? null : consultation.id
                        )}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="flex items-center gap-3 mb-2">
                              <p className="font-semibold text-gray-900">{consultation.date}</p>
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                <CheckCircle className="w-3 h-3 mr-1" />
                                완료
                              </span>
                              <span className="text-sm text-gray-500">
                                <Clock className="inline-block w-4 h-4 mr-1" />
                                {consultation.duration}
                              </span>
                            </div>
                            <p className="text-gray-700">{consultation.summary}</p>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleExportConsultation(consultation.id);
                            }}
                            className="p-2 hover:bg-white rounded-lg transition-colors"
                          >
                            <Download className="w-5 h-5 text-gray-600" />
                          </button>
                        </div>
                      </div>
                      
                      {selectedConsultation === consultation.id && (
                        <div className="p-4 border-t border-gray-200">
                          <div className="mb-4">
                            <h4 className="font-semibold text-gray-900 mb-3">대화 내용</h4>
                            <div className="space-y-3">
                              {consultation.transcript.map((message: any, idx: number) => (
                                <div
                                  key={idx}
                                  className={`p-3 rounded-lg ${
                                    message.role === 'patient'
                                      ? 'bg-blue-50 ml-8'
                                      : 'bg-gray-50 mr-8'
                                  }`}
                                >
                                  <p className="text-sm font-medium text-gray-600 mb-1">
                                    {message.role === 'patient' ? '환자' : 'AI 상담사'}
                                  </p>
                                  <p className="text-gray-800">{message.content}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                          
                          <div>
                            <h4 className="font-semibold text-gray-900 mb-3">권장 사항</h4>
                            <ul className="space-y-2">
                              {consultation.recommendations.map((rec: any, idx: number) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <CheckCircle className="w-5 h-5 text-green-500 mt-0.5" />
                                  <span className="text-gray-700">{rec}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* 환자 정보 탭 */}
              {selectedTab === 'info' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">기본 정보</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 bg-blue-50 border-2 border-blue-200 rounded-lg">
                        <p className="text-sm text-blue-600 font-medium mb-1">환자번호 (ID)</p>
                        <p className="text-lg font-bold text-blue-900 font-mono tracking-wider">{patient.patientNumber || patient.patient_number}</p>
                      </div>
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-500 mb-1">나이/성별</p>
                        <p className="font-medium text-gray-900">{patient.age}세 ({patient.birthDate || patient.birth_date}) {patient.gender}</p>
                      </div>
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-500 mb-1">연락처</p>
                        <p className="font-medium text-gray-900">{patient.phoneNumber || patient.phone_number || '-'}</p>
                      </div>
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-500 mb-1">주소</p>
                        <p className="font-medium text-gray-900">{patient.address || '-'}</p>
                      </div>
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-500 mb-1">등록일</p>
                        <p className="font-medium text-gray-900">{formatDate(patient.registrationDate || patient.created_at)}</p>
                      </div>
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-500 mb-1">담당 시작일</p>
                        <p className="font-medium text-gray-900">{formatDate(patient.assignedDate || patient.created_at)}</p>
                      </div>
                    </div>
                  </div>

                  {/* 응급 연락처 */}
                  {(patient.emergency_contact || patient.emergencyContact) && (
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">응급 연락처</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 bg-gray-50 rounded-lg">
                          <p className="text-sm text-gray-500 mb-1">보호자 이름</p>
                          <p className="font-medium text-gray-900">
                            {(patient.emergency_contact as any)?.name || (typeof patient.emergencyContact === 'object' && patient.emergencyContact !== null ? (patient.emergencyContact as any).name : patient.emergencyContact) || '-'}
                          </p>
                        </div>
                        <div className="p-4 bg-gray-50 rounded-lg">
                          <p className="text-sm text-gray-500 mb-1">보호자 연락처</p>
                          <p className="font-medium text-gray-900">
                            {(patient.emergency_contact as any)?.phone_number || (patient.emergency_contact as any)?.phoneNumber || (typeof patient.emergencyContact === 'object' && patient.emergencyContact !== null ? (patient.emergencyContact as any).phoneNumber : undefined) || '-'}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 수술 정보 */}
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">수술 정보</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-500 mb-1">수술 부위</p>
                        <p className="font-medium text-gray-900">
                          {patient.diagnosis?.surgery_eye === 'left' ? '좌안 (왼쪽)' :
                           patient.diagnosis?.surgery_eye === 'right' ? '우안 (오른쪽)' :
                           patient.diagnosis?.surgery_eye === 'both' ? '양안 (양쪽)' : '-'}
                        </p>
                      </div>
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-500 mb-1">수술 날짜</p>
                        <p className="font-medium text-gray-900">{patient.surgery_date ? formatDate(patient.surgery_date) : '-'}</p>
                      </div>
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-500 mb-1">수술 시간</p>
                        <p className="font-medium text-gray-900">{patient.surgery_time || '-'}</p>
                      </div>
                    </div>
                  </div>

                  {/* 진단 정보 */}
                  {patient.diagnosis?.diagnosisCategories && (
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">진단 정보</h3>
                      <div className="space-y-4">
                        {Object.entries(patient.diagnosis.diagnosisCategories).map(([category, items]: [string, any]) => (
                          items && Array.isArray(items) && items.length > 0 && (
                            <div key={category} className="bg-gray-50 rounded-lg p-4">
                              <h4 className="text-sm font-semibold text-gray-700 mb-2">{category}</h4>
                              <div className="flex flex-wrap gap-2">
                                {items.map((item: string, idx: number) => (
                                  <span key={idx} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                                    {item}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 병력 - 데이터가 있을 때만 표시 */}
                  {(patient.medical_history || patient.medicalHistory) && (
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">병력</h3>
                      <div className="bg-gray-50 rounded-lg p-4">
                        <p className="text-gray-700 whitespace-pre-wrap">
                          {patient.medical_history || patient.medicalHistory}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* 알레르기 정보 - 데이터가 있을 때만 표시 */}
                  {(patient.allergies && (Array.isArray(patient.allergies) ? patient.allergies.length > 0 : true)) && (
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">알레르기 정보</h3>
                      <div className="bg-gray-50 rounded-lg p-4">
                        <p className="text-gray-700">
                          {Array.isArray(patient.allergies) ? patient.allergies.join(', ') : patient.allergies}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* 복용 중인 약물 - 데이터가 있을 때만 표시 */}
                  {(patient.medications && (Array.isArray(patient.medications) ? patient.medications.length > 0 : true)) && (
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">복용 중인 약물</h3>
                      <div className="bg-gray-50 rounded-lg p-4">
                        <p className="text-gray-700">
                          {Array.isArray(patient.medications) ? patient.medications.join(', ') : patient.medications}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* GPT-5 생성 AI 종합 소견 (실제 데이터) */}
                  <div className="border-t border-gray-200 pt-6">
                    <AISummarySection
                      summary={patient.ai_summary || patient.aiSummary || null}
                      isLoading={isLoading}
                      isGenerating={isGeneratingAI}
                    />
                  </div>

                  {/* AI 생성 진단 내용 */}
                  {patient.aiDiagnosis && (
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">
                        AI 진단 분석 결과
                      </h3>

                      {/* 요약 */}
                      <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border-l-4 border-blue-500 p-4 rounded-lg mb-6">
                        <p className="text-gray-800 font-medium">{patient.aiDiagnosis.summary}</p>
                      </div>

                    {/* 진단 상세 */}
                    <div className="space-y-6">
                      {patient.aiDiagnosis.conditions.map((condition: any, idx: number) => (
                        <div key={idx} className="bg-white border border-gray-200 rounded-lg p-5 shadow-sm">
                          <div className="flex items-start justify-between mb-3">
                            <h4 className="text-base font-semibold text-gray-900">{condition.title}</h4>
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                              condition.severity === '초기' ? 'bg-green-100 text-green-800' :
                              condition.severity === '주의' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              {condition.severity}
                            </span>
                          </div>
                          <p className="text-gray-700 mb-4 leading-relaxed">{condition.description}</p>
                          <div className="border-t border-gray-100 pt-3">
                            <p className="text-sm font-medium text-gray-600 mb-2">권장사항</p>
                            <ul className="space-y-1">
                              {condition.recommendations.map((rec: any, recIdx: number) => (
                                <li key={recIdx} className="flex items-start gap-2 text-sm text-gray-700">
                                  <CheckCircle className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                                  <span>{rec}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      ))}

                      {/* 수술 고려사항 */}
                      <div className="bg-purple-50 border border-purple-200 rounded-lg p-5">
                        <h4 className="text-base font-semibold text-purple-900 mb-2">
                          {patient.aiDiagnosis.surgeryConsideration.title}
                        </h4>
                        <p className="text-sm text-purple-800 mb-4">
                          {patient.aiDiagnosis.surgeryConsideration.currentStatus}
                        </p>

                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <p className="text-sm font-medium text-purple-900 mb-2">수술 적응증</p>
                            <ul className="space-y-1">
                              {patient.aiDiagnosis.surgeryConsideration.indications.map((ind: any, idx: number) => (
                                <li key={idx} className="flex items-start gap-2 text-sm text-purple-700">
                                  <span className="text-purple-500">•</span>
                                  <span>{ind}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-purple-900 mb-2">특별 고려사항</p>
                            <ul className="space-y-1">
                              {patient.aiDiagnosis.surgeryConsideration.specialConsiderations.map((cons: any, idx: number) => (
                                <li key={idx} className="flex items-start gap-2 text-sm text-purple-700">
                                  <span className="text-purple-500">•</span>
                                  <span>{cons}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>

                      {/* 추적 관찰 계획 */}
                      <div className="bg-green-50 border border-green-200 rounded-lg p-5">
                        <h4 className="text-base font-semibold text-green-900 mb-4">
                          {patient.aiDiagnosis.followUp.title}
                        </h4>

                        <div className="space-y-3 mb-4">
                          {patient.aiDiagnosis.followUp.schedule.map((sched: any, idx: number) => (
                            <div key={idx} className="bg-white rounded-lg p-3">
                              <p className="font-medium text-green-900 mb-2">{sched.period}</p>
                              <ul className="space-y-1">
                                {sched.items.map((item: any, itemIdx: number) => (
                                  <li key={itemIdx} className="flex items-start gap-2 text-sm text-gray-700">
                                    <Calendar className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>

                        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                          <p className="font-medium text-red-900 mb-2 flex items-center gap-2">
                            <AlertCircle className="w-4 h-4" />
                            응급 증상 (즉시 내원 필요)
                          </p>
                          <ul className="space-y-1">
                            {patient.aiDiagnosis.followUp.emergencySymptoms.map((symptom: any, idx: number) => (
                              <li key={idx} className="text-sm text-red-700 flex items-start gap-2">
                                <span className="text-red-500">⚠️</span>
                                <span>{symptom}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                    </div>
                  )}
                </div>
              )}

              {/* AI 상담 진행도 탭 */}
              {selectedTab === 'ai-consultations' && (
                <div className="space-y-6">
                  {patientSessions.length === 0 ? (
                    <div className="text-center py-16">
                      <div className="text-6xl mb-4">📋</div>
                      <p className="text-gray-500 text-lg">아직 AI 상담 이력이 없습니다</p>
                      <p className="text-gray-400 text-sm mt-2">환자가 상담을 시작하면 여기에 표시됩니다</p>
                    </div>
                  ) : (
                    <>
                      {/* Current Session Summary */}
                      {patientSessions.filter(s => s.status === 'in_progress').map(session => (
                        <div key={session.sessionId} className="bg-gradient-to-r from-blue-50 to-cyan-50 border-l-4 border-blue-500 rounded-lg p-6">
                          <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-bold text-gray-900">현재 진행중인 상담</h3>
                            <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold">
                              진행중
                            </span>
                          </div>

                          <div className="grid grid-cols-3 gap-4 mb-6">
                            <div className="bg-white rounded-lg p-4 text-center">
                              <p className="text-2xl font-bold text-blue-600">{session.completedSteps.length} / 5</p>
                              <p className="text-sm text-gray-600 mt-1">완료 단계</p>
                            </div>
                            <div className="bg-white rounded-lg p-4 text-center">
                              <p className="text-2xl font-bold text-purple-600">{session.qaHistory.length}</p>
                              <p className="text-sm text-gray-600 mt-1">질문 수</p>
                            </div>
                            <div className="bg-white rounded-lg p-4 text-center">
                              <p className="text-2xl font-bold text-green-600">{session.completionPercentage}%</p>
                              <p className="text-sm text-gray-600 mt-1">완료율</p>
                            </div>
                          </div>

                          <div className="mb-4">
                            <p className="text-sm text-gray-600 mb-2">진행 상태</p>
                            <StepProgressBar
                              completedSteps={session.completedSteps}
                              currentStep={session.currentStepId}
                              totalSteps={5}
                              showLabels={true}
                              stepTitles={stepData.map(s => s.title)}
                            />
                          </div>
                        </div>
                      ))}

                      {/* Session History */}
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                          <Clock className="w-5 h-5 text-blue-500" />
                          상담 세션 이력 ({patientSessions.length}개)
                        </h3>
                        <div className="space-y-6">
                          {patientSessions.map((session, index) => (
                            <div key={session.sessionId} className="bg-gradient-to-br from-white to-gray-50 border-2 border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
                              {/* Header */}
                              <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-200">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white font-bold">
                                    #{index + 1}
                                  </div>
                                  <div>
                                    <p className="text-sm font-semibold text-gray-900">
                                      {new Date(session.startedAt).toLocaleDateString('ko-KR', {
                                        year: 'numeric',
                                        month: 'long',
                                        day: 'numeric'
                                      })}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                      {new Date(session.startedAt).toLocaleTimeString('ko-KR', {
                                        hour: '2-digit',
                                        minute: '2-digit'
                                      })}
                                      {session.completedAt && (
                                        <> ~ {new Date(session.completedAt).toLocaleTimeString('ko-KR', {
                                          hour: '2-digit',
                                          minute: '2-digit'
                                        })}</>
                                      )}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex flex-col items-end gap-2">
                                  <span className={`px-4 py-1.5 rounded-full text-xs font-bold ${
                                    session.status === 'completed' ? 'bg-green-100 text-green-700 border border-green-300' :
                                    session.status === 'in_progress' ? 'bg-blue-100 text-blue-700 border border-blue-300' :
                                    'bg-gray-100 text-gray-600 border border-gray-300'
                                  }`}>
                                    {session.status === 'completed' ? '✓ 완료' :
                                     session.status === 'in_progress' ? '⟳ 진행중' : '⏸ 중단'}
                                  </span>
                                  <span className="text-xs text-gray-500">
                                    진행률 {session.completionPercentage || 0}%
                                  </span>
                                </div>
                              </div>

                              {/* Step Progress */}
                              <div className="mb-5">
                                <div className="flex items-center justify-between mb-2">
                                  <span className="text-xs font-medium text-gray-600">단계 진행</span>
                                  <span className="text-xs text-gray-500">{session.completedSteps.length} / 5 단계 완료</span>
                                </div>
                                <StepProgressBar
                                  completedSteps={session.completedSteps}
                                  currentStep={session.currentStepId}
                                  totalSteps={5}
                                  showLabels={false}
                                />
                              </div>

                              {/* Q&A History */}
                              {session.qaHistory.length > 0 && (
                                <div className="border-t border-gray-100 pt-4">
                                  <h4 className="font-semibold text-gray-900 mb-3">질문 이력 ({session.qaHistory.length}개)</h4>
                                  <div className="space-y-3 max-h-64 overflow-y-auto">
                                    {session.qaHistory.map((qa) => (
                                      <div key={qa.id} className="bg-gray-50 rounded-lg p-3">
                                        <div className="flex items-start gap-2 mb-2">
                                          <MessageSquare className="w-4 h-4 text-blue-500 mt-1 flex-shrink-0" />
                                          <div className="flex-1">
                                            <p className="font-medium text-gray-900 text-sm">{qa.questionText}</p>
                                            <p className="text-xs text-gray-500 mt-1">
                                              {new Date(qa.askedAt).toLocaleDateString('ko-KR', {
                                                month: 'short',
                                                day: 'numeric',
                                                hour: '2-digit',
                                                minute: '2-digit'
                                              })}
                                            </p>
                                          </div>
                                        </div>
                                        <div className="pl-6">
                                          <p className="text-sm text-gray-700 line-clamp-2">{qa.answerText}</p>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Video Progress - Table Format */}
                              {(() => {
                                // Convert videoProgress to entries for display
                                const videoProgressEntries: Array<[string, number]> = session.videoProgress && typeof session.videoProgress === 'object'
                                  ? (Array.isArray(session.videoProgress)
                                    ? session.videoProgress.map(vp => [`Step ${vp.stepId}`, vp.watchPercentage] as [string, number])
                                    : Object.entries(session.videoProgress as any).map(([k, v]) => [k, Number(v)] as [string, number]))
                                  : [];

                                return videoProgressEntries.length > 0 ? (
                                  <div className="border-t border-gray-100 pt-5 mt-4">
                                    <div className="flex items-center justify-between mb-4">
                                      <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                                        <Play className="w-4 h-4 text-blue-500" />
                                        영상 시청 기록
                                      </h4>
                                      <span className="text-xs text-gray-500">
                                        {videoProgressEntries.filter(([_, p]) => p >= 95).length} / {videoProgressEntries.length} 완료
                                      </span>
                                    </div>

                                    {/* Table Display */}
                                    <div className="overflow-x-auto">
                                      <table className="min-w-full border-collapse border border-gray-200">
                                        <thead>
                                          <tr className="bg-gradient-to-r from-blue-50 to-cyan-50">
                                            <th className="border border-gray-200 px-4 py-3 text-left text-sm font-semibold text-gray-700">
                                              영상 ID
                                            </th>
                                            <th className="border border-gray-200 px-4 py-3 text-left text-sm font-semibold text-gray-700">
                                              진행도
                                            </th>
                                            <th className="border border-gray-200 px-4 py-3 text-left text-sm font-semibold text-gray-700">
                                              시청률
                                            </th>
                                            <th className="border border-gray-200 px-4 py-3 text-center text-sm font-semibold text-gray-700">
                                              상태
                                            </th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {videoProgressEntries.map(([videoId, progress]: [string, number], index) => {
                                            const isCompleted = progress >= 95;
                                            const stepMatch = videoId.match(/step-(\d+)-part-(\d+)/);
                                            const displayLabel = stepMatch
                                              ? `Step ${stepMatch[1]} - Part ${stepMatch[2]}`
                                              : videoId;

                                            return (
                                              <tr
                                                key={videoId}
                                                className={`${
                                                  index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                                                } hover:bg-blue-50 transition-colors`}
                                              >
                                                {/* Video ID */}
                                                <td className="border border-gray-200 px-4 py-3 text-sm text-gray-900">
                                                  <div className="flex items-center gap-2">
                                                    <Play className="w-4 h-4 text-gray-400" />
                                                    <span className="font-medium">{displayLabel}</span>
                                                  </div>
                                                </td>

                                                {/* Progress Bar */}
                                                <td className="border border-gray-200 px-4 py-3">
                                                  <div className="flex items-center gap-3">
                                                    <div className="flex-1 bg-gray-200 rounded-full h-2 overflow-hidden">
                                                      <div
                                                        className={`h-full rounded-full transition-all ${
                                                          isCompleted
                                                            ? 'bg-gradient-to-r from-green-400 to-green-600'
                                                            : 'bg-gradient-to-r from-blue-400 to-blue-600'
                                                        }`}
                                                        style={{ width: `${Math.min(progress, 100)}%` }}
                                                      />
                                                    </div>
                                                  </div>
                                                </td>

                                                {/* Percentage */}
                                                <td className="border border-gray-200 px-4 py-3 text-sm">
                                                  <span className={`font-bold ${
                                                    isCompleted ? 'text-green-600' : 'text-blue-600'
                                                  }`}>
                                                    {Math.round(progress)}%
                                                  </span>
                                                </td>

                                                {/* Status */}
                                                <td className="border border-gray-200 px-4 py-3 text-center">
                                                  {isCompleted ? (
                                                    <div className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold">
                                                      <CheckCircle className="w-3 h-3" />
                                                      완료
                                                    </div>
                                                  ) : progress > 0 ? (
                                                    <div className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold">
                                                      <Play className="w-3 h-3" />
                                                      시청 중
                                                    </div>
                                                  ) : (
                                                    <div className="inline-flex items-center gap-1 px-3 py-1 bg-gray-100 text-gray-500 rounded-full text-xs">
                                                      미시청
                                                    </div>
                                                  )}
                                                </td>
                                              </tr>
                                            );
                                          })}
                                        </tbody>
                                      </table>
                                    </div>
                                  </div>
                                ) : null;
                              })()}
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 환자 삭제 확인 모달 */}
        <ConfirmModal
          isOpen={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          onConfirm={handleDeletePatient}
          title="환자 삭제"
          message={`정말로 '${patient?.fullName || patient?.patient_name}' 환자를 삭제하시겠습니까?\n\n삭제된 환자 정보와 모든 상담 기록은 복구할 수 없습니다.`}
          confirmText="삭제"
          cancelText="취소"
          type="error"
        />
      </div>
    </ProtectedRoute>
  );
}