#!/bin/bash

###############################################################################
# User-Patient Mapping Testing Script
#
# Quick testing commands for the new user-patient mapping system
#
# Usage:
#   ./scripts/test-user-patient-mapping.sh dev
#   ./scripts/test-user-patient-mapping.sh prod
###############################################################################

set -e

# Configuration
STAGE=${1:-dev}
REGION="ap-northeast-2"
TABLE_NAME="entangle-patients-${STAGE}"

# API URLs by stage
if [ "$STAGE" = "prod" ]; then
  API_BASE_URL="https://prod-api-url-here.execute-api.${REGION}.amazonaws.com/prod"
else
  API_BASE_URL="https://ia0woa3w88.execute-api.${REGION}.amazonaws.com/dev"
fi

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Helper functions
log_step() {
  echo -e "\n${CYAN}[STEP $1]${NC} $2"
}

log_success() {
  echo -e "${GREEN}✓${NC} $1"
}

log_warning() {
  echo -e "${YELLOW}⚠${NC} $1"
}

log_error() {
  echo -e "${RED}✗${NC} $1"
}

# Header
echo "============================================================"
echo "User-Patient Mapping Testing Script"
echo "============================================================"
echo "Stage: $STAGE"
echo "Region: $REGION"
echo "Table: $TABLE_NAME"
echo "API: $API_BASE_URL"
echo "============================================================"

# Test 1: Check if UserIdIndex GSI exists
log_step 1 "Checking UserIdIndex GSI"

GSI_STATUS=$(aws dynamodb describe-table \
  --table-name "$TABLE_NAME" \
  --region "$REGION" \
  --query 'Table.GlobalSecondaryIndexes[?IndexName==`UserIdIndex`].IndexStatus' \
  --output text 2>/dev/null || echo "NOT_FOUND")

if [ "$GSI_STATUS" = "ACTIVE" ]; then
  log_success "UserIdIndex GSI is ACTIVE"
elif [ "$GSI_STATUS" = "CREATING" ] || [ "$GSI_STATUS" = "UPDATING" ]; then
  log_warning "UserIdIndex GSI status: $GSI_STATUS (wait for ACTIVE)"
else
  log_error "UserIdIndex GSI not found. Run migration script first."
  exit 1
fi

# Test 2: Count patients with user_id
log_step 2 "Counting patients with user_id"

PATIENT_COUNT=$(aws dynamodb scan \
  --table-name "$TABLE_NAME" \
  --region "$REGION" \
  --filter-expression "attribute_exists(user_id)" \
  --select COUNT \
  --query 'Count' \
  --output text 2>/dev/null || echo "0")

log_success "Found $PATIENT_COUNT patients with user_id"

# Test 3: List patients with user_id
log_step 3 "Listing patients with user_id"

PATIENTS=$(aws dynamodb scan \
  --table-name "$TABLE_NAME" \
  --region "$REGION" \
  --filter-expression "attribute_exists(user_id)" \
  --projection-expression "patient_number, patient_name, user_id" \
  --output json 2>/dev/null)

echo "$PATIENTS" | jq -r '.Items[] | "  \(.patient_number.S): \(.patient_name.S) -> user_id: \(.user_id.S)"'

# Test 4: Check for duplicate user_id
log_step 4 "Checking for duplicate user_id values"

DUPLICATES=$(aws dynamodb scan \
  --table-name "$TABLE_NAME" \
  --region "$REGION" \
  --filter-expression "attribute_exists(user_id)" \
  --projection-expression "user_id" \
  --output json 2>/dev/null | \
  jq -r '.Items[].user_id.S' | \
  sort | \
  uniq -d)

if [ -z "$DUPLICATES" ]; then
  log_success "No duplicate user_id values found"
else
  log_error "Found duplicate user_id values:"
  echo "$DUPLICATES" | while read -r uid; do
    echo "  $uid"
  done
  exit 1
fi

# Test 5: Test API endpoint (requires token)
log_step 5 "Testing API endpoints"

echo ""
echo "Manual API Testing Commands:"
echo "----------------------------"
echo ""

# Get sample patient with user_id
SAMPLE_USER_ID=$(aws dynamodb scan \
  --table-name "$TABLE_NAME" \
  --region "$REGION" \
  --filter-expression "attribute_exists(user_id)" \
  --projection-expression "user_id" \
  --limit 1 \
  --output json 2>/dev/null | \
  jq -r '.Items[0].user_id.S' 2>/dev/null || echo "")

if [ -n "$SAMPLE_USER_ID" ]; then
  echo "# Test Get Patient by User ID:"
  echo "USER_ID=\"$SAMPLE_USER_ID\""
  echo "COGNITO_TOKEN=\"your-token-here\""
  echo ""
  echo "curl -X GET \\"
  echo "  \"${API_BASE_URL}/users/\${USER_ID}/patient-record\" \\"
  echo "  -H \"Authorization: Bearer \${COGNITO_TOKEN}\" \\"
  echo "  -H \"Content-Type: application/json\""
  echo ""
else
  log_warning "No patients with user_id found for testing"
fi

# Test 6: Performance comparison
log_step 6 "Performance Comparison (Scan vs Query)"

if [ -n "$SAMPLE_USER_ID" ]; then
  echo ""
  echo "Testing query performance..."

  # Test scan (old method)
  SCAN_START=$(date +%s%N)
  aws dynamodb scan \
    --table-name "$TABLE_NAME" \
    --region "$REGION" \
    --filter-expression "user_id = :uid" \
    --expression-attribute-values "{\":uid\":{\"S\":\"$SAMPLE_USER_ID\"}}" \
    --output json > /dev/null 2>&1
  SCAN_END=$(date +%s%N)
  SCAN_TIME=$(( (SCAN_END - SCAN_START) / 1000000 ))

  # Test query (new method)
  QUERY_START=$(date +%s%N)
  aws dynamodb query \
    --table-name "$TABLE_NAME" \
    --region "$REGION" \
    --index-name UserIdIndex \
    --key-condition-expression "user_id = :uid" \
    --expression-attribute-values "{\":uid\":{\"S\":\"$SAMPLE_USER_ID\"}}" \
    --output json > /dev/null 2>&1
  QUERY_END=$(date +%s%N)
  QUERY_TIME=$(( (QUERY_END - QUERY_START) / 1000000 ))

  echo "Scan time:  ${SCAN_TIME}ms (old method)"
  echo "Query time: ${QUERY_TIME}ms (new method with GSI)"

  if [ $QUERY_TIME -lt $SCAN_TIME ]; then
    IMPROVEMENT=$(( (SCAN_TIME - QUERY_TIME) * 100 / SCAN_TIME ))
    log_success "Query is ${IMPROVEMENT}% faster than scan"
  fi
fi

# Test 7: Verify serverless deployment
log_step 7 "Checking Lambda function deployment"

cd "$(dirname "$0")/../backend/patient-service" || exit 1

if command -v serverless &> /dev/null; then
  FUNCTIONS=$(serverless info --stage "$STAGE" 2>/dev/null | grep -E "getPatientByUserId|linkUserToPatient" || echo "")

  if [ -n "$FUNCTIONS" ]; then
    log_success "Lambda functions deployed:"
    echo "$FUNCTIONS"
  else
    log_warning "Lambda functions not found. Run: serverless deploy --stage $STAGE"
  fi
else
  log_warning "Serverless CLI not found. Install with: npm install -g serverless"
fi

# Summary
echo ""
echo "============================================================"
echo "Test Summary"
echo "============================================================"
echo "✓ UserIdIndex GSI: $GSI_STATUS"
echo "✓ Patients with user_id: $PATIENT_COUNT"
echo "✓ Data integrity: OK (no duplicates)"
echo ""
echo "Next Steps:"
echo "1. Deploy Lambda: cd backend/patient-service && serverless deploy --stage $STAGE"
echo "2. Test API endpoints with curl commands above"
echo "3. Test frontend: npm run dev and navigate to /profile"
echo "4. Monitor CloudWatch logs for errors"
echo "============================================================"
