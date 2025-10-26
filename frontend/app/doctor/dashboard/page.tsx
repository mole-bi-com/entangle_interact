'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ProtectedRoute from '@/components/ProtectedRoute';
import useAuthStore from '@/stores/authStore';
import { Users, FileText, Calendar, TrendingUp, ChevronRight, Clock, AlertCircle, CheckCircle, UserCircle, Trash2 } from 'lucide-react';
import { SkeletonDashboard } from '@/components/ui/Skeleton';
import { TodaysSurgerySchedule, HighRiskAlerts, RiskBadge, DiagnosisSummary } from '@/components/DoctorDashboard';
import { calculatePatientRisk, calculateDoctorStats } from '@/lib/patientUtils';
import * as patientApi from '@/lib/api/patientApi';
import * as authApi from '@/lib/api/authApi';
import type { DoctorStats } from '@/types/patient';
import { useConsultationStore } from '@/stores/consultationStore';
import ConfirmModal from '@/components/ConfirmModal';
import { useToast } from '@/hooks/useToast';

export default function DoctorDashboard() {
  const router = useRouter();
  const { user, idToken, logout } = useAuthStore();
  const { loadDoctorSessions, getDoctorSessions } = useConsultationStore();
  const toast = useToast();
  const [selectedTab, setSelectedTab] = useState<'overview' | 'profile'>('overview');
  const [isLoading, setIsLoading] = useState(true);
  const [patients, setPatients] = useState<patientApi.PatientRecord[]>([]);
  const [stats, setStats] = useState<DoctorStats | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    async function loadDashboardData() {
      if (!user || user.role !== 'doctor' || !idToken) {
        setIsLoading(false);
        return;
      }

      try {
        // Fetch real patient data from backend
        const doctorPatients = await patientApi.getDoctorPatients(user.userId, idToken);
        setPatients(doctorPatients);

        // Calculate statistics from real data
        const calculatedStats = {
          totalPatients: doctorPatients.length,
          todaySurgeries: doctorPatients.filter(p => {
            if (!p.surgeryDate) return false;
            const today = new Date().toISOString().split('T')[0];
            return p.surgeryDate === today;
          }).length,
          upcomingSurgeries: doctorPatients.filter(p => {
            if (!p.surgeryDate) return false;
            const surgeryDate = new Date(p.surgeryDate);
            const today = new Date();
            return surgeryDate > today;
          }).length,
          highRiskPatients: 0, // TODO: Implement risk calculation from diagnosis data
        };
        setStats(calculatedStats);

        // Load consultation sessions from backend (done in separate useEffect)

      } catch (error) {
        console.error('Failed to load dashboard data:', error);
        // 사용자에게 알림
        toast.error('대시보드 데이터를 불러오는데 실패했습니다. 페이지를 새로고침해주세요.');
        // Set empty state on error instead of mock data
        setPatients([]);
        setStats({
          totalPatients: 0,
          todaySurgeries: 0,
          upcomingSurgeries: 0,
          highRiskPatients: 0,
        });
      } finally {
        setIsLoading(false);
      }
    }

    loadDashboardData();
  }, [user?.userId, idToken]);

  // Load and poll doctor's consultation sessions
  useEffect(() => {
    if (!user || user.role !== 'doctor' || !user.userId) return;

    // Initial load
    loadDoctorSessions(user.userId);

    // Poll every 15 seconds for updates
    const pollingInterval = setInterval(() => {
      loadDoctorSessions(user.userId);
    }, 15000); // 15 seconds

    return () => {
      clearInterval(pollingInterval);
    };
  }, [user, loadDoctorSessions]);

  // Get consultation sessions for display
  const consultations = user?.userId ? getDoctorSessions(user.userId) : [];

  // Handle account deletion
  const handleDeleteAccount = async () => {
    if (!idToken) {
      toast.error('인증 정보가 없습니다. 다시 로그인해주세요.');
      return;
    }

    setIsDeleting(true);
    try {
      await authApi.deleteAccount(idToken);
      toast.success('회원 탈퇴가 완료되었습니다.');
      logout();
      router.push('/');
    } catch (error: any) {
      console.error('Account deletion failed:', error);
      toast.error(error.message || '회원 탈퇴에 실패했습니다. 잠시 후 다시 시도해주세요.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <ProtectedRoute requireAuth={true} requireRole="doctor">
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50">
        {/* 헤더 */}
        <div className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-0">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">의사 대시보드</h1>
                <p className="text-sm sm:text-base text-gray-600 mt-1">
                  {user?.fullName} 선생님, {user?.hospital}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xs sm:text-sm text-gray-500">오늘 날짜</p>
                <p className="text-sm sm:text-lg font-semibold text-gray-900">
                  {new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 탭 네비게이션 */}
        <div className="bg-white border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex space-x-4 sm:space-x-8 overflow-x-auto">
              <button
                onClick={() => setSelectedTab('overview')}
                className={`py-3 sm:py-4 px-1 border-b-2 font-medium text-xs sm:text-sm whitespace-nowrap ${
                  selectedTab === 'overview'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                개요
              </button>
              <button
                onClick={() => setSelectedTab('profile')}
                className={`py-3 sm:py-4 px-1 border-b-2 font-medium text-xs sm:text-sm whitespace-nowrap ${
                  selectedTab === 'profile'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                프로필
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
          {isLoading ? (
            <SkeletonDashboard />
          ) : (
            <>
          {selectedTab === 'overview' && (
            <>
              {/* 통계 카드 */}
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 mb-6 sm:mb-8">
                <div className="bg-white rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6">
                  <div className="flex items-center justify-between mb-2">
                    <Users className="w-6 h-6 sm:w-8 sm:h-8 text-blue-500" />
                    <span className="text-xs sm:text-sm text-gray-500">전체</span>
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold text-gray-900">{stats?.totalPatients || 0}</p>
                  <p className="text-xs sm:text-sm text-gray-600 mt-1">담당 환자</p>
                </div>

                <div className="bg-white rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6">
                  <div className="flex items-center justify-between mb-2">
                    <Calendar className="w-6 h-6 sm:w-8 sm:h-8 text-green-500" />
                    <span className="text-xs sm:text-sm text-gray-500">오늘</span>
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold text-gray-900">{stats?.todaySurgeries || 0}</p>
                  <p className="text-xs sm:text-sm text-gray-600 mt-1">오늘 수술</p>
                </div>

                <div className="bg-white rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6">
                  <div className="flex items-center justify-between mb-2">
                    <TrendingUp className="w-6 h-6 sm:w-8 sm:h-8 text-purple-500" />
                    <span className="text-xs sm:text-sm text-gray-500">예정</span>
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold text-gray-900">{stats?.upcomingSurgeries || 0}</p>
                  <p className="text-xs sm:text-sm text-gray-600 mt-1">예정 수술</p>
                </div>

                <div className="bg-white rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6">
                  <div className="flex items-center justify-between mb-2">
                    <AlertCircle className="w-6 h-6 sm:w-8 sm:h-8 text-red-500" />
                    <span className="text-xs sm:text-sm text-gray-500">주의</span>
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold text-gray-900">{stats?.highRiskPatients || 0}</p>
                  <p className="text-xs sm:text-sm text-gray-600 mt-1">고위험 환자</p>
                </div>
              </div>

              {/* 오늘의 수술 일정 - NEW */}
              <TodaysSurgerySchedule patients={patients} />


              {/* 최근 상담 내역 */}
              <div className="bg-white rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6 mb-6 sm:mb-8">
                <div className="flex justify-between items-center mb-4 sm:mb-6">
                  <h2 className="text-lg sm:text-xl font-bold text-gray-900">최근 상담 내역</h2>
                  <Link href="/doctor/consultations" prefetch={false} className="text-sm sm:text-base text-blue-500 hover:text-blue-600 flex items-center">
                    전체 보기 <ChevronRight className="w-3 h-3 sm:w-4 sm:h-4 ml-1" />
                  </Link>
                </div>

                <div className="space-y-3 sm:space-y-4">
                  {consultations.length === 0 ? (
                    <div className="text-center py-8">
                      <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500">최근 상담 내역이 없습니다</p>
                      <p className="text-sm text-gray-400 mt-1">환자 상담이 완료되면 여기에 표시됩니다</p>
                    </div>
                  ) : (
                    consultations.map((consultation) => {
                      const patient = patients.find(p => (p.patient_number || p.patientNumber) === consultation.patientId);
                      const patientName = patient?.patient_name || patient?.fullName || 'Unknown';
                      const date = new Date(consultation.startedAt).toLocaleDateString('ko-KR');
                      const summary = consultation.aiSummary?.overview || `진행률: ${consultation.completionPercentage}%`;

                      return (
                        <div key={consultation.sessionId} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                          <div className="flex items-center gap-3 sm:gap-4 mb-2 sm:mb-0">
                            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                              <span className="text-blue-600 font-semibold text-sm sm:text-base">{patientName[0]}</span>
                            </div>
                            <div className="flex-1">
                              <p className="font-semibold text-gray-900 text-sm sm:text-base">{patientName}</p>
                              <p className="text-xs sm:text-sm text-gray-600">{summary}</p>
                            </div>
                          </div>
                          <div className="text-left sm:text-right pl-11 sm:pl-0">
                            <p className="text-xs sm:text-sm text-gray-500">{date}</p>
                            {consultation.status === 'completed' ? (
                              <span className="inline-flex items-center gap-1 text-green-600 text-xs sm:text-sm">
                                <CheckCircle className="w-3 h-3 sm:w-4 sm:h-4" /> 완료
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-orange-600 text-xs sm:text-sm">
                                <Clock className="w-3 h-3 sm:w-4 sm:h-4" /> 검토 필요
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* 고위험 환자 알림 - NEW */}
              <HighRiskAlerts patients={patients} />
            </>
          )}

          {selectedTab === 'profile' && (
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center">
                  <UserCircle className="w-10 h-10 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">의사 프로필</h2>
                  <p className="text-sm text-gray-500">등록된 정보를 확인할 수 있습니다</p>
                </div>
              </div>

              <div className="space-y-6">
                {/* 기본 정보 */}
                <div className="border-b border-gray-200 pb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">기본 정보</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <label className="text-sm font-medium text-gray-500 block mb-1">이름</label>
                      <p className="text-base text-gray-900 font-medium">{user?.fullName || '-'}</p>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <label className="text-sm font-medium text-gray-500 block mb-1">이메일</label>
                      <p className="text-base text-gray-900 font-medium">{user?.email || '-'}</p>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <label className="text-sm font-medium text-gray-500 block mb-1">전화번호</label>
                      <p className="text-base text-gray-900 font-medium">{user?.phoneNumber || '-'}</p>
                    </div>
                  </div>
                </div>

                {/* 의료 정보 */}
                <div className="border-b border-gray-200 pb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">의료 정보</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <label className="text-sm font-medium text-gray-500 block mb-1">의사 면허 번호</label>
                      <p className="text-base text-gray-900 font-medium">{user?.licenseNumber || '-'}</p>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <label className="text-sm font-medium text-gray-500 block mb-1">소속 병원</label>
                      <p className="text-base text-gray-900 font-medium">{user?.hospital || '-'}</p>
                    </div>
                  </div>
                </div>

                {/* 아바타 설정 */}
                {user?.avatarConfig && (
                  <div className="border-b border-gray-200 pb-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">아바타 설정</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <label className="text-sm font-medium text-gray-500 block mb-1">아바타 이름</label>
                        <p className="text-base text-gray-900 font-medium">{user.avatarConfig.avatarName || '-'}</p>
                      </div>
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <label className="text-sm font-medium text-gray-500 block mb-1">전문 분야</label>
                        <p className="text-base text-gray-900 font-medium">{user.avatarConfig.specialty || '-'}</p>
                      </div>
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <label className="text-sm font-medium text-gray-500 block mb-1">음성 ID</label>
                        <p className="text-base text-gray-900 font-mono text-sm">{user.avatarConfig.voiceId || '-'}</p>
                      </div>
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <label className="text-sm font-medium text-gray-500 block mb-1">음성 감정</label>
                        <p className="text-base text-gray-900 font-medium">{user.avatarConfig.voiceEmotion || '-'}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* 회원 탈퇴 */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">회원 탈퇴</h3>
                  <div className="bg-red-50 border border-red-200 p-4 rounded-lg">
                    <div className="flex items-start gap-3 mb-4">
                      <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-sm text-red-900 font-medium mb-1">회원 탈퇴 시 주의사항</p>
                        <ul className="text-sm text-red-700 space-y-1 list-disc list-inside">
                          <li>계정 삭제 시 모든 정보가 영구적으로 삭제됩니다</li>
                          <li>담당 환자 데이터는 보존되나, 더 이상 접근할 수 없습니다</li>
                          <li>삭제된 계정은 복구할 수 없습니다</li>
                        </ul>
                      </div>
                    </div>
                    <button
                      onClick={() => setShowDeleteModal(true)}
                      disabled={isDeleting}
                      className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white font-semibold rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                    >
                      <Trash2 className="w-4 h-4" />
                      {isDeleting ? '처리 중...' : '회원 탈퇴'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
            </>
          )}
        </div>

        {/* 회원 탈퇴 확인 모달 */}
        <ConfirmModal
          isOpen={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          onConfirm={handleDeleteAccount}
          title="회원 탈퇴"
          message={`정말로 탈퇴하시겠습니까?\n\n계정 삭제 시 모든 정보가 영구적으로 삭제되며,\n이 작업은 되돌릴 수 없습니다.`}
          confirmText="탈퇴하기"
          cancelText="취소"
          type="error"
        />
      </div>
    </ProtectedRoute>
  );
}
