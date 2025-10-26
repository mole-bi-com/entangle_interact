# 실제 배포 현황 (Actual Deployment Status)

**작성일**: 2025-10-25
**작성 방법**: AWS CLI를 통한 실제 리소스 확인
**목적**: 코드 분석과 실제 배포 환경 비교

---

## 🚨 중요 발견사항 (Critical Findings)

### ⚠️ 데이터 위치 불일치 (Data Location Mismatch)

**현재 시스템 구성:**
```
Frontend (.env.local)
  ↓
Cognito: ap-northeast-2_pkcnyoUZl (2 users) ✅
  ↓
PROD APIs: xrpuzj1b7g, 0oh5r86ep8, 1j9df91t9h ✅
  ↓
DynamoDB: entangle-*-prod tables (5 users, 0 patients) ❌ 거의 비어있음!
```

**사용되지 않는 데이터:**
```
CDK Deployment
  ↓
DynamoDB: entangle-v2-*-dev tables
  - entangle-v2-users-dev: 19 items ❌ 접근 불가
  - entangle-v2-patients-dev: 8 items ❌ 접근 불가
```

**결론**:
- ✅ 프로덕션은 정상 작동 (2명의 활성 유저)
- ⚠️ 19명의 유저 데이터가 entangle-v2-*-dev 테이블에 고립됨
- ⚠️ 8명의 환자 데이터가 entangle-v2-*-dev 테이블에 고립됨
- 💡 CDK에서 Serverless Framework로 마이그레이션 시 데이터 이전이 완료되지 않은 것으로 추정

---

## 📊 API Gateway (5개)

| API Name | API ID | Stage | Created | Status | Action |
|----------|--------|-------|---------|--------|--------|
| prod-entangle-auth | xrpuzj1b7g | prod | 2025-10-19 | ✅ 사용 중 | 유지 |
| prod-entangle-patient-service | 0oh5r86ep8 | prod | 2025-10-19 | ✅ 사용 중 | 유지 |
| prod-entangle-consultation-service | 1j9df91t9h | prod | 2025-10-19 | ✅ 사용 중 | 유지 |
| prod-entangle-admin-service | y40ojgynh1 | prod | 2025-10-19 | ✅ 사용 중 | 유지 |
| entangle-api-dev | kz4wkjck2l | dev | 2025-09-17 | ❌ 미사용 (Terraform?) | 삭제 검토 |

**결론**:
- 4개의 PROD API는 모두 사용 중 (frontend/.env.local에서 참조)
- 1개의 DEV API는 9월에 생성된 것으로 Terraform 시절의 유물로 추정 → 삭제 가능

---

## 🔧 Lambda Functions (45개)

| Service | Count | Stage | Last Modified | SDK Version | Status |
|---------|-------|-------|---------------|-------------|--------|
| entangle-auth-prod | 11 | prod | 2025-10-25 | ✅ AWS SDK v3 | ✅ 사용 중 |
| entangle-patient-service | 10 | prod | 2025-10-25 | ✅ AWS SDK v3 | ✅ 사용 중 |
| entangle-consultation-service | 15 | prod | 2025-10-25 | ✅ AWS SDK v3 | ✅ 사용 중 |
| entangle-admin-service | 6 | prod | 2025-10-25 | ✅ AWS SDK v3 | ✅ 사용 중 |
| entangle-prod-user-migration | 1 | prod (CDK) | 2025-10-19 | ✅ AWS SDK v3 | ⚠️ Cognito 마이그레이션용 |
| entangle-v2-dev-user-migration | 2 | dev (CDK) | 2025-10-19 | ✅ AWS SDK v3 | ⚠️ Cognito 마이그레이션용 |

**총 Lambda Functions**: 45개
- **사용 중**: 42개 (4개 서비스 × ~10개)
- **마이그레이션용**: 3개 (CDK Cognito 마이그레이션 Lambda)

**AWS SDK v3 마이그레이션 상태**:
- ✅ **consultation-service**: 마이그레이션 완료 (2025-10-25)
  - 15개 함수, 25개 SDK 호출 변환
  - `handler.js` - DynamoDB + S3 operations
- ✅ **admin-service**: 마이그레이션 완료 (2025-10-25)
  - 6개 함수, 모든 DynamoDB operations 변환
  - Cognito User Pool ID 수정 포함
- ✅ **auth-service**: 처음부터 v3 사용
  - TypeScript 기반, service layer pattern
  - `src/services/` - 모든 AWS 서비스 v3
- ✅ **patient-service**: 처음부터 v3 사용

**결론**:
- ✅ **모든 PROD Lambda가 AWS SDK v3 사용 중**
- ✅ Serverless Framework PROD Lambda들은 모두 활성 상태
- ✅ 2025-10-25 배포로 SDK v3 마이그레이션 완료
- ⚠️ CDK 마이그레이션 Lambda들은 Cognito User Pool 마이그레이션 전용
- ✅ DEV stage Lambda는 없음 (이미 정리됨)

**참고**: [AWS SDK v3 Migration Guide](../troubleshooting/AWS_SDK_V3_MIGRATION.md)

---

## 👥 Cognito User Pools (2개)

| Pool Name | Pool ID | Users | Created | Status | Action |
|-----------|---------|-------|---------|--------|--------|
| entangle-v2-dev-users | ap-northeast-2_pkcnyoUZl | 2 | 2025-10-19 | ✅ 사용 중 | 유지 |
| entangle-prod-users | ap-northeast-2_SHiDTc9pv | 0 | 2025-10-19 | ❌ 비어있음 | 삭제 가능 |

**Lambda Configuration 확인:**
```bash
# entangle-auth-prod-getUserProfile 환경변수
COGNITO_USER_POOL_ID=ap-northeast-2_pkcnyoUZl
COGNITO_CLIENT_ID=2qftebvqpsf9spe57tdkvfudaa
```

**결론**:
- Frontend와 PROD APIs 모두 `ap-northeast-2_pkcnyoUZl` 사용 ✅
- `ap-northeast-2_SHiDTc9pv` (entangle-prod-users)는 생성되었으나 사용되지 않음 ❌
- 삭제 가능: ap-northeast-2_SHiDTc9pv 및 관련 CDK stack (entangle-prod-auth)

---

## 💾 DynamoDB Tables (16개)

### Serverless Framework PROD Tables (8개)

| Table Name | Items | Size | Status | Notes |
|------------|-------|------|--------|-------|
| entangle-users-prod | 5 | 1,576 bytes | ⚠️ 데이터 있음 | PROD API가 사용 중 |
| entangle-patients-prod | 0 | 0 bytes | ❌ 비어있음 | PROD API가 사용 중 |
| entangle-doctors-prod | 0 | - | ❌ 비어있음 | PROD API가 사용 중 |
| entangle-consultations-prod | 0 | 0 bytes | ❌ 비어있음 | PROD API가 사용 중 |
| entangle-guided-sessions-prod | 0 | 0 bytes | ❌ 비어있음 | PROD API가 사용 중 |
| entangle-messages-prod | ? | - | 확인 필요 | PROD API가 사용 중 |
| entangle-assignments-prod | ? | - | 확인 필요 | PROD API가 사용 중 |
| entangle-email-verification-tokens-prod | ? | - | 확인 필요 | PROD API가 사용 중 |

**Lambda Configuration 확인:**
```bash
# entangle-auth-prod-getUserProfile 환경변수
USERS_TABLE=entangle-users-prod
PATIENTS_TABLE=entangle-patients-prod
VERIFICATION_TOKENS_TABLE=entangle-email-verification-tokens-prod
```

### CDK Dev Tables (8개)

| Table Name | Items | Size | Status | Notes |
|------------|-------|------|--------|-------|
| entangle-v2-users-dev | 19 | 4,759 bytes | ⚠️ 데이터 있음 | API 연결 안됨 (고립됨) |
| entangle-v2-patients-dev | 8 | 11,930 bytes | ⚠️ 데이터 있음 | API 연결 안됨 (고립됨) |
| entangle-v2-doctors-dev | 0 | - | ❌ 비어있음 | 사용 안됨 |
| entangle-v2-consultations-dev | 0 | 0 bytes | ❌ 비어있음 | 사용 안됨 |
| entangle-v2-guided-sessions-dev | 0 | 0 bytes | ❌ 비어있음 | 사용 안됨 |
| entangle-v2-messages-dev | ? | - | 확인 필요 | 사용 안됨 |
| entangle-v2-assignments-dev | ? | - | 확인 필요 | 사용 안됨 |
| entangle-v2-email-verification-tokens-dev | ? | - | 확인 필요 | 사용 안됨 |

**총 DynamoDB Tables**: 16개
- **PROD (Serverless)**: 8개 - PROD API가 사용 중이지만 대부분 비어있음
- **DEV (CDK)**: 8개 - API 연결 안됨, 19 users + 8 patients 데이터 고립

---

## 🗄️ S3 Buckets (6개)

| Bucket Name | Purpose | Created | Size | Action |
|-------------|---------|---------|------|--------|
| entangle-v2-consultations-dev | CDK Consultations Storage | 2025-10-19 | 확인 필요 | 검토 필요 |
| entangle-amplify-deploy-24556 | Amplify Frontend Deploy | 2025-09-04 | - | ✅ 유지 (필수) |
| entangle-auth-prod-serverlessdeploymentbucket-* | Serverless Deploy | 2025-10-19 | - | ✅ 유지 (필수) |
| entangle-patient-service--serverlessdeploymentbucket-* | Serverless Deploy | 2025-10-19 | - | ✅ 유지 (필수) |
| entangle-consultation-ser-serverlessdeploymentbucket-* | Serverless Deploy | 2025-10-19 | - | ✅ 유지 (필수) |
| entangle-admin-service-pr-serverlessdeploymentbucket-* | Serverless Deploy | 2025-10-19 | - | ✅ 유지 (필수) |

**결론**:
- 5개의 Serverless deployment 버킷은 필수 (각 서비스마다 필요)
- 1개의 Amplify 버킷은 필수
- entangle-v2-consultations-dev는 CDK에서 생성, 사용 여부 확인 필요

---

## ☁️ CloudFormation Stacks (11개)

### Serverless Framework Stacks (4개 - PROD)

| Stack Name | Status | Created | Purpose |
|------------|--------|---------|---------|
| entangle-auth-prod | UPDATE_COMPLETE | 2025-10-19 | ✅ 사용 중 |
| entangle-patient-service-prod | UPDATE_COMPLETE | 2025-10-19 | ✅ 사용 중 |
| entangle-consultation-service-prod | UPDATE_COMPLETE | 2025-10-19 | ✅ 사용 중 |
| entangle-admin-service-prod | UPDATE_COMPLETE | 2025-10-19 | ✅ 사용 중 |

### CDK Stacks - Dev (3개)

| Stack Name | Status | Created | Purpose |
|------------|--------|---------|---------|
| entangle-v2-dev-auth | UPDATE_COMPLETE | 2025-10-19 | ⚠️ Cognito 사용 중 |
| entangle-v2-dev-database | CREATE_COMPLETE | 2025-10-19 | ⚠️ 데이터 있지만 고립 |
| entangle-v2-dev-storage | CREATE_COMPLETE | 2025-10-19 | ⚠️ S3 bucket 생성 |

### CDK Stacks - Prod (4개)

| Stack Name | Status | Created | Purpose |
|------------|--------|---------|---------|
| entangle-prod-auth | CREATE_COMPLETE | 2025-10-19 | ❌ 비어있는 Cognito |
| entangle-prod-database | CREATE_COMPLETE | 2025-10-19 | ❌ 생성만 되고 미사용 |
| entangle-prod-storage | CREATE_COMPLETE | 2025-10-19 | ❌ 생성만 되고 미사용 |
| entangle-prod-email | CREATE_COMPLETE | 2025-10-19 | 확인 필요 |

**총 CloudFormation Stacks**: 11개
- **Serverless PROD**: 4개 ✅ 모두 사용 중
- **CDK Dev**: 3개 ⚠️ Cognito만 사용 중, 나머지는 데이터 고립
- **CDK Prod**: 4개 ❌ 생성되었으나 거의 미사용

---

## 🎯 현재 시스템 아키텍처 (Actual Architecture)

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (Next.js 15.0.3)                 │
│                  app.entanglecare.com                        │
│                                                              │
│  Environment:                                                │
│  - Cognito: ap-northeast-2_pkcnyoUZl (CDK v2-dev) ✅        │
│  - Auth API: xrpuzj1b7g.../prod (Serverless) ✅            │
│  - Patient API: 0oh5r86ep8.../prod (Serverless) ✅         │
│  - Consultation API: 1j9df91t9h.../prod (Serverless) ✅    │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ↓
┌─────────────────────────────────────────────────────────────┐
│              Cognito User Pool (CDK)                         │
│          ap-northeast-2_pkcnyoUZl (v2-dev)                  │
│                   2 active users                             │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ↓
┌─────────────────────────────────────────────────────────────┐
│          Lambda Functions (Serverless Framework)             │
│                PROD Stage - Node.js 18.x                     │
│              ✅ ALL using AWS SDK v3                         │
│                                                              │
│  - entangle-auth-prod-* (11 functions)                      │
│    • TypeScript, service layer pattern                      │
│    • SDK v3 from the start                                  │
│                                                              │
│  - entangle-patient-service-prod-* (10 functions)           │
│    • SDK v3 from the start                                  │
│                                                              │
│  - entangle-consultation-service-prod-* (15 functions)      │
│    • Migrated to SDK v3 on 2025-10-25                       │
│    • 25 SDK calls converted                                 │
│                                                              │
│  - entangle-admin-service-prod-* (6 functions)              │
│    • Migrated to SDK v3 on 2025-10-25                       │
│    • All DynamoDB operations converted                      │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ↓
┌─────────────────────────────────────────────────────────────┐
│        DynamoDB Tables (Serverless Framework)                │
│                    entangle-*-prod                           │
│  - users: 5 items ⚠️                                        │
│  - patients: 0 items ❌                                     │
│  - consultations: 0 items ❌                                │
│  - doctors: 0 items ❌                                      │
│  - guided-sessions: 0 items ❌                              │
│  - messages: ? items                                         │
│  - assignments: ? items                                      │
│  - email-verification-tokens: ? items                        │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│         🚫 고립된 데이터 (Orphaned Data)                     │
│        DynamoDB Tables (CDK entangle-v2-*-dev)               │
│  - users: 19 items ⚠️ (접근 불가)                           │
│  - patients: 8 items ⚠️ (접근 불가)                         │
│  - consultations: 0 items                                    │
│  - doctors: 0 items                                          │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│         🗑️ 사용되지 않는 리소스 (Unused)                     │
│  - Cognito: ap-northeast-2_SHiDTc9pv (0 users)              │
│  - API Gateway: entangle-api-dev (kz4wkjck2l)               │
│  - CloudFormation: entangle-prod-* (CDK stacks)             │
└─────────────────────────────────────────────────────────────┘
```

---

## 📋 요약 및 권장사항

### ✅ 사용 중인 리소스 (유지)

1. **Cognito User Pool**: ap-northeast-2_pkcnyoUZl (entangle-v2-dev-users)
   - 2 active users
   - CDK v2-dev deployment

2. **API Gateways**: 4개 PROD APIs (auth, patient, consultation, admin)
   - All serving PROD traffic
   - Created 2025-10-19

3. **Lambda Functions**: 42개 PROD functions
   - **✅ 모두 AWS SDK v3 사용 중**
   - Node.js 18.x runtime
   - Last deployed: 2025-10-25
   - Migration history:
     * auth-service: v3 from start (TypeScript)
     * patient-service: v3 from start
     * consultation-service: migrated 2025-10-25 (25 calls)
     * admin-service: migrated 2025-10-25

4. **DynamoDB Tables**: 8개 entangle-*-prod tables
   - Connected to PROD APIs
   - Mostly empty (needs data migration)

5. **S3 Buckets**: 6개 (Amplify + 5 Serverless deployment buckets)
   - All in active use

6. **CloudFormation Stacks**: 4개 Serverless PROD stacks
   - All UPDATE_COMPLETE status

### ⚠️ 데이터 마이그레이션 필요

**문제**: 19 users + 8 patients가 entangle-v2-*-dev 테이블에 고립됨

**옵션**:
1. **데이터 마이그레이션**: entangle-v2-*-dev → entangle-*-prod 테이블로 이동
2. **API 재설정**: PROD Lambda 환경변수를 entangle-v2-*-dev 테이블로 변경
3. **현재 유지**: 2명의 활성 유저만 사용, 나머지 데이터는 백업으로 보관

**권장**: 옵션 1 (데이터 마이그레이션) - 모든 유저 데이터를 PROD 테이블로 이전

### ❌ 삭제 가능한 리소스

1. **Cognito User Pool**: ap-northeast-2_SHiDTc9pv (entangle-prod-users) - 0 users
2. **API Gateway**: entangle-api-dev (kz4wkjck2l) - Terraform 시절 유물
3. **CloudFormation Stacks**: entangle-prod-* (CDK) - 생성되었으나 미사용
4. **DynamoDB Tables**: entangle-v2-*-dev (데이터 마이그레이션 후)
5. **CloudFormation Stacks**: entangle-v2-dev-* (CDK) (데이터 마이그레이션 후)

---

## 🔍 다음 단계

### 1단계: 데이터 검증 (즉시)
```bash
# 고립된 데이터 백업
mkdir -p backups/dynamodb-$(date +%Y%m%d)
aws dynamodb scan --table-name entangle-v2-users-dev --region ap-northeast-2 > backups/dynamodb-$(date +%Y%m%d)/users-dev.json
aws dynamodb scan --table-name entangle-v2-patients-dev --region ap-northeast-2 > backups/dynamodb-$(date +%Y%m%d)/patients-dev.json
```

### 2단계: 데이터 마이그레이션 계획 수립 (1-2일)
- entangle-v2-users-dev (19 items) → entangle-users-prod
- entangle-v2-patients-dev (8 items) → entangle-patients-prod
- 중복 검사 및 데이터 병합 전략 수립
- Cognito 유저 ID 매핑 확인

### 3단계: 마이그레이션 실행 (3-5일)
- Python/Node.js 스크립트로 데이터 이전
- 데이터 무결성 검증
- 프로덕션 모니터링

### 4단계: 리소스 정리 (1-2주)
- [RESOURCE_CLEANUP_PLAN.md](./RESOURCE_CLEANUP_PLAN.md) 참조
- 단계별 안전 삭제 실행
- CloudFormation stack 정리

---

## 🔗 관련 문서

- **[DETAILED_RESOURCE_ANALYSIS.md](./DETAILED_RESOURCE_ANALYSIS.md)** - 코드 기반 리소스 분석
- **[RESOURCE_CLEANUP_PLAN.md](./RESOURCE_CLEANUP_PLAN.md)** - 리소스 삭제 계획
- **[RESOURCE_INVENTORY.md](./RESOURCE_INVENTORY.md)** - AWS CLI 인벤토리 스크립트
- **[AWS_SDK_V3_MIGRATION.md](../troubleshooting/AWS_SDK_V3_MIGRATION.md)** - SDK v3 마이그레이션 가이드
- **[STAGE_DECISION_PROD_ONLY.md](./STAGE_DECISION_PROD_ONLY.md)** - PROD 스테이지 단일 운영 정책

---

**작성일**: 2025-10-25
**작성자**: Entangle Platform Team
**다음 검토일**: 2025-10-26
**AWS SDK Version**: v3 (모든 Lambda 함수)
**Node.js Runtime**: 18.x
