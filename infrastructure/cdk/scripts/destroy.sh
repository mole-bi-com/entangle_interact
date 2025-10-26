#!/bin/bash

# Entangle CDK Destroy Script
# Usage: ./scripts/destroy.sh [dev|prod]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Default stage
STAGE=${1:-dev}

echo -e "${RED}========================================${NC}"
echo -e "${RED}Entangle CDK Destroy${NC}"
echo -e "${RED}========================================${NC}"
echo -e "Stage: ${YELLOW}${STAGE}${NC}"

# Validate stage
if [[ "$STAGE" != "dev" && "$STAGE" != "prod" ]]; then
    echo -e "${RED}Error: Invalid stage. Use 'dev' or 'prod'${NC}"
    exit 1
fi

# Confirmation for production
if [[ "$STAGE" == "prod" ]]; then
    echo -e "${RED}WARNING: You are about to destroy PRODUCTION infrastructure!${NC}"
    read -p "Are you absolutely sure? Type 'destroy-prod' to confirm: " confirmation
    if [[ "$confirmation" != "destroy-prod" ]]; then
        echo -e "${YELLOW}Destruction cancelled.${NC}"
        exit 0
    fi
fi

# Destroy all stacks
echo -e "${YELLOW}Destroying all stacks for stage: ${STAGE}${NC}"
npx cdk destroy --all -c stage=${STAGE} --force

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}Destruction completed!${NC}"
echo -e "${GREEN}========================================${NC}"
