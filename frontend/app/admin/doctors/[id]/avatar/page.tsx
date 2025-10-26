'use client';

import { useState, use, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import useAuthStore from '@/stores/authStore';
import { useToastStore } from '@/stores/toastStore';
import * as adminApi from '@/lib/api/adminApi';
import { ChevronLeft, Save, User, Mic, Brain } from 'lucide-react';

interface Props {
  params: Promise<{ id: string }>;
}

export default function AdminDoctorAvatarPage({ params }: Props) {
  const { id } = use(params);
  const router = useRouter();
  const { accessToken } = useAuthStore();
  const { addToast } = useToastStore();
  const [isLoading, setIsLoading] = useState(false);
  const [isDoctorLoading, setIsDoctorLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [doctor, setDoctor] = useState<adminApi.User | null>(null);

  const [avatarConfig, setAvatarConfig] = useState({
    avatarId: 'Dexter_Doctor_Standing2_public',
    avatarName: 'Dexter',
    voiceId: '21m00Tcm4TlvDq8ikWAM',
    voiceEmotion: 'SERIOUS',
    specialty: '안과 전문의'
  });

  // Load doctor data from API
  useEffect(() => {
    const loadDoctor = async () => {
      if (!accessToken) return;

      try {
        setIsDoctorLoading(true);
        const allDoctors = await adminApi.getAllUsers(accessToken, 'doctor');
        const foundDoctor = allDoctors.find(d => d.userId === id);

        if (foundDoctor) {
          setDoctor(foundDoctor);
          setAvatarConfig({
            avatarId: foundDoctor.avatarConfig?.avatarId || 'Dexter_Doctor_Standing2_public',
            avatarName: foundDoctor.avatarConfig?.avatarName || 'Dexter',
            voiceId: foundDoctor.avatarConfig?.voiceId || '21m00Tcm4TlvDq8ikWAM',
            voiceEmotion: foundDoctor.avatarConfig?.voiceEmotion || 'SERIOUS',
            specialty: foundDoctor.avatarConfig?.specialty || foundDoctor.specialty || '안과 전문의'
          });
        }
      } catch (error: any) {
        addToast(error.message || '의사 정보를 불러오는데 실패했습니다.', 'error');
      } finally {
        setIsDoctorLoading(false);
      }
    };

    loadDoctor();
  }, [id, accessToken]);

  if (!doctor || doctor.role !== 'doctor') {
    return (
      <ProtectedRoute requireRole="admin">
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-lg shadow-md p-6">
              <p className="text-red-600">의사 정보를 찾을 수 없습니다.</p>
              <Link href="/admin/doctors" className="text-blue-600 hover:text-blue-700 mt-4 inline-block">
                의사 관리로 돌아가기
              </Link>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);

    if (!accessToken) {
      addToast('로그인이 필요합니다.', 'error');
      setIsLoading(false);
      return;
    }

    try {
      // Assign avatar to doctor using API
      await adminApi.assignAvatar(id, avatarConfig, accessToken);

      setMessage({ type: 'success', text: '아바타 설정이 성공적으로 저장되었습니다.' });
      addToast('아바타 설정이 성공적으로 저장되었습니다.', 'success');
      setTimeout(() => {
        router.push('/admin/doctors');
      }, 2000);
    } catch (error: any) {
      const errorMessage = error.message || '아바타 설정 저장에 실패했습니다.';
      setMessage({ type: 'error', text: errorMessage });
      addToast(errorMessage, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ProtectedRoute requireRole="admin">
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-6">
            <Link 
              href="/admin/doctors" 
              className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-4"
            >
              <ChevronLeft className="h-5 w-5 mr-1" />
              의사 관리로 돌아가기
            </Link>
            <h1 className="text-3xl font-bold text-gray-900">AI 아바타 설정</h1>
            <p className="text-gray-600 mt-2">
              {doctor.fullName} ({doctor.email}) 의사님의 AI 아바타를 설정합니다.
            </p>
          </div>

          {/* Doctor Info Card */}
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <User className="h-5 w-5 mr-2 text-blue-600" />
              의사 정보
            </h2>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600">이름:</span>
                <span className="ml-2 font-medium">{doctor.fullName}</span>
              </div>
              <div>
                <span className="text-gray-600">병원:</span>
                <span className="ml-2 font-medium">{doctor.hospital}</span>
              </div>
              <div>
                <span className="text-gray-600">전문 분야:</span>
                <span className="ml-2 font-medium">{doctor.specialty}</span>
              </div>
              <div>
                <span className="text-gray-600">면허 번호:</span>
                <span className="ml-2 font-medium">{doctor.licenseNumber}</span>
              </div>
            </div>
          </div>

          {/* Avatar Configuration Form */}
          <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-6 flex items-center">
              <Brain className="h-5 w-5 mr-2 text-purple-600" />
              AI 아바타 설정
            </h2>

            <div className="space-y-6">
              {/* Avatar Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  아바타 선택
                </label>
                <select
                  value={avatarConfig.avatarId}
                  onChange={(e) => setAvatarConfig({ ...avatarConfig, avatarId: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  disabled={isLoading}
                >
                  <option value="Dexter_Doctor_Standing2_public">Dexter (남성 의사)</option>
                  <option value="Susan_Doctor_Standing_public">Susan (여성 의사)</option>
                  <option value="Wayne_Doctor_Standing_public">Wayne (남성 의사)</option>
                </select>
                <p className="mt-1 text-sm text-gray-500">
                  의사님의 성별과 스타일에 맞는 아바타를 선택하세요.
                </p>
              </div>

              {/* Avatar Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  아바타 이름
                </label>
                <input
                  type="text"
                  value={avatarConfig.avatarName}
                  onChange={(e) => setAvatarConfig({ ...avatarConfig, avatarName: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="예: Dr. Kim"
                  disabled={isLoading}
                />
                <p className="mt-1 text-sm text-gray-500">
                  환자에게 표시될 아바타의 이름입니다.
                </p>
              </div>

              {/* Voice Settings */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Mic className="inline h-4 w-4 mr-1" />
                  음성 톤
                </label>
                <select
                  value={avatarConfig.voiceEmotion}
                  onChange={(e) => setAvatarConfig({ ...avatarConfig, voiceEmotion: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  disabled={isLoading}
                >
                  <option value="SERIOUS">진지함 (전문적이고 신뢰감 있는)</option>
                  <option value="FRIENDLY">친근함 (따뜻하고 편안한)</option>
                  <option value="PROFESSIONAL">전문적 (격식있고 정중한)</option>
                  <option value="CALM">차분함 (안정적이고 부드러운)</option>
                </select>
                <p className="mt-1 text-sm text-gray-500">
                  의사님의 진료 스타일에 맞는 음성 톤을 선택하세요.
                </p>
              </div>

              {/* Voice ID (Advanced) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  음성 ID (고급 설정)
                </label>
                <input
                  type="text"
                  value={avatarConfig.voiceId}
                  onChange={(e) => setAvatarConfig({ ...avatarConfig, voiceId: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="21m00Tcm4TlvDq8ikWAM"
                  disabled={isLoading}
                />
                <p className="mt-1 text-sm text-gray-500">
                  ElevenLabs 음성 ID (기본값 사용 권장)
                </p>
              </div>

              {/* Specialty */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  AI 전문 분야 설정
                </label>
                <input
                  type="text"
                  value={avatarConfig.specialty}
                  onChange={(e) => setAvatarConfig({ ...avatarConfig, specialty: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="백내장 수술 전문의"
                  disabled={isLoading}
                />
                <p className="mt-1 text-sm text-gray-500">
                  AI가 집중적으로 상담할 전문 분야를 입력하세요.
                </p>
              </div>
            </div>

            {/* Message */}
            {message && (
              <div className={`mt-6 p-4 rounded-lg ${
                message.type === 'success' 
                  ? 'bg-green-50 text-green-800 border border-green-200' 
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}>
                {message.text}
              </div>
            )}

            {/* Preview Section */}
            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <h3 className="text-sm font-medium text-gray-700 mb-2">설정 미리보기</h3>
              <div className="text-sm text-gray-600 space-y-1">
                <p>• 아바타: {avatarConfig.avatarId.split('_')[0]}</p>
                <p>• 이름: {avatarConfig.avatarName}</p>
                <p>• 음성 톤: {
                  avatarConfig.voiceEmotion === 'SERIOUS' ? '진지함' :
                  avatarConfig.voiceEmotion === 'FRIENDLY' ? '친근함' :
                  avatarConfig.voiceEmotion === 'PROFESSIONAL' ? '전문적' :
                  '차분함'
                }</p>
                <p>• 전문 분야: {avatarConfig.specialty}</p>
              </div>
            </div>

            {/* Buttons */}
            <div className="mt-6 flex justify-end space-x-4">
              <Link
                href="/admin/doctors"
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                취소
              </Link>
              <button
                type="submit"
                disabled={isLoading}
                className="px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg hover:from-blue-700 hover:to-cyan-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
              >
                <Save className="h-4 w-4 mr-2" />
                {isLoading ? '저장 중...' : '설정 저장'}
              </button>
            </div>
          </form>

          {/* Help Text */}
          <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h3 className="text-sm font-semibold text-blue-900 mb-2">도움말</h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• 아바타 설정은 즉시 적용되며, 환자 상담 시 사용됩니다.</li>
              <li>• 음성 톤은 환자와의 상담 분위기를 결정하는 중요한 요소입니다.</li>
              <li>• 전문 분야는 AI가 더 정확한 답변을 제공하는 데 도움이 됩니다.</li>
              <li>• 설정은 언제든지 수정할 수 있습니다.</li>
            </ul>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}