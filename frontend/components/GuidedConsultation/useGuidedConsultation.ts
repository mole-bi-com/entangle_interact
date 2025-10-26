/**
 * useGuidedConsultation Hook
 *
 * Extracted state management logic from GuidedConsultationTabView
 * to allow flexible rendering (integrated vs split panels)
 */

'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import { stepData } from './stepData';
import { StepData } from './types';
import { useConsultationStore } from '@/stores/consultationStore';
import useAuthStore from '@/stores/authStore';

export const useGuidedConsultation = () => {
  const { user } = useAuthStore();
  const {
    currentSession,
    startNewSession,
    updateCurrentStep,
    markVideoCompleted,
    completedVideos
  } = useConsultationStore();

  // Local state
  const [steps, setSteps] = useState<StepData[]>(stepData);
  const [currentStepId, setCurrentStepId] = useState<number>(1);
  const [currentVideoId, setCurrentVideoId] = useState<string | null>(null);
  const [videoWatchProgress, setVideoWatchProgress] = useState<Record<string, number>>({});

  // Initialize consultation session for patient
  useEffect(() => {
    if (user?.role === 'patient' && !currentSession && user.userId) {
      startNewSession(user.userId);
    }
  }, [user, currentSession, startNewSession]);

  // Load first video on mount or step change
  useEffect(() => {
    const currentStep = steps.find(step => step.id === currentStepId);
    if (currentStep && currentStep.videos.length > 0 && !currentVideoId) {
      setCurrentVideoId(currentStep.videos[0].id);
    }
  }, [currentStepId, currentVideoId, steps]);

  // Get current step data
  const currentStep = useMemo(() => {
    return steps.find(step => step.id === currentStepId) || steps[0];
  }, [steps, currentStepId]);

  // Get current video data
  const currentVideo = useMemo(() => {
    if (!currentVideoId) return null;
    return currentStep.videos.find(v => v.id === currentVideoId) || null;
  }, [currentVideoId, currentStep]);

  // Get current video's script (from matching question content)
  const currentVideoScript = useMemo(() => {
    if (!currentVideo) return null;
    const questionIndex = currentVideo.videoIndex - 1;
    const matchingQuestion = currentStep.questions[questionIndex];
    return matchingQuestion?.content || null;
  }, [currentVideo, currentStep]);

  /**
   * Update step accessibility based on completed videos
   */
  useEffect(() => {
    setSteps(prevSteps =>
      prevSteps.map(step => {
        if (step.id === 1) {
          return { ...step, isAccessible: true };
        }

        const previousStepId = step.id - 1;
        const previousStep = prevSteps.find(s => s.id === previousStepId);
        if (!previousStep) return step;

        const allPreviousVideosCompleted = previousStep.videos.every(video =>
          completedVideos.has(video.id)
        );

        return {
          ...step,
          isAccessible: allPreviousVideosCompleted,
          isCompleted: step.videos.every(video => completedVideos.has(video.id))
        };
      })
    );
  }, [completedVideos]);

  /**
   * Check if "다음" button should be enabled
   */
  const canProgressToNextStep = useMemo(() => {
    const nextStepId = currentStepId + 1;
    if (nextStepId > 5) return false;
    return currentStep.videos.every(video => completedVideos.has(video.id));
  }, [currentStepId, currentStep, completedVideos]);

  /**
   * Handle step navigation click
   */
  const handleStepClick = useCallback((stepId: number) => {
    const targetStep = steps.find(step => step.id === stepId);
    const canAccess = stepId <= currentStepId || targetStep?.isAccessible || false;

    if (!canAccess) return;

    setSteps(prevSteps =>
      prevSteps.map(step => ({
        ...step,
        isActive: step.id === stepId
      }))
    );

    setCurrentStepId(stepId);
    updateCurrentStep(stepId);

    const firstVideo = targetStep?.videos[0];
    if (firstVideo) {
      setCurrentVideoId(firstVideo.id);
    }
  }, [steps, currentStepId, updateCurrentStep]);

  /**
   * Handle next step button click
   */
  const handleNextStep = useCallback(() => {
    const nextStepId = currentStepId + 1;
    if (nextStepId <= 5 && canProgressToNextStep) {
      handleStepClick(nextStepId);
    }
  }, [currentStepId, canProgressToNextStep, handleStepClick]);

  /**
   * Handle previous step button click
   */
  const handlePrevStep = useCallback(() => {
    const prevStepId = currentStepId - 1;
    if (prevStepId >= 1) {
      handleStepClick(prevStepId);
    }
  }, [currentStepId, handleStepClick]);

  /**
   * Handle video selection from VideoSelector
   */
  const handleVideoSelect = useCallback((videoId: string) => {
    setCurrentVideoId(videoId);
  }, []);

  /**
   * Handle video progress update
   */
  const handleVideoProgress = useCallback((percentage: number) => {
    if (currentVideoId) {
      setVideoWatchProgress(prev => ({
        ...prev,
        [currentVideoId]: percentage
      }));
    }
  }, [currentVideoId]);

  /**
   * Handle video completion
   */
  const handleVideoCompleted = useCallback((videoId: string, stepId: number, percentage: number) => {
    console.log(`Video completed: ${videoId} (${Math.round(percentage)}%)`);
    markVideoCompleted(videoId);
  }, [markVideoCompleted]);

  /**
   * Get tooltip for disabled "다음" button
   */
  const getNextButtonTooltip = useMemo(() => {
    if (canProgressToNextStep) return '다음 단계로';

    const totalVideos = currentStep.videos.length;
    const completedCount = currentStep.videos.filter(v => completedVideos.has(v.id)).length;

    return `현재 단계의 모든 영상(${totalVideos}개)을 시청해야 합니다. (현재: ${completedCount}/${totalVideos} 완료)`;
  }, [canProgressToNextStep, currentStep, completedVideos]);

  return {
    steps,
    currentStepId,
    currentVideoId,
    videoWatchProgress,
    currentStep,
    currentVideo,
    currentVideoScript,
    canProgressToNextStep,
    completedVideos,
    handleStepClick,
    handleNextStep,
    handlePrevStep,
    handleVideoSelect,
    handleVideoProgress,
    handleVideoCompleted,
    getNextButtonTooltip
  };
};
