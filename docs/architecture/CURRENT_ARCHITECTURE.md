# Entangle Platform - 현재 아키텍처

## 📋 개요

Entangle은 **완전 서버리스 아키텍처**를 사용하는 AI 안과 상담 플랫폼입니다.

**아키텍처 유형:** 100% Serverless
**컨테이너:** ❌ 사용하지 않음 (EKS, Fargate, ECS 없음)
**서버:** ❌ EC2 인스턴스 없음

---

## 🏗️ 전체 아키텍처

```
┌──────────────────────────────────────────────────────────┐
│                     사용자                                │
│  (환자, 의사, 관리자)                                      │
└────────────┬─────────────────────────────────────────────┘
             │
             ↓
┌────────────────────────────────────────────────────────────┐
│  Route 53 (DNS)                                            │
│  - entanglecare.com                                        │
│  - app.entanglecare.com                                    │
└────────────┬───────────────────────────────────────────────┘
             │
             ↓
┌────────────────────────────────────────────────────────────┐
│  CloudFront (CDN + HTTPS)                                  │
│  - Global content delivery                                 │
│  - SSL/TLS termination                                     │
└────────────┬───────────────────────────────────────────────┘
             │
             ↓
┌────────────────────────────────────────────────────────────┐
│  AWS Amplify (Frontend Hosting)                            │
│  ┌──────────────────────────────────────────────────────┐ │
│  │  Next.js 15 Application                              │ │
│  │  - Server-Side Rendering (SSR)                       │ │
│  │  - Static Site Generation (SSG)                      │ │
│  │  - React 19 Components                               │ │
│  └──────────────────────────────────────────────────────┘ │
└────────────┬───────────────────────────────────────────────┘
             │
             ↓
┌────────────────────────────────────────────────────────────┐
│  API Gateway (REST API)                                    │
│  - /prod/auth/*                                            │
│  - /prod/patients/*                                        │
│  - /prod/consultations/*                                   │
│  - /prod/admin/*                                           │
└────────────┬───────────────────────────────────────────────┘
             │
             ↓
┌────────────────────────────────────────────────────────────┐
│  AWS Lambda Functions (Node.js 18)                         │
│  ┌──────────────────┬──────────────────┬─────────────────┐│
│  │  Auth Service    │  Patient Service │ Consultation    ││
│  │  - register      │  - CRUD          │ Service         ││
│  │  - login         │  - AI summary    │ - Sessions      ││
│  │  - verify        │  - Doctor assign │ - Messages      ││
│  └──────────────────┴──────────────────┴─────────────────┘│
│  ┌──────────────────┐                                      │
│  │  Admin Service   │                                      │
│  │  - User mgmt     │                                      │
│  │  - Doctor        │                                      │
│  │    approval      │                                      │
│  └──────────────────┘                                      │
└────────────┬───────────────────────────────────────────────┘
             │
             ↓
┌────────────────────────────────────────────────────────────┐
│  Data Layer                                                │
│  ┌──────────────────┬──────────────────┬─────────────────┐│
│  │  DynamoDB        │  Cognito         │  S3             ││
│  │  - Users         │  - User Pool     │  - Videos       ││
│  │  - Patients      │  - Auth tokens   │  - Uploads      ││
│  │  - Sessions      │  - MFA           │                 ││
│  │  - Conversations │                  │                 ││
│  └──────────────────┴──────────────────┴─────────────────┘│
└────────────────────────────────────────────────────────────┘
```

---

## 🎯 왜 서버리스인가?

### ✅ 장점
1. **운영 비용 절감**
   - EC2/EKS 관리 불필요
   - 사용한 만큼만 과금
   - 서버 패치/업데이트 자동

2. **무한 확장성**
   - Lambda: 자동 스케일링
   - DynamoDB: On-demand capacity
   - CloudFront: Global CDN

3. **빠른 개발**
   - 인프라 관리 최소화
   - 코드에만 집중
   - 빠른 배포 (Serverless Framework)

4. **고가용성**
   - Multi-AZ 자동 배포
   - 장애 자동 복구
   - 99.99% SLA

### ❌ EKS/Fargate를 사용하지 않는 이유
1. **불필요한 복잡도**
   - 간단한 REST API에 컨테이너 오버킬
   - Kubernetes 관리 부담

2. **비용 효율성**
   - Fargate: 최소 $25-50/월 (항상 실행)
   - Lambda: $0-5/월 (사용량 기반)

3. **현재 규모**
   - 초기 단계 서비스
   - Lambda로 충분한 트래픽
   - 필요 시 EKS로 마이그레이션 가능

---

## 🔧 기술 스택

### Frontend
```
Framework: Next.js 15.0.3
Runtime: React 19.0.0
Language: TypeScript
Styling: TailwindCSS
State: Zustand
Hosting: AWS Amplify
```

### Backend
```
Runtime: Node.js 18.x
Framework: Serverless Framework 3
Language: JavaScript/TypeScript
Deployment: AWS Lambda
```

### Infrastructure
```
IaC: AWS CDK (TypeScript)
Deployment: Serverless Framework
Region: ap-northeast-2 (Seoul)
```

### Data
```
Database: DynamoDB (NoSQL)
Auth: AWS Cognito
Storage: S3
Caching: CloudFront
```

---

## 📊 서비스별 구성

### 1. Frontend (AWS Amplify)
```
Service: AWS Amplify
Type: SSR (Server-Side Rendering)
Framework: Next.js 15

Resources:
├─ CloudFront Distribution (CDN)
├─ S3 Bucket (Artifacts)
├─ Lambda@Edge (SSR)
└─ ACM Certificate (SSL)

Build:
- Trigger: Git push to main
- Build time: 3-5분
- Deploy: Automatic
```

### 2. Backend (Lambda Functions)

#### Auth Service
```
Functions:
├─ register (POST /auth/register)
├─ login (POST /auth/login)
├─ verifyEmail (POST /auth/verify-email)
└─ patientLogin (POST /auth/patient-login)

Resources:
- DynamoDB: entangle-users-dev
- DynamoDB: entangle-email-verification-tokens-dev
- Cognito: User Pool & Client
- SES: Email sending
```

#### Patient Service
```
Functions:
├─ createPatient (POST /patients)
├─ getPatient (GET /patients/:id)
├─ updatePatient (PUT /patients/:id)
├─ getDoctorPatients (GET /doctors/:id/patients)
└─ generateAISummary (POST /patients/:id/ai-summary)

Resources:
- DynamoDB: entangle-patients-dev
- DynamoDB: entangle-video-progress-dev
- DynamoDB: entangle-ai-conversations-dev
```

#### Consultation Service
```
Functions:
├─ createSession (POST /sessions)
├─ getSession (GET /sessions/:id)
├─ updateProgress (PUT /sessions/:id/progress)
├─ addQA (POST /sessions/:id/qa)
└─ endSession (POST /sessions/:id/end)

Resources:
- DynamoDB: entangle-consultation-sessions-dev
- S3: Video storage
```

#### Admin Service
```
Functions:
├─ getAllUsers (GET /admin/users)
├─ updateUserStatus (PUT /admin/users/:id/status)
├─ updateDoctorStatus (PUT /admin/doctors/:id/status)
└─ assignAvatar (PUT /admin/doctors/:id/avatar)

Resources:
- DynamoDB: entangle-users-dev
- Cognito: User management
```

---

## 💰 예상 비용 (월간)

### Free Tier 적용 시
```
AWS Amplify:      $0 (Free Tier: 1000 build분)
Lambda:           $0-2 (Free Tier: 100만 요청)
DynamoDB:         $0-5 (Free Tier: 25GB)
Cognito:          $0 (Free Tier: 50,000 MAU)
S3:               $1-3 (Storage)
CloudFront:       $0-2 (Free Tier: 50GB)
API Gateway:      $0-1 (Free Tier: 100만 요청)
Route 53:         $0.50 (Hosted Zone)
────────────────────────────────────────
Total:            ~$5-15/월
```

### 프로덕션 (중간 트래픽)
```
AWS Amplify:      $15 (빌드 시간)
Lambda:           $10-20 (실행 시간)
DynamoDB:         $10-30 (읽기/쓰기)
Cognito:          $5-10 (MAU 초과분)
S3:               $5-10 (Storage + Transfer)
CloudFront:       $10-20 (데이터 전송)
API Gateway:      $3-5 (요청)
Route 53:         $0.50
────────────────────────────────────────
Total:            ~$60-120/월
```

**비교: EKS Fargate 사용 시**
```
Fargate Pods:     $50-100 (최소 2개)
EKS Control:      $73 (고정)
ALB:              $20
────────────────────────────────────────
Total:            ~$150-200/월 (최소)
```

---

## 🚀 배포 프로세스

### 현재 (수동)
```bash
# Frontend
git push origin main
→ AWS Amplify 자동 배포

# Backend
cd backend/auth-service
serverless deploy --stage dev
# ... 각 서비스마다 반복
```

### 설정 후 (자동) - NEW!
```bash
# 전체
git push origin main

# → Frontend: Amplify 자동 배포 (3-5분)
# → Backend: CodeBuild 자동 배포 (8-12분)
```

---

## 📈 확장 계획

### Phase 1: 현재 (Serverless)
```
사용자: ~1,000명
트래픽: ~10,000 req/day
비용: $5-15/월
```

### Phase 2: 성장기 (Serverless)
```
사용자: ~10,000명
트래픽: ~100,000 req/day
비용: $60-120/월
```

### Phase 3: 대규모 (Serverless + Optional EKS)
```
사용자: 100,000+명
트래픽: 1M+ req/day

Option A: Lambda 유지
- Provisioned Concurrency
- DynamoDB Autoscaling
- CloudFront 최적화
비용: $300-500/월

Option B: EKS 마이그레이션
- 특정 서비스만 컨테이너화
- 하이브리드 아키텍처
비용: $500-1000/월
```

---

## 🔒 보안

### 인증/인가
```
- AWS Cognito User Pools
- JWT Token 기반 인증
- API Gateway Authorizer
- Role-based access control
```

### 네트워크
```
- HTTPS only (CloudFront)
- API Gateway throttling
- DynamoDB encryption at rest
- S3 bucket policies
```

### 모니터링
```
- CloudWatch Logs (Lambda)
- CloudWatch Metrics
- X-Ray (Tracing)
- Amplify Console (Frontend)
```

---

## 🎓 참고 자료

### AWS 서비스 문서
- [AWS Lambda](https://docs.aws.amazon.com/lambda/)
- [AWS Amplify](https://docs.aws.amazon.com/amplify/)
- [DynamoDB](https://docs.aws.amazon.com/dynamodb/)
- [Cognito](https://docs.aws.amazon.com/cognito/)

### 프로젝트 문서
- [AWS Native CI/CD](./AWS_NATIVE_CICD.md) - 자동 배포 설정
- [Stage Unification](../deployment/STAGE_UNIFICATION_PLAN.md) - DEV/PROD 통합
- [Avatar Video Mode](../features/AVATAR_VIDEO_MODE.md) - 비디오 상담 시스템

---

**작성일:** 2025-10-25
**작성자:** Entangle 개발팀
**상태:** ✅ 완전 서버리스 아키텍처
**컨테이너:** ❌ EKS/Fargate 사용하지 않음
