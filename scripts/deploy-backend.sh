#!/bin/bash

# Get the directory where this script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

# Load environment variables from root .env file
if [ -f "$ROOT_DIR/.env" ]; then
  export $(cat "$ROOT_DIR/.env" | grep -v '^#' | xargs)
else
  echo "Error: .env file not found in project root"
  exit 1
fi

# Check if AWS_PROFILE is set
if [ -z "$AWS_PROFILE" ]; then
  echo "Error: AWS_PROFILE not set in .env file"
  exit 1
fi

# Set deployment stage (default to dev)
STAGE=${1:-dev}

echo "Deploying backend services to stage: $STAGE"
echo "Using AWS Profile: $AWS_PROFILE"
echo "Region: $AWS_REGION"

# Deploy auth-service
echo "Deploying auth-service..."
cd "$ROOT_DIR/backend/auth-service"
npm install
serverless deploy --stage $STAGE --region $AWS_REGION

# Deploy admin-service
echo "Deploying admin-service..."
cd "$ROOT_DIR/backend/admin-service"
npm install
serverless deploy --stage $STAGE --region $AWS_REGION

# Deploy consultation-service
echo "Deploying consultation-service..."
cd "$ROOT_DIR/backend/consultation-service"
npm install
serverless deploy --stage $STAGE --region $AWS_REGION

echo "Backend deployment complete!"