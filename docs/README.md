# Entangle Platform Documentation

**Last Updated**: 2025-10-26

Welcome to the Entangle Platform documentation. This directory contains all technical documentation, organized by category for easy navigation.

> **⚠️ Stage 정책**: 본 프로젝트는 **PROD 스테이지만 사용**합니다. DEV 스테이지는 사용하지 않습니다.
>
> 자세한 내용: [STAGE_DECISION_PROD_ONLY.md](./deployment/STAGE_DECISION_PROD_ONLY.md)

---

## 📋 Quick Navigation

### Developer Guides
- **[Backend API Spec](./developer/BACKEND_API_SPEC.md)** 🆕 - Backend API specifications for frontend integration
- **[Environment Setup](./developer/ENV_SETUP.md)** - Environment variables configuration guide
- **[Email Verification System](./developer/EMAIL_VERIFICATION_SYSTEM.md)** - Doctor signup email verification implementation guide
- **[Email Verification Flow](./developer/FLOW_VERIFICATION.md)** - Complete flow verification and edge case testing
- **[HeyGen API Setup](./developer/HEYGEN_API_SETUP.md)** ⚠️ - HeyGen API key configuration for avatar feature
- **[Git Branching Policy](./developer/GIT_BRANCHING_POLICY.md)** - Branch strategy, naming conventions, deployment workflow
- **[Test Patient Flow](./developer/TEST_PATIENT_FLOW.md)** - Patient registration and consultation testing guide
- **[Video System Testing Guide](./developer/VIDEO_SYSTEM_TESTING_GUIDE.md)** - Video consultation system testing procedures
- **[Video System Implementation](./developer/IMPLEMENTATION_SUMMARY_VIDEO_SYSTEM.md)** - Video consultation system implementation details

### Database & Infrastructure
- **[Patients Table Schema](./database/patients-table-schema.md)** - DynamoDB patients table detailed schema with GSIs
- **[DynamoDB Tables Schema](./database/schemas/dynamodb-tables.json)** - JSON definitions for all 5 DynamoDB tables

### Features
- **[Avatar Video Mode](./features/AVATAR_VIDEO_MODE.md)** - Pre-recorded video consultation system (S3-based)

### Testing & QA
- **[Production Test Guide](./testing/PRODUCTION_TEST_GUIDE.md)** - AI summary progress bar production testing procedures
- **[Consultation Tracking Test Report](./testing/TEST_REPORT_CONSULTATION_TRACKING_20251019.md)** - Oct 19 consultation tracking test report
- **[Subdomain Local Test Plan](./testing/SUBDOMAIN_LOCAL_TEST_PLAN.md)** - Local testing procedures for subdomain configuration

### Troubleshooting
- **[AWS SDK v3 Migration](./troubleshooting/AWS_SDK_V3_MIGRATION.md)** - Guide for migrating AWS SDK v2 to v3 syntax
- **[Session Reports](./troubleshooting/)** - Detailed troubleshooting session reports (Oct 2025)

### Deployment & CI/CD
- **[CDK Deployment Commands](./deployment/CDK_DEPLOY_COMMANDS.md)** 🆕 - CDK infrastructure deployment commands
- **[CDK Pre-Deployment Checklist](./deployment/CDK_PRE_DEPLOYMENT_CHECKLIST.md)** 🆕 - CDK deployment preparation checklist
- **[Stage Decision: PROD Only](./deployment/STAGE_DECISION_PROD_ONLY.md)** 🆕⭐ - **PROD 스테이지 단일 운영 정책**
- **[Final Verification Report](./deployment/FINAL_VERIFICATION_REPORT.md)** 🆕✅ - **최종 검증 리포트 (100% 정확성)**
- **[Actual Deployment Status](./deployment/ACTUAL_DEPLOYMENT_STATUS.md)** 🆕✅ - **AWS CLI로 확인한 실제 배포 현황 (2025-10-25)**
- **[Detailed Resource Analysis](./deployment/DETAILED_RESOURCE_ANALYSIS.md)** 🆕🔍 - **코드베이스 완전 분석 및 리소스 맵**
- **[Resource Cleanup Plan](./deployment/RESOURCE_CLEANUP_PLAN.md)** 🆕⚠️ - **사용하지 않는 리소스 정리 계획**
- **[Resource Inventory](./deployment/RESOURCE_INVENTORY.md)** 🆕 - **AWS 리소스 인벤토리 및 확인 스크립트**
- **[AWS Native CI/CD](./deployment/AWS_NATIVE_CICD.md)** 🆕 - Complete AWS-native deployment pipeline (Amplify + CodeBuild)
- **[CI/CD Setup Guide](./deployment/CICD_SETUP.md)** - GitHub Actions pipeline setup (alternative)
- **[Domain Setup Guide](./deployment/DOMAIN_SETUP.md)** - Custom domain configuration with AWS Amplify
- **[Email Verification Deployment](./deployment/EMAIL_VERIFICATION_DEPLOYMENT.md)** - Email verification system deployment report
- **[Production Readiness Checklist](./deployment/PRODUCTION_READINESS_CHECKLIST.md)** 🆕 - PROD stage deployment readiness
- **[GitHub Secrets](./deployment/GITHUB_SECRETS.md)** - GitHub Secrets configuration reference
- **[GitHub Token Creation](./deployment/CREATE_GITHUB_TOKEN.md)** - Guide for creating GitHub Personal Access Tokens

### Architecture
- **[Current Architecture](./architecture/CURRENT_ARCHITECTURE.md)** 🆕 - 100% Serverless architecture overview (Lambda, no containers)
- **[Frontend Guided Consultation Architecture](./architecture/FRONTEND_GUIDED_CONSULTATION_ARCHITECTURE.md)** - GuidedConsultation UI architecture
- **[Consultation Mode System Design](./architecture/CONSULTATION_MODE_DESIGN.md)** 🆕 - 의사별 상담 모드 시스템 설계 (Interactive Avatar vs Pre-recorded Video)
- **[Video System Design](./architecture/VIDEO_SYSTEM_DESIGN.md)** 🆕 - 상담 비디오 시스템 설계 및 의사별 맞춤형 비디오 구현

### Reports
- **[Backend Implementation Report](./reports/BACKEND_IMPLEMENTATION_REPORT.md)** - Backend implementation details
- **[Patient Service Implementation](./reports/PATIENT_SERVICE_IMPLEMENTATION.md)** - Patient service Lambda implementation summary
- **[Code Cleanup Reports](./reports/)** - Code cleanup and refactoring reports (Oct 2025)

### Current Status
- **[Known Issues](./status/KNOWN_ISSUES.md)** - Active bugs and recently resolved issues

---

## 📁 Directory Structure

```
docs/
├── README.md                          # This file - documentation index
├── architecture/                      # System architecture
│   ├── CURRENT_ARCHITECTURE.md       # 🆕 100% Serverless architecture
│   ├── FRONTEND_GUIDED_CONSULTATION_ARCHITECTURE.md
│   ├── CONSULTATION_MODE_DESIGN.md   # 🆕 의사별 상담 모드 시스템 (Interactive/Video)
│   └── VIDEO_SYSTEM_DESIGN.md        # 🆕 의사별 맞춤형 비디오 시스템
├── database/                          # 🆕 Database schemas
│   ├── patients-table-schema.md      # DynamoDB patients table schema
│   └── schemas/
│       └── dynamodb-tables.json      # All 5 DynamoDB tables
├── deployment/                        # Deployment and CI/CD
│   ├── STAGE_DECISION_PROD_ONLY.md   # 🆕⭐ PROD stage only policy
│   ├── FINAL_VERIFICATION_REPORT.md  # 🆕✅ Final verification report (100% accuracy)
│   ├── ACTUAL_DEPLOYMENT_STATUS.md   # 🆕✅ Actual AWS deployment status (2025-10-25)
│   ├── DETAILED_RESOURCE_ANALYSIS.md # 🆕🔍 Code-based resource analysis
│   ├── RESOURCE_CLEANUP_PLAN.md      # 🆕⚠️ Cleanup plan for unused resources
│   ├── RESOURCE_INVENTORY.md         # 🆕 AWS resource inventory scripts
│   ├── AWS_NATIVE_CICD.md            # 🆕 AWS-native deployment pipeline
│   ├── CICD_SETUP.md                 # GitHub Actions alternative
│   ├── CREATE_GITHUB_TOKEN.md        # GitHub token creation
│   ├── DOMAIN_SETUP.md               # Custom domain setup
│   ├── EMAIL_VERIFICATION_DEPLOYMENT.md # Email verification deployment
│   ├── GITHUB_SECRETS.md             # Secrets configuration
│   └── PRODUCTION_READINESS_CHECKLIST.md # 🆕 PROD stage ready status
├── developer/                         # Developer guides
│   ├── EMAIL_VERIFICATION_SYSTEM.md  # Email verification system
│   ├── ENV_SETUP.md                  # Environment variables
│   ├── FLOW_VERIFICATION.md          # Email verification flow
│   ├── GIT_BRANCHING_POLICY.md       # Git workflow
│   ├── HEYGEN_API_SETUP.md           # HeyGen API setup
│   ├── IMPLEMENTATION_SUMMARY_VIDEO_SYSTEM.md # Video implementation
│   ├── TEST_PATIENT_FLOW.md          # Testing procedures
│   └── VIDEO_SYSTEM_TESTING_GUIDE.md # Video testing guide
├── features/                          # Feature documentation
│   └── AVATAR_VIDEO_MODE.md          # Pre-recorded video mode (S3-based)
├── reports/                           # 🆕 Implementation reports (4 active docs)
│   ├── BACKEND_IMPLEMENTATION_REPORT.md # Backend implementation details
│   ├── CLEANUP_COMPLETED_20251019.md # Code cleanup completion report
│   ├── CODE_CLEANUP_REPORT_20251019.md # Code cleanup detailed report
│   └── PATIENT_SERVICE_IMPLEMENTATION.md # Patient service Lambda implementation
├── status/                            # Current status
│   └── KNOWN_ISSUES.md               # Active and resolved issues
├── testing/                           # Testing and QA (3 active docs)
│   ├── PRODUCTION_TEST_GUIDE.md      # Production testing procedures
│   ├── SUBDOMAIN_LOCAL_TEST_PLAN.md  # Subdomain testing guide
│   └── TEST_REPORT_CONSULTATION_TRACKING_20251019.md # Oct 19 consultation test report
├── troubleshooting/                   # Troubleshooting guides (3 active docs)
│   ├── AWS_SDK_V3_MIGRATION.md       # AWS SDK v3 migration guide
│   ├── SESSION_REPORT_20251025.md    # Oct 25 session troubleshooting
│   └── SESSION_REPORT_20251025_PATIENT_LOGIN_FIX.md # Patient login fix report
└── archive/                           # Historical documentation (~36 archived documents)
    ├── README.md                      # Archive policy and full index
    ├── CDK Migration docs (8 files)   # Terraform→CDK migration completed Oct 2025
    ├── Implementation Reports (5 files) # Superseded by current implementation
    ├── Testing Documents (5 files)    # Oct 19 test reports (superseded)
    └── Historical docs (18 files)     # Original archive documents from 2024-2025
```

---

## 🚀 Getting Started

### For Developers
1. Read **[CLAUDE.md](../CLAUDE.md)** in project root for project overview
2. Review **[Environment Setup](./developer/ENV_SETUP.md)** for configuration
3. Review **[Git Branching Policy](./developer/GIT_BRANCHING_POLICY.md)** for workflow
4. Check **[Known Issues](./status/KNOWN_ISSUES.md)** before starting work
5. Follow **[Test Patient Flow](./developer/TEST_PATIENT_FLOW.md)** for testing

### For New Team Members
1. Start with **[README.md](../README.md)** in project root
2. Review project overview in **[CLAUDE.md](../CLAUDE.md)**
3. Read **[Environment Setup](./developer/ENV_SETUP.md)** for local development
4. Study **[Known Issues](./status/KNOWN_ISSUES.md)** for current status

---

## 📝 Documentation Guidelines

### When to Create New Documents
- **Developer Guides**: Add to `developer/` folder
- **Implementation Summaries**: Add to `implementation/` folder
- **Bug Tracking**: Update `status/KNOWN_ISSUES.md`
- **Planning Docs**: Add to `planning/` folder

### When to Archive Documents
- Document is >30 days old and superseded
- Implementation is complete and documented elsewhere
- Document is historical reference only
- Bug is resolved (keep summary in KNOWN_ISSUES, details in archive)

**How to Archive**:
1. Move file to `archive/` folder
2. Add date suffix to filename (e.g., `DOCUMENT_20251019.md`)
3. Add archive note at top: `> **ARCHIVED**: YYYY-MM-DD - Reason for archiving`
4. Update references in other documents

### Document Naming Conventions
- **Uppercase with underscores**: `FEATURE_NAME_DESCRIPTION.md`
- **Descriptive titles**: Clear indication of content
- **Category folders**: Place in appropriate folder (developer/deployment/architecture/status)

---

## 🗂️ Archive Policy

### What Goes to Archive
- Completed implementation plans and reports
- Superseded architecture documents
- Historical bug reports and root cause analyses
- Design documents for completed features
- Outdated project planning documents

### What Stays Active
- **developer/**: Developer guides and workflows (always current)
- **deployment/**: Deployment and CI/CD documentation
- **architecture/**: System architecture documentation
- **status/**: Active issues and current status

### Archive Retention
See **[archive/README.md](./archive/README.md)** for archive policy and document index.

---

## 📋 Documentation Categories Explained

### Architecture (`architecture/`)
System architecture and design documentation:
- Current serverless architecture overview
- UI/UX architecture for specific features
- Consultation mode system design (Interactive Avatar vs Pre-recorded Video)
- Video system design and doctor-specific implementation
- Technical specifications

### Database (`database/`)  🆕
Database schemas and infrastructure:
- DynamoDB table schemas with GSI definitions
- Data model specifications
- Query patterns and examples
- Database infrastructure documentation

### Deployment (`deployment/`)
Deployment, CI/CD, and production setup:
- **Actual deployment status**: AWS CLI로 확인한 실제 리소스 현황 (2025-10-25)
- **Resource analysis**: 코드베이스 기반 리소스 맵 및 정리 계획
- AWS-native CI/CD pipeline (Amplify + CodeBuild)
- GitHub Actions alternative workflows
- Domain configuration and SSL setup
- Production readiness checklists
- PROD stage only policy
- Secrets management

### Developer Guides (`developer/`)
Guides and workflows for developers:
- Environment setup and configuration
- Git branching strategies and workflows
- Email verification system implementation
- Testing procedures and guides
- Video system implementation details
- Development best practices

### Features (`features/`)  🆕
Feature-specific documentation:
- Avatar video mode (S3-based pre-recorded videos)
- Feature implementation guides
- Feature configuration and setup

### Reports (`reports/`)  🆕
Implementation completion reports and analyses:
- Backend implementation summaries
- Code cleanup reports
- Final review reports
- Root cause analyses
- System-wide implementation summaries

### Status (`status/`)
Current status and active issues:
- Known issues and bugs (active and recently resolved)
- Current system health status
- Bug tracking and resolution timeline

### Testing (`testing/`)
Testing guides, specifications, and reports:
- Production testing procedures
- Test specifications and plans
- Test results and reports
- QA documentation

### Troubleshooting (`troubleshooting/`)
Technical troubleshooting guides:
- AWS SDK migration guides
- Common error resolutions
- System debugging procedures

### Archive (`archive/`)
Historical documents preserved for reference:
- Completed feature designs (2024-2025)
- Historical implementation plans
- Superseded documentation (including STAGE_UNIFICATION_PLAN.md)
- Legacy bug reports and root cause analyses
- **Note**: See `archive/README.md` for full index

---

## 📞 Contact

**Documentation Maintainer**: Entangle Platform Team
**Last Review**: 2025-10-26
**Next Review**: 2025-11-26 (monthly)

---

## Related Resources

### Project Root
- **[CLAUDE.md](../CLAUDE.md)** - Claude Code guidance and project overview
- **[README.md](../README.md)** - Main project README

### External Resources
- [AWS Amplify Documentation](https://docs.amplify.aws/)
- [Serverless Framework](https://www.serverless.com/framework/docs)
- [DynamoDB Best Practices](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/best-practices.html)
- [HeyGen Interactive Avatar SDK](https://docs.heygen.com/docs/interactive-avatar)
