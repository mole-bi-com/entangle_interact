# AWS 리소스 인벤토리

## 📅 작성일: 2025-10-25
## 🎯 목적: 현재 배포된 모든 AWS 리소스 현황 파악

---

## 🔍 리소스 확인 스크립트

### 1. API Gateway 목록 확인

```bash
# 모든 API Gateway 목록
aws apigateway get-rest-apis --region ap-northeast-2 | jq '.items[] | {name: .name, id: .id, createdDate: .createdDate}'

# Entangle 관련 API만 필터링
aws apigateway get-rest-apis --region ap-northeast-2 | jq '.items[] | select(.name | contains("entangle")) | {name: .name, id: .id}'
```

**예상 결과**:
```json
{
  "name": "entangle-auth-service-dev",
  "id": "91653px313"
}
{
  "name": "entangle-auth-service-prod",
  "id": "xrpuzj1b7g"
}
{
  "name": "entangle-patient-service-dev",
  "id": "ia0woa3w88"
}
{
  "name": "entangle-patient-service-prod",
  "id": "0oh5r86ep8"
}
{
  "name": "entangle-consultation-service-dev",
  "id": "u2muouxu05"
}
{
  "name": "entangle-consultation-service-prod",
  "id": "1j9df91t9h"
}
```

### 2. Lambda Functions 확인

```bash
# 모든 Entangle Lambda functions
aws lambda list-functions --region ap-northeast-2 | jq '.Functions[] | select(.FunctionName | contains("entangle")) | {name: .FunctionName, runtime: .Runtime, lastModified: .LastModified}'
```

**예상 출력**:
```
DEV Stage:
- entangle-auth-service-dev-register
- entangle-auth-service-dev-login
- entangle-auth-service-dev-verifyEmail
- entangle-patient-service-dev-createPatient
- entangle-patient-service-dev-getPatient
- entangle-consultation-service-dev-createSession
... (more functions)

PROD Stage:
- entangle-auth-service-prod-register
- entangle-auth-service-prod-login
- entangle-auth-service-prod-verifyEmail
- entangle-patient-service-prod-createPatient
- entangle-patient-service-prod-getPatient
- entangle-consultation-service-prod-createSession
... (more functions)
```

### 3. Cognito User Pools 확인

```bash
# 모든 User Pool 목록
aws cognito-idp list-user-pools --max-results 10 --region ap-northeast-2

# Entangle User Pools 상세 정보
aws cognito-idp describe-user-pool --user-pool-id ap-northeast-2_pkcnyoUZl --region ap-northeast-2
aws cognito-idp describe-user-pool --user-pool-id ap-northeast-2_hLtzisX43 --region ap-northeast-2

# 각 User Pool의 사용자 수
aws cognito-idp list-users --user-pool-id ap-northeast-2_pkcnyoUZl --region ap-northeast-2 | jq '.Users | length'
aws cognito-idp list-users --user-pool-id ap-northeast-2_hLtzisX43 --region ap-northeast-2 | jq '.Users | length'
```

### 4. DynamoDB Tables 확인

```bash
# 모든 Entangle 테이블 목록
aws dynamodb list-tables --region ap-northeast-2 | jq '.TableNames[] | select(contains("entangle"))'

# 각 테이블의 상세 정보
for table in $(aws dynamodb list-tables --region ap-northeast-2 | jq -r '.TableNames[] | select(contains("entangle"))'); do
  echo "=== $table ==="
  aws dynamodb describe-table --table-name $table --region ap-northeast-2 | jq '{
    TableName: .Table.TableName,
    ItemCount: .Table.ItemCount,
    TableSizeBytes: .Table.TableSizeBytes,
    CreationDateTime: .Table.CreationDateTime
  }'
done
```

**예상 테이블 목록**:
```
DEV Stage (삭제 대상):
- entangle-users-dev
- entangle-patients-dev
- entangle-consultation-sessions-dev
- entangle-video-progress-dev
- entangle-ai-conversations-dev
- entangle-email-verification-tokens-dev

PROD Stage (유지):
- entangle-users-prod
- entangle-patients-prod
- entangle-consultation-sessions-prod
- entangle-video-progress-prod
- entangle-ai-conversations-prod
- entangle-email-verification-tokens-prod
```

### 5. S3 Buckets 확인

```bash
# Entangle S3 buckets
aws s3 ls | grep entangle

# 각 버킷의 크기 및 파일 수
aws s3 ls s3://entangle-v2-consultations-dev --recursive --summarize
aws s3 ls s3://entangle-platform-files-dev --recursive --summarize

# 버킷 생성 날짜
aws s3api list-buckets --query 'Buckets[?contains(Name, `entangle`)]' --output json
```

### 6. CloudFormation Stacks 확인

```bash
# Serverless Framework가 생성한 모든 stacks
aws cloudformation list-stacks --region ap-northeast-2 | jq '.StackSummaries[] | select(.StackName | contains("entangle")) | {name: .StackName, status: .StackStatus, created: .CreationTime}'
```

**예상 Stacks**:
```
DEV Stage (삭제 대상):
- entangle-auth-service-dev
- entangle-patient-service-dev
- entangle-consultation-service-dev
- entangle-admin-service-dev

PROD Stage (유지):
- entangle-auth-service-prod
- entangle-patient-service-prod
- entangle-consultation-service-prod
- entangle-admin-service-prod
```

---

## 📊 리소스 사용 현황 분석

### CloudWatch Metrics 확인

```bash
# Lambda 함수 호출 횟수 (최근 7일)
aws cloudwatch get-metric-statistics \
  --namespace AWS/Lambda \
  --metric-name Invocations \
  --dimensions Name=FunctionName,Value=entangle-auth-service-dev-register \
  --start-time $(date -u -d '7 days ago' +%Y-%m-%dT%H:%M:%S) \
  --end-time $(date -u +%Y-%m-%dT%H:%M:%S) \
  --period 86400 \
  --statistics Sum \
  --region ap-northeast-2
```

### CloudWatch Logs 확인

```bash
# 최근 활동 확인 (DEV stage)
aws logs describe-log-groups --region ap-northeast-2 | jq '.logGroups[] | select(.logGroupName | contains("entangle") and contains("dev"))'

# 최근 로그 확인 (최근 7일)
aws logs filter-log-events \
  --log-group-name /aws/lambda/entangle-auth-service-dev-register \
  --start-time $(date -u -d '7 days ago' +%s)000 \
  --region ap-northeast-2 \
  --max-items 10
```

---

## 📝 리소스 인벤토리 템플릿

아래 표를 채워서 실제 리소스 현황을 기록하세요:

### API Gateway

| API Name | API ID | Stage | Endpoint | Status | Last Used | Action |
|----------|--------|-------|----------|--------|-----------|--------|
| entangle-auth-service | 91653px313 | dev | https://91653px313.../dev | ⚠️ | 확인 필요 | 삭제 검토 |
| entangle-auth-service | xrpuzj1b7g | prod | https://xrpuzj1b7g.../prod | ✅ | 현재 | 유지 |
| entangle-patient-service | ia0woa3w88 | dev | https://ia0woa3w88.../dev | ⚠️ | 확인 필요 | 삭제 검토 |
| entangle-patient-service | 0oh5r86ep8 | prod | https://0oh5r86ep8.../prod | ✅ | 현재 | 유지 |
| entangle-consultation-service | u2muouxu05 | dev | https://u2muouxu05.../dev | ⚠️ | 확인 필요 | 삭제 검토 |
| entangle-consultation-service | 1j9df91t9h | prod | https://1j9df91t9h.../prod | ✅ | 현재 | 유지 |

### Lambda Functions

| Function Name | Runtime | Stage | Last Modified | Invocations (7d) | Action |
|---------------|---------|-------|---------------|------------------|--------|
| entangle-auth-service-dev-* | Node.js 18 | dev | 확인 필요 | 확인 필요 | 삭제 검토 |
| entangle-auth-service-prod-* | Node.js 18 | prod | 2025-10-25 | 활성 | 유지 |

### Cognito User Pools

| Pool Name | Pool ID | Client ID | Users | Last Activity | Action |
|-----------|---------|-----------|-------|---------------|--------|
| entangle-pool (old) | ap-northeast-2_hLtzisX43 | 1bnbbja49kcpipo8naaaojqfke | 확인 필요 | 확인 필요 | 삭제 검토 |
| entangle-pool (new) | ap-northeast-2_pkcnyoUZl | 2qftebvqpsf9spe57tdkvfudaa | 활성 | 현재 | 유지 |

### DynamoDB Tables

| Table Name | Stage | Items | Size (MB) | Last Updated | Action |
|------------|-------|-------|-----------|--------------|--------|
| entangle-users-dev | dev | 확인 필요 | 확인 필요 | 확인 필요 | 삭제 검토 |
| entangle-users-prod | prod | 활성 | 활성 | 현재 | 유지 |
| entangle-patients-dev | dev | 확인 필요 | 확인 필요 | 확인 필요 | 삭제 검토 |
| entangle-patients-prod | prod | 활성 | 활성 | 현재 | 유지 |

### S3 Buckets

| Bucket Name | Purpose | Size (GB) | Objects | Last Modified | Action |
|-------------|---------|-----------|---------|---------------|--------|
| entangle-platform-files-dev | Old storage | 확인 필요 | 확인 필요 | 확인 필요 | 삭제 검토 |
| entangle-v2-consultations-dev | Current storage | 활성 | 활성 | 현재 | 유지 |

---

## 🎯 다음 단계

1. **위 스크립트 실행**: 모든 리소스 목록 수집
2. **인벤토리 작성**: 위 표에 실제 값 입력
3. **사용량 분석**: CloudWatch로 최근 활동 확인
4. **삭제 계획 수립**: RESOURCE_CLEANUP_PLAN.md 업데이트
5. **팀 검토**: 삭제 전 팀원과 함께 검토

---

**작성일**: 2025-10-25
**담당자**: (담당자 이름)
**검토일**: (검토 날짜)
**승인자**: (승인자 이름)
