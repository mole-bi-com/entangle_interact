#!/bin/bash

##############################################################################
# Deploy Patient Service
# Deploys AWS Lambda functions and DynamoDB table for patient management
##############################################################################

set -e  # Exit on error

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Default values
STAGE="${1:-dev}"
REGION="${2:-ap-northeast-2}"

echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}  Entangle Patient Service Deployment${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo ""
echo -e "${YELLOW}Stage:${NC} $STAGE"
echo -e "${YELLOW}Region:${NC} $REGION"
echo ""

# Check if serverless is installed
if ! command -v serverless &> /dev/null; then
    echo -e "${RED}Error: Serverless Framework not found${NC}"
    echo "Install with: npm install -g serverless"
    exit 1
fi

# Check if AWS credentials are configured
if ! aws sts get-caller-identity &> /dev/null; then
    echo -e "${RED}Error: AWS credentials not configured${NC}"
    echo "Configure with: aws configure"
    exit 1
fi

# Check if Cognito User Pool ARN is set
if [ -z "$COGNITO_USER_POOL_ARN" ]; then
    echo -e "${YELLOW}Warning: COGNITO_USER_POOL_ARN not set${NC}"
    echo "Set with: export COGNITO_USER_POOL_ARN=arn:aws:cognito-idp:REGION:ACCOUNT:userpool/POOL_ID"
    echo ""
    read -p "Do you want to continue without Cognito authorization? (y/N) " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# Navigate to patient service directory
cd "$(dirname "$0")/../backend/patient-service"

echo -e "${BLUE}[1/5] Installing dependencies...${NC}"
npm install

echo -e "${BLUE}[2/5] Validating serverless configuration...${NC}"
serverless print --stage $STAGE > /dev/null

echo -e "${BLUE}[3/5] Deploying to AWS...${NC}"
serverless deploy --stage $STAGE --region $REGION --verbose

echo -e "${BLUE}[4/5] Getting deployment information...${NC}"
API_URL=$(serverless info --stage $STAGE --region $REGION | grep "endpoint:" | awk '{print $2}' | head -1)
TABLE_NAME="entangle-patients-$STAGE"

echo ""
echo -e "${GREEN}═══════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}  Deployment Successful!${NC}"
echo -e "${GREEN}═══════════════════════════════════════════════════════════${NC}"
echo ""
echo -e "${YELLOW}API Gateway URL:${NC}"
echo "$API_URL"
echo ""
echo -e "${YELLOW}DynamoDB Table:${NC}"
echo "$TABLE_NAME"
echo ""

# Update .env file if it exists
if [ -f "../../.env" ]; then
    echo -e "${BLUE}[5/5] Updating .env file...${NC}"

    # Remove old API URL if exists
    sed -i.bak '/NEXT_PUBLIC_API_GATEWAY_URL=/d' ../../.env

    # Add new API URL
    echo "NEXT_PUBLIC_API_GATEWAY_URL=$API_URL" >> ../../.env

    echo -e "${GREEN}✅ .env file updated${NC}"
else
    echo -e "${YELLOW}⚠️  .env file not found. Please add manually:${NC}"
    echo "NEXT_PUBLIC_API_GATEWAY_URL=$API_URL"
fi

echo ""
echo -e "${YELLOW}Next Steps:${NC}"
echo "1. Configure AI service (OpenAI, Anthropic, or AWS Bedrock)"
echo "2. Update frontend to use new API endpoints"
echo "3. Test patient creation and retrieval"
echo ""
echo -e "${BLUE}Test Commands:${NC}"
echo "# View logs:"
echo "  serverless logs -f createPatient --stage $STAGE --tail"
echo ""
echo "# Test endpoint:"
echo "  curl -X POST $API_URL/patients \\"
echo "    -H \"Authorization: Bearer YOUR_TOKEN\" \\"
echo "    -H \"Content-Type: application/json\" \\"
echo "    -d '{...patient_data...}'"
echo ""
echo -e "${GREEN}Deployment Complete!${NC}"
