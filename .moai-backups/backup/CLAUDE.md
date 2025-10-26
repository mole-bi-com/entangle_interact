# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project: Entangle Platform - AI 안과 전문의 상담 서비스

A comprehensive AI-powered ophthalmology consultation platform specializing in cataract surgery consultations. The system combines an interactive avatar frontend with AWS serverless backend services.

> **⚠️ Stage 정책**: 본 프로젝트는 **PROD 스테이지만 사용**합니다. DEV 스테이지는 사용하지 않습니다.
>
> 자세한 내용: [docs/deployment/STAGE_DECISION_PROD_ONLY.md](./docs/deployment/STAGE_DECISION_PROD_ONLY.md)

## ⚠️ TODO: Configuration Required

### 🔑 HeyGen API Key Setup (Required for Avatar Feature)
**Status**: ⚠️ NOT configured in local environment

**What doesn't work without it:**
- Avatar consultation feature (`/consultation` page)
- AI doctor avatar interaction
- Voice response system

**What still works:**
- ✅ Login/Signup (AWS Cognito)
- ✅ Patient management
- ✅ Doctor dashboard
- ✅ All CRUD operations

**Setup Instructions:**
See detailed guide: [docs/developer/ENV_SETUP.md](./docs/developer/ENV_SETUP.md#-todo-heygen-api-key-configuration-required)

Quick setup:
1. Get API key from https://app.heygen.com/settings
2. Edit `frontend/.env.local`:
   ```bash
   HEYGEN_API_KEY=your-actual-key-here
   ```
3. Restart dev server: `npm run dev`

---

### User Roles & Navigation
- **Patient**: 
  - Access AI consultations
  - View consultation history
  - Header shows: AI 상담하기, 내 상담 기록
- **Doctor**: 
  - Manage assigned patients
  - Review consultation histories
  - Header shows: 대시보드, 환자 관리, 상담 이력
- **Admin**: 
  - System management
  - Doctor-patient matching
  - Avatar assignment and configuration
  - Header shows: 관리자 대시보드, 사용자 관리, 의사 관리

### Authentication Flow
- Protected routes use `ProtectedRoute` component with role-based access
- Login page handles `returnUrl` parameter for redirect after authentication
- Role-based automatic redirects (no /unauthorized page)
- Persistent auth state with Zustand + cookies
- **Production-ready**: Uses AWS Cognito + DynamoDB (no mock database)

### User Registration Structure
**IMPORTANT**: Different registration methods for each user role

- **Doctor**:
  - ✅ Can register via `/signup` page (self-service)
  - Form requires: email, password, fullName, phoneNumber, licenseNumber, hospital, specialty
  - **Email verification required**: 6-digit code sent to email (30-minute validity)
  - Verification completed on `/verify-email` page
  - Requires admin approval after email verification
  - Avatar is assigned by admin after approval

- **Patient**:
  - ❌ CANNOT self-register
  - Registered by doctors through patient management system
  - Login via `/patient-login` with patientNumber + birthDate
  - No email/password required initially

- **Admin**:
  - ❌ CANNOT register via web interface
  - Created directly in DynamoDB by system administrators
  - No public registration flow

## Essential Commands

### Frontend Development
```bash
cd frontend
npm install
npm run dev   # Start development server (port 3000)
npm run build # Build for production
npm run lint  # Run ESLint
```

### Backend Deployment
```bash
# ⚠️ IMPORTANT: Always use --stage prod (PROD 스테이지만 사용)
./scripts/deploy-backend.sh prod  # Deploy all services
# Or individual service:
cd backend/auth-service && serverless deploy --stage prod
```

### Infrastructure
```bash
cd infrastructure/terraform
terraform init && terraform plan && terraform apply
```

## Architecture Overview

### Project Structure
```
entangle-platform/
├── frontend/                     # Next.js 15 application
│   ├── app/                     # Pages and routing
│   ├── components/              # Reusable components
│   ├── stores/                  # Zustand stores
│   └── lib/                     # Utility functions
├── backend/                      # AWS Lambda services
│   ├── auth-service/            # Authentication service
│   ├── consultation-service/    # Consultation management
│   └── admin-service/           # Admin functions
├── infrastructure/               # Terraform configs
└── scripts/                      # Deployment scripts
```

### Current Page Routes
- **Public**: `/`, `/about`, `/terms`, `/privacy`, `/faq`, `/pricing`, `/partnership`, `/medical`, `/contact`
- **Auth**: `/login`, `/signup`, `/verify-email`, `/forgot-password`
- **Patient**: `/consultation`, `/profile`
- **Doctor**: `/doctor/dashboard`, `/doctor/patients`, `/doctor/patients/[id]`, `/doctor/consultations`
- **Admin**: `/admin`, `/admin/users`, `/admin/doctors`, `/admin/doctors/[id]/avatar`

### Technology Stack

**Frontend:**
- Next.js 15.0.3 with App Router
- React 19.0.0 with TypeScript
- @heygen/streaming-avatar SDK v2.0.13
- TailwindCSS (Light mode only)
- Zustand for state management

**Backend:**
- AWS Lambda (Node.js 18.x)
- API Gateway with Cognito authorizers
- DynamoDB (6 tables)
- AWS SES for email delivery
- S3 for file storage
- Serverless Framework

### ⚠️ IMPORTANT: No Mock Database

**NEVER use `mockDatabase` from `@/stores/mockDatabase`**
- Mock database has been removed for production readiness
- ALL data operations must use backend APIs only
- Legacy mockDatabase imports will cause build failures
- Use adminApi, patientApi, etc. from `@/lib/api/` instead

### Environment Configuration

See [ENV_SETUP.md](./docs/developer/ENV_SETUP.md) for detailed environment variable configuration.

## 🎨 Design Guidelines

### Important Principles
- **NO DARK MODE**: Light mode only for medical service consistency
- **NO THEME SWITCHING**: Maintain consistent user experience
- **Color Scheme**: Blue/Cyan gradients with white backgrounds
- **Clean Medical UI**: Bright and professional appearance

## 🚀 Deployment

### Active Domains
- **Main App**: https://app.entanglecare.com (Custom domain)
- **Root**: https://entanglecare.com → Redirects to app
- **WWW**: https://www.entanglecare.com → Redirects to app
- **Amplify URL**: https://main.d2nsi582lmr8cv.amplifyapp.com

### Planned Subdomains
- **API**: api.entanglecare.com (Backend services - to be configured)
- **Dev**: dev.entanglecare.com (Staging environment - requires develop branch)

### Deployment Info
- **Auto-deployment**: Push to main branch triggers deployment
- **Platform**: AWS Amplify with SSR support
- **Domain Management**: See [DOMAIN_SETUP.md](./docs/deployment/DOMAIN_SETUP.md)

## 📋 Development Status

### ✅ Completed Features

#### Frontend (100% Complete)
- All 18 UI pages with responsive design
- Authentication system with AWS Cognito (production-ready)
- Role-based access control
- Admin avatar assignment system
- Toast notification system
- Form validation system
- Error Boundary with network error handling

#### Backend Services (100% Deployed)
- ✅ Auth Service - Register, Login, Profile, Email Verification, Password Reset
- ✅ Patient Service - CRUD operations, AI summaries
- ✅ Consultation Service - Sessions, Messages, File Upload
- ✅ Admin Service - User management, Doctor approval, Avatar assignment
- ✅ All services deployed with Serverless Framework
- ✅ AWS Cognito User Pool configured (CDK-deployed)
- ✅ DynamoDB tables created and operational
- ✅ API Gateway endpoints configured

### ✅ Production Ready
- Backend services deployed and operational (PROD stage)
- Frontend connected to backend APIs
- Authentication system fully functional
- Database operations working
- See [PRODUCTION_READINESS_CHECKLIST.md](./docs/deployment/PRODUCTION_READINESS_CHECKLIST.md) for details

## Important Notes

### For Development
1. Each developer maintains their own `frontend/.env.local` file with credentials
2. Never commit `.env.local` to Git (already in `.gitignore`)
3. See [ENV_SETUP.md](./docs/developer/ENV_SETUP.md) for configuration details
4. All data persists in AWS DynamoDB (no mock database)

### Production Notes
- Environment variables: Configure in AWS Amplify Console
- Deployment: Automatic on push to main branch

## 🔄 Git Workflow Guidelines

**📘 Full Documentation**: See [docs/developer/GIT_BRANCHING_POLICY.md](./docs/developer/GIT_BRANCHING_POLICY.md) for complete Git workflow, branch naming, and deployment policies.

### Quick Reference

**Main Branches:**
- `main` - Production (auto-deploys to AWS Amplify)
- `develop` - Staging (optional integration branch)

**Branch Naming:**
- `feature/descriptive-name` - New features
- `backend/service-name` - Backend services
- `hotfix/issue-description` - Critical fixes
- `bugfix/issue-description` - Non-critical fixes

**Commit Convention** (Conventional Commits):
```bash
feat(scope): add new feature
fix(scope): bug fix
docs: documentation changes
refactor: code refactoring
test: add or update tests
chore: maintenance tasks
```

### Quick Workflow

**Start New Feature:**
```bash
git checkout main
git pull origin main
git checkout -b feature/your-feature-name
# ... develop and test
git add .
git commit -m "feat: descriptive message"
git push -u origin feature/your-feature-name
# Create PR → Merge → Delete branch
```

**Emergency Hotfix:**
```bash
git checkout main
git pull origin main
git checkout -b hotfix/critical-issue
# ... apply fix and test
git commit -m "hotfix: critical issue description"
git push -u origin hotfix/critical-issue
# Create PR → Fast-track review → Merge → Deploy
```

### Important Guidelines
- ✅ Always create feature branches (never commit directly to main)
- ✅ Use descriptive commit messages with conventional format
- ✅ Test before committing
- ✅ Delete branches after merge
- ⚠️ Never commit secrets or credentials
- ⚠️ Be mindful of large video files (use Git LFS if >100MB)

## Related Documentation

### Project Documentation
- 📖 [README](./README.md) - Project overview and quick start
- 📚 [Documentation Index](./docs/README.md) - Complete documentation directory

### Architecture
- 🏗️ [Current Architecture](./docs/architecture/CURRENT_ARCHITECTURE.md) - 100% Serverless architecture overview
- 🎨 [Guided Consultation Architecture](./docs/architecture/FRONTEND_GUIDED_CONSULTATION_ARCHITECTURE.md) - Frontend UI architecture
- 🎯 [Consultation Mode System Design](./docs/architecture/CONSULTATION_MODE_DESIGN.md) - 의사별 상담 모드 (Interactive Avatar vs Pre-recorded Video)
- 🎬 [Video System Design](./docs/architecture/VIDEO_SYSTEM_DESIGN.md) - 의사별 맞춤형 비디오 시스템 설계
- 🎭 [Avatar Video Mode](./docs/architecture/AVATAR_VIDEO_MODE.md) - Pre-recorded video consultation system

### Database
- 💾 [Patients Table Schema](./docs/database/patients-table-schema.md) - DynamoDB patients table detailed schema
- 📊 [DynamoDB Schemas](./docs/database/schemas/) - Table schemas (see README.md for current sources)

### Deployment & CI/CD
- 🎯 [Stage Decision](./docs/deployment/STAGE_DECISION_PROD_ONLY.md) - **PROD 스테이지 단일 운영 정책**
- 📦 [CDK Deployment Commands](./docs/deployment/CDK_DEPLOY_COMMANDS.md) - CDK infrastructure deployment commands
- ✅ [CDK Pre-Deployment Checklist](./docs/deployment/CDK_PRE_DEPLOYMENT_CHECKLIST.md) - CDK deployment preparation
- ✅ [Final Verification Report](./docs/deployment/FINAL_VERIFICATION_REPORT.md) - **최종 검증 리포트 (100% 정확성)**
- ✅ [Actual Deployment Status](./docs/deployment/ACTUAL_DEPLOYMENT_STATUS.md) - **실제 AWS 배포 현황 (2025-10-25)**
- 🔍 [Detailed Resource Analysis](./docs/deployment/DETAILED_RESOURCE_ANALYSIS.md) - 코드 기반 리소스 분석
- 🗑️ [Resource Cleanup Plan](./docs/deployment/RESOURCE_CLEANUP_PLAN.md) - **사용하지 않는 리소스 정리 계획**
- 📋 [Resource Inventory](./docs/deployment/RESOURCE_INVENTORY.md) - AWS 리소스 인벤토리 스크립트
- ☁️ [AWS Native CI/CD](./docs/deployment/AWS_NATIVE_CICD.md) - Complete AWS-native deployment pipeline
- 🚀 [CI/CD Setup Guide](./docs/deployment/CICD_SETUP.md) - GitHub Actions alternative
- ✅ [Production Readiness](./docs/deployment/PRODUCTION_READINESS_CHECKLIST.md) - PROD stage ready status
- 🌐 [Domain Setup Guide](./docs/deployment/DOMAIN_SETUP.md) - Custom domain configuration
- ✉️ [Email Verification Deployment](./docs/deployment/EMAIL_VERIFICATION_DEPLOYMENT.md) - Email verification deployment
- 🔑 [GitHub Secrets](./docs/deployment/GITHUB_SECRETS.md) - Secrets configuration reference

### Developer Guides
- 📡 [Backend API Spec](./docs/developer/BACKEND_API_SPEC.md) - Backend API specifications for frontend integration
- 🔐 [Environment Setup](./docs/developer/ENV_SETUP.md) - Environment variables and configuration
- ✉️ [Email Verification System](./docs/developer/EMAIL_VERIFICATION_SYSTEM.md) - Doctor signup email verification
- ✅ [Email Verification Flow](./docs/developer/FLOW_VERIFICATION.md) - Flow verification and edge cases
- 🌿 [Git Branching Policy](./docs/developer/GIT_BRANCHING_POLICY.md) - Git workflow and deployment
- 🧪 [Test Patient Flow](./docs/developer/TEST_PATIENT_FLOW.md) - Testing procedures and accounts
- 🎥 [Video System Implementation](./docs/developer/IMPLEMENTATION_SUMMARY_VIDEO_SYSTEM.md) - Video system details
- 🎬 [HeyGen API Setup](./docs/developer/HEYGEN_API_SETUP.md) - HeyGen API configuration (optional)
- 📹 [Video System Testing](./docs/developer/VIDEO_SYSTEM_TESTING_GUIDE.md) - Video testing procedures

### Testing & QA
- 🔬 [Production Test Guide](./docs/testing/PRODUCTION_TEST_GUIDE.md) - Production testing procedures
- 📋 [Test Reports](./docs/testing/) - Test results, specifications, and summaries

### Reports
- 📊 [Backend Implementation Report](./docs/reports/BACKEND_IMPLEMENTATION_REPORT.md) - Backend implementation details
- 🩺 [Patient Service Implementation](./docs/reports/PATIENT_SERVICE_IMPLEMENTATION.md) - Patient service Lambda summary
- 🧹 [Code Cleanup Reports](./docs/reports/) - Code refactoring reports (Oct 2025)

### Troubleshooting
- 🔧 [AWS SDK v3 Migration](./docs/troubleshooting/AWS_SDK_V3_MIGRATION.md) - AWS SDK migration guide
- 📝 [Session Reports](./docs/troubleshooting/) - Troubleshooting session reports (Oct 2025)

### Current Status
- 🐛 [Known Issues](./docs/status/KNOWN_ISSUES.md) - Active and recently resolved issues

### Archive
- 📦 [Archive Index](./docs/archive/README.md) - Historical documents (~38 archived docs from 2024-2025)

---

**Version**: 1.9.1
**Last Updated**: 2025-10-26
**Maintainer**: Entangle Platform Team
**Stage Policy**: PROD stage only (DEV stage not used)