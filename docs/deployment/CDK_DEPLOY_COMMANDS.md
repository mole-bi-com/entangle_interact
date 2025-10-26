# CDK 배포 명령어 가이드

## 🚀 배포 전 준비

### 1. 디렉토리 이동
```bash
cd /Users/suhee/bench-aiden/entangle_interactive/infrastructure/cdk
```

### 2. 빌드 확인
```bash
npm run build
```

---

## 📋 배포 명령어 (단계별)

### Step 1: 스택 목록 확인
```bash
npx cdk list -c stage=dev
```

**예상 출력:**
```
entangle-v2-dev-AuthStack
entangle-v2-dev-DatabaseStack
entangle-v2-dev-StorageStack
entangle-v2-dev-EmailStack
```

---

### Step 2: Auth Stack 배포 (Cognito)
```bash
npx cdk deploy entangle-v2-dev-AuthStack -c stage=dev --require-approval never
```

**배포 시간:** ~3-5분

**예상 리소스:**
- Cognito User Pool: `entangle-v2-dev-users`
- Cognito Client
- Cognito Domain

**배포 완료 후 출력값:**
```
Outputs:
entangle-v2-dev-AuthStack.UserPoolId = ap-northeast-2_XXXXXXXXX
entangle-v2-dev-AuthStack.UserPoolClientId = XXXXXXXXXXXXXXXXXXXXXXXXXX
entangle-v2-dev-AuthStack.UserPoolArn = arn:aws:cognito-idp:...
entangle-v2-dev-AuthStack.UserPoolDomain = entangle-v2-dev
```

**⚠️ 출력값 저장하세요!** (나중에 Frontend 설정에 필요)

---

### Step 3: Database Stack 배포 (DynamoDB)
```bash
npx cdk deploy entangle-v2-dev-DatabaseStack -c stage=dev --require-approval never
```

**배포 시간:** ~5-7분

**예상 리소스:** DynamoDB 테이블 8개
- `entangle-v2-users-dev`
- `entangle-v2-doctors-dev`
- `entangle-v2-consultations-dev`
- `entangle-v2-messages-dev`
- `entangle-v2-assignments-dev`
- `entangle-v2-email-verification-tokens-dev`
- `entangle-v2-guided-sessions-dev`
- `entangle-v2-patients-dev`

**배포 완료 후 출력값:**
```
Outputs:
entangle-v2-dev-DatabaseStack.UsersTableName = entangle-v2-users-dev
entangle-v2-dev-DatabaseStack.DoctorsTableName = entangle-v2-doctors-dev
entangle-v2-dev-DatabaseStack.PatientsTableName = entangle-v2-patients-dev
```

---

### Step 4: Storage Stack 배포 (S3)
```bash
npx cdk deploy entangle-v2-dev-StorageStack -c stage=dev --require-approval never
```

**배포 시간:** ~2-3분

**예상 리소스:**
- S3 Bucket: `entangle-v2-consultations-dev`
- Lifecycle policies 설정됨
- CORS 설정됨

**배포 완료 후 출력값:**
```
Outputs:
entangle-v2-dev-StorageStack.ConsultationsBucketName = entangle-v2-consultations-dev
entangle-v2-dev-StorageStack.ConsultationsBucketArn = arn:aws:s3:::entangle-v2-consultations-dev
```

---

### Step 5: Email Stack 배포 (SES)
```bash
npx cdk deploy entangle-v2-dev-EmailStack -c stage=dev --require-approval never
```

**배포 시간:** ~2-3분

**예상 리소스:**
- SES Domain Identity: `entanglecare.com`
- SES Email Identity: `no-reply@entanglecare.com`
- SES Configuration Set

**배포 완료 후 출력값:**
```
Outputs:
entangle-v2-dev-EmailStack.DomainIdentityName = entanglecare.com
entangle-v2-dev-EmailStack.ConfigurationSetName = entangle-v2-dev
entangle-v2-dev-EmailStack.SendEmailPolicyArn = arn:aws:iam::...
```

**⚠️ SES 도메인 검증 필요:**
AWS Console → SES → Identities → entanglecare.com → DNS records 확인

---

## 🎯 한 번에 모두 배포 (권장)

```bash
npx cdk deploy --all -c stage=dev --require-approval never
```

**배포 시간:** ~10-15분

**장점:**
- 모든 스택을 한 번에 배포
- 의존성 자동 처리
- 시간 절약

---

## ✅ 배포 확인

### CloudFormation 스택 확인
```bash
aws cloudformation list-stacks \
  --stack-status-filter CREATE_COMPLETE UPDATE_COMPLETE \
  --region ap-northeast-2 \
  --query 'StackSummaries[?contains(StackName, `entangle-v2`)].{Name:StackName,Status:StackStatus}' \
  --output table
```

### Cognito 확인
```bash
aws cognito-idp list-user-pools \
  --max-results 20 \
  --region ap-northeast-2 \
  --query 'UserPools[?contains(Name, `entangle-v2`)]' \
  --output table
```

### DynamoDB 테이블 확인
```bash
aws dynamodb list-tables \
  --region ap-northeast-2 \
  --query 'TableNames[?starts_with(@, `entangle-v2`)]' \
  --output table
```

### S3 버킷 확인
```bash
aws s3 ls | grep entangle-v2
```

---

## 📝 배포 후 작업

### 1. 출력값 저장
```bash
# Auth Stack 출력값
aws cloudformation describe-stacks \
  --stack-name entangle-v2-dev-auth \
  --region ap-northeast-2 \
  --query 'Stacks[0].Outputs' \
  > deployment-outputs/auth-stack-outputs.json

# Database Stack 출력값
aws cloudformation describe-stacks \
  --stack-name entangle-v2-dev-database \
  --region ap-northeast-2 \
  --query 'Stacks[0].Outputs' \
  > deployment-outputs/database-stack-outputs.json
```

### 2. SES 도메인 검증 설정

1. AWS Console → SES → Identities 이동
2. `entanglecare.com` 클릭
3. DNS records 확인
4. Route53 또는 도메인 등록기관에 DNS 레코드 추가:
   - TXT 레코드 (도메인 검증)
   - 3개의 CNAME 레코드 (DKIM)

### 3. Cognito 테스트 사용자 생성

```bash
aws cognito-idp admin-create-user \
  --user-pool-id <NEW_USER_POOL_ID> \
  --username test@entanglecare.com \
  --user-attributes Name=email,Value=test@entanglecare.com \
  --temporary-password TempPass123! \
  --region ap-northeast-2
```

### 4. DynamoDB 테스트 데이터 입력

```bash
aws dynamodb put-item \
  --table-name entangle-v2-users-dev \
  --item '{
    "userId": {"S": "test-user-1"},
    "email": {"S": "test@example.com"},
    "role": {"S": "patient"}
  }' \
  --region ap-northeast-2
```

---

## 🔄 롤백 (필요시)

### 특정 스택 삭제
```bash
npx cdk destroy entangle-v2-dev-AuthStack -c stage=dev --force
```

### 모든 스택 삭제
```bash
npx cdk destroy --all -c stage=dev --force
```

또는:
```bash
./scripts/destroy.sh dev
```

---

## 🐛 문제 해결

### "Stack already exists" 오류
```bash
# 기존 스택 삭제 후 재배포
aws cloudformation delete-stack --stack-name entangle-v2-dev-auth --region ap-northeast-2
aws cloudformation wait stack-delete-complete --stack-name entangle-v2-dev-auth --region ap-northeast-2
npx cdk deploy entangle-v2-dev-AuthStack -c stage=dev
```

### "Insufficient permissions" 오류
```bash
# IAM 권한 확인
aws iam get-user
aws sts get-caller-identity

# 필요한 권한: AdministratorAccess 또는:
# - CloudFormation Full Access
# - Cognito Full Access
# - DynamoDB Full Access
# - S3 Full Access
# - SES Full Access
# - IAM (for role creation)
```

### CDK 명령 응답 없음
```bash
# CDK 캐시 정리
rm -rf cdk.out
npm run build

# 다시 시도
npx cdk deploy --all -c stage=dev
```

---

## 📊 예상 비용

**배포 후 월 예상 비용:**
- Cognito: Free (월 50,000 MAU까지)
- DynamoDB: ~$2-5 (PAY_PER_REQUEST, 사용량 매우 적음)
- S3: ~$1 (파일 거의 없음)
- SES: Free (월 62,000 이메일까지)
- **총 예상**: ~$3-6/month

**기존 시스템 병행 운영 중:**
- 추가 비용: ~$3-6/month
- 기간: 2-4주
- 총 추가 비용: ~$3-12

---

## ✅ 성공 확인

배포가 성공적으로 완료되면:

1. ✅ CloudFormation에 4개 스택 생성됨
2. ✅ Cognito User Pool 생성됨 (새 ID 발급)
3. ✅ DynamoDB 테이블 8개 생성됨 (비어있음)
4. ✅ S3 버킷 생성됨
5. ✅ SES 설정 완료 (도메인 검증 대기 중)

---

**배포 준비 완료!**
**시작 명령어**: `npx cdk deploy --all -c stage=dev --require-approval never`
