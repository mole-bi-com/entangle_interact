'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import useAuthStore from '@/stores/authStore';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAuth?: boolean;
  requireRole?: 'patient' | 'doctor' | 'admin';
  redirectTo?: string;
}

export default function ProtectedRoute({
  children,
  requireAuth = true,
  requireRole,
  redirectTo = '/login'
}: ProtectedRouteProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, user, checkAuth } = useAuthStore();
  const [isChecking, setIsChecking] = useState(true);

  // 초기 인증 체크 (한 번만 실행)
  useEffect(() => {
    let isMounted = true;

    const performAuthCheck = async () => {
      await checkAuth();

      if (isMounted) {
        setIsChecking(false);
      }
    };

    performAuthCheck();

    return () => {
      isMounted = false;
    };
  }, []); // checkAuth는 의존성에서 제거 (안정적인 함수이므로)

  // 인증 및 권한 체크 (초기 체크 완료 후에만 실행)
  useEffect(() => {
    if (isChecking) {
      console.log('[ProtectedRoute] Still checking, skip redirect');
      return; // 초기 체크 중에는 리다이렉트하지 않음
    }

    // 인증이 필요한데 인증되지 않은 경우
    if (requireAuth && !isAuthenticated) {
      console.log('[ProtectedRoute] Not authenticated, redirecting from:', pathname);
      const returnUrl = encodeURIComponent(pathname);
      router.push(`${redirectTo}?returnUrl=${returnUrl}`);
      return;
    }

    // 특정 역할이 필요한 경우 (user가 있고, 인증된 경우에만 체크)
    if (requireRole && isAuthenticated && user && user.role !== requireRole) {
      console.log('[ProtectedRoute] Wrong role, redirecting. Expected:', requireRole, 'Got:', user.role);
      // 권한이 없는 경우 역할에 맞는 페이지로 이동
      if (user.role === 'patient') {
        router.push('/consultation');
      } else if (user.role === 'doctor') {
        router.push('/doctor/dashboard');
      } else if (user.role === 'admin') {
        router.push('/admin');
      } else {
        router.push('/');
      }
      return;
    }

    console.log('[ProtectedRoute] Auth check passed for:', pathname);
  }, [isChecking, isAuthenticated, user, requireAuth, requireRole, pathname, router, redirectTo]);
  // pathname 추가: 경로가 바뀌면 새로운 경로로 redirect되어야 함
  // router, redirectTo도 추가 (stable하지만 명시적으로)

  // 초기 체크 중에만 로딩 화면 표시
  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">인증 확인 중...</p>
        </div>
      </div>
    );
  }

  // 인증 체크 완료 후 인증되지 않은 경우 (useEffect에서 리다이렉트 처리)
  if (requireAuth && !isAuthenticated) {
    return null;
  }

  // 권한이 없는 경우 (이미 리다이렉트 처리됨)
  if (requireRole && user && user.role !== requireRole) {
    return null;
  }

  return <>{children}</>;
}