'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import ProtectedRoute from '@/components/ProtectedRoute';
import useAuthStore from '@/stores/authStore';
import { useToast } from '@/hooks/useToast';
import { AISummarySection, PatientMedicalInfo } from '@/components/PatientProfile';
import { ConsultationHistoryList } from '@/components/ConsultationHistory/ConsultationHistoryList';
import { useConsultationStore } from '@/stores/consultationStore';
import type { PatientRecord, AISummary } from '@/types/patient';
import { generatePatientAISummary } from '@/lib/aiSummaryService';
import { ConsultationStatus } from '@/types/consultation';

export default function ProfilePage() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const toast = useToast();
  const { getPatientSessions, loadSessionHistory } = useConsultationStore();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phoneNumber: ''
  });
  const [patientData, setPatientData] = useState<PatientRecord | null>(null);
  const [aiSummary, setAISummary] = useState<AISummary | null>(null);
  const [loadingPatientData, setLoadingPatientData] = useState(false);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);

  useEffect(() => {
    if (user) {
      setFormData({
        fullName: user.fullName || '',
        email: user.email || '',
        phoneNumber: user.phoneNumber || ''
      });
    }
  }, [user]);

  useEffect(() => {
    async function loadPatientMedicalData() {
      if (!user || user.role !== 'patient') {
        return;
      }

      setLoadingPatientData(true);
      try {
        // Dynamically import patientApi to use authenticated API calls
        const { getPatientByUserId } = await import('@/lib/api/patientApi');
        const { idToken } = useAuthStore.getState();

        // Use user.userId (Cognito sub) to fetch patient record
        // Priority: userId > email > patientNumber
        const userId = user.userId || user.email || user.patientNumber;

        if (!userId || userId.trim() === '') {
          toast.warning('사용자 정보가 불완전합니다. 관리자에게 문의하세요.');
          setLoadingPatientData(false);
          return;
        }

        if (!idToken) {
          toast.error('인증 토큰이 없습니다. 다시 로그인해주세요.');
          setLoadingPatientData(false);
          return;
        }

        let backendPatient;
        try {
          backendPatient = await getPatientByUserId(userId, idToken);
        } catch (error: any) {
          // If patient not found by userId, try to link using patientNumber
          if (error.message?.includes('404') && user.patientNumber) {
            console.log('[Profile] Patient not found by userId, attempting to link using patientNumber:', user.patientNumber);

            const { linkUserToPatient, getPatient } = await import('@/lib/api/patientApi');

            try {
              // First verify patient exists with this patientNumber
              const existingPatient = await getPatient(user.patientNumber, idToken);

              // Link user_id to patient record
              await linkUserToPatient(user.patientNumber, userId, idToken);

              console.log('[Profile] Successfully linked user_id to patient record');
              toast.success('환자 정보가 연결되었습니다!');

              // Retry fetching patient by userId
              backendPatient = await getPatientByUserId(userId, idToken);
            } catch (linkError: any) {
              console.error('[Profile] Failed to link user_id:', linkError);
              throw error; // Re-throw original error
            }
          } else {
            throw error;
          }
        }

        // Transform snake_case backend data to camelCase frontend format
        const patientRecord: PatientRecord = {
          patient_number: backendPatient.patient_number,
          patient_name: backendPatient.patient_name,
          gender: backendPatient.gender,
          birth_date: backendPatient.birth_date,
          age: backendPatient.age,
          primary_doctor: backendPatient.primary_doctor,
          surgery_eye: backendPatient.surgery_eye,
          surgery_date: backendPatient.surgery_date,
          surgery_time: backendPatient.surgery_time || '',
          diagnosis: backendPatient.diagnosis,
          medical_history: backendPatient.medical_history || '',
          allergies: backendPatient.allergies || '',
          medications: backendPatient.medications || '',
          created_by_doctor: backendPatient.created_by_doctor,
          created_at: backendPatient.created_at,
          updated_at: backendPatient.updated_at,
          status: backendPatient.status,
          doctor_name: backendPatient.doctor_name,
          doctor_hospital: backendPatient.doctor_hospital,
          doctor_specialty: backendPatient.doctor_specialty
        };

        setPatientData(patientRecord);

        // Use existing AI summary from backend (GPT-5 generated)
        if (backendPatient.ai_summary) {
          setAISummary(backendPatient.ai_summary);
          setIsGeneratingAI(false);
        } else {
          // If no AI summary exists, generate it
          setIsGeneratingAI(true);

          // Call AI summary generation API
          generatePatientAISummary(patientRecord)
            .then((generated) => {
              setAISummary(generated);
              setIsGeneratingAI(false);
              toast.success('AI 종합 소견이 생성되었습니다!');
            })
            .catch((error) => {
              console.error('Failed to generate AI summary:', error);
              // Fallback summary is already handled in generatePatientAISummary
              setIsGeneratingAI(false);
            });
        }

      } catch (error: any) {
        if (error.message?.includes('404')) {
          toast.info('환자 정보가 아직 연결되지 않았습니다. 관리자에게 문의하세요.');
        } else {
          toast.error('환자 정보를 불러오는데 실패했습니다.');
        }
      } finally {
        setLoadingPatientData(false);
      }
    }

    loadPatientMedicalData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]); // toast는 안정적인 참조이므로 의존성에서 제외

  // AI 소견 생성 중일 때 polling으로 주기적 체크
  useEffect(() => {
    if (!isGeneratingAI || !user || user.role !== 'patient' || !patientData) {
      return;
    }

    const userId = user.userId || user.email || user.patientNumber;

    if (!userId) {
      console.error('No userId available for polling');
      return;
    }

    // 5초마다 AI 소견 생성 여부 체크
    const pollingInterval = setInterval(async () => {
      try {
        // Dynamically import patientApi for authenticated API calls
        const { getPatientByUserId } = await import('@/lib/api/patientApi');
        const { idToken } = useAuthStore.getState();

        if (!idToken) {
          console.error('No idToken available for polling');
          return;
        }

        const backendPatient = await getPatientByUserId(userId, idToken);

        // AI 소견이 생성되었으면 상태 업데이트 및 polling 중지
        if (backendPatient.ai_summary) {
          setAISummary(backendPatient.ai_summary);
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
  }, [isGeneratingAI, user, patientData, toast]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSave = async () => {
    setIsEditing(false);
    toast.success('프로필이 성공적으로 업데이트되었습니다.');
  };

  const handleChangePassword = () => {
    toast.info('비밀번호 변경 기능은 준비 중입니다. Cognito에서 비밀번호를 재설정할 수 있습니다.');
    // TODO: Implement password change via Cognito
    // Can redirect to Cognito Hosted UI or implement custom password change
  };

  const handleNotificationSettings = () => {
    toast.info('알림 설정 기능은 준비 중입니다.');
    // TODO: Implement notification preferences
  };

  const handleDeleteAccount = async () => {
    // 더 명확한 경고 메시지
    const confirmMessage = `계정 삭제 시 주의사항:

• 계정 삭제 시 모든 정보가 영구적으로 삭제됩니다
• 담당 환자 데이터는 보존되나, 더 이상 접근할 수 없습니다
• 삭제된 계정은 복구할 수 없습니다

정말로 계정을 삭제하시겠습니까?`;

    if (!confirm(confirmMessage)) {
      return;
    }

    try {
      // 실제 API 호출하여 계정 삭제
      const authApi = await import('@/lib/api/authApi');
      const { idToken } = useAuthStore.getState();

      if (!idToken) {
        toast.error('인증 토큰이 없습니다. 다시 로그인해주세요.');
        return;
      }

      await authApi.deleteAccount(idToken);

      // 성공 시 로그아웃 및 홈으로 이동
      logout();
      toast.success('계정이 성공적으로 삭제되었습니다.');
      router.push('/');
    } catch (error: any) {
      console.error('Account deletion error:', error);
      toast.error(error.message || '계정 삭제 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
    }
  };

  return (
    <ProtectedRoute requireAuth={true} requireRole="patient">
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 py-12 px-4">
        <div className="max-w-4xl mx-auto">
          {/* 페이지 헤더 */}
          <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
            <div className="mb-6">
              <h1 className="text-3xl font-bold text-gray-800">내 프로필</h1>
            </div>

            {/* 프로필 정보 */}
            <div className="space-y-6">
              {/* 기본 정보 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    이름
                  </label>
                  {isEditing ? (
                    <input
                      type="text"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  ) : (
                    <p className="text-lg text-gray-900">
                      {user?.role === 'patient' && patientData ? patientData.patient_name : user?.fullName}
                    </p>
                  )}
                </div>

                {/* 환자는 이메일 필드 숨김 */}
                {user?.role !== 'patient' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      이메일
                    </label>
                    {isEditing ? (
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        disabled // 이메일은 일반적으로 변경 불가
                      />
                    ) : (
                      <p className="text-lg text-gray-900">{user?.email}</p>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    휴대폰 번호
                  </label>
                  {isEditing ? (
                    <input
                      type="tel"
                      name="phoneNumber"
                      value={formData.phoneNumber}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  ) : (
                    <p className="text-lg text-gray-900">{user?.phoneNumber || '-'}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    회원 유형
                  </label>
                  <p className="text-lg text-gray-900">
                    {user?.role === 'patient' && '환자'}
                    {user?.role === 'doctor' && '의사'}
                    {user?.role === 'admin' && '관리자'}
                  </p>
                </div>
              </div>

              {/* 담당 의사 정보 (환자인 경우) */}
              {user?.role === 'patient' && patientData && (patientData.doctor_name || user?.assignedDoctorId) && (
                <div className="pt-6 border-t border-gray-200">
                  <h2 className="text-xl font-semibold text-gray-800 mb-4">담당 의사 정보</h2>
                  <div className="bg-blue-50 rounded-lg p-4">
                    {patientData.doctor_name ? (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <p className="text-sm text-gray-600 mb-1">담당 의사</p>
                            <p className="text-lg font-semibold text-gray-900">{patientData.doctor_name}</p>
                          </div>
                          {patientData.doctor_hospital && (
                            <div>
                              <p className="text-sm text-gray-600 mb-1">소속 병원</p>
                              <p className="text-lg font-semibold text-gray-900">{patientData.doctor_hospital}</p>
                            </div>
                          )}
                          {patientData.doctor_specialty && (
                            <div>
                              <p className="text-sm text-gray-600 mb-1">전문 분야</p>
                              <p className="text-lg font-semibold text-gray-900">{patientData.doctor_specialty}</p>
                            </div>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 mt-3">
                          * 상담 시 자동으로 담당 의사에게 연결됩니다.
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-gray-700">
                          담당 의사 ID: <span className="font-medium">{user.assignedDoctorId}</span>
                        </p>
                        <p className="text-sm text-gray-600 mt-2">
                          * 담당 의사가 배정되어 있습니다. 상담 시 자동으로 연결됩니다.
                        </p>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* 수정 모드 버튼 */}
              {isEditing && (
                <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
                  <button
                    onClick={() => setIsEditing(false)}
                    className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    취소
                  </button>
                  <button
                    onClick={handleSave}
                    className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                  >
                    저장
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* AI 종합 소견 섹션 (환자만 표시) */}
          {user?.role === 'patient' && (
            <AISummarySection
              summary={aiSummary}
              isLoading={loadingPatientData}
              isGenerating={isGeneratingAI}
            />
          )}

          {/* 환자 의료 정보 섹션 (환자만 표시) */}
          {user?.role === 'patient' && patientData && (
            <PatientMedicalInfo patient={patientData} />
          )}

          {/* AI 상담 이력 섹션 (환자만 표시) */}
          {user?.role === 'patient' && patientData && (
            <div className="bg-white rounded-xl shadow-lg p-6 mt-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">
                내 상담 이력
              </h2>
              <ConsultationHistoryList
                sessions={(() => {
                  const patientId = patientData.patient_number || user.patientNumber || user.userId;
                  const patientSessions = getPatientSessions(patientId);

                  // Convert ConsultationSession[] to ConsultationHistoryItem[]
                  return patientSessions.map(session => {
                    const duration = session.completedAt
                      ? Math.round((new Date(session.completedAt).getTime() - new Date(session.startedAt).getTime()) / 60000)
                      : 0;

                    return {
                      sessionId: session.sessionId,
                      startedAt: session.startedAt,
                      completedAt: session.completedAt,
                      status: session.status,
                      completionPercentage: session.completionPercentage,
                      stepsCompleted: session.completedSteps.length,
                      questionsAsked: session.qaHistory.length,
                      duration,
                      summary: session.aiSummary?.overview,
                      aiSummary: aiSummary, // Add AI summary from backend
                    };
                  });
                })()}
                onSelectSession={(sessionId) => {
                  // 상담 이력 상세 페이지로 이동 (향후 구현)
                  toast.info('상담 상세 페이지는 준비 중입니다.');
                }}
              />
            </div>
          )}

          {/* 추가 섹션들 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
            {/* 상담 기록 플레이스홀더 제거됨 - 위의 ConsultationHistoryList로 대체 */}

            {/* 계정 관리 */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">계정 관리</h2>
              <div className="space-y-3">
                <button
                  onClick={handleChangePassword}
                  className="w-full text-left px-4 py-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <span className="text-gray-700">비밀번호 변경</span>
                </button>
                <button
                  onClick={handleNotificationSettings}
                  className="w-full text-left px-4 py-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <span className="text-gray-700">알림 설정</span>
                </button>
                <button
                  onClick={handleDeleteAccount}
                  className="w-full text-left px-4 py-3 bg-red-50 rounded-lg hover:bg-red-100 transition-colors border border-red-200"
                >
                  <span className="text-red-600 font-medium">회원 탈퇴</span>
                </button>
              </div>
            </div>
          </div>

        </div>
      </div>
    </ProtectedRoute>
  );
}