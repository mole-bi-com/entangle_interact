#!/bin/bash
# Test script to query patient data from backend API

# Configuration
API_BASE_URL="https://ia0woa3w88.execute-api.ap-northeast-2.amazonaws.com/dev"
PATIENT_NUMBER="P000001"

echo "========================================="
echo "Testing Patient API - Query P000001"
echo "========================================="
echo ""

# Note: You need to get an access token first
# This script assumes you have a valid token

if [ -z "$ACCESS_TOKEN" ]; then
  echo "❌ Error: ACCESS_TOKEN environment variable not set"
  echo ""
  echo "To use this script:"
  echo "1. Login to get access token"
  echo "2. Export the token:"
  echo "   export ACCESS_TOKEN='your-token-here'"
  echo "3. Run this script again"
  echo ""
  exit 1
fi

echo "📡 Querying patient: $PATIENT_NUMBER"
echo ""

# Query patient by patient number
response=$(curl -s -w "\nHTTP_STATUS:%{http_code}" \
  -X GET \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  "$API_BASE_URL/patients/$PATIENT_NUMBER")

# Extract HTTP status
http_status=$(echo "$response" | grep "HTTP_STATUS" | cut -d: -f2)
body=$(echo "$response" | sed '/HTTP_STATUS/d')

echo "Status Code: $http_status"
echo ""

if [ "$http_status" -eq 200 ]; then
  echo "✅ Success! Patient found:"
  echo "$body" | jq '.' 2>/dev/null || echo "$body"
else
  echo "❌ Failed to fetch patient"
  echo "$body" | jq '.' 2>/dev/null || echo "$body"
fi

echo ""
echo "========================================="
