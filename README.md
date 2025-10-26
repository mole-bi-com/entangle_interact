# Entangle Platform - AI 안과 전문의 상담 서비스

백내장 수술 상담을 전문으로 하는 AI 아바타 기반 의료 상담 플랫폼

[![Next.js](https://img.shields.io/badge/Next.js-15-black)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)](https://www.typescriptlang.org/)
[![AWS](https://img.shields.io/badge/AWS-Ready-orange)](https://aws.amazon.com/)
[![HeyGen](https://img.shields.io/badge/HeyGen-Avatar-green)](https://www.heygen.com/)

## 🚀 빠른 시작

### 1. 클론 및 환경 설정
```bash
git clone https://github.com/your-repo/entangle-platform.git
cd entangle-platform
```

### 2. Frontend 실행
```bash
cd frontend
npm install
npm run dev  # http://localhost:3000
```

**✅ 대부분의 기능 사용 가능**:
- 로그인/회원가입 (AWS Cognito)
- 환자/의사/관리자 대시보드
- 환자 관리 시스템

**⚠️ HeyGen API Key 설정 필요** (아바타 상담 기능용):
- 📖 상세 가이드: [docs/developer/HEYGEN_API_SETUP.md](./docs/developer/HEYGEN_API_SETUP.md)
- 빠른 설정:
  1. https://app.heygen.com/settings 에서 API 키 발급
  2. `frontend/.env.local` 파일에 `HEYGEN_API_KEY=your-key` 추가
  3. 개발 서버 재시작

## 🌐 Production

### Active Domains
- **Main App**: https://app.entanglecare.com (Custom domain)
- **Root**: https://entanglecare.com → Redirects to app
- **WWW**: https://www.entanglecare.com → Redirects to app
- **Amplify URL**: https://main.d2nsi582lmr8cv.amplifyapp.com

### Planned Subdomains
- **API**: api.entanglecare.com (Backend services - planned)
- **Dev**: dev.entanglecare.com (Staging - planned)

### Deployment
- **Auto-deploy**: Push to main branch triggers deployment
- **Domain Setup**: See [DOMAIN_SETUP.md](./docs/deployment/DOMAIN_SETUP.md)

## 📚 문서

- 📋 [개발 계획 (PLAN.md)](./PLAN.md) - 전체 로드맵 및 진행 상황
- 🤖 [Claude 가이드 (CLAUDE.md)](./CLAUDE.md) - Claude Code 사용 가이드
- 🔐 [환경 설정 (ENV_SETUP.md)](./ENV_SETUP.md) - 환경 변수 설정 가이드

## 💻 기술 스택

- **Frontend**: Next.js 15, TypeScript, TailwindCSS, Zustand
- **Backend**: AWS Lambda, API Gateway, DynamoDB
- **AI Avatar**: HeyGen Interactive Avatar SDK
- **Deployment**: AWS Amplify

## 📂 프로젝트 구조

```
entangle-platform/
├── frontend/        # Next.js 애플리케이션
├── backend/         # Lambda 함수들
├── infrastructure/  # Terraform 설정
└── scripts/        # 배포 스크립트
```

## 📄 라이선스

Proprietary - All Rights Reserved

---

**버전**: 1.2.0 | **마지막 업데이트**: 2025년 9월