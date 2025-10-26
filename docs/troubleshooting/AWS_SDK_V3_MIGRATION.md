# AWS SDK v3 Migration Troubleshooting Guide

**Date**: 2025-10-25
**Issue**: 500 Internal Server Error - `dynamoDB.query is not a function`
**Impact**: All backend Lambda functions using DynamoDB
**Status**: ✅ Resolved

---

## 🚨 Problem Summary

### Symptoms
```
Error: TypeError: dynamoDB.query is not a function
Status: 500 Internal Server Error
Affected: consultation-service, admin-service, auth-service
```

### Root Cause
Backend services were using **AWS SDK v3** packages but **AWS SDK v2 syntax**:

```javascript
// ❌ WRONG - AWS SDK v2 syntax with v3 SDK
const result = await dynamoDB.query({
  TableName: 'my-table',
  IndexName: 'my-index',
  KeyConditionExpression: 'id = :id',
  ExpressionAttributeValues: { ':id': someId }
}).promise();

// ✅ CORRECT - AWS SDK v3 syntax
const result = await dynamoDB.send(new QueryCommand({
  TableName: 'my-table',
  IndexName: 'my-index',
  KeyConditionExpression: 'id = :id',
  ExpressionAttributeValues: { ':id': someId }
}));
```

---

## 🔍 How to Detect This Issue

### 1. CloudWatch Logs
```bash
aws logs tail /aws/lambda/your-function-name --since 5m --region ap-northeast-2
```

Look for:
```
TypeError: dynamoDB.query is not a function
TypeError: dynamoDB.get is not a function
TypeError: dynamoDB.put is not a function
```

### 2. Code Inspection
Search for v2 patterns in your code:
```bash
grep -r "\.promise()" backend/
grep -r "dynamoDB\.(get|put|query|update|delete|scan)(" backend/
```

If you find `.promise()` calls, you have v2 syntax.

---

## ✅ Solution

### Step 1: Update Imports

**Before:**
```javascript
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient } = require('@aws-sdk/lib-dynamodb');
```

**After:**
```javascript
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const {
  DynamoDBDocumentClient,
  QueryCommand,
  ScanCommand,
  GetCommand,
  PutCommand,
  UpdateCommand,
  DeleteCommand
} = require('@aws-sdk/lib-dynamodb');
```

### Step 2: Automated Migration Script

Save as `/tmp/migrate_aws_sdk_v3.sh`:

```bash
#!/bin/bash
FILE="handler.js"

# Backup original file
cp $FILE ${FILE}.backup

# Replace all patterns
sed -i '' 's/dynamoDB\.get({/dynamoDB.send(new GetCommand({/g' $FILE
sed -i '' 's/dynamoDB\.put({/dynamoDB.send(new PutCommand({/g' $FILE
sed -i '' 's/dynamoDB\.query({/dynamoDB.send(new QueryCommand({/g' $FILE
sed -i '' 's/dynamoDB\.update({/dynamoDB.send(new UpdateCommand({/g' $FILE
sed -i '' 's/dynamoDB\.delete({/dynamoDB.send(new DeleteCommand({/g' $FILE
sed -i '' 's/dynamoDB\.scan({/dynamoDB.send(new ScanCommand({/g' $FILE
sed -i '' 's/s3\.putObject({/s3.send(new PutObjectCommand({/g' $FILE
sed -i '' 's/s3\.getObject({/s3.send(new GetObjectCommand({/g' $FILE

# Remove all .promise() calls
sed -i '' 's/})\.promise()/}))/g' $FILE

echo "✅ Migration complete"
```

**Usage:**
```bash
cd backend/your-service
chmod +x /tmp/migrate_aws_sdk_v3.sh
/tmp/migrate_aws_sdk_v3.sh
```

### Step 3: Verify Migration

```bash
# Should return 0
grep -c "\.promise()" handler.js

# Should return number of conversions
grep -c "dynamoDB\.send\|s3\.send" handler.js
```

### Step 4: Deploy

```bash
npx serverless deploy --stage prod
```

---

## 📋 Migration Patterns

| AWS SDK v2 | AWS SDK v3 |
|-----------|-----------|
| `dynamoDB.get({...}).promise()` | `dynamoDB.send(new GetCommand({...}))` |
| `dynamoDB.put({...}).promise()` | `dynamoDB.send(new PutCommand({...}))` |
| `dynamoDB.query({...}).promise()` | `dynamoDB.send(new QueryCommand({...}))` |
| `dynamoDB.update({...}).promise()` | `dynamoDB.send(new UpdateCommand({...}))` |
| `dynamoDB.delete({...}).promise()` | `dynamoDB.send(new DeleteCommand({...}))` |
| `dynamoDB.scan({...}).promise()` | `dynamoDB.send(new ScanCommand({...}))` |
| `s3.putObject({...}).promise()` | `s3.send(new PutObjectCommand({...}))` |
| `s3.getObject({...}).promise()` | `s3.send(new GetObjectCommand({...}))` |

---

## 🎯 Services Migrated (2025-10-25)

### ✅ consultation-service
- **Functions**: 15 (all using DynamoDB + S3)
- **Conversions**: 25 SDK calls
- **File**: `handler.js` (JavaScript, direct SDK usage)
- **Status**: Deployed and tested ✅
- **Deployment**: 2025-10-25 (2 deployments - initial + ScanCommand fix)

### ✅ admin-service
- **Functions**: 6
- **Conversions**: All DynamoDB operations (get, put, update, delete, scan)
- **File**: `handler.js` (JavaScript, direct SDK usage)
- **Issues Found**:
  - ❌ AWS SDK v2 imports with v3 code (CRITICAL)
  - ❌ Wrong Cognito User Pool ID in .env file
- **Fixes Applied**:
  - ✅ Updated imports to AWS SDK v3
  - ✅ Fixed .env: `ap-northeast-2_SHiDTc9pv` → `ap-northeast-2_pkcnyoUZl`
- **Status**: Deployed successfully ✅
- **Deployment**: 2025-10-25 (50 seconds)

### ✅ auth-service
- **Functions**: 10 (authentication handlers)
- **Architecture**: TypeScript with service layer pattern
- **Files**: `src/services/dynamodb.ts`, `src/services/cognito.ts`, `src/services/patient.ts`
- **Status**: Already using AWS SDK v3 correctly ✅
- **No migration needed** - Uses proper v3 imports and Command patterns from the start
- **Note**: Root `handler.js` file exists but is NOT used (TypeScript handlers in `src/handlers/` are deployed)

### ✅ patient-service
- **Status**: Already using AWS SDK v3 correctly ✅
- **No migration needed**

---

## 🔍 Additional Issues Discovered

### Issue #1: Cognito User Pool ID Mismatch in admin-service
**Date**: 2025-10-25
**Severity**: HIGH

**Problem**:
- `admin-service/.env` had incorrect Cognito User Pool ID: `ap-northeast-2_SHiDTc9pv`
- Correct production User Pool ID: `ap-northeast-2_pkcnyoUZl`
- Would cause authentication failures if admin service tried to validate tokens

**How Discovered**:
```bash
# Checked all .env files across backend services
cat backend/*/. env | grep COGNITO_USER_POOL_ID

# Verified with frontend configuration
cat frontend/.env.local | grep COGNITO_USER_POOL_ID
```

**Fix Applied**:
```diff
# backend/admin-service/.env
- COGNITO_USER_POOL_ID=ap-northeast-2_SHiDTc9pv
- COGNITO_CLIENT_ID=7ofonmrivisur5gfvmve16n36o
+ COGNITO_USER_POOL_ID=ap-northeast-2_pkcnyoUZl
+ COGNITO_CLIENT_ID=2qftebvqpsf9spe57tdkvfudaa
```

**Prevention**:
- Use centralized environment variable management (AWS Systems Manager Parameter Store or Secrets Manager)
- Add validation tests that check environment variables match across services
- Document the correct values in `docs/developer/ENV_SETUP.md`

### Issue #2: GitHub Actions Auto-trigger on Commits
**Date**: 2025-10-25
**Requested by**: User

**Action Taken**:
Temporarily disabled GitHub Actions by moving workflow files:
```bash
cd .github/workflows
mkdir -p disabled
mv *.yml disabled/
```

**Affected Workflows**:
- `amplify-deploy.yml`
- `backend-deploy.yml`
- `pr-check.yml`
- `test.yml`

**Re-enable Instructions**:
```bash
cd .github/workflows
mv disabled/*.yml .
```

---

## 🚧 Prevention

### For New Code

**Always use AWS SDK v3 syntax:**

```javascript
// ✅ CORRECT Pattern
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, GetCommand } = require('@aws-sdk/lib-dynamodb');

const client = new DynamoDBClient({ region: 'ap-northeast-2' });
const dynamoDB = DynamoDBDocumentClient.from(client);

// Use .send() with Command objects
const result = await dynamoDB.send(new GetCommand({
  TableName: 'my-table',
  Key: { id: 'some-id' }
}));
```

### Code Review Checklist

- [ ] No `.promise()` calls
- [ ] All DynamoDB operations use `.send(new XxxCommand(...))`
- [ ] All required Command classes imported
- [ ] No direct method calls like `.get()`, `.put()`, `.query()`

---

## 🔗 Related Issues

### Issue #1: Login State Persistence
**Fixed in**: Same session (commit 85a92ea)
**Problem**: Page reload lost authentication state
**Solution**: `authStore.ts` now fetches user profile from backend on reload

**Related file**: `frontend/stores/authStore.ts:238-299`

---

## 📚 References

- [AWS SDK for JavaScript v3 Documentation](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/)
- [DynamoDB Document Client Migration Guide](https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/dynamodb-example-document-client.html)
- [Migration Guide v2 to v3](https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/migrating-to-v3.html)

---

## 💡 Lessons Learned

1. **Always check SDK version consistency**
   - If using v3 packages, use v3 syntax everywhere
   - Never mix v2 syntax with v3 SDK

2. **CloudWatch Logs are essential**
   - Enable logging in Lambda functions
   - Check logs immediately when 500 errors occur

3. **Automated migration scripts save time**
   - Manual conversion of 25+ calls is error-prone
   - sed/regex scripts ensure consistency

4. **Test after deployment**
   - Verify functions work before marking as complete
   - Check CloudWatch logs after each deployment

---

**Last Updated**: 2025-10-25
**Maintainer**: Entangle Platform Team
**Version**: 1.0.0
