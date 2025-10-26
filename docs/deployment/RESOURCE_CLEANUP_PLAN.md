# AWS 리소스 정리 계획

## 📅 작성일: 2025-10-25
## 🎯 목적: 사용하지 않는 이전 배포 리소스 정리

> ⚠️ **주의**: 이 문서는 리소스 삭제 계획서입니다. 실제 삭제 전에 반드시 검증이 필요합니다.
>
> 📋 **코드 분석 완료**: [DETAILED_RESOURCE_ANALYSIS.md](./DETAILED_RESOURCE_ANALYSIS.md)에서 전체 리소스 맵 확인
>
> 🔍 **실제 배포 현황 확인 완료**: [ACTUAL_DEPLOYMENT_STATUS.md](./ACTUAL_DEPLOYMENT_STATUS.md)에서 AWS CLI로 확인한 실제 리소스 상태 확인

---

## 🚨 중요 발견사항 (2025-10-25 실제 확인)

### ⚠️ 데이터 위치 불일치 발견!

**실제 AWS 확인 결과**:
- ✅ **프로덕션 작동 중**: 2명의 활성 유저 사용 중
- ⚠️ **19명의 유저 데이터가 고립됨**: entangle-v2-users-dev 테이블 (PROD API 미연결)
- ⚠️ **8명의 환자 데이터가 고립됨**: entangle-v2-patients-dev 테이블 (PROD API 미연결)
- ❌ **PROD 테이블 대부분 비어있음**: entangle-*-prod 테이블들 (PROD API는 연결되어 있으나 데이터 없음)

**즉시 조치 필요**:
1. **데이터 마이그레이션 계획 수립** (우선순위 1)
   - entangle-v2-*-dev → entangle-*-prod 테이블로 데이터 이전
2. **그 후 리소스 정리 실행**

자세한 내용은 [ACTUAL_DEPLOYMENT_STATUS.md](./ACTUAL_DEPLOYMENT_STATUS.md) 참조

---

## 📋 현황 요약

### 배포 히스토리
Entangle 플랫폼은 다음과 같은 배포 변경 이력이 있습니다:

1. **초기 배포**: Terraform으로 인프라 구축
2. **Serverless Framework 배포**: DEV stage로 Lambda 함수 배포
3. **CDK 마이그레이션**: 새로운 Cognito User Pool 생성
4. **PROD Stage 통일**: DEV stage 중단, PROD stage만 사용

이 과정에서 **여러 버전의 리소스가 중복 생성**되었으며, 현재 일부만 사용 중입니다.

---

## ✅ 현재 사용 중인 리소스 (유지)

### API Gateway (PROD Stage)

#### Auth Service
- **Endpoint**: `https://xrpuzj1b7g.execute-api.ap-northeast-2.amazonaws.com/prod`
- **Lambda Count**: 11 functions
- **AWS SDK**: ✅ v3 (TypeScript, service layer pattern)
- **Status**: ✅ 현재 사용 중
- **Used By**: Frontend `.env.local`
- **Last Deployed**: 2025-10-25
- **Action**: **유지 필수**

#### Patient Service
- **Endpoint**: `https://0oh5r86ep8.execute-api.ap-northeast-2.amazonaws.com/prod`
- **Lambda Count**: 10 functions
- **AWS SDK**: ✅ v3 (from start)
- **Status**: ✅ 현재 사용 중
- **Used By**: Frontend `.env.local`
- **Last Deployed**: 2025-10-25
- **Action**: **유지 필수**

#### Consultation Service
- **Endpoint**: `https://1j9df91t9h.execute-api.ap-northeast-2.amazonaws.com/prod`
- **Lambda Count**: 15 functions
- **AWS SDK**: ✅ v3 (migrated 2025-10-25, 25 calls converted)
- **Status**: ✅ 현재 사용 중
- **Used By**: Frontend `.env.local`
- **Last Deployed**: 2025-10-25
- **Action**: **유지 필수**

#### Admin Service
- **Endpoint**: `https://y40ojgynh1.execute-api.ap-northeast-2.amazonaws.com/prod`
- **Lambda Count**: 6 functions
- **AWS SDK**: ✅ v3 (migrated 2025-10-25)
- **Status**: ✅ 현재 사용 중
- **Used By**: Admin operations
- **Last Deployed**: 2025-10-25
- **Action**: **유지 필수**

### Cognito User Pool (CDK-deployed)
- **User Pool ID**: `ap-northeast-2_pkcnyoUZl`
- **Client ID**: `2qftebvqpsf9spe57tdkvfudaa`
- **Status**: ✅ 현재 사용 중
- **Deployment**: CDK
- **Users**: 활성 사용자 있음
- **Action**: **유지 필수**

### S3 Bucket
- **Bucket Name**: `entangle-v2-consultations-dev`
- **Status**: ✅ 현재 사용 중
- **Purpose**: 비디오 파일 저장
- **Note**: 이름은 `-dev`이지만 PROD 용도로 사용
- **Action**: **유지 필수**

### DynamoDB Tables (PROD)
```
entangle-users-prod
entangle-patients-prod
entangle-consultation-sessions-prod
entangle-video-progress-prod
entangle-ai-conversations-prod
entangle-email-verification-tokens-prod
```
- **Status**: ✅ 현재 사용 중
- **Data**: 프로덕션 데이터 포함
- **Action**: **유지 필수**

---

## ⚠️ 삭제 대상 리소스 (실제 확인 완료)

### 1. API Gateway (Terraform 시절 유물) - 즉시 삭제 가능

#### entangle-api-dev (kz4wkjck2l)
- **Endpoint**: `https://kz4wkjck2l.execute-api.ap-northeast-2.amazonaws.com/dev`
- **Status**: ❌ 사용 안 함
- **Created**: 2025-09-17 (Terraform 시절)
- **Risk**: 낮음 (Frontend에서 참조 안 함)
- **Deletion Priority**: **높음**
- **실제 확인**: API ID가 어디에도 사용되지 않음

**Note**: DEV stage Serverless APIs는 이미 정리됨. 91653px313, ia0woa3w88, u2muouxu05는 실제로 존재하지 않음.

**삭제 명령어**:
```bash
# API Gateway 직접 삭제 (CloudFormation 외부에서 생성된 것으로 추정)
aws apigateway delete-rest-api --rest-api-id kz4wkjck2l --region ap-northeast-2
```

### 2. Cognito User Pool (CDK PROD) - 즉시 삭제 가능

#### entangle-prod-users (ap-northeast-2_SHiDTc9pv)
- **User Pool ID**: `ap-northeast-2_SHiDTc9pv`
- **Pool Name**: entangle-prod-users
- **Status**: ❌ **0명의 유저** (완전히 비어있음)
- **Created**: 2025-10-19 (CDK deployment)
- **Risk**: **낮음** - 데이터 없음
- **Deletion Priority**: **높음**
- **실제 확인**: 0 users, Frontend도 이 pool을 사용하지 않음

**삭제 명령어**:
```bash
# CDK Stack 삭제로 Cognito Pool 및 관련 리소스 모두 삭제
cd infrastructure/cdk
npx cdk destroy entangle-prod-auth --force

# 또는 직접 삭제
aws cognito-idp delete-user-pool \
  --user-pool-id ap-northeast-2_SHiDTc9pv \
  --region ap-northeast-2
```

### 3. CloudFormation Stacks (CDK PROD) - 삭제 가능

#### entangle-prod-* CDK Stacks (4개)
- **entangle-prod-auth** ❌ 빈 Cognito pool 포함
- **entangle-prod-database** ❌ 생성만 되고 PROD API가 사용 안 함
- **entangle-prod-storage** ❌ 생성만 되고 사용 안 함
- **entangle-prod-email** ⚠️ SES 설정 포함 (검토 필요)
- **Status**: 생성되었으나 Serverless Framework PROD가 대신 사용 중
- **Risk**: 낮음
- **Deletion Priority**: 높음

**삭제 명령어**:
```bash
cd infrastructure/cdk

# 개별 삭제
npx cdk destroy entangle-prod-auth --force
npx cdk destroy entangle-prod-database --force
npx cdk destroy entangle-prod-storage --force

# entangle-prod-email은 SES 검증 후 삭제
npx cdk destroy entangle-prod-email --force
```

### 4. DynamoDB Tables (CDK v2-dev) - ⚠️ 데이터 마이그레이션 후 삭제

#### ⚠️ 중요: 19 users + 8 patients 데이터 포함!

**entangle-v2-*-dev Tables (8개)**:
```
entangle-v2-users-dev (19 items) ⚠️ 데이터 있음
entangle-v2-patients-dev (8 items) ⚠️ 데이터 있음
entangle-v2-doctors-dev (0 items)
entangle-v2-consultations-dev (0 items)
entangle-v2-guided-sessions-dev (0 items)
entangle-v2-messages-dev
entangle-v2-assignments-dev
entangle-v2-email-verification-tokens-dev
```

**⚠️ 즉시 삭제 금지!**
- **Risk**: **높음** - 유저 및 환자 데이터 포함
- **Deletion Priority**: **낮음** - 데이터 마이그레이션 완료 후에만 삭제
- **Action Required**: entangle-*-prod 테이블로 데이터 이전 필요

**데이터 백업** (삭제 전 필수):
```bash
# 백업 디렉토리 생성
mkdir -p backups/dynamodb-$(date +%Y%m%d)

# 모든 테이블 백업
aws dynamodb scan --table-name entangle-v2-users-dev --region ap-northeast-2 > backups/dynamodb-$(date +%Y%m%d)/users-dev.json
aws dynamodb scan --table-name entangle-v2-patients-dev --region ap-northeast-2 > backups/dynamodb-$(date +%Y%m%d)/patients-dev.json
aws dynamodb scan --table-name entangle-v2-doctors-dev --region ap-northeast-2 > backups/dynamodb-$(date +%Y%m%d)/doctors-dev.json
aws dynamodb scan --table-name entangle-v2-consultations-dev --region ap-northeast-2 > backups/dynamodb-$(date +%Y%m%d)/consultations-dev.json
aws dynamodb scan --table-name entangle-v2-guided-sessions-dev --region ap-northeast-2 > backups/dynamodb-$(date +%Y%m%d)/guided-sessions-dev.json
aws dynamodb scan --table-name entangle-v2-messages-dev --region ap-northeast-2 > backups/dynamodb-$(date +%Y%m%d)/messages-dev.json
aws dynamodb scan --table-name entangle-v2-assignments-dev --region ap-northeast-2 > backups/dynamodb-$(date +%Y%m%d)/assignments-dev.json
aws dynamodb scan --table-name entangle-v2-email-verification-tokens-dev --region ap-northeast-2 > backups/dynamodb-$(date +%Y%m%d)/tokens-dev.json
```

**삭제 명령어** (⚠️ 데이터 마이그레이션 완료 후에만):
```bash
# CDK Stack 삭제로 모든 테이블 한번에 삭제
cd infrastructure/cdk
npx cdk destroy entangle-v2-dev-database --force

# 또는 개별 삭제
aws dynamodb delete-table --table-name entangle-v2-users-dev --region ap-northeast-2
aws dynamodb delete-table --table-name entangle-v2-patients-dev --region ap-northeast-2
# ... (나머지 테이블들)
```

### 5. CloudFormation Stacks (CDK v2-dev) - 데이터 마이그레이션 후 삭제

#### entangle-v2-dev-* CDK Stacks (3개)
- **entangle-v2-dev-auth** ✅ Cognito 사용 중 (유지 필수)
- **entangle-v2-dev-database** ⚠️ 데이터 있음 (마이그레이션 후 삭제)
- **entangle-v2-dev-storage** ⚠️ S3 bucket 포함 (검토 필요)

**삭제 명령어** (데이터 마이그레이션 후):
```bash
cd infrastructure/cdk

# ⚠️ entangle-v2-dev-auth는 유지 (현재 사용 중인 Cognito)
# npx cdk destroy entangle-v2-dev-auth --force  # 삭제 금지!

# 데이터 마이그레이션 후 삭제 가능
npx cdk destroy entangle-v2-dev-database --force
npx cdk destroy entangle-v2-dev-storage --force  # S3 bucket 확인 후
```

---

## 📝 안전한 삭제 절차

### Phase 1: 정보 수집 및 백업 (1-2일)

1. **현재 사용 중인 리소스 재확인**
   ```bash
   # 프로덕션 앱이 어떤 엔드포인트를 사용하는지 확인
   grep -r "execute-api" /path/to/frontend/.env.local
   grep -r "cognito" /path/to/frontend/.env.local
   ```

2. **CloudWatch Logs 확인**
   - 각 DEV stage Lambda의 최근 7-30일 로그 확인
   - 활동이 없으면 삭제 대상 확정

3. **데이터 백업**
   - Old Cognito User Pool 사용자 목록 export
   - Old S3 bucket 파일 다운로드
   - DEV DynamoDB 테이블 데이터 export

### Phase 2: 테스트 삭제 (1주일 관찰)

1. **낮은 위험 리소스부터 삭제**
   ```bash
   # 1. DEV Stage Lambda Functions (API Gateway)
   cd backend/auth-service
   npx serverless remove --stage dev

   # 2주일 동안 프로덕션 모니터링
   # 문제 없으면 다음 단계 진행
   ```

2. **모니터링**
   - 프로덕션 앱이 정상 작동하는지 확인
   - 에러 로그 확인
   - 사용자 피드백 확인

### Phase 3: 최종 삭제 (백업 후)

1. **중간 위험 리소스 삭제**
   - Old S3 Bucket (백업 완료 후)
   - DEV DynamoDB Tables (백업 완료 후)

2. **높은 위험 리소스 삭제** (신중히)
   - Old Cognito User Pool (사용자 마이그레이션 100% 확인 후)

### Phase 4: 정리 및 문서 업데이트

1. **문서 업데이트**
   - 이 문서에 삭제 완료 일자 기록
   - 실제 삭제된 리소스 목록 작성
   - 발생한 문제 및 해결 방법 기록

2. **코드 정리**
   - `.env.local`에서 주석 처리된 old 리소스 제거
   - 문서에서 old 리소스 참조 제거

---

## ⚠️ 주의사항

### 절대 삭제하면 안 되는 것
- ❌ PROD stage Lambda functions
- ❌ 현재 Cognito User Pool (`ap-northeast-2_pkcnyoUZl`)
- ❌ 현재 S3 Bucket (`entangle-v2-consultations-dev`)
- ❌ PROD DynamoDB tables

### 삭제 전 반드시 확인할 것
- ✅ 프로덕션 환경 `.env.local` 재확인
- ✅ AWS Amplify 환경 변수 확인
- ✅ CloudWatch Logs에서 최근 활동 확인
- ✅ 백업 완료 여부 확인
- ✅ 팀원들에게 삭제 계획 공유

### 복구 계획
- **Lambda Functions**: Serverless Framework 재배포로 복구 가능
- **Cognito User Pool**: ❌ 복구 불가능 (백업 필수!)
- **S3 Bucket**: 버전 관리 활성화 시 복구 가능
- **DynamoDB**: Point-in-time recovery 활성화 시 복구 가능

---

## 📊 예상 비용 절감

### 현재 불필요한 리소스 비용 (월간 추정)

| 리소스 | 수량 | 예상 비용 |
|--------|------|-----------|
| API Gateway (DEV) | 3개 | $0-5 (사용량 없으면 무료) |
| Lambda Functions (DEV) | ~10개 | $0-2 (사용량 없으면 무료) |
| Cognito User Pool (Old) | 1개 | $0-1 (사용자 없으면 무료) |
| DynamoDB Tables (DEV) | 6개 | $0-10 (데이터 없으면 무료) |
| S3 Bucket (Old) | 1개 | $0-5 (데이터량에 따라) |
| **Total** | | **$0-23/월** |

> **Note**: 실제 비용은 데이터량과 사용량에 따라 다를 수 있습니다. DEV stage를 전혀 사용하지 않는다면 비용은 거의 $0입니다.

---

## 🗓️ 삭제 실행 계획

### Week 1 (2025-10-26 ~ 2025-11-01)
- [ ] 모든 리소스 인벤토리 작성
- [ ] CloudWatch Logs 분석
- [ ] 백업 스크립트 작성 및 실행
- [ ] 팀 공유 및 승인

### Week 2 (2025-11-02 ~ 2025-11-08)
- [ ] DEV Stage Lambda Functions 삭제
- [ ] 프로덕션 모니터링 (7일간)
- [ ] 문제 발생 시 rollback 계획 실행

### Week 3 (2025-11-09 ~ 2025-11-15)
- [ ] 문제 없으면 DEV DynamoDB Tables 삭제 (백업 후)
- [ ] Old S3 Bucket 삭제 (백업 후)

### Week 4 (2025-11-16 ~ 2025-11-22)
- [ ] Old Cognito User Pool 삭제 검토
- [ ] 사용자 마이그레이션 100% 확인 후 삭제

### Week 5 (2025-11-23 ~ 2025-11-30)
- [ ] 정리 완료 확인
- [ ] 문서 업데이트
- [ ] 최종 보고서 작성

---

## 📝 삭제 기록

### 삭제 완료 리소스
| 날짜 | 리소스 | 담당자 | 비고 |
|------|--------|--------|------|
| - | - | - | 아직 삭제 안 함 |

### 발생한 문제
| 날짜 | 문제 | 해결 방법 |
|------|------|-----------|
| - | - | - |

---

## 🔗 관련 문서

- **[ACTUAL_DEPLOYMENT_STATUS.md](./ACTUAL_DEPLOYMENT_STATUS.md)** - **실제 AWS 배포 현황 (2025-10-25)**
- **[DETAILED_RESOURCE_ANALYSIS.md](./DETAILED_RESOURCE_ANALYSIS.md)** - 코드 기반 리소스 분석
- **[RESOURCE_INVENTORY.md](./RESOURCE_INVENTORY.md)** - AWS 리소스 인벤토리 스크립트
- **[AWS_SDK_V3_MIGRATION.md](../troubleshooting/AWS_SDK_V3_MIGRATION.md)** - SDK v3 마이그레이션 가이드
- [STAGE_DECISION_PROD_ONLY.md](./STAGE_DECISION_PROD_ONLY.md) - PROD 스테이지 단일 운영 정책
- [ENV_SETUP.md](../developer/ENV_SETUP.md) - 현재 환경 변수 설정
- [AWS_NATIVE_CICD.md](./AWS_NATIVE_CICD.md) - 배포 파이프라인

---

**작성자**: Entangle 개발팀
**작성일**: 2025-10-25
**검토자**: (삭제 실행 전 팀원 검토 필요)
**승인 상태**: ⏳ 대기 중
**다음 검토일**: 2025-10-26

**Version**: 2.0.0 (2025-10-25 실제 배포 현황 반영)
**AWS SDK Version**: v3 (모든 PROD Lambda 함수)
**Node.js Runtime**: 18.x
