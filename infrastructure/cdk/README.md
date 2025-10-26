# Entangle Platform - AWS CDK Infrastructure

AWS CDK infrastructure for the Entangle Platform, replacing Terraform + Serverless Framework with a unified TypeScript-based infrastructure-as-code solution.

## 📋 Overview

This CDK project manages the complete AWS infrastructure for Entangle Platform:

- **5 CloudFormation Stacks**
- **8 DynamoDB Tables**
- **39 Lambda Functions** (unified from 4 microservices)
- **1 API Gateway** (consolidated endpoint)
- **Cognito User Pool**
- **S3 Bucket**
- **SES Configuration**

### Migration from Terraform

This CDK project replaces:
- ❌ `infrastructure/terraform/` (Cognito, DynamoDB, S3, SES)
- ❌ `backend/*/serverless.yml` (Lambda functions)

With:
- ✅ Single CDK project in TypeScript
- ✅ Unified infrastructure management
- ✅ Type-safe configuration

See [MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md) for migration instructions.

---

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Build Project

```bash
npm run build
```

### 3. Bootstrap CDK (one-time)

```bash
# Replace with your AWS account ID
npx cdk bootstrap aws://123456789012/ap-northeast-2
```

### 4. Deploy Infrastructure

```bash
# Deploy all stacks to dev
./scripts/deploy.sh dev

# Or deploy to production
./scripts/deploy.sh prod
```

---

## Project Structure

```
infrastructure/cdk/
├── bin/cdk.ts                    # CDK App entry point
├── lib/
│   ├── config/environment.ts     # Environment configurations
│   ├── stacks/                   # CloudFormation stacks
│   │   ├── auth-stack.ts         # Cognito
│   │   ├── database-stack.ts     # DynamoDB (8 tables)
│   │   ├── storage-stack.ts      # S3
│   │   ├── email-stack.ts        # SES
│   │   └── api-stack.ts          # API Gateway + Lambda (39 functions)
├── scripts/
│   ├── deploy.sh                 # Deployment script
│   └── destroy.sh                # Destruction script
├── MIGRATION_GUIDE.md            # Migration from Terraform
└── README.md                     # This file
```

---

## Useful Commands

### CDK Commands

* `npm run build`   - Compile TypeScript to JavaScript
* `npm run watch`   - Watch for changes and compile
* `npm run test`    - Run unit tests
* `npx cdk deploy`  - Deploy stacks to AWS
* `npx cdk diff`    - Compare deployed vs local
* `npx cdk synth`   - Generate CloudFormation templates
* `npx cdk destroy` - Delete stacks from AWS
* `npx cdk ls`      - List all stacks

### Deployment Scripts

```bash
# Deploy to dev
./scripts/deploy.sh dev

# Deploy to prod
./scripts/deploy.sh prod

# Destroy dev environment
./scripts/destroy.sh dev
```

---

## Configuration

### Environment Configuration

Edit `lib/config/environment.ts` to customize settings:

```typescript
export const environments = {
  dev: {
    region: 'ap-northeast-2',
    stage: 'dev',
    projectName: 'entangle',
    domainName: 'entanglecare.com',
    // ...
  },
  prod: {
    // Production settings
  },
};
```

### Stage Selection

```bash
# Via command line
npx cdk deploy -c stage=prod

# Via environment variable
export STAGE=prod
npx cdk deploy

# Via script
./scripts/deploy.sh prod
```

---

## Next Steps

1. ✅ Deploy infrastructure: `./scripts/deploy.sh dev`
2. ✅ Get API URL and Cognito IDs from CloudFormation outputs
3. ✅ Update `frontend/.env.local` with new values
4. ✅ Configure SES domain verification (DNS records)
5. ✅ Test frontend with new backend
6. ✅ See [MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md) for full migration steps

---

## Resources

- [AWS CDK Documentation](https://docs.aws.amazon.com/cdk/)
- [Migration Guide](./MIGRATION_GUIDE.md)
- [Entangle Platform Docs](../../docs/)

**Status**: ✅ Ready for deployment
**Version**: 1.0.0
