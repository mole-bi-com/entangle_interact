# API Integration Guide - Entangle Patient Consultation System

**Version**: 1.0.0
**Date**: 2025-10-03
**Base URL**: `${process.env.NEXT_PUBLIC_API_URL}` (e.g., https://api-dev.entangle.health)

---

## Table of Contents

1. [Authentication](#authentication)
2. [Patient Management](#patient-management)
3. [Video Progress Tracking](#video-progress-tracking)
4. [AI Consultation](#ai-consultation)
5. [Doctor Dashboard](#doctor-dashboard)
6. [Error Handling](#error-handling)
7. [Rate Limiting](#rate-limiting)
8. [Code Examples](#code-examples)

---

## Authentication

### Headers

All authenticated requests must include:

```typescript
headers: {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${accessToken}`
}
```

### JWT Token Structure

```typescript
interface JWTPayload {
  sub: string;                      // User ID
  'cognito:username': string;       // Patient number or email
  'custom:userType': 'patient' | 'doctor' | 'admin';
  'custom:doctorId'?: string;       // For patients only
  'custom:patientNumber'?: string;  // For patients only
  iat: number;                      // Issued at
  exp: number;                      // Expires at (1 hour from iat)
}
```

---

## 1. Patient Authentication

### POST /api/auth/patient-login

**Description**: Authenticate patient with patient number and birthdate

**Request**:
```typescript
interface PatientLoginRequest {
  patientNumber: string;  // Format: P20250315001
  birthdate: string;      // Format: YYYY-MM-DD
}
```

**Example Request**:
```typescript
const response = await fetch(`${API_URL}/api/auth/patient-login`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    patientNumber: 'P20250315001',
    birthdate: '1970-01-01'
  })
});

const data = await response.json();
```

**Success Response (200 OK)**:
```typescript
{
  success: true,
  data: {
    accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    refreshToken: 'refresh-token-uuid',
    expiresIn: 3600,
    tokenType: 'Bearer',
    patient: {
      patientId: 'p-uuid-1234',
      patientNumber: 'P20250315001',
      fullName: '홍길동',
      doctorInfo: {
        doctorId: 'd-uuid-5678',
        doctorName: '김안과',
        specialty: '백내장 전문의'
      }
    }
  }
}
```

**Error Response (401 Unauthorized)**:
```typescript
{
  success: false,
  error: {
    code: 'AUTHENTICATION_FAILED',
    message: '환자 번호 또는 생년월일이 일치하지 않습니다',
    retryAllowed: true,
    attemptsRemaining: 2
  }
}
```

**Frontend Integration**:
```typescript
// stores/authStore.ts
patientLogin: async (patientNumber: string, birthdate: string) => {
  set({ isLoading: true });

  try {
    const response = await fetch(`${API_URL}/api/auth/patient-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patientNumber, birthdate })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error.message);
    }

    const { data } = await response.json();

    // Store tokens in cookies
    Cookies.set('accessToken', data.accessToken, { expires: 1 });
    Cookies.set('refreshToken', data.refreshToken, { expires: 30 });

    set({
      user: {
        userId: data.patient.patientId,
        patientNumber: data.patient.patientNumber,
        fullName: data.patient.fullName,
        role: 'patient',
        assignedDoctorId: data.patient.doctorInfo.doctorId
      },
      isAuthenticated: true,
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      isLoading: false
    });

  } catch (error) {
    set({ isLoading: false });
    throw error;
  }
}
```

---

## 2. Patient Management

### POST /api/patients/register

**Description**: Doctor creates a new patient with auto-generated credentials

**Authorization**: Doctor or Admin only

**Request**:
```typescript
interface PatientRegistrationRequest {
  fullName: string;
  birthdate: string;      // YYYY-MM-DD
  contactPhone: string;   // 010-XXXX-XXXX
  contactEmail?: string;
  metadata?: {
    medicalHistory?: string;
    referralSource?: string;
  };
}
```

**Example Request**:
```typescript
const response = await fetch(`${API_URL}/api/patients/register`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${doctorAccessToken}`
  },
  body: JSON.stringify({
    fullName: '홍길동',
    birthdate: '1970-01-01',
    contactPhone: '010-1234-5678',
    contactEmail: 'patient@example.com',
    metadata: {
      medicalHistory: '고혈압',
      referralSource: '안과의원'
    }
  })
});
```

**Success Response (201 Created)**:
```typescript
{
  success: true,
  data: {
    patientId: 'p-uuid-1234',
    patientNumber: 'P20250315001',
    username: 'P20250315001',
    temporaryPassword: '700101',
    passwordChangeRequired: false,
    message: '환자가 성공적으로 등록되었습니다. 로그인 정보를 환자에게 안전하게 전달해주세요.',
    credentials: {
      display: '이 정보는 한 번만 표시됩니다',
      patientNumber: 'P20250315001',
      password: '700101'
    }
  }
}
```

**Error Response (400 Bad Request)**:
```typescript
{
  success: false,
  error: {
    code: 'VALIDATION_ERROR',
    message: '생년월일 형식이 올바르지 않습니다',
    field: 'birthdate',
    details: 'YYYY-MM-DD 형식으로 입력해주세요'
  }
}
```

---

### GET /api/doctors/{doctorId}/patients

**Description**: Get list of patients assigned to a doctor

**Authorization**: Doctor (owner only) or Admin

**Query Parameters**:
- `status` (optional): 'active' | 'suspended'
- `sortBy` (optional): 'createdAt' | 'lastActivity' | 'progress'
- `order` (optional): 'asc' | 'desc'
- `limit` (optional): number (default: 20, max: 100)
- `nextToken` (optional): pagination cursor

**Example Request**:
```typescript
const response = await fetch(
  `${API_URL}/api/doctors/${doctorId}/patients?status=active&sortBy=createdAt&order=desc&limit=20`,
  {
    headers: {
      'Authorization': `Bearer ${doctorAccessToken}`
    }
  }
);
```

**Success Response (200 OK)**:
```typescript
{
  success: true,
  data: {
    patients: [
      {
        patientId: 'p-uuid-1234',
        patientNumber: 'P20250315001',
        fullName: '홍길동',
        createdAt: '2025-03-15T09:00:00Z',
        lastLoginAt: '2025-03-15T10:30:00Z',
        accountStatus: 'active',
        consultationSummary: {
          videoProgress: {
            completedStages: 3,
            totalStages: 5,
            progressPercentage: 60
          },
          conversationStats: {
            totalQuestions: 12,
            lastConversationAt: '2025-03-15T11:00:00Z'
          },
          lastActivityAt: '2025-03-15T11:00:00Z'
        }
      }
    ],
    pagination: {
      limit: 20,
      count: 1,
      nextToken: null
    }
  }
}
```

---

### GET /api/patients/{patientId}/details

**Description**: Get detailed patient information including full history

**Authorization**: Patient (owner), Assigned Doctor, or Admin

**Example Request**:
```typescript
const response = await fetch(`${API_URL}/api/patients/${patientId}/details`, {
  headers: {
    'Authorization': `Bearer ${accessToken}`
  }
});
```

**Success Response (200 OK)**:
```typescript
{
  success: true,
  data: {
    patient: {
      patientId: 'p-uuid-1234',
      patientNumber: 'P20250315001',
      fullName: '홍길동',
      contactPhone: '010-1234-5678',
      createdAt: '2025-03-15T09:00:00Z',
      accountStatus: 'active'
    },
    assignedDoctor: {
      doctorId: 'd-uuid-5678',
      doctorName: '김안과',
      specialty: '백내장 전문의'
    },
    videoProgress: {
      completedStages: 3,
      totalStages: 5,
      progressPercentage: 60,
      stages: [
        {
          stage: 1,
          completed: true,
          completedAt: '2025-03-15T10:30:00Z'
        },
        {
          stage: 2,
          completed: true,
          completedAt: '2025-03-15T10:45:00Z'
        },
        {
          stage: 3,
          completed: true,
          completedAt: '2025-03-15T11:00:00Z'
        },
        {
          stage: 4,
          completed: false,
          watchProgress: 45
        },
        {
          stage: 5,
          completed: false
        }
      ]
    },
    consultationHistory: {
      totalSessions: 2,
      activeSessions: 1,
      completedSessions: 1,
      sessions: [
        {
          sessionId: 'session-uuid-789',
          startedAt: '2025-03-15T10:00:00Z',
          status: 'active',
          questionsAsked: 12
        }
      ]
    },
    recentConversations: {
      count: 5,
      lastConversationAt: '2025-03-15T11:00:00Z',
      preview: [
        {
          timestamp: '2025-03-15T11:00:00Z',
          role: 'patient',
          contentPreview: '백내장 수술 후 회복 기간은...'
        }
      ]
    }
  }
}
```

---

## 3. Video Progress Tracking

### POST /api/consultations/{patientId}/video-progress

**Description**: Update video watch progress for a specific stage

**Authorization**: Patient (owner only) or Admin

**Request**:
```typescript
interface VideoProgressUpdateRequest {
  stage: 1 | 2 | 3 | 4 | 5;
  watchTime: number;            // Seconds watched
  videoDuration: number;        // Total video duration
  completed: boolean;
  lastWatchedPosition: number;  // Current video position
}
```

**Example Request**:
```typescript
const response = await fetch(
  `${API_URL}/api/consultations/${patientId}/video-progress`,
  {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${patientAccessToken}`
    },
    body: JSON.stringify({
      stage: 3,
      watchTime: 245,
      videoDuration: 300,
      completed: false,
      lastWatchedPosition: 245
    })
  }
);
```

**Success Response (200 OK)**:
```typescript
{
  success: true,
  data: {
    stage: 3,
    completed: false,
    completionPercentage: 81.67,
    overallProgress: {
      completedStages: 2,
      totalStages: 5,
      progressPercentage: 40,
      nextAvailableStage: 3,
      canProceedToConversation: false
    }
  }
}
```

**Error Response (400 Bad Request)**:
```typescript
{
  success: false,
  error: {
    code: 'SEQUENTIAL_COMPLETION_REQUIRED',
    message: '이전 단계를 먼저 완료해주세요',
    requiredStage: 2,
    requestedStage: 3
  }
}
```

**Frontend Integration Example**:
```typescript
// Send progress update every 10 seconds
const updateVideoProgress = async (
  patientId: string,
  stage: number,
  watchTime: number,
  videoDuration: number
) => {
  const completed = watchTime >= videoDuration * 0.9;

  const response = await fetch(
    `${API_URL}/api/consultations/${patientId}/video-progress`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Cookies.get('accessToken')}`
      },
      body: JSON.stringify({
        stage,
        watchTime,
        videoDuration,
        completed,
        lastWatchedPosition: watchTime
      })
    }
  );

  return await response.json();
};

// In VideoPlayer component
useEffect(() => {
  const interval = setInterval(() => {
    if (videoRef.current) {
      updateVideoProgress(
        patientId,
        currentStage,
        videoRef.current.currentTime,
        videoRef.current.duration
      );
    }
  }, 10000); // Update every 10 seconds

  return () => clearInterval(interval);
}, [patientId, currentStage]);
```

---

### GET /api/consultations/{patientId}/progress

**Description**: Get patient's overall video progress across all stages

**Authorization**: Patient (owner), Assigned Doctor, or Admin

**Example Request**:
```typescript
const response = await fetch(
  `${API_URL}/api/consultations/${patientId}/progress`,
  {
    headers: {
      'Authorization': `Bearer ${accessToken}`
    }
  }
);
```

**Success Response (200 OK)**:
```typescript
{
  success: true,
  data: {
    patientId: 'p-uuid-1234',
    stages: [
      {
        stage: 1,
        videoTitle: '백내장 기본 정보',
        completed: true,
        completionPercentage: 100,
        completedAt: '2025-03-15T10:30:00Z'
      },
      {
        stage: 2,
        videoTitle: '수술 과정 설명',
        completed: true,
        completionPercentage: 95,
        completedAt: '2025-03-15T10:45:00Z'
      },
      {
        stage: 3,
        videoTitle: '수술 전 준비',
        completed: false,
        completionPercentage: 45,
        lastWatchedPosition: 135
      },
      {
        stage: 4,
        videoTitle: '수술 후 관리',
        completed: false,
        completionPercentage: 0
      },
      {
        stage: 5,
        videoTitle: '합병증 예방',
        completed: false,
        completionPercentage: 0
      }
    ],
    overallProgress: {
      completedStages: 2,
      totalStages: 5,
      progressPercentage: 40,
      canProceedToConversation: false
    }
  }
}
```

---

## 4. AI Consultation

### POST /api/consultations/{patientId}/conversations

**Description**: Store AI conversation message (requires all 5 videos completed)

**Authorization**: Patient (owner only) or Admin

**Request**:
```typescript
interface ConversationMessageRequest {
  sessionId: string;
  role: 'patient' | 'avatar' | 'system';
  content: string;              // Max 4000 characters
  questionId?: string;          // If from guided questions
  metadata?: {
    videoStageContext?: number; // 1-5
    inputMethod?: 'text' | 'voice';
  };
}
```

**Example Request**:
```typescript
const response = await fetch(
  `${API_URL}/api/consultations/${patientId}/conversations`,
  {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${patientAccessToken}`
    },
    body: JSON.stringify({
      sessionId: 'session-uuid-789',
      role: 'patient',
      content: '백내장 수술 후 회복 기간은 얼마나 걸리나요?',
      questionId: 'recovery-01',
      metadata: {
        videoStageContext: 4,
        inputMethod: 'text'
      }
    })
  }
);
```

**Success Response (201 Created)**:
```typescript
{
  success: true,
  data: {
    conversationId: 'conv-uuid-456',
    patientId: 'p-uuid-1234',
    timestamp: '2025-03-15T11:00:00.123Z',
    role: 'patient',
    content: '백내장 수술 후 회복 기간은 얼마나 걸리나요?',
    storedSuccessfully: true
  }
}
```

**Error Response (403 Forbidden - Videos not completed)**:
```typescript
{
  success: false,
  error: {
    code: 'VIDEO_COMPLETION_REQUIRED',
    message: '모든 안내 영상을 시청한 후 AI 상담을 이용할 수 있습니다',
    details: {
      completedStages: 3,
      totalStages: 5,
      incompleteStages: [4, 5]
    }
  }
}
```

**Frontend Integration Example**:
```typescript
// Before allowing AI chat access
const validateChatAccess = async (patientId: string) => {
  const response = await fetch(
    `${API_URL}/api/consultations/${patientId}/progress`,
    {
      headers: {
        'Authorization': `Bearer ${Cookies.get('accessToken')}`
      }
    }
  );

  const { data } = await response.json();

  if (data.overallProgress.completedStages !== 5) {
    throw new Error('모든 영상을 완료한 후 AI 상담을 이용할 수 있습니다');
  }
};

// In chat component
const handleSendMessage = async (message: string) => {
  try {
    // Validate access first
    await validateChatAccess(patientId);

    // Send message
    const response = await fetch(
      `${API_URL}/api/consultations/${patientId}/conversations`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${Cookies.get('accessToken')}`
        },
        body: JSON.stringify({
          sessionId: currentSessionId,
          role: 'patient',
          content: message
        })
      }
    );

    const { data } = await response.json();
    return data;

  } catch (error) {
    console.error('Failed to send message:', error);
    throw error;
  }
};
```

---

### GET /api/consultations/{patientId}/conversations

**Description**: Get conversation history for a patient

**Authorization**: Patient (owner), Assigned Doctor, or Admin

**Query Parameters**:
- `sessionId` (optional): Filter by specific session
- `limit` (optional): Number of messages (default: 50, max: 100)
- `nextToken` (optional): Pagination cursor
- `startDate` (optional): Filter by date range (ISO 8601)
- `endDate` (optional): Filter by date range (ISO 8601)

**Example Request**:
```typescript
const response = await fetch(
  `${API_URL}/api/consultations/${patientId}/conversations?sessionId=${sessionId}&limit=50`,
  {
    headers: {
      'Authorization': `Bearer ${accessToken}`
    }
  }
);
```

**Success Response (200 OK)**:
```typescript
{
  success: true,
  data: {
    conversations: [
      {
        conversationId: 'conv-uuid-456',
        timestamp: '2025-03-15T11:00:00.123Z',
        role: 'patient',
        content: '백내장 수술 후 회복 기간은 얼마나 걸리나요?',
        questionId: 'recovery-01'
      },
      {
        conversationId: 'conv-uuid-457',
        timestamp: '2025-03-15T11:00:05.789Z',
        role: 'avatar',
        content: '일반적으로 백내장 수술 후 회복 기간은 2-4주 정도입니다...',
        metadata: {
          processingTime: 1250
        }
      }
    ],
    pagination: {
      limit: 50,
      count: 2,
      nextToken: null,
      hasMore: false
    }
  }
}
```

---

## 5. Error Handling

### Standard Error Response Format

All error responses follow this structure:

```typescript
{
  success: false,
  error: {
    code: string;           // Error code (e.g., 'VALIDATION_ERROR')
    message: string;        // Korean user-friendly message
    details?: any;          // Additional error context
    timestamp: string;      // ISO 8601 timestamp
    requestId: string;      // Unique request identifier
  }
}
```

### Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `AUTHENTICATION_FAILED` | 401 | Invalid credentials |
| `TOKEN_EXPIRED` | 401 | JWT token expired |
| `INVALID_TOKEN` | 401 | Malformed or invalid token |
| `FORBIDDEN` | 403 | Insufficient permissions |
| `NOT_FOUND` | 404 | Resource not found |
| `VALIDATION_ERROR` | 400 | Invalid request data |
| `SEQUENTIAL_COMPLETION_REQUIRED` | 400 | Previous video stage not completed |
| `VIDEO_COMPLETION_REQUIRED` | 403 | All videos must be completed first |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests |
| `INTERNAL_SERVER_ERROR` | 500 | Server error |

### Frontend Error Handling Example

```typescript
// lib/api/errorHandler.ts
export class APIError extends Error {
  code: string;
  statusCode: number;
  details?: any;

  constructor(code: string, message: string, statusCode: number, details?: any) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export async function handleAPIResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorData = await response.json();
    throw new APIError(
      errorData.error.code,
      errorData.error.message,
      response.status,
      errorData.error.details
    );
  }

  const data = await response.json();
  return data.data as T;
}

// Usage
try {
  const data = await handleAPIResponse<PatientData>(response);
  // Use data...
} catch (error) {
  if (error instanceof APIError) {
    if (error.code === 'VIDEO_COMPLETION_REQUIRED') {
      toast.error('모든 영상을 완료한 후 이용 가능합니다');
    } else if (error.code === 'AUTHENTICATION_FAILED') {
      toast.error('로그인 정보가 올바르지 않습니다');
    } else {
      toast.error(error.message);
    }
  }
}
```

---

## 6. Rate Limiting

### Rate Limit Headers

API responses include rate limit information in headers:

```
X-RateLimit-Limit: 50
X-RateLimit-Remaining: 45
X-RateLimit-Reset: 1646380800
```

### Endpoint-Specific Limits

| Endpoint | Rate Limit | Window |
|----------|-----------|--------|
| POST /api/auth/patient-login | 5 requests | 15 minutes per IP |
| POST /api/patients/register | 10 requests | 1 hour per doctor |
| POST /api/consultations/*/video-progress | 120 requests | 1 minute per patient |
| POST /api/consultations/*/conversations | 60 requests | 1 minute per patient |
| GET /api/doctors/*/patients | 120 requests | 1 minute per doctor |

### Rate Limit Error Response (429)

```typescript
{
  success: false,
  error: {
    code: 'RATE_LIMIT_EXCEEDED',
    message: '요청 한도를 초과했습니다',
    details: {
      retryAfter: 60  // Seconds until rate limit resets
    },
    timestamp: '2025-03-15T11:00:00Z',
    requestId: 'req-uuid-123'
  }
}
```

**Frontend Handling**:
```typescript
if (response.status === 429) {
  const { data } = await response.json();
  const retryAfter = data.error.details.retryAfter;

  toast.warning(`요청 한도를 초과했습니다. ${retryAfter}초 후 다시 시도해주세요`);

  // Automatically retry after delay
  setTimeout(() => {
    retryRequest();
  }, retryAfter * 1000);
}
```

---

## 7. Code Examples

### Complete API Client Setup

```typescript
// lib/api/client.ts
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface APIClientOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: any;
  headers?: Record<string, string>;
  requiresAuth?: boolean;
}

export async function apiClient<T>(
  endpoint: string,
  options: APIClientOptions = {}
): Promise<T> {
  const {
    method = 'GET',
    body,
    headers = {},
    requiresAuth = true
  } = options;

  const requestHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...headers
  };

  if (requiresAuth) {
    const accessToken = Cookies.get('accessToken');
    if (!accessToken) {
      throw new APIError('UNAUTHORIZED', '로그인이 필요합니다', 401);
    }
    requestHeaders['Authorization'] = `Bearer ${accessToken}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    method,
    headers: requestHeaders,
    body: body ? JSON.stringify(body) : undefined
  });

  return handleAPIResponse<T>(response);
}
```

### Patient Login Example

```typescript
// lib/api/auth.ts
import { apiClient } from './client';

export interface PatientLoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  patient: {
    patientId: string;
    patientNumber: string;
    fullName: string;
    doctorInfo: {
      doctorId: string;
      doctorName: string;
      specialty: string;
    };
  };
}

export async function patientLogin(
  patientNumber: string,
  birthdate: string
): Promise<PatientLoginResponse> {
  return apiClient<PatientLoginResponse>('/api/auth/patient-login', {
    method: 'POST',
    body: { patientNumber, birthdate },
    requiresAuth: false
  });
}
```

### Video Progress Update Example

```typescript
// lib/api/videoProgress.ts
import { apiClient } from './client';

export interface VideoProgressUpdate {
  stage: number;
  watchTime: number;
  videoDuration: number;
  completed: boolean;
  lastWatchedPosition: number;
}

export interface VideoProgressResponse {
  stage: number;
  completed: boolean;
  completionPercentage: number;
  overallProgress: {
    completedStages: number;
    totalStages: number;
    progressPercentage: number;
    nextAvailableStage: number;
    canProceedToConversation: boolean;
  };
}

export async function updateVideoProgress(
  patientId: string,
  progress: VideoProgressUpdate
): Promise<VideoProgressResponse> {
  return apiClient<VideoProgressResponse>(
    `/api/consultations/${patientId}/video-progress`,
    {
      method: 'POST',
      body: progress
    }
  );
}

export async function getVideoProgress(
  patientId: string
): Promise<VideoProgressResponse> {
  return apiClient<VideoProgressResponse>(
    `/api/consultations/${patientId}/progress`
  );
}
```

### AI Conversation Storage Example

```typescript
// lib/api/conversations.ts
import { apiClient } from './client';

export interface ConversationMessage {
  sessionId: string;
  role: 'patient' | 'avatar';
  content: string;
  questionId?: string;
  metadata?: {
    videoStageContext?: number;
    inputMethod?: 'text' | 'voice';
  };
}

export interface ConversationResponse {
  conversationId: string;
  patientId: string;
  timestamp: string;
  role: string;
  content: string;
  storedSuccessfully: boolean;
}

export async function storeConversation(
  patientId: string,
  message: ConversationMessage
): Promise<ConversationResponse> {
  return apiClient<ConversationResponse>(
    `/api/consultations/${patientId}/conversations`,
    {
      method: 'POST',
      body: message
    }
  );
}

export async function getConversationHistory(
  patientId: string,
  sessionId?: string,
  limit: number = 50
): Promise<any> {
  const queryParams = new URLSearchParams();
  if (sessionId) queryParams.append('sessionId', sessionId);
  queryParams.append('limit', limit.toString());

  return apiClient(
    `/api/consultations/${patientId}/conversations?${queryParams.toString()}`
  );
}
```

---

## 8. Testing API Endpoints

### Using cURL

```bash
# Patient login
curl -X POST https://api-dev.entangle.health/api/auth/patient-login \
  -H "Content-Type: application/json" \
  -d '{"patientNumber":"P20250315001","birthdate":"1970-01-01"}'

# Update video progress
curl -X POST https://api-dev.entangle.health/api/consultations/p-uuid-123/video-progress \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"stage":1,"watchTime":120,"videoDuration":150,"completed":false,"lastWatchedPosition":120}'

# Get patient progress
curl -X GET https://api-dev.entangle.health/api/consultations/p-uuid-123/progress \
  -H "Authorization: Bearer <token>"
```

### Using Postman Collection

Import the Postman collection for easy testing: (File to be created)

---

## 9. Environment Configuration

### Required Environment Variables

**Frontend (.env.local)**:
```bash
NEXT_PUBLIC_API_URL=https://api-dev.entangle.health
NEXT_PUBLIC_HEYGEN_API_KEY=your-heygen-key
```

**Backend (Lambda Environment)**:
```bash
JWT_SECRET=your-jwt-secret
COGNITO_USER_POOL_ID=your-pool-id
PATIENTS_TABLE=entangle-patients-dev
VIDEO_PROGRESS_TABLE=entangle-video-progress-dev
CONVERSATIONS_TABLE=entangle-ai-conversations-dev
```

---

## Support & Documentation

**Issues**: Report API issues in project repository
**Questions**: Contact development team via Slack
**Updates**: Check this document for API changes

**Last Updated**: 2025-10-03
**Version**: 1.0.0
**Status**: Development

🤖 Generated with [Claude Code](https://claude.com/claude-code)

Co-Authored-By: Claude <noreply@anthropic.com>
