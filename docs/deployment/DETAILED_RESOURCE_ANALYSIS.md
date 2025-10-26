# 상세 리소스 분석 및 정리 가이드

## 📅 분석일: 2025-10-25
## 🎯 목적: 코드베이스 및 배포 환경 완전 분석

> ⚠️ **중요**: 이 문서는 실제 코드 분석 결과를 바탕으로 작성되었습니다.

---

## 🔍 배포 이력 및 현황

### 배포 변천사
```
1단계: Terraform 배포 (2024-09초)
   └─ Cognito: ap-northeast-2_hLtzisX43
   └─ S3: entangle-platform-files-dev

2단계: Serverless Framework 배포 (2024-09~2025-10)
   └─ Lambda + API Gateway (DEV stage)
   └─ DynamoDB: entangle-*-dev
   └─ AWS SDK v2 사용

3단계: CDK 마이그레이션 (2025-10-19)
   └─ 새 Cognito: ap-northeast-2_pkcnyoUZl
   └─ DynamoDB: entangle-v2-*-dev
   └─ S3: entangle-v2-consultations-dev
   └─ CDK 리소스 모두 AWS SDK v3

4단계: PROD Stage 배포 (2025-10-25)
   └─ Serverless Framework PROD stage
   └─ API Gateway: /prod 엔드포인트
   └─ DEV stage 정리 완료

5단계: AWS SDK v3 마이그레이션 (2025-10-25)
   └─ consultation-service: 25 SDK calls 변환
   └─ admin-service: 모든 DynamoDB operations 변환
   └─ auth-service, patient-service: 처음부터 v3
   └─ ✅ 모든 PROD Lambda가 SDK v3 사용
```

---

## 📊 현재 리소스 맵 (코드 분석 기반)

### 1. CDK 배포 리소스 (infrastructure/cdk/)

#### 배포 명령어
```bash
cd infrastructure/cdk
cdk deploy --all  # 기본 stage: dev
# 또는
cdk deploy --context stage=dev EntangleV2DevAuthStack
```

#### 배포된 CDK 스택 (stage=dev)
| Stack Name | Resources | Table Names | Status |
|-----------|-----------|-------------|--------|
| **entangle-v2-dev-auth** | Cognito User Pool | - | ✅ 사용 중 |
|  | User Pool ID | `ap-northeast-2_pkcnyoUZl` | ✅ 사용 중 |
|  | Client ID | `2qftebvqpsf9spe57tdkvfudaa` | ✅ 사용 중 |
|  | Migration Lambda | `entangle-v2-dev-user-migration` | ✅ 사용 중 |
| **entangle-v2-dev-database** | DynamoDB Tables | | ✅ 사용 중 |
|  | Users Table | `entangle-v2-users-dev` | ✅ 사용 중 |
|  | Doctors Table | `entangle-v2-doctors-dev` | ⚠️ 확인 필요 |
|  | Consultations Table | `entangle-v2-consultations-dev` | ⚠️ 확인 필요 |
|  | Messages Table | `entangle-v2-messages-dev` | ⚠️ 확인 필요 |
|  | Assignments Table | `entangle-v2-assignments-dev` | ⚠️ 확인 필요 |
|  | Email Tokens Table | `entangle-v2-email-verification-tokens-dev` | ⚠️ 확인 필요 |
|  | Guided Sessions Table | `entangle-v2-guided-sessions-dev` | ⚠️ 확인 필요 |
| **entangle-v2-dev-storage** | S3 Bucket | `entangle-v2-consultations-dev` | ✅ 사용 중 |
| **entangle-v2-dev-email** | SES Configuration | - | ✅ 사용 중 |
| **entangle-v2-dev-api** | API Gateway + Lambda | - | ❌ 주석 처리됨 |

**확인 명령어:**
```bash
# CDK 스택 목록
aws cloudformation list-stacks \
  --stack-status-filter CREATE_COMPLETE UPDATE_COMPLETE \
  --region ap-northeast-2 | jq '.StackSummaries[] | select(.StackName | contains("entangle-v2"))'

# DynamoDB 테이블 확인
aws dynamodb list-tables --region ap-northeast-2 | jq '.TableNames[] | select(contains("entangle-v2"))'
```

### 2. Serverless Framework 배포 리소스 (backend/*)

#### 배포 구성
```yaml
# 모든 serverless.yml 공통 설정
provider:
  stage: ${opt:stage, 'dev'}  # 기본값: dev

# DynamoDB 테이블 이름 패턴
USERS_TABLE: entangle-users-${stage}
PATIENTS_TABLE: entangle-patients-${stage}
```

#### 서비스별 현황

**Auth Service** (`backend/auth-service/`)
- **Language**: TypeScript
- **Architecture**: Service layer pattern
- **AWS SDK**: ✅ v3 from the start
- **Lambda Count**: 11 functions

| Stage | API Gateway ID | Endpoint | DynamoDB Tables | Status |
|-------|----------------|----------|-----------------|--------|
| **DEV** | ❌ 존재 안 함 | - | - | ❌ 이미 정리됨 |
| **PROD** | `xrpuzj1b7g` | `https://xrpuzj1b7g.../prod` | `entangle-users-prod` | ✅ 사용 중 |
|  |  |  | `entangle-patients-prod` |  |
|  |  |  | `entangle-email-verification-tokens-prod` |  |

**Patient Service** (`backend/patient-service/`)
- **Language**: JavaScript
- **AWS SDK**: ✅ v3 from the start
- **Lambda Count**: 10 functions

| Stage | API Gateway ID | Endpoint | DynamoDB Tables | Status |
|-------|----------------|----------|-----------------|--------|
| **DEV** | ❌ 존재 안 함 | - | - | ❌ 이미 정리됨 |
| **PROD** | `0oh5r86ep8` | `https://0oh5r86ep8.../prod` | `entangle-patients-prod` | ✅ 사용 중 |
|  |  |  | `entangle-users-prod` |  |

**Consultation Service** (`backend/consultation-service/`)
- **Language**: JavaScript
- **AWS SDK**: ✅ v3 (migrated 2025-10-25)
- **Migration**: 25 SDK calls converted (DynamoDB + S3)
- **Lambda Count**: 15 functions

| Stage | API Gateway ID | Endpoint | Status |
|-------|----------------|----------|--------|
| **DEV** | ❌ 존재 안 함 | - | ❌ 이미 정리됨 |
| **PROD** | `1j9df91t9h` | `https://1j9df91t9h.../prod` | ✅ 사용 중 |

**Admin Service** (`backend/admin-service/`)
- **Language**: JavaScript
- **AWS SDK**: ✅ v3 (migrated 2025-10-25)
- **Migration**: All DynamoDB operations converted
- **Lambda Count**: 6 functions

| Stage | API Gateway ID | Endpoint | Status |
|-------|----------------|----------|--------|
| **DEV** | ❌ 존재 안 함 | - | ❌ 이미 정리됨 |
| **PROD** | `y40ojgynh1` | `https://y40ojgynh1.../prod` | ✅ 사용 중 |

> **✅ AWS SDK v3 마이그레이션 완료**
>
> 모든 PROD Lambda 함수가 AWS SDK v3를 사용합니다:
> - **auth-service**: TypeScript, 처음부터 v3
> - **patient-service**: JavaScript, 처음부터 v3
> - **consultation-service**: JavaScript, 2025-10-25 마이그레이션
> - **admin-service**: JavaScript, 2025-10-25 마이그레이션
>
> 참고: [AWS_SDK_V3_MIGRATION.md](../troubleshooting/AWS_SDK_V3_MIGRATION.md)

**확인 명령어:**
```bash
# Serverless 스택 목록
aws cloudformation list-stacks \
  --region ap-northeast-2 | jq '.StackSummaries[] | select(.StackName | contains("entangle-") and (contains("-dev") or contains("-prod")))'

# Lambda 함수 목록
aws lambda list-functions --region ap-northeast-2 | \
  jq '.Functions[] | select(.FunctionName | contains("entangle")) | {name: .FunctionName, modified: .LastModified}'
```

### 3. 이전 Terraform 리소스 (삭제 대상)

| Resource | ID | Status | 삭제 우선순위 |
|----------|-----|--------|--------------|
| **Old Cognito Pool** | `ap-northeast-2_hLtzisX43` | ❌ 미사용 (마이그레이션 완료) | 높음 (신중히) |
| **Old Client** | `1bnbbja49kcpipo8naaaojqfke` | ❌ 미사용 | 높음 |
| **Old S3 Bucket** | `entangle-platform-files-dev` | ❓ 확인 필요 | 중간 |
| **Terraform State** | `terraform-backup-20251019-175437.tar.gz` | 백업됨 | 낮음 (보존) |

**확인 명령어:**
```bash
# Old Cognito Pool 사용자 확인
aws cognito-idp list-users \
  --user-pool-id ap-northeast-2_hLtzisX43 \
  --region ap-northeast-2

# Old S3 Bucket 확인
aws s3 ls s3://entangle-platform-files-dev --recursive
```

---

## 🎯 문제점 및 혼란 원인

### 문제 1: 이중 DynamoDB 테이블 구조

**CDK Tables** (entangle-v2-*-dev):
- `entangle-v2-users-dev`
- `entangle-v2-doctors-dev`
- `entangle-v2-consultations-dev`
- 등 7개 테이블

**Serverless Tables** (entangle-*-{stage}):
- `entangle-users-dev` / `entangle-users-prod`
- `entangle-patients-dev` / `entangle-patients-prod`
- 등 6개 테이블 x 2 stages = 12개

**총 DynamoDB 테이블**: 약 19개 이상 존재 가능

### 문제 2: API Gateway 중복

**CDK API Stack** (주석 처리됨):
```typescript
// API Stack은 TODO로 비활성화됨
// const apiStack = new ApiStack(...)
```

**Serverless API Gateway** (실제 사용 중):
- 4개 서비스 x 2 stages = 8개 API Gateway 존재 가능

### 문제 3: 환경 변수 불일치

| 파일 | Cognito | API Endpoints | 용도 |
|------|---------|---------------|------|
| `.env.local` | ✅ CDK (pkcnyoUZl) | ✅ PROD (xrpuzj1b7g...) | **현재 사용** |
| `.env.cdk` | ✅ CDK (pkcnyoUZl) | ⚠️ DEV (91653px313...) | 이전 설정 |
| `.env.local.backup` | ? | ? | 백업 1 |
| `.env.local.prod-backup` | ? | ? | 백업 2 |
| `.env.local.prod-backup-20251025` | ? | ? | 백업 3 |

---

## 🗑️ 정리 계획 (우선순위별)

### Phase 1: 즉시 확인 (안전)

**1-1. 현재 사용 중인 리소스 재확인**
```bash
# 1. Frontend가 실제 사용하는 엔드포인트
grep "NEXT_PUBLIC" /path/to/frontend/.env.local

# 2. 최근 7일간 Lambda 호출 확인
aws cloudwatch get-metric-statistics \
  --namespace AWS/Lambda \
  --metric-name Invocations \
  --dimensions Name=FunctionName,Value=entangle-auth-service-dev-register \
  --start-time $(date -u -d '7 days ago' +%Y-%m-%dT%H:%M:%S) \
  --end-time $(date -u +%Y-%m-%dT%H:%M:%S) \
  --period 604800 \
  --statistics Sum \
  --region ap-northeast-2

# 3. DynamoDB 테이블 아이템 수
for table in $(aws dynamodb list-tables --region ap-northeast-2 | jq -r '.TableNames[] | select(contains("entangle"))'); do
  echo "=== $table ==="
  aws dynamodb describe-table --table-name $table --region ap-northeast-2 | \
    jq '{ItemCount: .Table.ItemCount, SizeBytes: .Table.TableSizeBytes}'
done
```

**1-2. Cognito 사용자 마이그레이션 확인**
```bash
# Old Pool 사용자 수
aws cognito-idp list-users \
  --user-pool-id ap-northeast-2_hLtzisX43 \
  --region ap-northeast-2 | jq '.Users | length'

# New Pool 사용자 수
aws cognito-idp list-users \
  --user-pool-id ap-northeast-2_pkcnyoUZl \
  --region ap-northeast-2 | jq '.Users | length'

# 최근 30일 Old Pool 활동
aws logs filter-log-events \
  --log-group-name /aws/cognito/userpools/ap-northeast-2_hLtzisX43 \
  --start-time $(date -u -d '30 days ago' +%s)000 \
  --region ap-northeast-2 \
  --max-items 10
```

### Phase 2: DEV Stage Lambda 삭제 (중간 위험)

**2-1. DEV Stage 사용량 확인** (1주일 모니터링)
```bash
# 각 DEV Lambda 최근 호출 횟수
for func in $(aws lambda list-functions --region ap-northeast-2 | \
  jq -r '.Functions[] | select(.FunctionName | contains("entangle") and contains("-dev-")) | .FunctionName'); do
  echo "=== $func ==="
  aws cloudwatch get-metric-statistics \
    --namespace AWS/Lambda \
    --metric-name Invocations \
    --dimensions Name=FunctionName,Value=$func \
    --start-time $(date -u -d '7 days ago' +%Y-%m-%dT%H:%M:%S) \
    --end-time $(date -u +%Y-%m-%dT%H:%M:%S) \
    --period 604800 \
    --statistics Sum \
    --region ap-northeast-2
done
```

**2-2. 사용량이 0이면 삭제**
```bash
# Auth Service DEV 삭제
cd backend/auth-service
npx serverless remove --stage dev

# Patient Service DEV 삭제
cd backend/patient-service
npx serverless remove --stage dev

# Consultation Service DEV 삭제
cd backend/consultation-service
npx serverless remove --stage dev

# Admin Service DEV 삭제 (있다면)
cd backend/admin-service
npx serverless remove --stage dev
```

### Phase 3: DynamoDB 테이블 정리 (높은 위험)

**3-1. CDK vs Serverless 테이블 비교**
```bash
# 모든 DynamoDB 테이블 목록과 크기
aws dynamodb list-tables --region ap-northeast-2 | \
  jq -r '.TableNames[] | select(contains("entangle"))' | \
  while read table; do
    echo "=== $table ==="
    aws dynamodb describe-table --table-name $table --region ap-northeast-2 | \
      jq '{
        TableName: .Table.TableName,
        ItemCount: .Table.ItemCount,
        SizeBytes: .Table.TableSizeBytes,
        CreationDateTime: .Table.CreationDateTime
      }'
  done
```

**3-2. 중복 테이블 식별**
```
예상 중복 패턴:
- entangle-users-dev (Serverless)
- entangle-v2-users-dev (CDK)

결정:
- CDK 테이블을 사용할 경우: Serverless 테이블 삭제
- Serverless 테이블을 사용할 경우: CDK 테이블 삭제
```

**3-3. 데이터 백업 후 삭제**
```bash
# 백업 예시 (삭제할 테이블)
aws dynamodb scan \
  --table-name entangle-users-dev \
  --region ap-northeast-2 \
  > backup_entangle-users-dev_$(date +%Y%m%d).json

# 테이블 삭제
aws dynamodb delete-table \
  --table-name entangle-users-dev \
  --region ap-northeast-2
```

### Phase 4: Old Cognito Pool 삭제 (최고 위험)

**4-1. 완전 마이그레이션 확인**
```bash
# 1. Old Pool에 활성 사용자 없음 확인
aws cognito-idp list-users \
  --user-pool-id ap-northeast-2_hLtzisX43 \
  --region ap-northeast-2

# 2. 최근 60일간 로그인 없음 확인
aws logs filter-log-events \
  --log-group-name /aws/cognito/userpools/ap-northeast-2_hLtzisX43 \
  --start-time $(date -u -d '60 days ago' +%s)000 \
  --region ap-northeast-2

# 3. 사용자 목록 백업
aws cognito-idp list-users \
  --user-pool-id ap-northeast-2_hLtzisX43 \
  --region ap-northeast-2 \
  --max-results 60 \
  > cognito_old_pool_backup_$(date +%Y%m%d).json
```

**4-2. 삭제** (100% 확신 후에만)
```bash
# Old Cognito Pool 삭제
aws cognito-idp delete-user-pool \
  --user-pool-id ap-northeast-2_hLtzisX43 \
  --region ap-northeast-2
```

### Phase 5: Old S3 Bucket 정리

**5-1. 확인**
```bash
# 버킷 내용 확인
aws s3 ls s3://entangle-platform-files-dev --recursive

# 총 크기 확인
aws s3 ls s3://entangle-platform-files-dev --recursive --human-readable --summarize
```

**5-2. 백업 후 삭제**
```bash
# 전체 백업 (필요 시)
aws s3 sync s3://entangle-platform-files-dev ./backup_s3_old/

# 버킷 삭제
aws s3 rm s3://entangle-platform-files-dev --recursive
aws s3 rb s3://entangle-platform-files-dev
```

---

## ⚠️ 절대 삭제하면 안 되는 것

### CDK 리소스 (entangle-v2-dev-*)
- ✅ **Cognito User Pool**: `ap-northeast-2_pkcnyoUZl` - 현재 사용 중
- ✅ **S3 Bucket**: `entangle-v2-consultations-dev` - 비디오 파일 저장 중
- ⚠️ **DynamoDB Tables**: `entangle-v2-*-dev` - 사용 여부 확인 후 결정

### Serverless PROD 리소스 (entangle-*-prod)
- ✅ **API Gateway**: `xrpuzj1b7g`, `0oh5r86ep8`, `1j9df91t9h` - 현재 사용 중
- ✅ **Lambda Functions**: `entangle-*-prod-*` - 현재 사용 중
- ✅ **DynamoDB Tables**: `entangle-*-prod` - 프로덕션 데이터

---

## 📋 완료 체크리스트

### Week 1: 분석 및 백업
- [ ] 모든 API Gateway 목록 수집
- [ ] 모든 Lambda 함수 목록 수집
- [ ] 모든 DynamoDB 테이블 목록 및 크기 확인
- [ ] Cognito 사용자 수 확인
- [ ] S3 버킷 내용 확인
- [ ] CloudWatch Logs 최근 활동 분석
- [ ] 백업 스크립트 실행 (Cognito, DynamoDB, S3)

### Week 2: DEV Lambda 정리
- [ ] DEV Lambda 사용량 = 0 확인
- [ ] auth-service DEV 삭제
- [ ] patient-service DEV 삭제
- [ ] consultation-service DEV 삭제
- [ ] admin-service DEV 삭제 (있다면)
- [ ] 프로덕션 모니터링 (7일간)

### Week 3-4: DynamoDB 정리
- [ ] CDK 테이블 vs Serverless 테이블 사용량 비교
- [ ] 중복 테이블 식별
- [ ] 사용하지 않는 테이블 백업
- [ ] 사용하지 않는 테이블 삭제
- [ ] 프로덕션 모니터링

### Week 5: 최종 정리
- [ ] Old Cognito Pool 100% 마이그레이션 확인
- [ ] Old Cognito Pool 백업
- [ ] Old Cognito Pool 삭제
- [ ] Old S3 Bucket 백업
- [ ] Old S3 Bucket 삭제
- [ ] 환경 변수 파일 정리 (.env 백업들 삭제)

---

## 📊 예상 결과

### 삭제 전
```
API Gateways: 8개 (4 services x 2 stages)
Lambda Functions: 40개 (10 per service x 4 services)
DynamoDB Tables: 19개 (CDK 7개 + Serverless 12개)
Cognito Pools: 2개 (Old + New)
S3 Buckets: 2개 (Old + New)
```

### 삭제 후
```
API Gateways: 4개 (4 services x 1 PROD stage)
Lambda Functions: 20개 (10 per service x 2 services)
DynamoDB Tables: 9개 (CDK 7개 + Serverless 6개 PROD or 통합)
Cognito Pools: 1개 (New CDK Pool)
S3 Buckets: 1개 (New CDK Bucket)
```

### 예상 비용 절감
- Lambda DEV stage: $0-5/월
- DynamoDB 중복 테이블: $0-10/월
- API Gateway DEV stage: $0-3/월
- **Total**: $0-18/월 절감

---

**작성일**: 2025-10-25
**분석 대상**: 코드베이스 + 배포 환경
**다음 단계**: RESOURCE_INVENTORY.md 스크립트 실행
