/**
 * Consultation History Tracking System - Type Definitions
 *
 * Comprehensive types for tracking patient consultation sessions,
 * including video progress, Q&A interactions, and completion status.
 */

/**
 * Consultation session status enum
 */
export enum ConsultationStatus {
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  ABANDONED = 'abandoned'
}

/**
 * Complete consultation session tracking
 * Stores all data for a single consultation journey through 5 steps
 */
export interface ConsultationSession {
  sessionId: string;                    // UUID
  patientId: string;                    // FK to users.userId
  doctorId?: string;                    // Assigned doctor (optional)

  // Session metadata
  startedAt: string;                    // ISO timestamp
  completedAt?: string;                 // ISO timestamp when finished
  lastActivityAt: string;               // Last interaction timestamp

  // Progress tracking
  currentStepId: number;                // 1-5 (current active step)
  totalSteps: number;                   // Always 5
  completedSteps: number[];             // Array of completed step IDs

  // Completion status
  status: ConsultationStatus;
  completionPercentage: number;         // 0-100

  // Video tracking
  videoProgress: VideoStepProgress[];   // Progress for each step's video

  // Q&A tracking
  qaHistory: QAInteraction[];           // All questions asked

  // Summary (generated on completion)
  aiSummary?: ConsultationSummary;
}

/**
 * Video watching progress per step
 * Tracks video completion with skip prevention
 */
export interface VideoStepProgress {
  stepId: number;                       // 1-5
  stepTitle: string;                    // From stepData

  // Video metrics
  videoDuration: number;                // Total duration in seconds
  watchedDuration: number;              // Actual watched time
  watchPercentage: number;              // 0-100

  // Completion tracking
  isCompleted: boolean;                 // True when watched >= 80%
  completedAt?: string;                 // ISO timestamp

  // User engagement (skip prevention)
  maxWatchPosition: number;             // Furthest position reached
  watchCount: number;                   // Times video was played
}

/**
 * Individual Q&A interaction
 * Records each question-answer exchange with timestamps
 */
export interface QAInteraction {
  id: string;                           // UUID
  sessionId: string;                    // FK to ConsultationSession
  stepId: number;                       // Which step (1-5)

  // Question details
  questionId: string;                   // From stepData questions
  questionText: string;                 // The actual question

  // Answer details
  answerText: string;                   // AI response content
  answerSource: 'predefined' | 'ai';    // From stepData or OpenAI

  // Metadata
  askedAt: string;                      // ISO timestamp
  responseCompletedAt: string;          // When answer finished
  responseDuration: number;             // Seconds to respond
}

/**
 * Step completion tracking
 * Tracks individual step progress and completion criteria
 */
export interface StepProgress {
  stepId: number;
  stepTitle: string;

  // Completion criteria
  videoWatched: boolean;                // Video completion flag
  questionsAsked: number;               // Count of questions
  questionsRequired: number;            // Minimum required (50% of total)

  // Status
  isCompleted: boolean;                 // All criteria met
  completionPercentage: number;         // 0-100
  completedAt?: string;                 // ISO timestamp

  // Question tracking
  askedQuestionIds: string[];           // IDs of asked questions
  availableQuestions: number;           // Total questions in step
}

/**
 * AI-generated consultation summary
 * Created when consultation is completed (5 steps finished)
 */
export interface ConsultationSummary {
  sessionId: string;
  generatedAt: string;

  // Summary sections
  overview: string;                     // Overall consultation summary
  questionsAsked: string[];             // Key questions identified
  concernsIdentified: string[];         // Patient concerns detected

  // Recommendations
  recommendations: string[];            // AI-generated advice
  followUpNeeded: boolean;
  urgencyLevel: 'low' | 'medium' | 'high';

  // Doctor notes placeholder
  doctorNotes?: string;                 // Added by doctor after review
}

/**
 * Consultation history list item (for display in lists)
 * Lightweight version for patient profile and doctor patient list
 */
export interface ConsultationHistoryItem {
  sessionId: string;
  startedAt: string;
  completedAt?: string;
  status: ConsultationStatus;
  completionPercentage: number;
  stepsCompleted: number;
  questionsAsked: number;
  duration: number;                     // Total minutes spent
  summary?: string;                     // Brief summary for list view
  aiSummary?: any;                      // AI summary from backend (patient record)
}

/**
 * Video completion requirement configuration
 */
export interface VideoCompletionConfig {
  minimumWatchPercentage: number;       // Default: 80%
  allowSkipping: boolean;               // Default: false
  requireFullWatch: boolean;            // Default: false
}

/**
 * Step completion requirement configuration
 */
export interface StepCompletionConfig {
  minimumQuestionPercentage: number;    // Default: 50%
  requireVideoCompletion: boolean;      // Default: true
  allowSkipToNext: boolean;             // Default: false
}
