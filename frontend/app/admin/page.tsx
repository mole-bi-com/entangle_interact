'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import useAuthStore from '@/stores/authStore';
import { useToastStore } from '@/stores/toastStore';
import * as adminApi from '@/lib/api/adminApi';
import { Users, FileText, Activity, Settings, Database, Shield, TrendingUp, AlertCircle } from 'lucide-react';

export default function AdminDashboard() {
  const { user, accessToken } = useAuthStore();
  const { addToast } = useToastStore();
  const [selectedTab, setSelectedTab] = useState<'overview' | 'consultations' | 'settings'>('overview');
  const [isLoading, setIsLoading] = useState(true);

  // Stats will be calculated from actual data loaded from API
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalDoctors: 0,
    totalConsultations: 0,
    activeUsers: 0,
    pendingApprovals: 0,
    systemHealth: 100
  });

  // Load dashboard statistics from API
  useEffect(() => {
    const loadDashboardStats = async () => {
      if (!accessToken) {
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        // Fetch all users to calculate statistics
        const allUsers = await adminApi.getAllUsers(accessToken);

        // Calculate real statistics
        const totalUsers = allUsers.length;
        const doctors = allUsers.filter(u => u.role === 'doctor');
        const totalDoctors = doctors.length;
        const activeUsers = allUsers.filter(u => u.status === 'active').length;
        const pendingApprovals = doctors.filter(d => d.status === 'pending').length;

        setStats({
          totalUsers,
          totalDoctors,
          totalConsultations: 0, // TODO: Fetch from consultation service
          activeUsers,
          pendingApprovals,
          systemHealth: 100 // TODO: Calculate from system health metrics
        });
      } catch (error: any) {
        addToast(error.message || '대시보드 데이터를 불러오는데 실패했습니다.', 'error');
        // Keep stats at 0 on error
      } finally {
        setIsLoading(false);
      }
    };

    loadDashboardStats();
  }, [accessToken, addToast]);

  return (
    <ProtectedRoute requireAuth={true} requireRole="admin">
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
        {/* 헤더 */}
        <div className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">관리자 대시보드</h1>
                <p className="text-gray-600 mt-1">
                  {user?.fullName} 님, 시스템 관리 패널입니다
                </p>
              </div>
              <div className="flex gap-3">
                <button className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors flex items-center gap-2">
                  <Shield className="w-5 h-5" />
                  긴급 모드
                </button>
                <button className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors">
                  시스템 설정
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 탭 네비게이션 */}
        <div className="bg-white border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex space-x-8">
              <button
                onClick={() => setSelectedTab('overview')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  selectedTab === 'overview'
                    ? 'border-orange-500 text-orange-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                개요
              </button>
              <Link
                href="/admin/users"
                className="py-4 px-1 border-b-2 font-medium text-sm border-transparent text-gray-500 hover:text-gray-700"
              >
                사용자 관리
              </Link>
              <Link
                href="/admin/doctors"
                className="py-4 px-1 border-b-2 font-medium text-sm border-transparent text-gray-500 hover:text-gray-700"
              >
                의사 관리
              </Link>
              <button
                onClick={() => setSelectedTab('consultations')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  selectedTab === 'consultations'
                    ? 'border-orange-500 text-orange-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                상담 관리
              </button>
              <button
                onClick={() => setSelectedTab('settings')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  selectedTab === 'settings'
                    ? 'border-orange-500 text-orange-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                시스템 설정
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {selectedTab === 'overview' && (
            <>
              {/* 통계 카드 */}
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center justify-between mb-2">
                    <Users className="w-8 h-8 text-blue-500" />
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalUsers}</p>
                  <p className="text-sm text-gray-600">전체 사용자</p>
                </div>
                
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center justify-between mb-2">
                    <Users className="w-8 h-8 text-green-500" />
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalDoctors}</p>
                  <p className="text-sm text-gray-600">등록 의사</p>
                </div>
                
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center justify-between mb-2">
                    <FileText className="w-8 h-8 text-purple-500" />
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalConsultations}</p>
                  <p className="text-sm text-gray-600">총 상담 수</p>
                </div>
                
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center justify-between mb-2">
                    <Activity className="w-8 h-8 text-cyan-500" />
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{stats.activeUsers}</p>
                  <p className="text-sm text-gray-600">활성 사용자</p>
                </div>
                
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center justify-between mb-2">
                    <AlertCircle className="w-8 h-8 text-orange-500" />
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{stats.pendingApprovals}</p>
                  <p className="text-sm text-gray-600">승인 대기</p>
                </div>
                
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center justify-between mb-2">
                    <TrendingUp className="w-8 h-8 text-green-500" />
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{stats.systemHealth}%</p>
                  <p className="text-sm text-gray-600">시스템 상태</p>
                </div>
              </div>

              {/* 시스템 알림 */}
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-6 mb-8">
                <h3 className="text-lg font-semibold text-orange-800 mb-3">시스템 알림</h3>
                <ul className="space-y-2">
                  <li className="flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 text-orange-600 mt-0.5" />
                    <span className="text-orange-800">3명의 의사 계정이 승인 대기 중입니다.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 text-orange-600 mt-0.5" />
                    <span className="text-orange-800">시스템 백업이 24시간 이상 수행되지 않았습니다.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 text-orange-600 mt-0.5" />
                    <span className="text-orange-800">API 사용량이 월간 한도의 80%에 도달했습니다.</span>
                  </li>
                </ul>
              </div>

              {/* 최근 활동 */}
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">최근 시스템 활동</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between py-2 border-b">
                    <div>
                      <p className="font-medium text-gray-900">새 의사 계정 등록</p>
                      <p className="text-sm text-gray-600">Dr. 이○○ - 서울아산병원</p>
                    </div>
                    <span className="text-sm text-gray-500">5분 전</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b">
                    <div>
                      <p className="font-medium text-gray-900">시스템 업데이트 완료</p>
                      <p className="text-sm text-gray-600">v2.1.3 배포 성공</p>
                    </div>
                    <span className="text-sm text-gray-500">2시간 전</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b">
                    <div>
                      <p className="font-medium text-gray-900">데이터베이스 백업</p>
                      <p className="text-sm text-gray-600">자동 백업 완료</p>
                    </div>
                    <span className="text-sm text-gray-500">6시간 전</span>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* 다른 탭들은 준비 중 표시 */}
          {(selectedTab === 'consultations' || selectedTab === 'settings') && (
            <div className="bg-white rounded-lg shadow p-12">
              <div className="text-center">
                <Database className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h2 className="text-xl font-semibold text-gray-900 mb-2">준비 중</h2>
                <p className="text-gray-600">이 기능은 현재 개발 중입니다.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}