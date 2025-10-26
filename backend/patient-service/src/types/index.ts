// Type definitions for Patient Service

export interface Patient {
  patientId: string;
  patientNumber: string;
  fullName: string;
  birthdate: string; // YYYY-MM-DD
  passwordHash: string;
  contactPhone?: string;
  contactEmail?: string;
  assignedDoctorId: string;
  createdAt: string;
  lastLoginAt?: string;
  accountStatus: 'active' | 'inactive' | 'suspended';
  metadata?: Record<string, any>;
}

export interface VideoProgress {
  patientId: string;
  stage: number; // 1-5
  videoTitle: string;
  completed: boolean;
  watchTime: number;
  videoDuration: number;
  completionPercentage: number;
  startedAt?: string;
  completedAt?: string;
  attemptCount: number;
  lastWatchedPosition: number;
}

export interface AIConversation {
  conversationId: string;
  patientId: string;
  timestamp: string;
  sessionId: string;
  role: 'patient' | 'avatar' | 'system';
  content: string;
  questionId?: string;
  contentType: 'text' | 'audio_transcript';
  metadata?: {
    videoStageContext?: number;
    sentiment?: string;
    processingTime?: number;
  };
}

export interface ConsultationSession {
  sessionId: string;
  patientId: string;
  doctorId: string;
  startedAt: string;
  endedAt?: string;
  durationSeconds?: number;
  videoProgressSnapshot: {
    stage1: boolean;
    stage2: boolean;
    stage3: boolean;
    stage4: boolean;
    stage5: boolean;
  };
  totalQuestionsAsked: number;
  guidedQuestionsAsked: string[];
  freeformQuestionsCount: number;
  sessionStatus: 'active' | 'completed' | 'abandoned';
  completionPercentage: number;
  satisfactionRating?: number;
  metadata?: Record<string, any>;
}

export interface TokenPayload {
  sub: string; // patientId or userId
  'cognito:username': string;
  'custom:userType': 'patient' | 'doctor' | 'admin';
  'custom:doctorId'?: string;
  'custom:patientNumber'?: string;
  exp: number;
  iat: number;
}

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface ValidationResult {
  valid: boolean;
  errors?: Array<{
    field: string;
    message: string;
  }>;
}
