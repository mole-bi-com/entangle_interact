# DynamoDB Table Schemas

## ⚠️ IMPORTANT: Schema Source of Truth

The `dynamodb-tables.json` file in this directory is **OUTDATED** and should be considered for reference only.

### Actual Table Definitions

DynamoDB tables are defined and managed directly in Serverless Framework configuration files:

1. **Patients Table**: `backend/patient-service/serverless.yml` (lines 328-397)
   - Table: `entangle-patients-${stage}`
   - 4 Global Secondary Indexes (GSIs):
     - AssignedDoctorIndex
     - SurgeryDateIndex
     - StatusIndex
     - UserIdIndex

2. **Other Tables**: See individual service `serverless.yml` files

### CDK Infrastructure Note

While some serverless.yml files contain comments stating "now managed by CDK", this is misleading:
- The CDK stack (`infrastructure/cdk/lib/cdk-stack.ts`) is currently empty
- Tables are actually deployed via Serverless Framework resources
- CDK is only used for Cognito User Pool deployment

### Stage Configuration

- **Default stage in code**: `dev` (as specified in serverless.yml files)
- **Actual deployment**: PROD stage only (via `--stage prod` flag)
- **Policy**: Project uses PROD stage exclusively (see `/docs/deployment/STAGE_DECISION_PROD_ONLY.md`)

### How to View Actual Schemas

To see the current table schemas as deployed:

```bash
# Patient table (detailed schema)
cat backend/patient-service/serverless.yml | grep -A 70 "PatientsTable:"

# Or inspect via AWS CLI
aws dynamodb describe-table --table-name entangle-patients-prod
```

---

**Last Updated**: 2025-10-25
**Reason**: Clarified that dynamodb-tables.json is outdated; actual schemas are in serverless.yml files
