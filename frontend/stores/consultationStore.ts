/**
 * Consultation Store - Zustand State Management
 *
 * Manages consultation sessions, progress tracking, Q&A history,
 * and video completion status with backend API integration
 */

import { create } from 'zustand';
import {
  ConsultationSession,
  ConsultationStatus,
  QAInteraction,
  VideoStepProgress,
  StepProgress,
  ConsultationSummary,
  ConsultationHistoryItem
} from '@/types/consultation';
import { stepData } from '@/components/GuidedConsultation/stepData';
import * as consultationApi from '@/lib/api/consultationApi';
import { getAuthCookie } from '@/lib/cookieUtils';
import { useToastStore } from '@/stores/toastStore';

interface ConsultationState {
  // Current active session
  currentSession: ConsultationSession | null;

  // Session history
  sessionHistory: ConsultationSession[];

  // Loading states
  isLoadingSession: boolean;
  isLoadingHistory: boolean;

  // Video completion tracking (per-video)
  completedVideos: Set<string>;

  // Actions - Session Management
  startNewSession: (patientId: string, doctorId?: string) => Promise<ConsultationSession>;
  resumeSession: (sessionId: string) => Promise<void>;
  endSession: (sessionId: string) => Promise<void>;
  abandonSession: (sessionId: string) => void;
  clearCurrentSession: () => void;

  // Actions - Progress Tracking
  updateCurrentStep: (stepId: number) => void;
  markStepCompleted: (stepId: number) => void;
  canProgressToNextStep: (currentStepId: number) => boolean;

  // Actions - Video Tracking (updated for per-video tracking)
  updateVideoProgress: (videoId: string, watchPercentage: number) => void;
  markVideoCompleted: (videoId: string) => void;
  isVideoCompleted: (videoId: string) => boolean;
  getCompletedVideosForStep: (stepId: number) => string[];
  canProgressToStep: (targetStepId: number) => boolean;

  // Actions - Q&A Tracking
  addQAInteraction: (qa: Omit<QAInteraction, 'id' | 'sessionId'>) => void;
  getQuestionsForStep: (stepId: number) => QAInteraction[];

  // Actions - History Management
  loadSessionHistory: (patientId: string) => Promise<void>;
  loadDoctorSessions: (doctorId: string) => Promise<void>;
  getSessionById: (sessionId: string) => ConsultationSession | null;
  getSessionHistoryItems: () => ConsultationHistoryItem[];
  getPatientSessions: (patientId: string) => ConsultationSession[];
  getDoctorSessions: (doctorId: string) => ConsultationSession[];

  // Actions - Summary Generation
  generateSummary: (sessionId: string) => ConsultationSummary | null;

  // Computed properties
  getCompletionPercentage: () => number;
  getQuestionsAskedCount: () => number;
  getCurrentStepProgress: () => StepProgress | null;
  getTotalDuration: () => number;
}

/**
 * Initialize video progress array for new session
 */
function initializeVideoProgress(): VideoStepProgress[] {
  return stepData.map(step => ({
    stepId: step.id,
    stepTitle: step.title,
    videoDuration: 0,
    watchedDuration: 0,
    watchPercentage: 0,
    isCompleted: false,
    maxWatchPosition: 0,
    watchCount: 0,
  }));
}

/**
 * Calculate completion percentage
 */
function calculateCompletionPercentage(session: ConsultationSession): number {
  if (!session) return 0;

  // Weight: 50% for steps completed, 30% for videos watched, 20% for questions asked
  const stepsWeight = 50;
  const videosWeight = 30;
  const questionsWeight = 20;

  // Steps progress
  const stepsProgress = (session.completedSteps.length / session.totalSteps) * stepsWeight;

  // Videos progress
  const videosCompleted = session.videoProgress.filter(v => v.isCompleted).length;
  const videosProgress = (videosCompleted / session.totalSteps) * videosWeight;

  // Questions progress (expect at least 1 question per step = 5 total)
  const questionsProgress = Math.min(
    (session.qaHistory.length / (session.totalSteps * 1)) * questionsWeight,
    questionsWeight
  );

  return Math.round(stepsProgress + videosProgress + questionsProgress);
}

export const useConsultationStore = create<ConsultationState>()((set, get) => ({
  currentSession: null,
  sessionHistory: [],
  isLoadingSession: false,
  isLoadingHistory: false,
  completedVideos: new Set<string>(),

  // ============================================================
  // Session Management
  // ============================================================

  startNewSession: async (patientId: string, doctorId?: string) => {
    try {
      set({ isLoadingSession: true });

      // Create session via API
      const token = getAuthCookie('idToken');
      const apiSession = await consultationApi.createGuidedSession(patientId, doctorId, token);

      // Convert to ConsultationSession format
      const newSession: ConsultationSession = {
        sessionId: apiSession.sessionId,
        patientId: apiSession.patientId,
        doctorId: apiSession.doctorId,
        startedAt: apiSession.startedAt,
        lastActivityAt: apiSession.updatedAt,
        currentStepId: 1,
        totalSteps: 5,
        completedSteps: [], // Will be populated from apiSession.completedSteps
        status: ConsultationStatus.IN_PROGRESS,
        completionPercentage: 0,
        videoProgress: initializeVideoProgress(),
        qaHistory: [], // Will be populated from apiSession.qaHistory
      };

      set({ currentSession: newSession, isLoadingSession: false });
      return newSession;
    } catch (error) {
      console.error('Failed to create session:', error);
      useToastStore.getState().addToast('상담 세션을 생성하는데 실패했습니다. 다시 시도해주세요.', 'error');
      set({ isLoadingSession: false });
      throw error;
    }
  },

      resumeSession: async (sessionId: string) => {
        try {
          set({ isLoadingSession: true });

          // Fetch session from API
          const token = getAuthCookie('idToken');
          const apiSession = await consultationApi.getGuidedSession(sessionId, token);

          // Convert to ConsultationSession format
          const session: ConsultationSession = {
            sessionId: apiSession.sessionId,
            patientId: apiSession.patientId,
            doctorId: apiSession.doctorId,
            startedAt: apiSession.startedAt,
            lastActivityAt: apiSession.updatedAt,
            completedAt: apiSession.completedAt,
            currentStepId: 1,
            totalSteps: 5,
            completedSteps: (apiSession.completedSteps || []).map(s => parseInt(s)).filter(n => !isNaN(n)),
            status: apiSession.status as ConsultationStatus,
            completionPercentage: apiSession.completionPercentage,
            videoProgress: initializeVideoProgress(),
            qaHistory: (apiSession.qaHistory || []).map((qa, index) => ({
              id: `qa-${index}`,
              sessionId: apiSession.sessionId,
              stepId: parseInt(qa.stepId) || 1,
              questionId: `q-${index}`,
              questionText: qa.question,
              answerText: qa.answer,
              answerSource: 'ai' as const,
              askedAt: qa.timestamp,
              responseCompletedAt: qa.timestamp,
              responseDuration: 0,
            })),
          };

          if (session.status === ConsultationStatus.IN_PROGRESS) {
            set({ currentSession: session, isLoadingSession: false });
          }
        } catch (error) {
          console.error('Failed to resume session:', error);
          useToastStore.getState().addToast('상담 세션을 불러오는데 실패했습니다.', 'error');
          set({ isLoadingSession: false });
        }
      },

      endSession: async (sessionId: string) => {
        const { currentSession, sessionHistory } = get();

        if (currentSession?.sessionId === sessionId) {
          try {
            // End session via API
            const token = getAuthCookie('idToken');
            await consultationApi.endGuidedSession(sessionId, currentSession.aiSummary, token);

            const completedSession: ConsultationSession = {
              ...currentSession,
              status: ConsultationStatus.COMPLETED,
              completedAt: new Date().toISOString(),
              completionPercentage: 100,
            };

            // Add to history
            const updatedHistory = sessionHistory.filter(s => s.sessionId !== sessionId);
            updatedHistory.unshift(completedSession);

            set({
              currentSession: null,
              sessionHistory: updatedHistory,
            });
          } catch (error) {
            console.error('Failed to end session:', error);
            useToastStore.getState().addToast('상담을 종료하는데 실패했습니다. 다시 시도해주세요.', 'error');
          }
        }
      },

      abandonSession: (sessionId: string) => {
        const { currentSession, sessionHistory } = get();

        if (currentSession?.sessionId === sessionId) {
          const abandonedSession: ConsultationSession = {
            ...currentSession,
            status: ConsultationStatus.ABANDONED,
            completedAt: new Date().toISOString(),
          };

          // Add to history
          const updatedHistory = sessionHistory.filter(s => s.sessionId !== sessionId);
          updatedHistory.unshift(abandonedSession);

          set({
            currentSession: null,
            sessionHistory: updatedHistory,
          });
        }
      },

      clearCurrentSession: () => {
        set({ currentSession: null });
      },

      // ============================================================
      // Progress Tracking
      // ============================================================

      updateCurrentStep: (stepId: number) => {
        const { currentSession } = get();
        if (!currentSession) return;

        set({
          currentSession: {
            ...currentSession,
            currentStepId: stepId,
            lastActivityAt: new Date().toISOString(),
          }
        });
      },

      markStepCompleted: (stepId: number) => {
        const { currentSession } = get();
        if (!currentSession) return;

        if (!currentSession.completedSteps.includes(stepId)) {
          const newCompletedSteps = [...currentSession.completedSteps, stepId].sort((a, b) => a - b);
          const updatedSession = {
            ...currentSession,
            completedSteps: newCompletedSteps,
            lastActivityAt: new Date().toISOString(),
          };

          updatedSession.completionPercentage = calculateCompletionPercentage(updatedSession);

          set({ currentSession: updatedSession });
        }
      },

      canProgressToNextStep: (currentStepId: number) => {
        const { currentSession } = get();
        if (!currentSession) return false;

        // Check if current step is completed
        const stepCompleted = currentSession.completedSteps.includes(currentStepId);

        // Check if video is watched (80% minimum)
        const videoProgress = currentSession.videoProgress.find(v => v.stepId === currentStepId);
        const videoWatched = videoProgress?.isCompleted || false;

        // Check if enough questions asked (50% minimum)
        const stepQuestions = currentSession.qaHistory.filter(qa => qa.stepId === currentStepId);
        const totalQuestionsInStep = stepData[currentStepId - 1]?.questions.length || 0;
        const requiredQuestions = Math.ceil(totalQuestionsInStep * 0.5);
        const questionsAsked = stepQuestions.length >= requiredQuestions;

        return stepCompleted && videoWatched && questionsAsked;
      },

      // ============================================================
      // Video Tracking (Per-Video System)
      // ============================================================

      /**
       * Update video progress (watchPercentage)
       * Called during timeupdate event
       */
      updateVideoProgress: (videoId: string, watchPercentage: number) => {
        const { currentSession } = get();
        if (!currentSession) return;

        // Update session timestamp
        set({
          currentSession: {
            ...currentSession,
            lastActivityAt: new Date().toISOString()
          }
        });

        // Note: Actual completion is handled by markVideoCompleted
        // This just tracks progress for UI feedback
      },

      /**
       * Mark video as completed (95%+ threshold reached)
       * Adds to completedVideos Set and syncs to backend
       */
      markVideoCompleted: (videoId: string) => {
        const { completedVideos, currentSession } = get();

        if (!completedVideos.has(videoId)) {
          const newCompletedVideos = new Set(completedVideos);
          newCompletedVideos.add(videoId);

          set({ completedVideos: newCompletedVideos });

          // Update session timestamp
          if (currentSession) {
            set({
              currentSession: {
                ...currentSession,
                lastActivityAt: new Date().toISOString()
              }
            });

            // Save video progress to backend
            const sessionId = currentSession.sessionId;
            if (sessionId) {
              const token = getAuthCookie('idToken');

              // Call backend API to save video progress
              consultationApi.saveVideoProgress(sessionId, videoId, 100, token).catch((error: any) => {
                // Log error but don't break user experience
                console.error('Failed to sync video progress to backend:', error);
                useToastStore.getState().addToast('비디오 진행 상황 저장에 실패했습니다.', 'warning');
              });
            }
          }
        }
      },

      /**
       * Check if specific video is completed
       */
      isVideoCompleted: (videoId: string) => {
        const { completedVideos } = get();
        return completedVideos.has(videoId);
      },

      /**
       * Get all completed videos for a specific step
       */
      getCompletedVideosForStep: (stepId: number) => {
        const { completedVideos } = get();
        const step = stepData.find(s => s.id === stepId);
        if (!step) return [];

        return step.videos
          .filter(video => completedVideos.has(video.id))
          .map(video => video.id);
      },

      /**
       * Check if user can progress to target step
       * All videos in current step must be completed
       */
      canProgressToStep: (targetStepId: number) => {
        const { completedVideos } = get();
        const currentStepId = targetStepId - 1;

        if (currentStepId < 1) return false;

        const currentStep = stepData.find(s => s.id === currentStepId);
        if (!currentStep) return false;

        // Check if ALL videos in current step are completed
        return currentStep.videos.every(video => completedVideos.has(video.id));
      },

      // ============================================================
      // Q&A Tracking
      // ============================================================

      addQAInteraction: (qa: Omit<QAInteraction, 'id' | 'sessionId'>) => {
        const { currentSession } = get();
        if (!currentSession) return;

        const newQA: QAInteraction = {
          ...qa,
          id: crypto.randomUUID(),
          sessionId: currentSession.sessionId,
        };

        const updatedSession = {
          ...currentSession,
          qaHistory: [...currentSession.qaHistory, newQA],
          lastActivityAt: new Date().toISOString()
        };

        updatedSession.completionPercentage = calculateCompletionPercentage(updatedSession);

        set({ currentSession: updatedSession });
      },

      getQuestionsForStep: (stepId: number) => {
        const { currentSession } = get();
        if (!currentSession) return [];

        return currentSession.qaHistory.filter(qa => qa.stepId === stepId);
      },

      // ============================================================
      // History Management
      // ============================================================

      loadSessionHistory: async (patientId: string) => {
        try {
          set({ isLoadingHistory: true });

          // Fetch from backend API
          const token = getAuthCookie('idToken');
          const apiSessions = await consultationApi.getPatientGuidedSessions(patientId, token);

          // Convert API sessions to ConsultationSession format
          const sessions: ConsultationSession[] = apiSessions.map(apiSession => ({
            sessionId: apiSession.sessionId,
            patientId: apiSession.patientId,
            doctorId: apiSession.doctorId,
            startedAt: apiSession.startedAt,
            lastActivityAt: apiSession.updatedAt,
            completedAt: apiSession.completedAt,
            currentStepId: 1, // Default
            totalSteps: 5,
            completedSteps: (apiSession.completedSteps || []).map(s => parseInt(s)).filter(n => !isNaN(n)),
            status: apiSession.status as ConsultationStatus,
            completionPercentage: apiSession.completionPercentage,
            videoProgress: initializeVideoProgress(),
            qaHistory: (apiSession.qaHistory || []).map((qa, index) => ({
              id: `qa-${index}`,
              sessionId: apiSession.sessionId,
              stepId: parseInt(qa.stepId) || 1,
              questionId: `q-${index}`,
              questionText: qa.question,
              answerText: qa.answer,
              answerSource: 'ai' as const,
              askedAt: qa.timestamp,
              responseCompletedAt: qa.timestamp,
              responseDuration: 0,
            })),
          }));

          set({
            sessionHistory: sessions,
            isLoadingHistory: false
          });
        } catch (error) {
          console.error('Failed to load session history:', error);
          useToastStore.getState().addToast('상담 이력을 불러오는데 실패했습니다.', 'error');
          set({ isLoadingHistory: false });
        }
      },

      getSessionById: (sessionId: string) => {
        const { sessionHistory, currentSession } = get();

        if (currentSession?.sessionId === sessionId) {
          return currentSession;
        }

        return sessionHistory.find(s => s.sessionId === sessionId) || null;
      },

      getSessionHistoryItems: () => {
        const { sessionHistory } = get();

        return sessionHistory.map(session => {
          const duration = session.completedAt
            ? Math.round((new Date(session.completedAt).getTime() - new Date(session.startedAt).getTime()) / 60000)
            : 0;

          return {
            sessionId: session.sessionId,
            startedAt: session.startedAt,
            completedAt: session.completedAt,
            status: session.status,
            completionPercentage: session.completionPercentage,
            stepsCompleted: session.completedSteps.length,
            questionsAsked: session.qaHistory.length,
            duration,
            summary: session.aiSummary?.overview,
          };
        });
      },

      loadDoctorSessions: async (doctorId: string) => {
        try {
          set({ isLoadingHistory: true });

          // Fetch from backend API
          const token = getAuthCookie('idToken');
          const apiSessions = await consultationApi.getDoctorGuidedSessions(doctorId, token);

          // Convert API sessions to ConsultationSession format
          const sessions: ConsultationSession[] = apiSessions.map(apiSession => ({
            sessionId: apiSession.sessionId,
            patientId: apiSession.patientId,
            doctorId: apiSession.doctorId,
            startedAt: apiSession.startedAt,
            lastActivityAt: apiSession.updatedAt,
            completedAt: apiSession.completedAt,
            currentStepId: 1, // Default
            totalSteps: 5,
            completedSteps: (apiSession.completedSteps || []).map(s => parseInt(s)).filter(n => !isNaN(n)),
            status: apiSession.status as ConsultationStatus,
            completionPercentage: apiSession.completionPercentage,
            videoProgress: initializeVideoProgress(),
            qaHistory: (apiSession.qaHistory || []).map((qa, index) => ({
              id: `qa-${index}`,
              sessionId: apiSession.sessionId,
              stepId: parseInt(qa.stepId) || 1,
              questionId: `q-${index}`,
              questionText: qa.question,
              answerText: qa.answer,
              answerSource: 'ai' as const,
              askedAt: qa.timestamp,
              responseCompletedAt: qa.timestamp,
              responseDuration: 0,
            })),
          }));

          set({
            sessionHistory: sessions,
            isLoadingHistory: false
          });
        } catch (error) {
          console.error('Failed to load doctor sessions:', error);
          useToastStore.getState().addToast('의사의 상담 이력을 불러오는데 실패했습니다.', 'error');
          set({ isLoadingHistory: false });
        }
      },

      getPatientSessions: (patientId: string) => {
        // Return from local state (already loaded via loadSessionHistory)
        const { sessionHistory, currentSession } = get();

        const allSessions = currentSession?.patientId === patientId
          ? [currentSession, ...sessionHistory]
          : sessionHistory;

        return allSessions.filter(s => s.patientId === patientId);
      },

      getDoctorSessions: (doctorId: string) => {
        // Return from local state (already loaded via loadDoctorSessions)
        const { sessionHistory } = get();
        return sessionHistory.filter(s => s.doctorId === doctorId);
      },

      // ============================================================
      // Summary Generation
      // ============================================================

      generateSummary: (sessionId: string) => {
        const { getSessionById } = get();
        const session = getSessionById(sessionId);

        if (!session || session.status !== ConsultationStatus.COMPLETED) {
          return null;
        }

        // Generate basic summary (in production, this would call AI API)
        const questionsAsked = session.qaHistory.map(qa => qa.questionText);
        const concernsIdentified = Array.from(new Set(
          session.qaHistory.map(qa => {
            if (qa.questionText.includes('부작용') || qa.questionText.includes('합병증')) return '수술 부작용 우려';
            if (qa.questionText.includes('비용') || qa.questionText.includes('가격')) return '비용 관련 문의';
            if (qa.questionText.includes('회복') || qa.questionText.includes('일상')) return '회복 기간 문의';
            return null;
          }).filter(Boolean)
        )) as string[];

        const summary: ConsultationSummary = {
          sessionId,
          generatedAt: new Date().toISOString(),
          overview: `${session.qaHistory.length}개의 질문을 통해 백내장 수술에 대한 상담을 완료했습니다. ${session.completedSteps.length}단계를 모두 이수했습니다.`,
          questionsAsked,
          concernsIdentified,
          recommendations: [
            '정기적인 안과 검진을 통해 백내장 진행 상태를 모니터링하세요',
            '수술 결정 전 주치의와 상세한 상담을 진행하세요',
            '인공수정체 선택 시 본인의 생활 패턴을 고려하세요'
          ],
          followUpNeeded: true,
          urgencyLevel: 'low',
        };

        return summary;
      },

      // ============================================================
      // Computed Properties
      // ============================================================

      getCompletionPercentage: () => {
        const { currentSession } = get();
        return currentSession ? currentSession.completionPercentage : 0;
      },

      getQuestionsAskedCount: () => {
        const { currentSession } = get();
        return currentSession ? currentSession.qaHistory.length : 0;
      },

      getCurrentStepProgress: () => {
        const { currentSession } = get();
        if (!currentSession) return null;

        const currentStepId = currentSession.currentStepId;
        const stepInfo = stepData[currentStepId - 1];
        if (!stepInfo) return null;

        const questionsAsked = currentSession.qaHistory.filter(qa => qa.stepId === currentStepId).length;
        const questionsRequired = Math.ceil(stepInfo.questions.length * 0.5);
        const videoProgress = currentSession.videoProgress.find(v => v.stepId === currentStepId);

        return {
          stepId: currentStepId,
          stepTitle: stepInfo.title,
          videoWatched: videoProgress?.isCompleted || false,
          questionsAsked,
          questionsRequired,
          isCompleted: currentSession.completedSteps.includes(currentStepId),
          completionPercentage: Math.round(
            ((questionsAsked / questionsRequired) * 50) +
            ((videoProgress?.isCompleted ? 1 : 0) * 50)
          ),
          askedQuestionIds: currentSession.qaHistory
            .filter(qa => qa.stepId === currentStepId)
            .map(qa => qa.questionId),
          availableQuestions: stepInfo.questions.length,
        };
      },

      getTotalDuration: () => {
        const { currentSession } = get();
        if (!currentSession) return 0;

        const endTime = currentSession.completedAt
          ? new Date(currentSession.completedAt)
          : new Date();
        const startTime = new Date(currentSession.startedAt);

        return Math.round((endTime.getTime() - startTime.getTime()) / 60000); // minutes
      },
}));
