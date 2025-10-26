#!/bin/bash

# Get auth token
echo "Getting authentication token..."
TOKEN=$(curl -s -X POST https://kz4wkjck2l.execute-api.ap-northeast-2.amazonaws.com/dev/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "doctor@test.com", "password": "Test1234!"}' | jq -r '.idToken')

echo "Token obtained: ${TOKEN:0:50}..."
echo ""
echo "Creating new patient..."

# Create new patient
curl -X POST https://ia0woa3w88.execute-api.ap-northeast-2.amazonaws.com/dev/patients \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "patient_name": "테스트환자AI생성",
    "gender": "남",
    "birth_date": "1980-05-15",
    "age": 44,
    "primary_doctor": "김철수",
    "surgery_eye": "양안",
    "surgery_date": "2025-10-15",
    "surgery_time": "10:00",
    "diagnosis": {
      "main": "백내장",
      "sub": ["근시", "난시"]
    },
    "medical_history": "고혈압",
    "allergies": "없음",
    "medications": "혈압약",
    "created_by_doctor": true
  }'

echo ""
echo ""
echo "Patient created! Check Lambda logs for AI summary generation..."
