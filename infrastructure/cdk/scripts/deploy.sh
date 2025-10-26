#!/bin/bash

# Entangle CDK Deployment Script
# Usage: ./scripts/deploy.sh [dev|prod] [stack-name]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Default stage
STAGE=${1:-dev}
STACK_NAME=$2

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}Entangle CDK Deployment${NC}"
echo -e "${GREEN}========================================${NC}"
echo -e "Stage: ${YELLOW}${STAGE}${NC}"

# Validate stage
if [[ "$STAGE" != "dev" && "$STAGE" != "prod" ]]; then
    echo -e "${RED}Error: Invalid stage. Use 'dev' or 'prod'${NC}"
    exit 1
fi

# Check if AWS credentials are configured
if ! aws sts get-caller-identity > /dev/null 2>&1; then
    echo -e "${RED}Error: AWS credentials not configured${NC}"
    echo "Please run: aws configure"
    exit 1
fi

# Get AWS account and region
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
REGION="ap-northeast-2"

echo -e "Account: ${YELLOW}${ACCOUNT}${NC}"
echo -e "Region: ${YELLOW}${REGION}${NC}"
echo ""

# Bootstrap CDK (only needed once per account/region)
echo -e "${GREEN}Checking CDK bootstrap...${NC}"
if ! aws cloudformation describe-stacks --stack-name CDKToolkit --region $REGION > /dev/null 2>&1; then
    echo -e "${YELLOW}CDK not bootstrapped. Running bootstrap...${NC}"
    npx cdk bootstrap aws://${ACCOUNT}/${REGION}
else
    echo -e "${GREEN}CDK already bootstrapped${NC}"
fi

# Build the project
echo -e "${GREEN}Building CDK project...${NC}"
npm run build

# Synthesize CloudFormation templates
echo -e "${GREEN}Synthesizing CloudFormation templates...${NC}"
npx cdk synth -c stage=${STAGE}

# Deploy
if [ -z "$STACK_NAME" ]; then
    echo -e "${GREEN}Deploying all stacks...${NC}"
    npx cdk deploy --all -c stage=${STAGE} --require-approval never
else
    echo -e "${GREEN}Deploying stack: ${STACK_NAME}...${NC}"
    npx cdk deploy ${STACK_NAME} -c stage=${STAGE} --require-approval never
fi

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}Deployment completed successfully!${NC}"
echo -e "${GREEN}========================================${NC}"

# Show outputs
echo -e "${GREEN}Getting stack outputs...${NC}"
npx cdk --app "node bin/cdk.js" -c stage=${STAGE} ls

echo ""
echo -e "${YELLOW}Next steps:${NC}"
echo "1. Note the API Gateway URL from the outputs"
echo "2. Update frontend .env.local with the new API URL"
echo "3. Update frontend .env.local with Cognito User Pool ID and Client ID"
echo "4. Configure SES domain verification (check AWS Console for DNS records)"
