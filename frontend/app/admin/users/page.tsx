'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import UserModal from '@/components/admin/UserModal';
import useAuthStore from '@/stores/authStore';
import { useToastStore } from '@/stores/toastStore';
import * as adminApi from '@/lib/api/adminApi';
import { Users, Search, Filter, MoreVertical, ChevronLeft, UserPlus, Shield, Ban, Edit, Eye, Trash2 } from 'lucide-react';

export default function AdminUsersPage() {
  const { user, accessToken } = useAuthStore();
  const { addToast } = useToastStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<'all' | 'patient' | 'doctor' | 'admin'>('all');
  const [users, setUsers] = useState<adminApi.User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<adminApi.User | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  // Load users from API
  const loadUsers = async () => {
    if (!accessToken) return;

    try {
      setIsLoading(true);
      const allUsers = await adminApi.getAllUsers(accessToken);
      setUsers(allUsers);
    } catch (error: any) {
      addToast(error.message || '사용자 목록을 불러오는데 실패했습니다.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [accessToken]);

  const filteredUsers = users.filter(u => {
    const matchesSearch = u.fullName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         u.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = filterRole === 'all' || u.role === filterRole;
    return matchesSearch && matchesRole;
  });

  const getRoleBadgeColor = (role: string) => {
    switch(role) {
      case 'admin': return 'bg-purple-100 text-purple-800';
      case 'doctor': return 'bg-blue-100 text-blue-800';
      case 'patient': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusBadgeColor = (status?: string) => {
    switch(status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'suspended': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getRoleLabel = (role: string) => {
    switch(role) {
      case 'admin': return '관리자';
      case 'doctor': return '의사';
      case 'patient': return '환자';
      default: return role;
    }
  };

  const getStatusLabel = (status?: string) => {
    switch(status) {
      case 'active': return '활성';
      case 'pending': return '대기';
      case 'suspended': return '정지';
      default: return '활성';
    }
  };

  const handleAddUser = () => {
    setSelectedUser(null);
    setIsModalOpen(true);
  };

  const handleEditUser = (user: adminApi.User) => {
    setSelectedUser(user);
    setIsModalOpen(true);
  };

  const handleDeleteUser = async (userId: string) => {
    // Don't allow deleting the current user
    if (userId === user?.userId) {
      addToast('자기 자신은 삭제할 수 없습니다.', 'error');
      return;
    }

    if (!accessToken) {
      addToast('로그인이 필요합니다.', 'error');
      return;
    }

    try {
      await adminApi.deleteUser(userId, accessToken);
      addToast('사용자가 삭제되었습니다.', 'success');
      loadUsers();
    } catch (error: any) {
      addToast(error.message || '사용자 삭제에 실패했습니다.', 'error');
    }
    setShowDeleteConfirm(null);
  };

  const handleToggleStatus = async (targetUser: adminApi.User) => {
    // Don't allow changing own status
    if (targetUser.userId === user?.userId) {
      addToast('자기 자신의 상태는 변경할 수 없습니다.', 'error');
      return;
    }

    if (!accessToken) {
      addToast('로그인이 필요합니다.', 'error');
      return;
    }

    try {
      const newStatus = targetUser.status === 'active' ? 'suspended' : 'active';
      await adminApi.updateUserStatus(targetUser.userId, newStatus, accessToken);
      addToast(`사용자 상태가 ${getStatusLabel(newStatus)}로 변경되었습니다.`, 'success');
      loadUsers();
    } catch (error: any) {
      addToast(error.message || '사용자 상태 변경에 실패했습니다.', 'error');
    }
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
                  <h1 className="text-3xl font-bold text-gray-900">사용자 관리</h1>
                  <p className="text-gray-600 mt-1">
                    전체 {users.length}명의 사용자
                  </p>
                </div>
              </div>
              <button 
                onClick={handleAddUser}
                className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors flex items-center gap-2"
              >
                <UserPlus className="w-5 h-5" />
                새 사용자 추가
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* 검색 및 필터 */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="flex gap-4 flex-wrap">
              <div className="flex-1 min-w-[300px]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="이름 또는 이메일로 검색..."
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
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value as any)}
                >
                  <option value="all">모든 역할</option>
                  <option value="patient">환자</option>
                  <option value="doctor">의사</option>
                  <option value="admin">관리자</option>
                </select>
              </div>
            </div>
          </div>

          {/* 사용자 테이블 */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      사용자
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      역할
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      상태
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      가입일
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      마지막 로그인
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      작업
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredUsers.map((targetUser) => (
                    <tr key={targetUser.userId} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">{targetUser.fullName}</div>
                          <div className="text-sm text-gray-500">{targetUser.email}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getRoleBadgeColor(targetUser.role)}`}>
                          {getRoleLabel(targetUser.role)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeColor(targetUser.status)}`}>
                          {getStatusLabel(targetUser.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(targetUser.createdAt)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(targetUser.lastLogin)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex justify-end gap-2">
                          <button 
                            onClick={() => handleEditUser(targetUser)}
                            className="text-blue-600 hover:text-blue-900"
                            title="수정"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          {targetUser.status === 'active' ? (
                            <button 
                              onClick={() => handleToggleStatus(targetUser)}
                              className="text-red-600 hover:text-red-900"
                              title="정지"
                            >
                              <Ban className="w-4 h-4" />
                            </button>
                          ) : (
                            <button 
                              onClick={() => handleToggleStatus(targetUser)}
                              className="text-green-600 hover:text-green-900"
                              title="활성화"
                            >
                              <Shield className="w-4 h-4" />
                            </button>
                          )}
                          <button 
                            onClick={() => setShowDeleteConfirm(targetUser.userId)}
                            className="text-red-600 hover:text-red-900"
                            title="삭제"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {filteredUsers.length === 0 && (
            <div className="bg-white rounded-lg shadow p-12 text-center text-gray-500">
              검색 결과가 없습니다.
            </div>
          )}
        </div>

        {/* User Modal */}
        <UserModal 
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          user={selectedUser}
          onSuccess={() => {
            loadUsers();
            setIsModalOpen(false);
          }}
        />

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen px-4">
              <div className="fixed inset-0 bg-black opacity-30" onClick={() => setShowDeleteConfirm(null)}></div>
              <div className="relative bg-white rounded-lg max-w-sm w-full p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">사용자 삭제</h3>
                <p className="text-gray-600 mb-6">
                  정말 이 사용자를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
                </p>
                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setShowDeleteConfirm(null)}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                  >
                    취소
                  </button>
                  <button
                    onClick={() => handleDeleteUser(showDeleteConfirm)}
                    className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
                  >
                    삭제
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}