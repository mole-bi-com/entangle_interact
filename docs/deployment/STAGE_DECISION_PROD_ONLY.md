# Stage 결정: PROD 스테이지 단일 운영

## 📅 결정일: 2025-10-25
## 🎯 결정 사항: PROD 스테이지만 사용, DEV 스테이지 제거

---

## ✅ 최종 결정

**Entangle Platform은 PROD 스테이지만 운영합니다.**

- ✅ **PROD 스테이지**: 모든 환경 (개발, 테스트, 프로덕션)에서 사용
- ❌ **DEV 스테이지**: 사용하지 않음, 리소스 제거 예정

---

## 🎯 결정 배경

### 1. 현재 상태
- Frontend `.env.local`은 이미 PROD 엔드포인트 사용 중
- Backend 서비스들은 PROD stage로 배포됨
- Cognito User Pool은 CDK로 배포 (stage 구분 없음)
- DynamoDB 테이블도 stage suffix 없이 운영 가능

### 2. 결정 이유

**비용 절감:**
- 단일 스테이지로 AWS 리소스 비용 최소화
- DynamoDB, Lambda, API Gateway 등 중복 리소스 불필요

**관리 복잡도 감소:**
- 하나의 환경만 관리
- 배포 프로세스 단순화
- 버전 관리 용이

**초기 단계에 적합:**
- 현재 사용자 규모에서 dev/prod 분리 불필요
- 빠른 개발 및 배포 우선순위

**실용적 접근:**
- 로컬 개발은 `localhost`에서 진행
- 모든 백엔드 테스트는 PROD 스테이지 사용
- 필요 시 추가 스테이지 생성 가능 (확장성 유지)

---

## 🏗️ 현재 아키텍처 (PROD Only)

```
┌─────────────────────────────────────────────────┐
│  개발 환경 (Local)                               │
│  - Frontend: localhost:3002                     │
│  - Backend API: PROD 엔드포인트 사용             │
│  - .env.local: PROD stage 설정                  │
└─────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────┐
│  PROD Stage (AWS)                               │
│  ┌───────────────────────────────────────────┐  │
│  │  API Gateway - /prod                      │  │
│  │  - Auth Service                           │  │
│  │  - Patient Service                        │  │
│  │  - Consultation Service                   │  │
│  │  - Admin Service                          │  │
│  └───────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────┐  │
│  │  AWS Resources                            │  │
│  │  - DynamoDB Tables (no stage suffix)     │  │
│  │  - Cognito User Pool (CDK)               │  │
│  │  - S3 Buckets                            │  │
│  └───────────────────────────────────────────┘  │
└─────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────┐
│  AWS Amplify (Production)                       │
│  - Domain: app.entanglecare.com                 │
│  - Environment: PROD endpoints                  │
│  - Auto-deploy: main branch                    │
└─────────────────────────────────────────────────┘
```

---

## 📋 현재 PROD 스테이지 구성

### Frontend 환경 변수 (.env.local)

```bash
# API Endpoints (모두 /prod)
NEXT_PUBLIC_API_GATEWAY_URL=https://xrpuzj1b7g.execute-api.ap-northeast-2.amazonaws.com/prod
NEXT_PUBLIC_PATIENT_SERVICE_URL=https://0oh5r86ep8.execute-api.ap-northeast-2.amazonaws.com/prod
NEXT_PUBLIC_CONSULTATION_SERVICE_URL=https://1j9df91t9h.execute-api.ap-northeast-2.amazonaws.com/prod

# Cognito (CDK-deployed)
NEXT_PUBLIC_COGNITO_USER_POOL_ID=ap-northeast-2_pkcnyoUZl
NEXT_PUBLIC_COGNITO_CLIENT_ID=2qftebvqpsf9spe57tdkvfudaa

# S3
NEXT_PUBLIC_S3_BUCKET=entangle-v2-consultations-dev  # Note: bucket name은 -dev이지만 PROD 사용
```

### Backend Serverless 설정

```yaml
# backend/*/serverless.yml
provider:
  stage: ${opt:stage, 'dev'}  # 기본값은 'dev'이지만 실제 배포는 --stage prod 사용
```

**배포 명령어:**
```bash
# 모든 서비스는 PROD로 배포
npx serverless deploy --stage prod
```

### AWS 리소스

**DynamoDB Tables:**
- `entangle-users-prod` (또는 suffix 없이 `entangle-users`)
- `entangle-patients-prod`
- `entangle-consultation-sessions-prod`
- `entangle-video-progress-prod`
- `entangle-ai-conversations-prod`
- `entangle-email-verification-tokens-prod`

**Cognito:**
- User Pool ID: `ap-northeast-2_pkcnyoUZl` (CDK 배포, stage 구분 없음)

**S3 Buckets:**
- `entangle-v2-consultations-dev` (실제로는 PROD 용도로 사용)

---

## 🚀 배포 프로세스

### 로컬 개발

```bash
# 1. Frontend 개발 서버 실행
cd frontend
npm run dev  # localhost:3002

# 2. Backend API는 PROD 엔드포인트 사용
# .env.local에 PROD 엔드포인트 설정됨
```

### Backend 배포

```bash
# 모든 서비스 PROD로 배포
cd backend/auth-service
npx serverless deploy --stage prod

cd ../patient-service
npx serverless deploy --stage prod

cd ../consultation-service
npx serverless deploy --stage prod

cd ../admin-service
npx serverless deploy --stage prod
```

### Frontend 배포 (AWS Amplify)

```bash
# Git push로 자동 배포
git add .
git commit -m "feat: update feature"
git push origin main

# Amplify가 자동으로 빌드 및 배포
# Environment variables: PROD 엔드포인트 설정
```

---

## ⚠️ DEV 스테이지 제거 계획

### 제거 대상 리소스

**옵션 1: 즉시 제거 (권장하지 않음)**
```bash
# DEV stage 리소스 삭제 (주의!)
cd backend/auth-service
npx serverless remove --stage dev

cd ../patient-service
npx serverless remove --stage dev
# ... 모든 서비스 반복
```

**옵션 2: 단계적 제거 (권장)**
1. ✅ **1단계 (완료)**: 모든 코드와 문서를 PROD 스테이지 기준으로 업데이트
2. ⏳ **2단계 (대기)**: 30일간 PROD 스테이지만 사용하며 안정성 확인
3. 🔄 **3단계 (미래)**: DEV 스테이지 리소스 정리 (필요 시)

### 제거하지 않을 항목

- Backend `serverless.yml`의 `${opt:stage, 'dev'}` 기본값
  - 코드 변경 없이 유지
  - 배포 시 `--stage prod` 명시적으로 지정
- DynamoDB 테이블 스키마
  - Stage suffix 패턴 유지 (확장성)
- 문서화된 DEV 관련 내용
  - Archive 폴더로 이동

---

## 📝 향후 확장 시나리오

### 시나리오 1: DEV 스테이지 필요 시

**상황:**
- 팀 규모 확대
- 대규모 기능 개발 필요
- 프로덕션 데이터 보호 필요

**재도입 방법:**
```bash
# 1. Backend DEV 배포
npx serverless deploy --stage dev

# 2. .env.local을 DEV 엔드포인트로 변경
NEXT_PUBLIC_API_GATEWAY_URL=...../dev

# 3. DynamoDB 테이블 자동 생성 (serverless.yml 리소스 정의)
```

### 시나리오 2: Staging 환경 추가

**상황:**
- QA 팀 전용 환경 필요
- 프로덕션 배포 전 검증 필요

**구성:**
```bash
# Staging 스테이지 배포
npx serverless deploy --stage staging

# AWS Amplify Staging 브랜치 설정
# - staging 브랜치 → staging 환경 배포
# - main 브랜치 → prod 환경 배포
```

---

## 🔗 관련 문서

### 현재 상태 문서
- [PRODUCTION_READINESS_CHECKLIST.md](./PRODUCTION_READINESS_CHECKLIST.md) - PROD 스테이지 준비 상태
- [ENV_SETUP.md](../developer/ENV_SETUP.md) - 환경 변수 설정 (PROD 기준)
- [AWS_NATIVE_CICD.md](./AWS_NATIVE_CICD.md) - PROD 배포 파이프라인

### 아카이브 문서
- [STAGE_UNIFICATION_PLAN.md](./STAGE_UNIFICATION_PLAN.md) - DEV 통합 계획 (미실행, 참고용)

### 아키텍처 문서
- [CURRENT_ARCHITECTURE.md](../architecture/CURRENT_ARCHITECTURE.md) - 100% Serverless 아키텍처

---

## 🎯 핵심 원칙

### DO ✅
- ✅ 모든 배포는 `--stage prod` 명시
- ✅ `.env.local`은 PROD 엔드포인트 사용
- ✅ AWS Amplify 환경 변수는 PROD 설정
- ✅ DynamoDB 테이블은 `-prod` suffix (또는 suffix 없이)
- ✅ 문서는 PROD 기준으로 작성

### DON'T ❌
- ❌ DEV 스테이지 리소스 생성하지 않기
- ❌ 혼합 사용 (dev/prod 동시) 금지
- ❌ Stage 관련 환경 변수 혼동 주의
- ❌ 문서 없이 stage 변경 금지

---

## 📊 의사결정 요약

| 항목 | 결정 | 이유 |
|-----|------|------|
| **Stage 수** | 1개 (PROD만) | 비용 절감, 관리 단순화 |
| **로컬 개발** | PROD API 사용 | 실제 환경과 동일한 테스트 |
| **배포 전략** | PROD 직접 배포 | 빠른 iteration, 초기 단계 |
| **데이터베이스** | PROD 공유 | 단일 데이터 소스 |
| **확장성** | Stage 추가 가능 | 필요 시 DEV/Staging 재도입 |

---

## ✅ 체크리스트

### 현재 상태 확인
- [x] Frontend `.env.local`이 PROD 엔드포인트 사용
- [x] Backend 서비스들이 PROD stage로 배포됨
- [x] AWS Amplify 환경 변수가 PROD 설정
- [x] 문서가 PROD 기준으로 업데이트됨

### 정리 작업
- [ ] DEV stage 리소스 목록 작성
- [ ] DEV stage 리소스 사용 여부 확인
- [ ] 30일 후 DEV 리소스 제거 계획 수립
- [ ] 팀원들에게 PROD only 정책 공유

---

**작성일**: 2025-10-25
**작성자**: Entangle 개발팀
**상태**: ✅ PROD 스테이지 단일 운영 확정
**다음 검토**: 2025-11-25 (30일 후)
**버전**: 1.0.0
