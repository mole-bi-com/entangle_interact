# CI/CD Pipeline Setup Guide

Complete guide for setting up automated deployment pipelines for the Entangle Platform.

**Last Updated**: 2025-10-19

---

## 📋 Overview

The platform uses GitHub Actions for CI/CD with the following workflows:

1. **Frontend Deployment** - AWS Amplify (automatic on push to main)
2. **Backend Deployment** - Serverless Framework (automatic on push to main)
3. **Pull Request Checks** - Linting, type checking, build validation
4. **Test Automation** - Unit tests and E2E tests

---

## 🔑 Step 1: Configure GitHub Secrets

All workflows require GitHub Secrets to be configured. Go to:
```
GitHub Repository → Settings → Secrets and variables → Actions
```

### Required Secrets

#### AWS Credentials
```
AWS_ACCESS_KEY_ID
  - Description: AWS IAM access key for deployment
  - How to get: AWS Console → IAM → Users → Security credentials
  - Example: AKIAIOSFODNN7EXAMPLE

AWS_SECRET_ACCESS_KEY
  - Description: AWS IAM secret access key
  - How to get: Same as above
  - Example: wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
```

#### Cognito Configuration
```
COGNITO_USER_POOL_ID
  - Description: AWS Cognito User Pool ID (CDK-deployed)
  - How to get: AWS Console → Cognito → User pools → entangle-pool
  - Current Value: ap-northeast-2_pkcnyoUZl

COGNITO_CLIENT_ID
  - Description: AWS Cognito App Client ID (CDK-deployed)
  - How to get: AWS Console → Cognito → User pools → App clients
  - Current Value: 2qftebvqpsf9spe57tdkvfudaa
```

#### Application Secrets
```
JWT_SECRET
  - Description: Secret key for JWT token signing
  - How to generate: openssl rand -hex 32
  - Example: a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6

HEYGEN_API_KEY
  - Description: HeyGen API key for avatar service
  - How to get: https://app.heygen.com/settings
  - Example: MmNkNTUxYTFhYzRlNGFiMjlkYTI1NzI2NGZjOTZkZGYtMTc1NTczNjYxMA==
```

### Optional Secrets (for Amplify environment variables)
```
NEXT_PUBLIC_AUTH_SERVICE_URL
NEXT_PUBLIC_ADMIN_SERVICE_URL
NEXT_PUBLIC_PATIENT_SERVICE_URL
NEXT_PUBLIC_CONSULTATION_SERVICE_URL
```

---

## 🚀 Step 2: Deploy Infrastructure (First Time Only)

### 2.1 Deploy DynamoDB Tables & Cognito

```bash
cd infrastructure/terraform

# Initialize Terraform
terraform init

# Preview changes
terraform plan

# Deploy infrastructure
terraform apply

# Note down the outputs:
# - cognito_user_pool_id
# - cognito_client_id
# - dynamodb_table_names
```

### 2.2 Update GitHub Secrets

After Terraform deployment, update GitHub Secrets with actual values:
- `COGNITO_USER_POOL_ID`
- `COGNITO_CLIENT_ID`

---

## 📦 Step 3: Initial Backend Deployment

For the first deployment, run manually to create API Gateway endpoints:

```bash
# Set environment variables
export COGNITO_USER_POOL_ID="ap-northeast-2_XXXXXXXXX"
export COGNITO_CLIENT_ID="xxxxxxxxxxxxxxxxxxxxx"
export JWT_SECRET="your-secret-key"

# Deploy all services
./scripts/deploy-backend.sh prod

# Note down the API Gateway URLs from deployment output
```

Update GitHub Secrets with API URLs:
```
NEXT_PUBLIC_AUTH_SERVICE_URL=https://xxx.execute-api.ap-northeast-2.amazonaws.com/prod
NEXT_PUBLIC_ADMIN_SERVICE_URL=https://yyy.execute-api.ap-northeast-2.amazonaws.com/prod
NEXT_PUBLIC_PATIENT_SERVICE_URL=https://zzz.execute-api.ap-northeast-2.amazonaws.com/prod
NEXT_PUBLIC_CONSULTATION_SERVICE_URL=https://www.execute-api.ap-northeast-2.amazonaws.com/prod
```

---

## 🎯 Step 4: Configure AWS Amplify

### 4.1 Connect Repository

1. Go to AWS Amplify Console
2. Click "New app" → "Host web app"
3. Connect your GitHub repository
4. Select `main` branch

### 4.2 Configure Build Settings

Amplify will automatically use `amplify.yml` from the repository.

### 4.3 Set Environment Variables

In Amplify Console → App settings → Environment variables, add:

```bash
HEYGEN_API_KEY=MmNkNTUxYTFh...
NEXT_PUBLIC_AWS_REGION=ap-northeast-2
NEXT_PUBLIC_COGNITO_USER_POOL_ID=ap-northeast-2_pkcnyoUZl
NEXT_PUBLIC_COGNITO_CLIENT_ID=2qftebvqpsf9spe57tdkvfudaa
NEXT_PUBLIC_AUTH_SERVICE_URL=https://xxx.execute-api.ap-northeast-2.amazonaws.com/prod
NEXT_PUBLIC_ADMIN_SERVICE_URL=https://yyy.execute-api.ap-northeast-2.amazonaws.com/prod
NEXT_PUBLIC_PATIENT_SERVICE_URL=https://zzz.execute-api.ap-northeast-2.amazonaws.com/prod
NEXT_PUBLIC_CONSULTATION_SERVICE_URL=https://www.execute-api.ap-northeast-2.amazonaws.com/prod
```

### 4.4 Configure Custom Domain (Optional)

To use a custom domain (e.g., `entanglecare.com`):

1. **Register Domain** (if not already done)
   - Use AWS Route 53 or another domain registrar
   - Current domain: `entanglecare.com` (registered via Route 53)

2. **Add Domain in Amplify Console**
   ```
   Amplify Console → Domain management → Add domain
   ```
   - Select your domain from Route 53
   - Configure subdomains (root, www, dev)
   - Amplify will automatically provision SSL certificate

3. **DNS Configuration**
   - Amplify automatically creates required DNS records
   - Wait 20-45 minutes for certificate issuance and DNS propagation

4. **Verify Domain**
   - Check domain status shows "Available"
   - Test: https://entanglecare.com
   - Test: https://www.entanglecare.com

**📘 Detailed Guide**: See [DOMAIN_SETUP.md](./DOMAIN_SETUP.md) for complete domain configuration instructions.

---

## 🔄 Workflow Triggers

### Frontend Deployment (`amplify-deploy.yml`)

**Triggers on:**
- Push to `main` branch
- Changes in `frontend/**` or workflow file

**Steps:**
1. Checkout code
2. Install dependencies
3. Build application
4. Deploy to Amplify (via webhook)

### Backend Deployment (`backend-deploy.yml`)

**Triggers on:**
- Push to `main` branch
- Changes in `backend/**` or `infrastructure/**` or workflow file
- Manual workflow dispatch

**Steps:**
1. Checkout code
2. Setup Node.js
3. Configure AWS credentials
4. Install Serverless Framework
5. Deploy each service (parallel matrix strategy)

**Services deployed:**
- auth-service
- admin-service
- consultation-service
- patient-service

### Pull Request Checks (`pr-check.yml`)

**Triggers on:**
- Pull requests to `main` or `develop`

**Checks:**
1. **Code Quality**: ESLint, TypeScript
2. **Build Test**: Frontend build validation
3. **Backend Validation**: Serverless config validation

### Test Automation (`test.yml`)

**Triggers on:**
- Push to `main` or `develop`
- Pull requests

**Tests:**
- Frontend: ESLint, TypeScript, Unit tests, Build
- Backend: Service tests, Config validation
- Security: npm audit

---

## 📝 Usage Guide

### Making Changes

#### Frontend Changes
```bash
git checkout -b feature/my-feature
# Make changes in frontend/
git add frontend/
git commit -m "feat: add new feature"
git push origin feature/my-feature
# Create PR → Checks run automatically
# Merge to main → Auto-deploy to Amplify
```

#### Backend Changes
```bash
git checkout -b backend/my-service
# Make changes in backend/
git add backend/
git commit -m "feat: update auth service"
git push origin backend/my-service
# Create PR → Validation runs
# Merge to main → Auto-deploy via Serverless
```

### Manual Deployment

#### Trigger Backend Deployment Manually
```bash
# Via GitHub Actions UI:
# Actions → Deploy Backend Services → Run workflow → Select branch
```

#### Deploy Single Service Locally
```bash
cd backend/auth-service
export COGNITO_USER_POOL_ID="xxx"
export COGNITO_CLIENT_ID="xxx"
export JWT_SECRET="xxx"
serverless deploy --stage prod
```

---

## 🛡️ Security Best Practices

### DO ✅
- Store all secrets in GitHub Secrets
- Use environment variables for configuration
- Rotate JWT_SECRET periodically
- Use IAM roles with minimal permissions
- Enable MFA for AWS accounts
- Review PR checks before merging

### DON'T ❌
- Hardcode secrets in code
- Commit `.env` files
- Share AWS credentials
- Skip PR checks
- Deploy directly to production without testing

---

## 🐛 Troubleshooting

### Workflow Fails with "AWS credentials not configured"
**Solution**: Check GitHub Secrets are set correctly
```bash
# Verify secrets exist:
# Settings → Secrets → Check AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY
```

### Backend Deployment Fails with "Cannot find module"
**Solution**: Dependencies not installed
```bash
cd backend/[service-name]
rm -rf node_modules package-lock.json
npm install
serverless deploy --stage prod
```

### Amplify Build Fails
**Solution**: Check environment variables in Amplify Console
```bash
# Amplify Console → App settings → Environment variables
# Ensure all NEXT_PUBLIC_* variables are set
```

### "Invalid Cognito credentials" Error
**Solution**: Update environment variables
```bash
# Get current values:
aws cognito-idp list-user-pools --max-results 10

# Update GitHub Secrets and Amplify env vars
```

---

## 📊 Monitoring Deployments

### View Deployment Status

**GitHub Actions**:
```
Repository → Actions → Select workflow
```

**AWS Amplify**:
```
AWS Console → Amplify → Select app → View build logs
```

**Serverless Dashboard**:
```
https://app.serverless.com/
```

### Rollback Instructions

#### Frontend Rollback (Amplify)
```
AWS Amplify Console → Deployments → Select previous version → Redeploy
```

#### Backend Rollback (Serverless)
```bash
cd backend/[service-name]
serverless rollback --timestamp [timestamp] --stage prod
```

---

## 📚 Related Documentation

- [Environment Setup Guide](../developer/ENV_SETUP.md)
- [Git Branching Policy](../developer/GIT_BRANCHING_POLICY.md)
- [Backend Deployment Script](../../scripts/deploy-backend.sh)
- [Terraform Configuration](../../infrastructure/terraform/)

---

## ✅ Deployment Checklist

Before deploying to production:

- [ ] All GitHub Secrets configured
- [ ] Terraform infrastructure deployed
- [ ] Backend services deployed at least once manually
- [ ] Amplify connected and environment variables set
- [ ] Test accounts removed from codebase
- [ ] All workflows tested on feature branch
- [ ] PR checks passing
- [ ] Code reviewed and approved
- [ ] Database backups enabled
- [ ] Monitoring configured
- [ ] Rollback plan documented

---

**Version**: 1.0.0
**Maintainer**: Entangle Platform DevOps Team
