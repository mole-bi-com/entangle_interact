# Backend API Specification for Frontend Integration

## 🎯 Overview

This document specifies the backend API requirements for integrating with the newly implemented frontend avatar response system. The frontend is now ready to consume these APIs to replace static medical content with dynamic backend data.

## 📋 Frontend Integration Context

### Current Frontend Implementation Status
- ✅ Avatar Response Panel: Implemented with 60/40 layout
- ✅ Medical Content Display: Using stepData.ts (ready for API replacement)
- ✅ Question-Answer Flow: Complete state management
- ✅ HeyGen SDK Integration: UI test mode (ready for real token)

### Ready for Backend APIs
- Medical content management
- Avatar session authentication
- Consultation progress tracking
- Real-time question-answer system

## 🏥 Medical Content API

### 1. Get Consultation Steps

```
GET /api/consultation/steps
```

**Purpose**: Replace frontend `stepData.ts` with dynamic content

**Response**:
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "title": "정보개요",
      "icon": "📋",
      "description": "백내장에 대한 기본 정보를 알아보세요",
      "questions": [
        {
          "id": "overview-1",
          "question": "백내장이란 무엇인가요?",
          "content": "백내장이란 노화에 의해 '카메라의 렌즈에 해당하는 수정체'에 혼탁이 생기는 것입니다...",
          "isAsked": false
        }
      ],
      "isCompleted": false,
      "isActive": true,
      "isAccessible": true
    }
  ]
}
```

**Frontend Integration**: Replace `stepData` import in:
- `frontend/components/GuidedConsultation/stepData.ts`
- `frontend/components/InteractiveAvatar.tsx`

### 2. Get Question Answer

```
GET /api/consultation/questions/:questionId
```

**Purpose**: Dynamic answer retrieval for avatar responses

**Response**:
```json
{
  "success": true,
  "data": {
    "questionId": "overview-1",
    "question": "백내장이란 무엇인가요?",
    "content": "상세한 의료 정보...",
    "metadata": {
      "category": "정보개요",
      "difficulty": "basic",
      "estimatedReadTime": "2분"
    }
  }
}
```

**Frontend Integration**: Update `createAnswerMapping()` function in `InteractiveAvatar.tsx`

### 3. Update Question Status

```
POST /api/consultation/questions/:questionId/asked
```

**Request Body**:
```json
{
  "userId": "string",
  "sessionId": "string",
  "timestamp": "2025-09-14T10:30:00Z"
}
```

**Purpose**: Track which questions users have asked

## 🤖 Avatar Session API

### 1. Create Avatar Session

```
POST /api/avatar/session/create
```

**Request Body**:
```json
{
  "userId": "string",
  "consultationType": "cataract",
  "sessionMetadata": {
    "userAgent": "string",
    "deviceType": "desktop|mobile"
  }
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "sessionId": "string",
    "heygenToken": "string",
    "expiresAt": "2025-09-14T11:30:00Z",
    "avatarConfig": {
      "avatarId": "string",
      "voiceId": "string",
      "language": "ko"
    }
  }
}
```

**Frontend Integration**: Replace mock token logic in `fetchAccessToken()` function

### 2. End Avatar Session

```
POST /api/avatar/session/:sessionId/end
```

**Request Body**:
```json
{
  "duration": 1800,
  "questionsAsked": ["overview-1", "surgery-1"],
  "satisfaction": 5
}
```

**Purpose**: Session cleanup and analytics

### 3. Get Avatar Token

```
GET /api/avatar/token
```

**Purpose**: Refresh HeyGen authentication token

**Response**:
```json
{
  "success": true,
  "data": {
    "token": "string",
    "expiresAt": "2025-09-14T11:30:00Z"
  }
}
```

## 📊 Progress Tracking API

### 1. Save Consultation Progress

```
POST /api/consultation/progress
```

**Request Body**:
```json
{
  "userId": "string",
  "sessionId": "string",
  "currentStep": 1,
  "completedQuestions": ["overview-1"],
  "progressPercentage": 25,
  "lastActivity": "2025-09-14T10:30:00Z"
}
```

### 2. Get User Progress

```
GET /api/consultation/progress/:userId
```

**Response**:
```json
{
  "success": true,
  "data": {
    "currentStep": 1,
    "completedQuestions": ["overview-1"],
    "progressPercentage": 25,
    "canProceedToNext": true,
    "nextAvailableStep": 2
  }
}
```

## 🔧 Frontend Integration Guide

### Step 1: Replace Static Medical Content

**Current Code** (`frontend/components/InteractiveAvatar.tsx`):
```typescript
import { stepData } from "./GuidedConsultation/stepData";

const createAnswerMapping = (): Record<string, string> => {
  const mapping: Record<string, string> = {};
  stepData.forEach(step => {
    step.questions.forEach(questionItem => {
      mapping[questionItem.question] = questionItem.content;
    });
  });
  return mapping;
};
```

**New Integration**:
```typescript
const fetchMedicalContent = async (): Promise<Record<string, string>> => {
  const response = await fetch('/api/consultation/steps');
  const { data: steps } = await response.json();

  const mapping: Record<string, string> = {};
  steps.forEach(step => {
    step.questions.forEach(questionItem => {
      mapping[questionItem.question] = questionItem.content;
    });
  });
  return mapping;
};
```

### Step 2: Update Avatar Authentication

**Current Code**:
```typescript
async function fetchAccessToken() {
  try {
    const response = await fetch("/api/get-access-token", {
      method: "POST",
    });
    // Mock token fallback for development
    return response.status === 401 ? "mock-token" : await response.text();
  } catch (error) {
    return "mock-token";
  }
}
```

**New Integration**:
```typescript
async function fetchAccessToken() {
  const response = await fetch("/api/avatar/token");
  const { data } = await response.json();
  return data.token;
}
```

### Step 3: Track Question Engagement

**Add to existing `handleGuidedQuestionClick`**:
```typescript
const handleGuidedQuestionClick = async (question: string) => {
  // ... existing code

  // Track question asked
  await fetch(`/api/consultation/questions/${questionId}/asked`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId: currentUserId,
      sessionId: currentSessionId,
      timestamp: new Date().toISOString()
    })
  });
};
```

## 📦 Database Schema Suggestions

### Tables Required

1. **consultation_steps**
   - id, title, icon, description, order_index
   - is_active, created_at, updated_at

2. **consultation_questions**
   - id, step_id, question, content, category
   - difficulty_level, estimated_read_time

3. **avatar_sessions**
   - id, user_id, session_id, heygen_token
   - started_at, ended_at, duration_seconds

4. **consultation_progress**
   - id, user_id, session_id, current_step
   - completed_questions, progress_percentage

5. **question_interactions**
   - id, user_id, question_id, asked_at
   - session_id, response_time

## 🚀 Deployment Considerations

### Environment Variables
```bash
# Add to existing AWS Lambda environment
HEYGEN_API_KEY=your_heygen_api_key
HEYGEN_API_URL=https://api.heygen.com
DB_CONNECTION_STRING=your_database_url
```

### API Gateway Routes
```yaml
# Add to existing serverless.yml
functions:
  getConsultationSteps:
    handler: consultation.getSteps
    events:
      - http:
          path: consultation/steps
          method: get
          cors: true

  getAvatarToken:
    handler: avatar.getToken
    events:
      - http:
          path: avatar/token
          method: get
          cors: true
```

## 📋 Testing Checklist

- [ ] Medical content API returns proper Korean text
- [ ] Avatar token generation and refresh working
- [ ] Question tracking saves to database
- [ ] Progress calculation matches frontend logic
- [ ] Error handling for network failures
- [ ] CORS configuration for frontend domain

## 🤝 Frontend-Backend Coordination

### Development Workflow
1. **Backend**: Implement APIs per specification
2. **Frontend**: Switch from static to API data
3. **Testing**: Verify avatar response system works
4. **Production**: Configure HeyGen tokens and database

### Communication Protocol
- Frontend sends question text exactly as stored in database
- Backend returns content with proper Korean encoding
- Session management syncs between avatar SDK and backend
- Error responses include user-friendly Korean messages

---

**Next Steps**:
1. Review this specification with frontend team
2. Implement priority APIs (medical content, avatar token)
3. Test integration with existing frontend components
4. Deploy and configure production environment
