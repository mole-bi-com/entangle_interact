'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import Link from 'next/link';
import useAuthStore from '@/stores/authStore';
import { useToast } from '@/hooks/useToast';
import { validate, loginValidationRules } from '@/lib/validation';

export default function LoginForm() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const returnUrl = searchParams.get('returnUrl');
  const { login, isLoading, isAuthenticated, user } = useAuthStore();
  const toast = useToast();

  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // 이미 로그인한 사용자는 역할별 기본 페이지로 자동 리다이렉트
  useEffect(() => {
    // 현재 페이지가 로그인 페이지가 아니면 리다이렉트하지 않음 (무한 루프 방지)
    if (pathname !== '/login') {
      return;
    }

    // persist 제거됨 - isAuthenticated는 쿠키와 항상 동기화됨
    if (isAuthenticated && user) {
      let targetUrl = '/';

      if (user.role === 'admin') {
        targetUrl = '/admin';
      } else if (user.role === 'doctor') {
        targetUrl = '/doctor/dashboard';
      } else if (user.role === 'patient') {
        targetUrl = '/consultation';
      }

      // returnUrl 보안 검증: 내부 URL만 허용 (open redirect 방지)
      let redirectUrl = targetUrl;
      if (returnUrl) {
        const decodedUrl = decodeURIComponent(returnUrl);
        // 상대 경로이거나 현재 도메인으로 시작하는 경우만 허용
        if (decodedUrl.startsWith('/') && !decodedUrl.startsWith('//')) {
          // 역할별 접근 권한 체크
          const isValidForRole = (() => {
            if (user.role === 'admin') {
              return true; // 관리자는 모든 페이지 접근 가능
            }
            if (user.role === 'doctor') {
              // 의사는 의사/관리자 페이지만 접근 가능
              return decodedUrl.startsWith('/doctor') || decodedUrl.startsWith('/admin');
            }
            if (user.role === 'patient') {
              // 환자는 환자 페이지만 접근 가능 (의사/관리자 페이지 차단)
              return !decodedUrl.startsWith('/doctor') && !decodedUrl.startsWith('/admin');
            }
            return false;
          })();

          if (isValidForRole) {
            redirectUrl = decodedUrl;
          }
          // 권한이 없으면 targetUrl(역할별 기본 페이지)로 이동
        }
      }

      router.push(redirectUrl);
    }
  }, [isAuthenticated, user]);
  // CRITICAL FIX: router, returnUrl, pathname 제거!
  // - router는 stable reference
  // - pathname/returnUrl을 의존성에 넣으면 페이지 이동 시 useEffect 재실행 → 무한 루프
  // - pathname은 이미 조건문에서 체크하고 있음 (line 27)

  // 페이지 로드 시 스크롤 맨 위로
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 폼 검증
    const validationErrors = validate(formData, loginValidationRules);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.error('입력 정보를 확인해주세요.');
      return;
    }

    setErrors({});

    try {
      // authStore의 login 함수 사용 (이미 역할 판단 로직 포함)
      await login(formData.email, formData.password);

      toast.success('로그인에 성공했습니다!');

      // CRITICAL FIX: router.push 제거
      // useEffect에서 isAuthenticated 변경을 감지하고 자동으로 리다이렉트함
      // 여기서 수동으로 push하면 중복 리다이렉트 발생
      // useEffect가 처리하도록 함
    } catch (err) {
      toast.error('로그인에 실패했습니다. 이메일과 비밀번호를 확인해주세요.');
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // 입력 시 해당 필드 에러 제거
    if (errors[name]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 w-full max-w-md">
        {/* 로고 및 헤더 */}
        <div className="text-center mb-6 sm:mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-blue-500 to-cyan-500 bg-clip-text text-transparent mb-2">
            Entangle
          </h1>
          <p className="text-gray-600 text-base sm:text-lg">AI 안과 전문의 상담 서비스</p>
        </div>

        {/* 로그인 폼 */}
        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
          <div>
            <label htmlFor="email" className="block text-base sm:text-lg font-medium text-gray-700 mb-2">
              이메일
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 text-base sm:text-lg border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                errors.email ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="example@email.com"
              disabled={isLoading}
            />
            {errors.email && (
              <p className="mt-1 text-sm text-red-600">{errors.email}</p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="block text-base sm:text-lg font-medium text-gray-700 mb-2">
              비밀번호
            </label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleInputChange}
              className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 text-base sm:text-lg border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                errors.password ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="비밀번호를 입력하세요"
              disabled={isLoading}
            />
            {errors.password && (
              <p className="mt-1 text-sm text-red-600">{errors.password}</p>
            )}
          </div>

          {/* 로그인 버튼 */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 sm:py-4 text-base sm:text-lg font-semibold text-white bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg hover:from-blue-600 hover:to-cyan-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {isLoading ? '로그인 중...' : '로그인'}
          </button>
        </form>

        {/* 추가 링크 */}
        <div className="mt-5 sm:mt-6 space-y-3">
          <div className="text-center">
            <Link href="/forgot-password" className="text-blue-500 hover:text-blue-600 text-sm sm:text-base">
              비밀번호를 잊으셨나요?
            </Link>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300"></div>
            </div>
            <div className="relative flex justify-center text-xs sm:text-sm">
              <span className="px-3 sm:px-4 bg-white text-gray-500">또는</span>
            </div>
          </div>

          <div className="text-center">
            <span className="text-gray-600 text-sm sm:text-base">계정이 없으신가요? </span>
            <Link href="/signup" className="text-blue-500 hover:text-blue-600 font-semibold text-sm sm:text-base">
              회원가입
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}