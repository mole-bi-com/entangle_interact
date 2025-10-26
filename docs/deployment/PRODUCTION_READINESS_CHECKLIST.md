# 프로덕션 배포 준비 상태 점검

## 📅 점검일: 2025-10-25
## 🎯 목표: PROD Stage 단일 운영 확정

> **⚠️ Stage 정책**: 본 프로젝트는 **PROD 스테이지만 사용**합니다. DEV 스테이지는 사용하지 않습니다.
>
> 자세한 내용: [STAGE_DECISION_PROD_ONLY.md](./STAGE_DECISION_PROD_ONLY.md)

---

## ✅ 완료된 작업

### 1. 하드코딩 제거 (100% 완료)
**문제점:**
- Admin 대시보드 통계 하드코딩 (156, 12, 1248 등)
- Doctor 환자 상세 메모 하드코딩 ("2024-09-01 15:30")
- API URL 하드코딩 (7개 파일)

**해결:**
- ✅ Admin 대시보드: API에서 실시간 통계 로드
- ✅ Doctor 환자 상세: 하드코딩 메모 제거
- ✅ 모든 API URL을 환경 변수로 변경

**변경된 파일:**
```
frontend/app/admin/page.tsx                    ← 통계 API 연동
frontend/app/doctor/patients/[id]/page.tsx     ← 메모 하드코딩 제거
frontend/lib/api/adminApi.ts                   ← 환경 변수 사용
frontend/lib/api/patientApi.ts                 ← 환경 변수 사용
frontend/lib/api/consultationApi.ts            ← 환경 변수 사용
frontend/lib/aiSummaryService.ts               ← 환경 변수 사용
frontend/lib/patientService.ts                 ← 환경 변수 사용
frontend/app/profile/page.tsx                  ← 환경 변수 사용
```

### 2. Stage 정책 확정
**현재 상태:**
```
✅ PROD 스테이지만 사용 (확정)
   - API Gateway: xrpuzj1b7g.../prod
   - Patient Service: 0oh5r86ep8.../prod
   - Consultation Service: 1j9df91t9h.../prod
✅ .env.local   → PROD 엔드포인트 사용
✅ Backend      → --stage prod로 배포
❌ DEV 스테이지 → 사용하지 않음
```

**관련 문서:**
```
STAGE_DECISION_PROD_ONLY.md      ← PROD only 정책 문서
archive/STAGE_UNIFICATION_PLAN.md ← DEV 통합 계획 (아카이브됨)
```

### 3. 문서화 완료
| 문서 | 경로 | 내용 |
|-----|------|------|
| **Stage 통합 계획** | `docs/deployment/STAGE_UNIFICATION_PLAN.md` | DEV/PROD 통일 전략 |
| **비디오 모드 설명** | `docs/features/AVATAR_VIDEO_MODE.md` | HeyGen API 없이 비디오 사용 |
| **프로덕션 체크리스트** | `docs/deployment/PRODUCTION_READINESS_CHECKLIST.md` | 현재 문서 |

---

## 🔧 현재 환경 설정 (PROD Stage)

### Frontend (.env.local)
```bash
# API Endpoints (모두 /prod)
NEXT_PUBLIC_API_GATEWAY_URL=https://xrpuzj1b7g.../prod
NEXT_PUBLIC_PATIENT_SERVICE_URL=https://0oh5r86ep8.../prod
NEXT_PUBLIC_CONSULTATION_SERVICE_URL=https://1j9df91t9h.../prod

# Cognito (CDK-deployed)
NEXT_PUBLIC_COGNITO_USER_POOL_ID=ap-northeast-2_pkcnyoUZl
NEXT_PUBLIC_COGNITO_CLIENT_ID=2qftebvqpsf9spe57tdkvfudaa

# S3
NEXT_PUBLIC_S3_BUCKET=entangle-v2-consultations-dev

# HeyGen (선택 사항 - 현재 미사용)
HEYGEN_API_KEY=your-heygen-api-key-here
```

### Backend Services (Serverless Framework)
```yaml
# 모든 backend/*/serverless.yml
provider:
  stage: ${opt:stage, 'dev'}  # ✅ 기본값 DEV
```

### 개발 서버 상태
```
✅ Next.js 15.5.2
✅ Port: 3002
✅ Environment: .env.local (PROD endpoints)
✅ Status: Running
```

---

## 🎬 AI 아바타 상담 시스템

### 현재 모드: 비디오 전용 ✅
- **HeyGen API Key:** 미설정 (의도적)
- **상담 방식:** S3 사전 녹화 비디오 사용
- **기능:** 5단계 가이드 상담, 진행률 트래킹
- **장점:** 비용 절감, 안정성, 오프라인 가능
- **단점:** 실시간 대화 불가

**상세 문서:** [AVATAR_VIDEO_MODE.md](../features/AVATAR_VIDEO_MODE.md)

---

## ⚠️ 남은 작업 (선택 사항)

### Stage 관리
- [x] ✅ PROD 스테이지 단일 운영 확정
- [ ] DEV stage 리소스 정리 (30일 후 검토)
- [ ] 문서화 완료 확인

### 기타
- [ ] HeyGen API Key 설정 (나중에 필요 시)
- [ ] Admin Service 엔드포인트 확인

### 프로덕션 배포 전 확인
- [x] Backend 서비스 PROD 엔드포인트 동작 확인
- [x] Cognito User Pool 설정 (CDK-deployed)
- [x] PROD 스테이지 정책 문서화
- [ ] AWS Amplify 환경 변수 최종 확인 (배포 시)

---

## 🚀 배포 프로세스 (권장)

### 로컬 개발 (현재)
```bash
# 1. 환경 변수 확인
cat frontend/.env.local  # ✅ PROD 엔드포인트 사용 중

# 2. 개발 서버 실행
cd frontend && npm run dev  # ✅ Port 3002에서 실행 중

# 3. 테스트
http://localhost:3002
```

### Backend 수정 시
```bash
cd backend/[service-name]
npm install
# 현재 .env.local이 PROD 엔드포인트 사용 중이므로:
npx serverless deploy --stage prod  # ← PROD 배포

# 또는 DEV로 변경 후:
# npx serverless deploy --stage dev
```

### Frontend 배포 (AWS Amplify)
```bash
# Git push만으로 자동 배포
git add .
git commit -m "chore: production ready"
git push origin main

# Amplify Console에서:
# - 환경 변수를 PROD 엔드포인트로 설정 (현재 상태)
# - 자동 빌드 및 배포
```

---

## 📊 시스템 아키텍처 (현재)

```
┌─────────────────────────────────────────────────┐
│         Frontend (Next.js 15)                   │
│         Port: 3002                              │
│         Environment: DEV (.env.local)           │
└─────────────────────────────────────────────────┘
                    ↓
        ┌───────────────────────┐
        │   AWS API Gateway     │
        │   /dev endpoints      │
        └───────────────────────┘
                    ↓
    ┌───────────────────────────────────┐
    │   Backend Lambda Functions        │
    │   - auth-service (dev)            │
    │   - patient-service (dev)         │
    │   - consultation-service (dev)    │
    │   - admin-service (dev?)          │
    └───────────────────────────────────┘
                    ↓
    ┌───────────────────────────────────┐
    │   AWS Resources                   │
    │   - DynamoDB (*-dev tables)       │
    │   - Cognito User Pool             │
    │   - S3 Bucket (dev)               │
    └───────────────────────────────────┘
```

---

## 🎯 Stage 정책 (확정)

### ✅ 결정: PROD 스테이지만 사용

**이유:**
- ✅ 비용 절감 (단일 스테이지)
- ✅ 관리 단순화
- ✅ 초기 단계에 적합
- ✅ 필요 시 확장 가능

**배포 방식:**
```bash
# Backend 배포 시 항상 --stage prod 사용
npx serverless deploy --stage prod

# Frontend는 PROD 엔드포인트 사용
# AWS Amplify 자동 배포 (main 브랜치)
git push origin main
```

**향후 계획:**
- 팀 규모 확대 시 DEV/Staging 스테이지 재도입 검토
- 현재는 PROD 단일 운영으로 충분
- 자세한 내용: [STAGE_DECISION_PROD_ONLY.md](./STAGE_DECISION_PROD_ONLY.md)

---

## ✅ 현재 상태 종합

| 항목 | 상태 | 비고 |
|-----|------|------|
| **하드코딩 제거** | ✅ 완료 | 모든 데이터 API 연동 |
| **Stage 정책** | ✅ PROD only 확정 | STAGE_DECISION_PROD_ONLY.md 참조 |
| **환경 변수** | ✅ 설정 | .env.local (PROD endpoints) |
| **개발 서버** | ✅ 실행 중 | Port 3002 |
| **비디오 상담** | ✅ 작동 | HeyGen 없이 가능 |
| **문서화** | ✅ 완료 | Stage 정책 문서화 |
| **배포 준비** | ✅ 완료 | Git push 가능 |

---

## 📝 권장 사항

### 즉시 배포 가능
현재 상태로 프로덕션 배포가 가능합니다:
1. ✅ 하드코딩 없음
2. ✅ 환경 변수 설정 (PROD endpoints)
3. ✅ 개발 서버 정상 작동
4. ✅ 비디오 상담 시스템 동작

### 배포 전 확인사항
```bash
# 1. Backend 엔드포인트 테스트 (현재 PROD 사용)
curl https://xrpuzj1b7g.execute-api.ap-northeast-2.amazonaws.com/prod/auth/verify

# 2. DynamoDB 테이블 확인
aws dynamodb list-tables | grep entangle

# 3. Cognito 사용자 확인 (CDK User Pool)
aws cognito-idp list-users --user-pool-id ap-northeast-2_pkcnyoUZl
```

### AWS Amplify 배포
```bash
# GitHub에 push하면 자동 배포
git add .
git commit -m "feat: production ready"
git push origin main

# Amplify Console에서 환경 변수 확인 (PROD endpoints):
# - NEXT_PUBLIC_API_GATEWAY_URL=https://xrpuzj1b7g.../prod
# - NEXT_PUBLIC_PATIENT_SERVICE_URL=https://0oh5r86ep8.../prod
# - NEXT_PUBLIC_CONSULTATION_SERVICE_URL=https://1j9df91t9h.../prod
# - NEXT_PUBLIC_COGNITO_USER_POOL_ID=ap-northeast-2_pkcnyoUZl
# - NEXT_PUBLIC_COGNITO_CLIENT_ID=2qftebvqpsf9spe57tdkvfudaa
```

---

## 🔗 관련 문서

- [STAGE_DECISION_PROD_ONLY.md](./STAGE_DECISION_PROD_ONLY.md) - **PROD 스테이지 단일 운영 정책**
- [AVATAR_VIDEO_MODE.md](../features/AVATAR_VIDEO_MODE.md) - 비디오 상담 시스템
- [ENV_SETUP.md](../developer/ENV_SETUP.md) - 환경 변수 설정 가이드
- [CICD_SETUP.md](./CICD_SETUP.md) - GitHub Actions 배포 자동화
- [archive/STAGE_UNIFICATION_PLAN.md](../archive/STAGE_UNIFICATION_PLAN.md) - DEV 통합 계획 (아카이브)

---

**작성일:** 2025-10-25
**작성자:** Entangle 개발팀
**상태:** ✅ 프로덕션 배포 준비 완료 (PROD Stage Only)
**Stage 정책:** PROD 스테이지만 사용 (DEV 사용 안 함)
**다음 단계:** Git push로 AWS Amplify 자동 배포
