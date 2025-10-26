/**
 * Guided Consultation Type Definitions
 * Updated to support video-based sequential progression system
 */

/**
 * Individual video item with completion and accessibility tracking
 */
export interface VideoItem {
  id: string;                    // Unique video ID (e.g., "step-1-video-1")
  stepId: number;                // Parent step (1-5)
  videoIndex: number;            // Video order within step (1-based)
  title: string;                 // Display title
  videoUrl: string;              // Path to video file
  duration: number;              // Video duration in seconds (0 if not loaded)
  isCompleted: boolean;          // True when watched >= 95%
  isAccessible: boolean;         // Can user click this video?
  watchPercentage: number;       // Current watch progress (0-100)
}

/**
 * Step data structure with both videos and questions
 */
export interface StepData {
  id: number;
  title: string;
  icon: string;
  description: string;
  videos: VideoItem[];           // Primary content: videos
  questions: QuestionItem[];     // Secondary content: questions (kept for reference)
  isCompleted: boolean;
  isActive: boolean;
  isAccessible: boolean;
}

/**
 * Question item (kept for backward compatibility)
 */
export interface QuestionItem {
  id: string;
  question: string;
  content: string;
  isAsked: boolean;
}

/**
 * Navigation props
 */
export interface StepNavigationProps {
  steps: StepData[];
  currentStep: number;
  onStepClick: (stepId: number) => void;
}

/**
 * Content display props
 */
export interface StepContentProps {
  step: StepData;
  onQuestionClick: (question: string) => void;
  isAvatarSpeaking: boolean;
}

/**
 * Main guided consultation props
 */
export interface GuidedConsultationProps {
  onQuestionClick: (question: string) => void;
  isAvatarSpeaking: boolean;
  isResponseComplete?: boolean;
  onNextQuestion?: () => void;
  renderMode?: 'integrated' | 'split'; // 'integrated' = full layout, 'split' = left/right panels separated
}

/**
 * Video player component props
 */
export interface VideoPlayerProps {
  videoId: string;
  videoUrl: string;
  stepId: number;
  onProgress: (percentage: number) => void;
  onCompleted: (videoId: string, stepId: number, percentage: number) => void;
  className?: string;
}

/**
 * Video selector component props
 */
export interface VideoSelectorProps {
  videos: VideoItem[];
  currentVideoId: string | null;
  completedVideos: Set<string>;
  onVideoSelect: (videoId: string) => void;
}

/**
 * Step status enum
 */
export enum StepStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  COMPLETED = 'completed'
}
