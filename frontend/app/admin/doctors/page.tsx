'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import useAuthStore from '@/stores/authStore';
import { useToastStore } from '@/stores/toastStore';
import * as adminApi from '@/lib/api/adminApi';
import { Users, Search, Filter, ChevronLeft, UserPlus, Shield, Check, X, Eye, Edit, Hospital, Award, Calendar, Settings } from 'lucide-react';

export default function AdminDoctorsPage() {
  const { user, accessToken } = useAuthStore();
  const { addToast } = useToastStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'pending' | 'rejected'>('all');
  const [doctors, setDoctors] = useState<adminApi.User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showApprovalModal, setShowApprovalModal] = useState<{doctorId: string, action: 'approve' | 'reject'} | null>(null);

  // Load doctors from API
  const loadDoctors = async () => {
    if (!accessToken) return;

    try {
      setIsLoading(true);
      const allDoctors = await adminApi.getAllUsers(accessToken, 'doctor');
      setDoctors(allDoctors);
    } catch (error: any) {
      addToast(error.message || '의사 목록을 불러오는데 실패했습니다.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDoctors();
  }, [accessToken]);

  const filteredDoctors = doctors.filter(d => {
    const matchesSearch = d.fullName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         d.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (d.hospital && d.hospital.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus = filterStatus === 'all' || 
                          (filterStatus === 'rejected' && d.status === 'suspended') ||
                          d.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const pendingDoctors = doctors.filter(d => d.status === 'pending');
  const pendingAvatars = doctors.filter(d => !d.avatarConfig && d.status === 'active');

  const getStatusBadgeColor = (status?: string) => {
    switch(status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'suspended': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getAvatarStatusBadgeColor = (avatarConfig: any) => {
    if (avatarConfig) return 'bg-blue-100 text-blue-800';
    return 'bg-gray-100 text-gray-800';
  };

  const getStatusLabel = (status?: string) => {
    switch(status) {
      case 'active': return '활성';
      case 'pending': return '승인 대기';
      case 'suspended': return '거부됨';
      default: return '활성';
    }
  };

  const getAvatarStatusLabel = (avatarConfig: any) => {
    if (avatarConfig) return '설정됨';
    return '미설정';
  };

  const handleApproveDoctor = async (doctorId: string) => {
    if (!accessToken) {
      addToast('로그인이 필요합니다.', 'error');
      return;
    }

    try {
      await adminApi.updateDoctorStatus(doctorId, 'active', accessToken);
      addToast('의사 계정이 승인되었습니다.', 'success');
      loadDoctors();
    } catch (error: any) {
      addToast(error.message || '승인 처리에 실패했습니다.', 'error');
    }
    setShowApprovalModal(null);
  };

  const handleRejectDoctor = async (doctorId: string, reason?: string) => {
    if (!accessToken) {
      addToast('로그인이 필요합니다.', 'error');
      return;
    }

    try {
      await adminApi.updateDoctorStatus(doctorId, 'suspended', accessToken, reason);
      addToast('의사 계정이 거부되었습니다.', 'success');
      loadDoctors();
    } catch (error: any) {
      addToast(error.message || '거부 처리에 실패했습니다.', 'error');
    }
    setShowApprovalModal(null);
  };

  const getPatientCount = (doctor: adminApi.User) => {
    return doctor.assignedPatients?.length || 0;
  };

  const formatDate = (dateString?: string | null) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('ko-KR');
  };

  return (
    <ProtectedRoute requireAuth={true} requireRole="admin">
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
        {/* 헤더 */}
        <div className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-4">
                <Link href="/admin" className="text-gray-500 hover:text-gray-700">
                  <ChevronLeft className="w-6 h-6" />
                </Link>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">의사 관리</h1>
                  <p className="text-gray-600 mt-1">
                    전체 {doctors.length}명의 의사
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* 승인 대기 알림 */}
          {(pendingDoctors.length > 0 || pendingAvatars.length > 0) && (
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-6 mb-6">
              <h3 className="text-lg font-semibold text-orange-800 mb-3">승인 필요</h3>
              <div className="space-y-2">
                {pendingDoctors.length > 0 && (
                  <p className="text-orange-800">
                    • {pendingDoctors.length}명의 의사 계정이 승인 대기 중입니다
                  </p>
                )}
                {pendingAvatars.length > 0 && (
                  <p className="text-orange-800">
                    • {pendingAvatars.length}명의 의사가 아바타 설정이 필요합니다
                  </p>
                )}
              </div>
            </div>
          )}

          {/* 검색 및 필터 */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="flex gap-4 flex-wrap">
              <div className="flex-1 min-w-[300px]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="이름, 이메일 또는 병원명으로 검색..."
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Filter className="w-5 h-5 text-gray-500" />
                <select
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as any)}
                >
                  <option value="all">모든 상태</option>
                  <option value="active">활성</option>
                  <option value="pending">승인 대기</option>
                  <option value="rejected">거부됨</option>
                </select>
              </div>
            </div>
          </div>

          {/* 의사 테이블 */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      의사 정보
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      병원/전문분야
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      상태
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      아바타
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      환자 수
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      가입일
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      작업
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredDoctors.map((doctor) => (
                    <tr key={doctor.userId} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">{doctor.fullName}</div>
                          <div className="text-sm text-gray-500">{doctor.email}</div>
                          {doctor.licenseNumber && (
                            <div className="text-xs text-gray-400">면허: {doctor.licenseNumber}</div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          {doctor.hospital && (
                            <div className="text-sm text-gray-900 flex items-center gap-1">
                              <Hospital className="w-4 h-4 text-gray-400" />
                              {doctor.hospital}
                            </div>
                          )}
                          {doctor.specialty && (
                            <div className="text-sm text-gray-500">{doctor.specialty}</div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeColor(doctor.status)}`}>
                          {getStatusLabel(doctor.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getAvatarStatusBadgeColor(doctor.avatarConfig)}`}>
                          {getAvatarStatusLabel(doctor.avatarConfig)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {getPatientCount(doctor)}명
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(doctor.createdAt)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex justify-end gap-2">
                          <Link 
                            href={`/admin/doctors/${doctor.userId}/avatar`}
                            className="text-purple-600 hover:text-purple-900" 
                            title="아바타 설정"
                          >
                            <Settings className="w-4 h-4" />
                          </Link>
                          {doctor.status === 'pending' && (
                            <>
                              <button 
                                onClick={() => setShowApprovalModal({doctorId: doctor.userId, action: 'approve'})}
                                className="text-green-600 hover:text-green-900" 
                                title="승인"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button 
                                onClick={() => setShowApprovalModal({doctorId: doctor.userId, action: 'reject'})}
                                className="text-red-600 hover:text-red-900" 
                                title="거부"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </>
                          )}
                          {doctor.status === 'suspended' && (
                            <button 
                              onClick={() => handleApproveDoctor(doctor.userId)}
                              className="text-green-600 hover:text-green-900" 
                              title="재승인"
                            >
                              <Shield className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {filteredDoctors.length === 0 && (
            <div className="bg-white rounded-lg shadow p-12 text-center text-gray-500">
              검색 결과가 없습니다.
            </div>
          )}
        </div>

        {/* Approval/Rejection Modal */}
        {showApprovalModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen px-4">
              <div className="fixed inset-0 bg-black opacity-30" onClick={() => setShowApprovalModal(null)}></div>
              <div className="relative bg-white rounded-lg max-w-md w-full p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  {showApprovalModal.action === 'approve' ? '의사 계정 승인' : '의사 계정 거부'}
                </h3>
                
                {showApprovalModal.action === 'approve' ? (
                  <>
                    <p className="text-gray-600 mb-6">
                      이 의사 계정을 승인하시겠습니까? 승인 후 의사는 플랫폼의 모든 기능을 사용할 수 있습니다.
                    </p>
                    <div className="flex justify-end gap-3">
                      <button
                        onClick={() => setShowApprovalModal(null)}
                        className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                      >
                        취소
                      </button>
                      <button
                        onClick={() => handleApproveDoctor(showApprovalModal.doctorId)}
                        className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
                      >
                        승인
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-gray-600 mb-4">
                      이 의사 계정을 거부하시겠습니까? 거부된 계정은 플랫폼에 접근할 수 없습니다.
                    </p>
                    <textarea
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 mb-4"
                      rows={3}
                      placeholder="거부 사유를 입력하세요 (선택사항)"
                    />
                    <div className="flex justify-end gap-3">
                      <button
                        onClick={() => setShowApprovalModal(null)}
                        className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                      >
                        취소
                      </button>
                      <button
                        onClick={() => handleRejectDoctor(showApprovalModal.doctorId)}
                        className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
                      >
                        거부
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}