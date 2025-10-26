'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import * as adminApi from '@/lib/api/adminApi';
import { useToastStore } from '@/stores/toastStore';

interface UserModalProps {
  isOpen: boolean;
  onClose: () => void;
  user?: adminApi.User | null;
  onSuccess: () => void;
}

export default function UserModal({ isOpen, onClose, user, onSuccess }: UserModalProps) {
  const { addToast } = useToastStore();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    phoneNumber: '',
    role: 'patient' as 'patient' | 'doctor' | 'admin',
    status: 'active' as 'active' | 'suspended' | 'pending',
    // Doctor fields
    licenseNumber: '',
    hospital: '',
    specialty: '',
    // Patient fields
    birthDate: '',
    gender: 'male' as 'male' | 'female' | 'other',
  });

  useEffect(() => {
    if (user) {
      // Edit mode - populate form with user data
      setFormData({
        email: user.email,
        password: '', // Don't show password
        fullName: user.fullName,
        phoneNumber: user.phoneNumber || '',
        role: user.role,
        status: user.status || 'active',
        licenseNumber: user.licenseNumber || '',
        hospital: user.hospital || '',
        specialty: user.specialty || '',
        birthDate: user.birthDate || '',
        gender: (user.gender as 'male' | 'female' | 'other') || 'male',
      });
    } else {
      // Create mode - reset form
      setFormData({
        email: '',
        password: '',
        fullName: '',
        phoneNumber: '',
        role: 'patient',
        status: 'active',
        licenseNumber: '',
        hospital: '',
        specialty: '',
        birthDate: '',
        gender: 'male',
      });
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (user) {
        // Update existing user - TODO: Implement with admin API
        addToast('사용자 수정 기능은 백엔드 API 연동 후 사용 가능합니다.', 'warning');
      } else {
        // Create new user - TODO: Implement with admin API
        addToast('사용자 생성 기능은 백엔드 API 연동 후 사용 가능합니다.', 'warning');
      }

      onClose();
    } catch (error: any) {
      addToast(error.message || '오류가 발생했습니다.', 'error');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4">
        <div className="fixed inset-0 bg-black opacity-30" onClick={onClose}></div>
        <div className="relative bg-white rounded-lg max-w-md w-full p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-gray-900">
              {user ? '사용자 수정' : '새 사용자 추가'}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-500"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  이메일 *
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  required
                  disabled={!!user}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {user ? '비밀번호 (변경시에만 입력)' : '비밀번호 *'}
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  required={!user}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  이름 *
                </label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  전화번호 *
                </label>
                <input
                  type="tel"
                  value={formData.phoneNumber}
                  onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  placeholder="010-0000-0000"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    역할 *
                  </label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                    disabled={!!user}
                  >
                    <option value="patient">환자</option>
                    <option value="doctor">의사</option>
                    <option value="admin">관리자</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    상태 *
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="active">활성</option>
                    <option value="pending">대기</option>
                    <option value="suspended">정지</option>
                  </select>
                </div>
              </div>

              {/* Doctor specific fields */}
              {(formData.role === 'doctor' || (user && user.role === 'doctor')) && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      의사 면허번호
                    </label>
                    <input
                      type="text"
                      value={formData.licenseNumber}
                      onChange={(e) => setFormData({ ...formData, licenseNumber: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      소속 병원
                    </label>
                    <input
                      type="text"
                      value={formData.hospital}
                      onChange={(e) => setFormData({ ...formData, hospital: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      전문 분야
                    </label>
                    <input
                      type="text"
                      value={formData.specialty}
                      onChange={(e) => setFormData({ ...formData, specialty: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>
                </>
              )}

              {/* Patient specific fields */}
              {(formData.role === 'patient' || (user && user.role === 'patient')) && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      생년월일
                    </label>
                    <input
                      type="date"
                      value={formData.birthDate}
                      onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      성별
                    </label>
                    <select
                      value={formData.gender}
                      onChange={(e) => setFormData({ ...formData, gender: e.target.value as any })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                    >
                      <option value="male">남성</option>
                      <option value="female">여성</option>
                      <option value="other">기타</option>
                    </select>
                  </div>
                </>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                취소
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600"
              >
                {user ? '수정' : '추가'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}