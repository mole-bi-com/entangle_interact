'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import useAuthStore from '@/stores/authStore';
import { Menu, X } from 'lucide-react';
import { getAppUrl, getMainUrl } from '@/lib/utils/urls';

export default function Header() {
  const router = useRouter();
  const { isAuthenticated, user, logout } = useAuthStore();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    const userRole = user?.role;
    logout();
    setIsMobileMenuOpen(false);

    // window.location.href 사용으로 페이지 전체 리로드
    // ProtectedRoute의 returnUrl 추가를 방지
    if (userRole === 'doctor' || userRole === 'admin') {
      window.location.href = '/login';
    } else {
      // patient 또는 알 수 없는 경우 환자 로그인
      window.location.href = '/patient-login';
    }
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  // 로고 클릭 핸들러
  const handleLogoClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();

    // 현재 도메인이 메인 도메인인 경우 (entanglecare.com)
    if (typeof window !== 'undefined') {
      const hostname = window.location.hostname;
      const isMainDomain = hostname === 'entanglecare.com' ||
                          hostname === 'www.entanglecare.com' ||
                          hostname === 'localhost' ||
                          hostname === '127.0.0.1';

      // 메인 도메인에서는 항상 메인 페이지로
      if (isMainDomain) {
        window.location.href = getMainUrl('/');
        return;
      }
    }

    // App 도메인 (app.entanglecare.com)에서는 로그인 상태에 따라
    if (!isAuthenticated || !user) {
      window.location.href = getMainUrl('/');
      return;
    }

    // 역할별 홈으로 이동
    switch (user.role) {
      case 'doctor':
        router.push('/doctor/dashboard');
        break;
      case 'patient':
        router.push('/consultation');
        break;
      case 'admin':
        router.push('/admin');
        break;
      default:
        window.location.href = getMainUrl('/');
    }
  };

  // SSR-safe href (초기 렌더링용)
  // 항상 '/'를 반환하여 hydration mismatch 방지
  const getLogoHref = () => {
    return '/';
  };

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* 로고 */}
          <a
            href={getLogoHref()}
            className="flex items-center"
            onClick={(e) => {
              handleLogoClick(e);
              closeMobileMenu();
            }}
          >
            <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-blue-500 to-cyan-500 bg-clip-text text-transparent">
              Entangle
            </h1>
          </a>

          {/* 데스크톱 네비게이션 */}
          <nav className="hidden md:flex space-x-6 lg:space-x-8">
            {/* 비로그인 사용자 메뉴 */}
            {!isAuthenticated && (
              <>
                <Link href="/" className="text-gray-700 hover:text-blue-500 transition-colors">
                  홈
                </Link>
                <Link href="/about" className="text-gray-700 hover:text-blue-500 transition-colors">
                  서비스 소개
                </Link>
              </>
            )}
            
            {/* 환자 메뉴 */}
            {isAuthenticated && user?.role === 'patient' && (
              <>
                <Link href="/consultation" className="text-gray-700 hover:text-blue-500 transition-colors font-semibold">
                  AI 상담하기
                </Link>
                <Link href="/profile" className="text-gray-700 hover:text-blue-500 transition-colors">
                  내 상담 기록
                </Link>
              </>
            )}
            
            {/* 의사 메뉴 */}
            {isAuthenticated && user?.role === 'doctor' && (
              <>
                <Link href="/doctor/dashboard" className="text-gray-700 hover:text-blue-500 transition-colors font-semibold">
                  대시보드
                </Link>
                <Link href="/doctor/patients" className="text-gray-700 hover:text-blue-500 transition-colors">
                  환자 관리
                </Link>
                <Link href="/doctor/consultations" className="text-gray-700 hover:text-blue-500 transition-colors">
                  상담 이력
                </Link>
              </>
            )}
            
            {/* 관리자 메뉴 */}
            {isAuthenticated && user?.role === 'admin' && (
              <>
                <Link href="/admin" className="text-gray-700 hover:text-blue-500 transition-colors font-semibold">
                  관리자 대시보드
                </Link>
                <Link href="/admin/users" className="text-gray-700 hover:text-blue-500 transition-colors">
                  사용자 관리
                </Link>
                <Link href="/admin/doctors" className="text-gray-700 hover:text-blue-500 transition-colors">
                  의사 관리
                </Link>
              </>
            )}
          </nav>

          {/* 데스크톱 사용자 메뉴 */}
          <div className="hidden md:flex items-center space-x-4">
            
            {isAuthenticated ? (
              <>
                {/* 사용자 정보 */}
                <div className="hidden lg:flex items-center space-x-3">
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">{user?.fullName || '사용자'}</p>
                    <p className="text-xs text-gray-500">{user?.email}</p>
                  </div>
                  <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-semibold">
                    {user?.fullName?.[0] || 'U'}
                  </div>
                </div>

                {/* 메뉴 버튼들 */}
                <div className="flex items-center space-x-3">
                  <button
                    onClick={handleLogout}
                    className="px-3 py-2 sm:px-4 text-sm font-medium text-white bg-gradient-to-r from-red-500 to-pink-500 rounded-lg hover:from-red-600 hover:to-pink-600 transition-all"
                  >
                    로그아웃
                  </button>
                </div>
              </>
            ) : (
              <>
                <a
                  href={getAppUrl('/patient-login')}
                  className="text-gray-700 hover:text-blue-500 font-medium transition-colors"
                >
                  환자 로그인
                </a>
                <a
                  href={getAppUrl('/login')}
                  className="text-gray-700 hover:text-blue-500 font-medium transition-colors"
                >
                  의사/관리자 로그인
                </a>
                <a
                  href={getAppUrl('/signup')}
                  className="px-3 py-2 sm:px-4 text-sm font-medium text-white bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg hover:from-blue-600 hover:to-cyan-600 transition-all"
                >
                  회원가입
                </a>
              </>
            )}
          </div>

          {/* 모바일 메뉴 버튼 */}
          <button 
            className="md:hidden flex items-center p-2"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? (
              <X className="w-6 h-6 text-gray-700" />
            ) : (
              <Menu className="w-6 h-6 text-gray-700" />
            )}
          </button>
        </div>
      </div>

      {/* 모바일 메뉴 */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-gray-200">
          <div className="px-4 pt-2 pb-3 space-y-1">
            {/* 비로그인 사용자 메뉴 */}
            {!isAuthenticated && (
              <>
                <Link 
                  href="/" 
                  className="block px-3 py-2 text-base font-medium text-gray-700 hover:text-blue-500 hover:bg-gray-50 rounded-md"
                  onClick={closeMobileMenu}
                >
                  홈
                </Link>
                <Link 
                  href="/about" 
                  className="block px-3 py-2 text-base font-medium text-gray-700 hover:text-blue-500 hover:bg-gray-50 rounded-md"
                  onClick={closeMobileMenu}
                >
                  서비스 소개
                </Link>
              </>
            )}
            
            {/* 환자 메뉴 */}
            {isAuthenticated && user?.role === 'patient' && (
              <>
                <Link 
                  href="/consultation" 
                  className="block px-3 py-2 text-base font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-md"
                  onClick={closeMobileMenu}
                >
                  AI 상담하기
                </Link>
                <Link 
                  href="/profile" 
                  className="block px-3 py-2 text-base font-medium text-gray-700 hover:text-blue-500 hover:bg-gray-50 rounded-md"
                  onClick={closeMobileMenu}
                >
                  내 상담 기록
                </Link>
              </>
            )}
            
            {/* 의사 메뉴 */}
            {isAuthenticated && user?.role === 'doctor' && (
              <>
                <Link 
                  href="/doctor/dashboard" 
                  className="block px-3 py-2 text-base font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-md"
                  onClick={closeMobileMenu}
                >
                  대시보드
                </Link>
                <Link 
                  href="/doctor/patients" 
                  className="block px-3 py-2 text-base font-medium text-gray-700 hover:text-blue-500 hover:bg-gray-50 rounded-md"
                  onClick={closeMobileMenu}
                >
                  환자 관리
                </Link>
                <Link 
                  href="/doctor/consultations" 
                  className="block px-3 py-2 text-base font-medium text-gray-700 hover:text-blue-500 hover:bg-gray-50 rounded-md"
                  onClick={closeMobileMenu}
                >
                  상담 이력
                </Link>
              </>
            )}
            
            {/* 관리자 메뉴 */}
            {isAuthenticated && user?.role === 'admin' && (
              <>
                <Link 
                  href="/admin" 
                  className="block px-3 py-2 text-base font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-md"
                  onClick={closeMobileMenu}
                >
                  관리자 대시보드
                </Link>
                <Link 
                  href="/admin/users" 
                  className="block px-3 py-2 text-base font-medium text-gray-700 hover:text-blue-500 hover:bg-gray-50 rounded-md"
                  onClick={closeMobileMenu}
                >
                  사용자 관리
                </Link>
                <Link 
                  href="/admin/doctors" 
                  className="block px-3 py-2 text-base font-medium text-gray-700 hover:text-blue-500 hover:bg-gray-50 rounded-md"
                  onClick={closeMobileMenu}
                >
                  의사 관리
                </Link>
              </>
            )}

            {/* 사용자 정보 및 인증 메뉴 */}
            <div className="pt-4 border-t border-gray-200">
              {isAuthenticated ? (
                <>
                  <div className="flex items-center px-3 py-2 mb-3">
                    <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-semibold">
                      {user?.fullName?.[0] || 'U'}
                    </div>
                    <div className="ml-3">
                      <p className="text-base font-medium text-gray-900">{user?.fullName || '사용자'}</p>
                      <p className="text-sm text-gray-500">{user?.email}</p>
                    </div>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-3 py-2 text-base font-medium text-red-600 hover:text-red-700 hover:bg-red-50 rounded-md"
                  >
                    로그아웃
                  </button>
                </>
              ) : (
                <>
                  <a
                    href={getAppUrl('/patient-login')}
                    className="block px-3 py-2 text-base font-medium text-gray-700 hover:text-blue-500 hover:bg-gray-50 rounded-md"
                    onClick={closeMobileMenu}
                  >
                    환자 로그인
                  </a>
                  <a
                    href={getAppUrl('/login')}
                    className="block px-3 py-2 text-base font-medium text-gray-700 hover:text-blue-500 hover:bg-gray-50 rounded-md"
                    onClick={closeMobileMenu}
                  >
                    의사/관리자 로그인
                  </a>
                  <a
                    href={getAppUrl('/signup')}
                    className="block px-3 py-2 text-base font-medium text-white bg-gradient-to-r from-blue-500 to-cyan-500 rounded-md hover:from-blue-600 hover:to-cyan-600"
                    onClick={closeMobileMenu}
                  >
                    회원가입
                  </a>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}