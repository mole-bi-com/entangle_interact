import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// 메인 도메인에서만 접근 가능한 공개 페이지
const PUBLIC_PAGES = [
  '/',
  '/about',
  '/terms',
  '/privacy',
  '/faq',
  '/pricing',
  '/partnership',
  '/medical',
  '/contact'
];

// 앱 서브도메인에서만 접근 가능한 앱 페이지
const APP_PAGES = [
  '/login',
  '/signup',
  '/verify-email',
  '/forgot-password',
  '/patient-login',
  '/consultation',
  '/profile',
  '/doctor',
  '/admin'
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hostname = request.headers.get('host') || '';

  // 로컬 개발 환경: localhost는 스킵 (서브도메인 테스트 안함)
  if (hostname.includes('localhost') || hostname.includes('127.0.0.1')) {
    return NextResponse.next();
  }

  // 메인 도메인 체크 (프로덕션 + 로컬 서브도메인 테스트)
  const isMainDomain = hostname === 'entanglecare.com'
    || hostname === 'www.entanglecare.com'
    || hostname.startsWith('entanglecare.local')
    || hostname.startsWith('www.entanglecare.local');

  // 앱 서브도메인 체크 (프로덕션 + 로컬 서브도메인 테스트)
  const isAppDomain = hostname === 'app.entanglecare.com'
    || hostname.startsWith('app.entanglecare.local');

  // 1. 메인 도메인에서 앱 페이지 접근 시 → app 서브도메인으로 리다이렉트
  if (isMainDomain) {
    const isAppPage = APP_PAGES.some(page => pathname.startsWith(page));

    if (isAppPage) {
      const url = request.nextUrl.clone();

      // 로컬 테스트 환경
      if (hostname.includes('.local')) {
        url.hostname = hostname.replace('entanglecare.local', 'app.entanglecare.local')
                              .replace('www.entanglecare.local', 'app.entanglecare.local');
        url.protocol = 'http:';
      }
      // 프로덕션 환경
      else {
        url.hostname = 'app.entanglecare.com';
        url.protocol = 'https:';
      }

      return NextResponse.redirect(url);
    }
  }

  // 2. 앱 서브도메인에서 공개 페이지 접근 시 → 메인 도메인으로 리다이렉트
  if (isAppDomain) {
    const isPublicPage = PUBLIC_PAGES.includes(pathname);

    if (isPublicPage) {
      const url = request.nextUrl.clone();

      // 로컬 테스트 환경
      if (hostname.includes('.local')) {
        url.hostname = 'entanglecare.local';
        url.protocol = 'http:';
      }
      // 프로덕션 환경
      else {
        url.hostname = 'entanglecare.com';
        url.protocol = 'https:';
      }

      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

// Middleware를 실행할 경로 설정
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (public folder)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
