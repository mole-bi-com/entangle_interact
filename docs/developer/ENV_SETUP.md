# Environment Variables Setup Guide

> **⚠️ Stage 정책**: 본 프로젝트는 **PROD 스테이지만 사용**합니다.
>
> 자세한 내용: [STAGE_DECISION_PROD_ONLY.md](../deployment/STAGE_DECISION_PROD_ONLY.md)

## ⚠️ TODO: HeyGen API Key Configuration Required

### 📌 Current Status
- ✅ Backend APIs configured and working (AWS Cognito + DynamoDB)
- ✅ Authentication system ready
- ⚠️ **HeyGen API Key NOT configured in local environment**
- ℹ️ Avatar consultation feature will not work until configured

### 🔑 How to Configure HeyGen API Key (Local Development)

**Step 1: Get Your API Key**
1. Visit https://app.heygen.com/settings
2. Navigate to API section
3. Copy your API Key

**Step 2: Add to `.env.local`**
Edit `/frontend/.env.local` and update:
```bash
# Replace with your actual HeyGen API key
HEYGEN_API_KEY=your-actual-heygen-api-key-here
```

**Step 3: Restart Development Server**
```bash
cd frontend
# Stop the server (Ctrl+C)
npm run dev  # Restart
```

**Step 4: Test Avatar Feature**
1. Navigate to `/consultation` page
2. Click "AI 상담하기"
3. Avatar should load and respond
4. ✅ If working: Avatar appears and can speak
5. ❌ If not working: Check browser console for API errors

### 📝 Important Notes
- This key is for **local development only**
- Production uses different key configured in AWS Amplify
- **Never commit** `.env.local` to Git (already in `.gitignore`)
- Avatar consultation requires valid HeyGen API key
- Other features (login, signup, patient management) work without this

---

## 🔐 Security Best Practices

This guide explains how to properly configure environment variables for both local development and production deployment.

## 📋 Environment Variables Overview

### Configuration Structure
Environment variables are organized as follows:
- **`frontend/.env.cdk`**: Template/reference for CDK-deployed infrastructure (committed to Git)
- **`frontend/.env.local`**: Actual frontend config for local development (NEVER commit to Git)
- **AWS Amplify**: Production environment variables configured in AWS Console
- **GitHub Secrets**: CI/CD secrets for GitHub Actions workflows

### Server-Side Only (Sensitive)
- `HEYGEN_API_KEY` - HeyGen API key for avatar creation (Never expose to client)
- `AWS_PROFILE` - AWS CLI profile for deployments
- `JWT_SECRET` - Secret key for JWT token signing
- `AWS_ACCOUNT_ID` - Your AWS account identifier

### Client-Side (Public)
- `NEXT_PUBLIC_*` - All variables starting with NEXT_PUBLIC_ are exposed to the browser
- These include AWS region, API URLs, app configuration, etc.

## 🚀 Production Setup (AWS Amplify)

### Step 1: Access AWS Amplify Console
1. Go to AWS Amplify Console
2. Select your application
3. Navigate to **App settings** → **Environment variables**

### Step 2: Add Required Variables
Click **Add variable** and add the following:

#### ✅ Required Variables
```bash
# HeyGen API Configuration (Server-side only)
HEYGEN_API_KEY=<your-heygen-api-key-here>

# AWS Cognito Configuration (CDK-deployed)
NEXT_PUBLIC_COGNITO_USER_POOL_ID=ap-northeast-2_pkcnyoUZl
NEXT_PUBLIC_COGNITO_CLIENT_ID=2qftebvqpsf9spe57tdkvfudaa

# API Gateway URLs (Production endpoints)
# Note: Multiple service endpoints available
# See PRODUCTION_READINESS_CHECKLIST.md for current configuration

# Application Configuration
NEXT_PUBLIC_AWS_REGION=ap-northeast-2
NEXT_PUBLIC_BASE_API_URL=https://api.heygen.com
NEXT_PUBLIC_APP_NAME=Entangle
NEXT_PUBLIC_APP_ENVIRONMENT=production

# S3 Configuration
NEXT_PUBLIC_S3_BUCKET=entangle-platform-files-dev
NEXT_PUBLIC_S3_REGION=ap-northeast-2

# Monorepo Configuration
AMPLIFY_MONOREPO_APP_ROOT=frontend
```

### Step 3: Save and Redeploy
1. Click **Save** after adding all variables
2. Trigger a new deployment to apply the changes

## 💻 Local Development Setup

### Project AWS Account
- **AWS Account ID**: `447053375857`
- **Region**: `ap-northeast-2` (Seoul)
- This is the main project AWS account for deployment

### Important: `.env.example` vs `.env.local`
- **Root `.env.example`**: Template for backend/infrastructure (committed to Git)
- **Frontend `.env.local`**: YOUR personal frontend config (NEVER commit to Git)
- Each developer maintains their own `.env.local` in frontend directory

### Step 1: Create YOUR Personal .env.local File
```bash
# From project root directory
cp frontend/.env.local.example frontend/.env.local  # If example exists
# OR manually create frontend/.env.local
```

### Step 2: Configure YOUR Personal Values
Edit `frontend/.env.local` with YOUR specific credentials:

```bash
# AWS Backend Configuration (CDK-deployed infrastructure)
# Note: Check .env.local or .env.cdk for current endpoint URLs
NEXT_PUBLIC_COGNITO_USER_POOL_ID=ap-northeast-2_pkcnyoUZl
NEXT_PUBLIC_COGNITO_CLIENT_ID=2qftebvqpsf9spe57tdkvfudaa
NEXT_PUBLIC_AWS_REGION=ap-northeast-2

# API Endpoints - See current .env.local for actual URLs
# Different services may use dev or prod stage
# Refer to PRODUCTION_READINESS_CHECKLIST.md for current configuration

# Application Settings
NEXT_PUBLIC_APP_NAME=Entangle
NEXT_PUBLIC_APP_ENVIRONMENT=development

# YOUR HeyGen API Key (get from https://app.heygen.com/settings)
HEYGEN_API_KEY=your-heygen-api-key-here
NEXT_PUBLIC_BASE_API_URL=https://api.heygen.com

# S3 Configuration (CDK-deployed)
NEXT_PUBLIC_S3_BUCKET=entangle-v2-consultations-dev
NEXT_PUBLIC_S3_REGION=ap-northeast-2
```

### Step 3: Verify .gitignore
Ensure `.env.local` is in `.gitignore` (already configured):
```bash
# Env files
.env
.env.local
.env.development.local
.env.test.local
.env.production.local
!.env.example  # Template is tracked in git
```

### Step 4: Start Development
```bash
# Frontend
cd frontend
npm install
npm run dev

# Backend deployment (uses AWS CLI credentials)
./scripts/deploy-backend.sh dev
```

## 🎆 Current Status

### Deployed to Production ✅
- **URL**: https://main.d2nsi582lmr8cv.amplifyapp.com
- **Platform**: AWS Amplify with WEB_COMPUTE (SSR support)
- **Auto-deploy**: Enabled on push to main branch
- **Environment Variables**: Configured in AWS Amplify Console
- **HeyGen Avatar**: ✅ **WORKING** - Avatar consultation feature is live!

### Environment Variables Status (All Working!)
| Variable | Status | Notes |
|----------|--------|-------|
| `AMPLIFY_MONOREPO_APP_ROOT` | ✅ Working | `frontend` |
| `HEYGEN_API_KEY` | ✅ Working | Configured without quotes in Amplify Console |
| `NEXT_PUBLIC_APP_NAME` | ✅ Working | `Entangle` |
| `NEXT_PUBLIC_APP_ENVIRONMENT` | ✅ Working | `production` |
| `NEXT_PUBLIC_BASE_API_URL` | ✅ Working | `https://api.heygen.com` |
| `NEXT_PUBLIC_AWS_REGION` | ✅ Working | `ap-northeast-2` |

## 🔒 Security Notes

### DO's ✅
- Store sensitive API keys in AWS Amplify Environment Variables
- Use server-side API routes to access sensitive keys
- Keep `.env` files in `.gitignore`
- Use different API keys for development and production
- Rotate API keys regularly

### DON'Ts ❌
- Never commit `.env` files with real API keys
- Never expose server-side API keys to the client
- Don't use `NEXT_PUBLIC_` prefix for sensitive data
- Don't share API keys in documentation or comments

## 🔧 API Key Access Pattern

The application uses a secure pattern for API key access:

1. **Client Request**: Frontend calls `/api/get-access-token`
2. **Server Processing**: API route uses `process.env.HEYGEN_API_KEY`
3. **Token Generation**: Server generates temporary access token
4. **Client Usage**: Frontend uses the temporary token (not the API key)

This ensures the actual API key is never exposed to the client.

### API Route Implementation
Location: `/frontend/app/api/get-access-token/route.ts`
- Validates environment variable exists
- Calls HeyGen API with server-side key
- Returns only the access token to client
- Includes error handling and logging

## 📝 Troubleshooting

### ✅ SOLVED: Environment Variables Working!
The environment variables issue has been resolved. Key points:
1. **No quotes** in AWS Amplify Console values
2. **amplify.yml** creates `.env.production` during build
3. **next.config.js** includes environment file in standalone build
4. **Verified working** with HeyGen Avatar consultation

### If Issues Arise:
1. Check AWS Amplify Console for proper configuration
2. Ensure variable names match exactly (case-sensitive)
3. Redeploy after adding/changing variables
4. Check build logs for environment variable issues

### Local Development Issues?
1. Verify `.env` file exists in frontend directory
2. Restart Next.js dev server after changing `.env`
3. Check console for missing environment variable warnings
4. Ensure AWS profile is configured in `~/.aws/credentials`

## 📚 Additional Resources
- [Next.js Environment Variables](https://nextjs.org/docs/basic-features/environment-variables)
- [AWS Amplify Environment Variables](https://docs.aws.amazon.com/amplify/latest/userguide/environment-variables.html)
- [HeyGen API Documentation](https://docs.heygen.com/)

---

**Version**: 1.4.0
**Last Updated**: 2025-10-25

**Note:** This document shows the CDK-deployed infrastructure with **PROD stage only**. For current endpoint URLs and configuration, refer to:
- Your local `.env.local` file
- [PRODUCTION_READINESS_CHECKLIST.md](../deployment/PRODUCTION_READINESS_CHECKLIST.md)
- [STAGE_DECISION_PROD_ONLY.md](../deployment/STAGE_DECISION_PROD_ONLY.md) - **Stage 정책**