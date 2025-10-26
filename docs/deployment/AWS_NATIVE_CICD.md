# AWS 네이티브 CI/CD 구성 가이드

## 📋 개요

GitHub main 브랜치에 push하면 **프론트엔드 + 백엔드 모두 자동 배포**되는 AWS 네이티브 CI/CD 파이프라인 설정 가이드입니다.

**사용 AWS 서비스:**
- ✅ AWS Amplify - Frontend 자동 배포
- ✅ AWS CodePipeline - Backend 배포 파이프라인
- ✅ AWS CodeBuild - Lambda 함수 빌드 및 배포
- ✅ AWS Systems Manager Parameter Store - 환경 변수 관리

**특징:**
- ❌ GitHub Actions 없음 (완전 AWS 네이티브)
- ✅ Git push 한 번으로 전체 배포
- ✅ 환경 변수 안전한 관리
- ✅ 자동 롤백 지원

---

## 🏗️ 아키텍처

```
┌─────────────────────────────────────────────┐
│  Developer                                  │
│  git push origin main                       │
└────────────┬────────────────────────────────┘
             │
             ├─────────────────┬──────────────────┐
             │                 │                  │
             ↓                 ↓                  ↓
    ┌────────────────┐  ┌──────────────┐  ┌─────────────┐
    │  AWS Amplify   │  │ CodePipeline │  │   GitHub    │
    │   (Frontend)   │  │  (Backend)   │  │ (Source)    │
    └────────┬───────┘  └──────┬───────┘  └─────────────┘
             │                 │
             │                 ↓
             │          ┌──────────────┐
             │          │  CodeBuild   │
             │          │  (Deploy)    │
             │          └──────┬───────┘
             │                 │
             ↓                 ↓
    ┌────────────────┬─────────────────────┐
    │   CloudFront   │   Lambda Functions  │
    │   (Next.js)    │   (4 services)      │
    └────────────────┴─────────────────────┘
```

---

## ✅ 1단계: Frontend 자동 배포 (이미 설정됨)

### 현재 상태
AWS Amplify가 이미 설정되어 있어 **Frontend는 자동 배포 중**입니다.

```yaml
# amplify.yml (이미 존재)
version: 1
applications:
  - frontend:
      phases:
        preBuild:
          commands:
            - npm install --legacy-peer-deps
        build:
          commands:
            - npm run build
      appRoot: frontend
```

### 확인 방법
1. AWS Console → **AWS Amplify** → `entangle-frontend` 앱
2. **Branch** → `main` 연결 확인
3. **Domain management** → `app.entanglecare.com` 확인

### 배포 트리거
```bash
git push origin main
# → Amplify가 자동으로 감지하여 Frontend 빌드 및 배포
```

---

## 🚀 2단계: Backend 자동 배포 설정

### A. AWS Systems Manager Parameter Store 설정

민감한 환경 변수를 안전하게 저장합니다.

#### AWS Console에서 설정
```
AWS Console → Systems Manager → Parameter Store → Create parameter
```

**필수 파라미터:**

| 이름 | 타입 | 값 | 설명 |
|-----|------|-----|------|
| `/entangle/cognito/user-pool-id` | String | `ap-northeast-2_pkcnyoUZl` | Cognito User Pool ID |
| `/entangle/cognito/client-id` | String | `2qftebvqpsf9spe57tdkvfudaa` | Cognito Client ID |
| `/entangle/auth/jwt-secret` | SecureString | `[생성 필요]` | JWT 시크릿 키 |

#### AWS CLI로 설정
```bash
# Cognito User Pool ID
aws ssm put-parameter \
  --name "/entangle/cognito/user-pool-id" \
  --value "ap-northeast-2_pkcnyoUZl" \
  --type String \
  --region ap-northeast-2

# Cognito Client ID
aws ssm put-parameter \
  --name "/entangle/cognito/client-id" \
  --value "2qftebvqpsf9spe57tdkvfudaa" \
  --type String \
  --region ap-northeast-2

# JWT Secret (SecureString)
aws ssm put-parameter \
  --name "/entangle/auth/jwt-secret" \
  --value "your-secure-jwt-secret-here" \
  --type SecureString \
  --region ap-northeast-2
```

---

### B. IAM Role 생성 (CodeBuild용)

#### 1. IAM 정책 생성

**파일: `codebuild-policy.json`**
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "logs:CreateLogGroup",
        "logs:CreateLogStream",
        "logs:PutLogEvents"
      ],
      "Resource": "arn:aws:logs:*:*:*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:PutObject"
      ],
      "Resource": "arn:aws:s3:::codepipeline-*/*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "ssm:GetParameter",
        "ssm:GetParameters"
      ],
      "Resource": "arn:aws:ssm:*:*:parameter/entangle/*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "cloudformation:*",
        "lambda:*",
        "apigateway:*",
        "dynamodb:*",
        "s3:*",
        "iam:PassRole",
        "iam:CreateRole",
        "iam:DeleteRole",
        "iam:GetRole",
        "iam:PutRolePolicy",
        "iam:DeleteRolePolicy",
        "iam:AttachRolePolicy",
        "iam:DetachRolePolicy"
      ],
      "Resource": "*"
    }
  ]
}
```

#### 2. IAM Role 생성
```bash
# Trust policy for CodeBuild
cat > codebuild-trust-policy.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Service": "codebuild.amazonaws.com"
      },
      "Action": "sts:AssumeRole"
    }
  ]
}
EOF

# Role 생성
aws iam create-role \
  --role-name EntangleCodeBuildRole \
  --assume-role-policy-document file://codebuild-trust-policy.json

# Policy 연결
aws iam put-role-policy \
  --role-name EntangleCodeBuildRole \
  --policy-name EntangleCodeBuildPolicy \
  --policy-document file://codebuild-policy.json
```

---

### C. AWS CodeBuild 프로젝트 생성

#### AWS Console에서 생성

1. **AWS Console** → **CodeBuild** → **Create build project**

2. **Project configuration**
   ```
   Project name: entangle-backend-deploy
   Description: Deploy Entangle backend Lambda services
   ```

3. **Source**
   ```
   Source provider: GitHub
   Repository: [Your GitHub repo]
   Branch: main

   ✅ Enable webhook
   ✅ Rebuild every time a code change is pushed to this repository
   Event type: PUSH
   Branch filter: ^main$
   ```

4. **Environment**
   ```
   Environment image: Managed image
   Operating system: Amazon Linux 2
   Runtime: Standard
   Image: aws/codebuild/amazonlinux2-x86_64-standard:5.0

   Service role: EntangleCodeBuildRole (기존 역할)

   Environment variables:
   - STAGE = dev
   - AWS_DEFAULT_REGION = ap-northeast-2
   ```

5. **Buildspec**
   ```
   Build specifications: Use a buildspec file
   Buildspec name: buildspec.yml
   ```

6. **Artifacts**
   ```
   Type: No artifacts
   ```

7. **Logs**
   ```
   ✅ CloudWatch logs
   Group name: /aws/codebuild/entangle-backend
   Stream name: build-logs
   ```

#### AWS CLI로 생성
```bash
aws codebuild create-project \
  --name entangle-backend-deploy \
  --description "Deploy Entangle backend Lambda services" \
  --source type=GITHUB,location=https://github.com/YOUR_USERNAME/YOUR_REPO.git,gitCloneDepth=1,buildspec=buildspec.yml \
  --source-version refs/heads/main \
  --artifacts type=NO_ARTIFACTS \
  --environment type=LINUX_CONTAINER,image=aws/codebuild/amazonlinux2-x86_64-standard:5.0,computeType=BUILD_GENERAL1_SMALL,environmentVariables='[{name=STAGE,value=dev},{name=AWS_DEFAULT_REGION,value=ap-northeast-2}]' \
  --service-role arn:aws:iam::YOUR_ACCOUNT_ID:role/EntangleCodeBuildRole \
  --region ap-northeast-2
```

---

### D. GitHub Webhook 설정 (자동)

CodeBuild 프로젝트 생성 시 "Enable webhook"을 선택하면 자동으로 설정됩니다.

**확인 방법:**
1. GitHub Repository → **Settings** → **Webhooks**
2. AWS CodeBuild webhook 존재 확인
3. Payload URL: `https://codebuild.ap-northeast-2.amazonaws.com/...`

---

## 🔄 3단계: 전체 배포 프로세스

### 배포 순서

```bash
# 1. 코드 변경
git add .
git commit -m "feat: new feature"

# 2. Main 브랜치에 Push
git push origin main

# 3. 자동 배포 시작 (동시 진행)
# ├─ Frontend: AWS Amplify가 감지 → 빌드 → 배포
# └─ Backend: CodeBuild가 감지 → serverless deploy → Lambda 업데이트
```

### 배포 모니터링

#### Frontend 배포 확인
```
AWS Console → Amplify → entangle-frontend → main 브랜치
- Provision (환경 준비)
- Build (Next.js 빌드)
- Deploy (CloudFront 배포)
- Verify (검증)
```

#### Backend 배포 확인
```
AWS Console → CodeBuild → entangle-backend-deploy → Build history
- Source (코드 다운로드)
- Install (Serverless 설치)
- Pre-build (환경 확인)
- Build (4개 서비스 배포)
- Post-build (완료)
```

#### CloudWatch Logs
```bash
# Frontend 로그
aws logs tail /aws/amplify/entangle-frontend --follow

# Backend 로그
aws logs tail /aws/codebuild/entangle-backend --follow
```

---

## 📊 배포 시간

| 단계 | 소요 시간 | 설명 |
|-----|----------|------|
| **Git Push** | 즉시 | GitHub에 코드 업로드 |
| **Webhook 감지** | ~5초 | AWS가 변경사항 감지 |
| **Frontend 빌드** | 3-5분 | Next.js 빌드 및 배포 |
| **Backend 빌드** | 8-12분 | 4개 Lambda 서비스 배포 |
| **전체 완료** | ~12-15분 | 모든 배포 완료 |

---

## 🧪 테스트 가이드

### 1. Frontend만 변경 시
```bash
# frontend/ 폴더 수정
git add frontend/
git commit -m "fix: update UI"
git push origin main

# Amplify만 트리거됨 (3-5분)
# CodeBuild는 실행되지 않음 (변경사항 없음)
```

### 2. Backend만 변경 시
```bash
# backend/ 폴더 수정
git add backend/
git commit -m "fix: update API"
git push origin main

# CodeBuild만 트리거됨 (8-12분)
# Amplify는 실행되지 않음 (변경사항 없음)
```

### 3. 전체 변경 시
```bash
# frontend/ + backend/ 수정
git add .
git commit -m "feat: full stack update"
git push origin main

# Amplify + CodeBuild 동시 실행 (12-15분)
```

---

## 🔧 환경 변수 관리

### Frontend (AWS Amplify Console)
```
AWS Console → Amplify → entangle-frontend → Environment variables

추가해야 할 변수:
- NEXT_PUBLIC_API_GATEWAY_URL (DEV)
- NEXT_PUBLIC_PATIENT_SERVICE_URL (DEV)
- NEXT_PUBLIC_CONSULTATION_SERVICE_URL (DEV)
- NEXT_PUBLIC_ADMIN_SERVICE_URL (DEV)
- NEXT_PUBLIC_COGNITO_USER_POOL_ID
- NEXT_PUBLIC_COGNITO_CLIENT_ID
- HEYGEN_API_KEY (선택사항)
```

### Backend (Systems Manager Parameter Store)
```
AWS Console → Systems Manager → Parameter Store

이미 설정됨:
- /entangle/cognito/user-pool-id
- /entangle/cognito/client-id
- /entangle/auth/jwt-secret
```

---

## ⚠️ 주의사항

### 1. CodeBuild 권한
CodeBuild IAM Role에 충분한 권한이 필요합니다:
- Lambda 생성/업데이트
- API Gateway 설정
- DynamoDB 접근
- CloudFormation 스택 관리

### 2. 배포 실패 시
```bash
# CodeBuild 로그 확인
aws logs tail /aws/codebuild/entangle-backend --follow

# 특정 서비스만 재배포
cd backend/auth-service
serverless deploy --stage dev
```

### 3. Rollback
```bash
# CloudFormation에서 자동 롤백
# 또는 이전 커밋으로 롤백:
git revert HEAD
git push origin main
```

---

## 📝 buildspec.yml 파일

프로젝트 루트에 `buildspec.yml` 파일이 생성되어 있습니다.

**위치:** `/buildspec.yml`

**주요 내용:**
- 4개 Backend 서비스 자동 배포
- 환경 변수 Parameter Store에서 로드
- 배포 로그 CloudWatch에 저장

---

## 🎯 완료 상태 확인

### ✅ Frontend 자동 배포
```bash
# 확인:
1. AWS Amplify Console에서 main 브랜치 연결 확인
2. amplify.yml 파일 존재 확인
3. app.entanglecare.com 도메인 확인

# 테스트:
git push origin main
→ Amplify Build 자동 시작
```

### ✅ Backend 자동 배포
```bash
# 확인:
1. CodeBuild 프로젝트 생성 확인
2. buildspec.yml 파일 존재 확인
3. GitHub Webhook 설정 확인

# 테스트:
git push origin main
→ CodeBuild 자동 시작
```

---

## 🚀 다음 단계

### 즉시 실행
1. **Parameter Store 설정** (5분)
   ```bash
   # JWT Secret 생성 및 등록
   aws ssm put-parameter ...
   ```

2. **CodeBuild 프로젝트 생성** (10분)
   - AWS Console에서 생성
   - 또는 AWS CLI 명령 실행

3. **테스트 배포** (15분)
   ```bash
   git push origin main
   # → 전체 자동 배포 시작!
   ```

### 선택 사항
- [ ] Slack/Email 알림 설정 (SNS)
- [ ] 배포 승인 단계 추가 (CodePipeline)
- [ ] Blue/Green 배포 설정
- [ ] 자동 테스트 추가 (pre-build)

---

**작성일:** 2025-10-25
**작성자:** Entangle 개발팀
**상태:** ✅ 설정 가이드 완료
**다음:** Parameter Store 설정 → CodeBuild 생성 → 테스트 배포
