# Entangle Platform - Frontend

AI 안과 전문의 상담 서비스 Frontend 애플리케이션

## 🚀 기술 스택

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript 5.0
- **Styling**: TailwindCSS 3.4
- **State Management**: Zustand 4.5
- **AI Avatar**: HeyGen Interactive Avatar SDK v2.0.13
- **Icons**: Lucide React
- **Development**: ESLint, Prettier

## 📁 프로젝트 구조

```
frontend/
├── app/                    # Next.js App Router
│   ├── (public)/          # 공개 페이지 그룹
│   │   ├── page.tsx       # 랜딩 페이지
│   │   ├── about/         # 서비스 소개
│   │   ├── login/         # 로그인 (Suspense)
│   │   ├── signup/        # 회원가입
│   │   └── forgot-password/ # 비밀번호 재설정
│   ├── (protected)/       # 인증 필요 페이지
│   │   ├── consultation/  # AI 상담 (환자)
│   │   ├── profile/       # 프로필
│   │   ├── doctor/        # 의사 전용
│   │   └── admin/         # 관리자 전용
│   ├── api/               # API Routes
│   ├── config/            # 설정 파일
│   │   ├── avatar.config.ts # 아바타 설정
│   │   └── system_prompt.md # AI 프롬프트
│   └── layout.tsx         # 루트 레이아웃
├── components/            # React 컴포넌트
│   ├── ui/               # UI 컴포넌트
│   ├── layout/           # 레이아웃 컴포넌트
│   ├── InteractiveAvatar.tsx # 메인 아바타
│   ├── logic/            # 비즈니스 로직
│   └── AvatarSession/    # 아바타 세션 UI
├── stores/               # Zustand 스토어
│   └── authStore.ts     # 인증 상태 관리
├── lib/                  # 유틸리티
├── public/              # 정적 파일
└── styles/              # 전역 스타일
```

## 🔧 환경 설정

### 1. 환경 변수 설정

```bash
cp .env.example .env.local
```

`.env.local` 파일 편집:

```env
# HeyGen API (필수)
HEYGEN_API_KEY=your_heygen_api_key_here
NEXT_PUBLIC_BASE_API_URL=https://api.heygen.com

# AWS Configuration (AWS 연동 시)
NEXT_PUBLIC_AWS_REGION=ap-northeast-2
NEXT_PUBLIC_COGNITO_USER_POOL_ID=
NEXT_PUBLIC_COGNITO_CLIENT_ID=
NEXT_PUBLIC_API_GATEWAY_URL=

# Development
NEXT_PUBLIC_ENABLE_MOCK_DATA=true
```

### 2. 의존성 설치

```bash
npm install
```

### 3. 개발 서버 실행

```bash
npm run dev
```

http://localhost:3000 에서 확인

## 🎨 주요 기능

### 인증 시스템
- **Zustand 기반 상태 관리**: 전역 인증 상태
- **Protected Routes**: 역할 기반 접근 제어
- **Return URL**: 로그인 후 원래 페이지로 복귀
- **AWS Cognito 연동**: 프로덕션 인증

### AI 아바타 상담
- **HeyGen SDK 통합**: 실시간 아바타 상호작용
- **음성/텍스트 입력**: 듀얼 모드 지원
- **한국어 최적화**: ElevenLabs 한국어 음성
- **응답 중 입력 차단**: 중복 메시지 방지

### 반응형 디자인
- **모바일 우선**: 모든 화면 크기 지원
- **적응형 레이아웃**: 기기별 최적화
- **햄버거 메뉴**: 모바일 네비게이션
- **터치 최적화**: 모바일 UX 개선

## 📱 페이지 라우팅

### 공개 페이지
- `/` - 랜딩 페이지
- `/about` - 서비스 소개
- `/terms` - 이용약관
- `/privacy` - 개인정보처리방침
- `/login` - 로그인
- `/signup` - 회원가입
- `/forgot-password` - 비밀번호 재설정

### 인증 필요
- `/profile` - 사용자 프로필
- `/consultation` - AI 상담 (환자)

### 의사 전용
- `/doctor/dashboard` - 대시보드
- `/doctor/patients` - 환자 목록
- `/doctor/patients/[id]` - 환자 상세
- `/doctor/consultations` - 상담 이력

### 관리자 전용
- `/admin` - 관리자 대시보드
- `/admin/users` - 사용자 관리
- `/admin/doctors` - 의사 관리

## 📝 개발 명령어

```bash
# 개발 서버
npm run dev

# 프로덕션 빌드
npm run build

# 프로덕션 서버
npm run start

# 코드 품질 검사
npm run lint

# 타입 체크
npm run type-check

# 포맷팅
npm run format
```

## 🎯 아바타 설정

`app/config/avatar.config.ts`에서 중앙 관리:

```typescript
export const avatarConfig = {
  doctor: {
    name: "김안과 전문의",
    title: "안과 전문의",
    hospital: "서울대학교병원",
    specialty: "백내장 수술 전문"
  },
  avatar: {
    avatarId: "josh_lite3_20230714",
    quality: "high",
    language: "ko"
  },
  voice: {
    voiceId: "ko-KR-InJoonNeural",
    emotion: "SERIOUS",
    speed: 1.0
  }
};
```

## 🔐 보안 고려사항

- 환경 변수에 민감한 정보 저장
- HTTPS 프로토콜 사용
- XSS 방지를 위한 입력 검증
- CSRF 토큰 구현 (프로덕션)
- Rate limiting (프로덕션)

## 🚀 배포

### Vercel 배포 (추천)

```bash
npm install -g vercel
vercel
```

### Docker 배포

```bash
docker build -t entangle-frontend .
docker run -p 3000:3000 entangle-frontend
```

### AWS Amplify 배포

1. AWS Console에서 Amplify 앱 생성
2. GitHub 저장소 연결
3. 환경 변수 설정
4. 자동 배포 설정

## 📊 성능 최적화

- **이미지 최적화**: Next.js Image 컴포넌트
- **코드 분할**: 동적 import
- **폰트 최적화**: next/font
- **캐싱 전략**: 정적 생성 및 ISR
- **번들 크기 최소화**: Tree shaking

## 🐛 문제 해결

### HeyGen API 키 오류
- `.env.local`에 `HEYGEN_API_KEY` 확인
- API 키 유효성 검증

### 아바타 연결 실패
- 네트워크 연결 확인
- WebRTC 지원 브라우저 확인
- 콘솔 로그 확인

### 빌드 오류
```bash
rm -rf .next node_modules
npm install
npm run build
```

## 📚 참고 자료

- [Next.js Documentation](https://nextjs.org/docs)
- [HeyGen Interactive Avatar](https://docs.heygen.com/docs/interactive-avatar)
- [TailwindCSS](https://tailwindcss.com/docs)
- [Zustand](https://github.com/pmndrs/zustand)

## 🤝 기여 가이드

1. Feature 브랜치 생성
2. 코드 작성 및 테스트
3. Lint 및 타입 체크 통과
4. Pull Request 생성
5. 코드 리뷰
6. 머지

## 📄 라이선스

Proprietary - All Rights Reserved

---

**Entangle Platform Team**  
**마지막 업데이트**: 2025년 1월 3일
