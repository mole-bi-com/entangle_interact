/**
 * GuidedConsultationTabView - Video-Based System
 *
 * Comprehensive video consultation system with STRICT sequential progression
 * - Sequential video access within steps (95% completion threshold)
 * - Step progression control (all videos must be completed)
 * - Persistent state management
 * - Mobile-optimized layout
 */

'use client';

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { stepData } from './stepData';
import { GuidedConsultationProps, StepData, VideoItem } from './types';
import { useConsultationStore } from '@/stores/consultationStore';
import useAuthStore from '@/stores/authStore';
import { VideoPlayerSequential } from './VideoPlayerSequential';
import { VideoSelector } from './VideoSelector';

export const GuidedConsultationTabView: React.FC<GuidedConsultationProps> = ({
  onQuestionClick,
  isAvatarSpeaking,
  isResponseComplete = false,
  onNextQuestion
}) => {
  const { user } = useAuthStore();
  const {
    currentSession,
    startNewSession,
    updateCurrentStep,
    markVideoCompleted,
    isVideoCompleted,
    completedVideos,
    canProgressToStep,
    getCompletedVideosForStep
  } = useConsultationStore();

  // Local state
  const [steps, setSteps] = useState<StepData[]>(stepData);
  const [currentStepId, setCurrentStepId] = useState<number>(1);
  const [currentVideoId, setCurrentVideoId] = useState<string | null>(null);
  const [videoWatchProgress, setVideoWatchProgress] = useState<Record<string, number>>({});

  // Initialize consultation session for patient
  useEffect(() => {
    if (user?.role === 'patient' && !currentSession && user.userId) {
      // Use userId (Cognito sub) as the standard patient identifier
      startNewSession(user.userId);
    }
  }, [user, currentSession, startNewSession]);

  // Load first video on mount or step change
  useEffect(() => {
    const currentStep = steps.find(step => step.id === currentStepId);
    if (currentStep && currentStep.videos.length > 0 && !currentVideoId) {
      // Load first video of current step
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
    // Match video index to question index (1-based)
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
        // Step 1 is always accessible
        if (step.id === 1) {
          return { ...step, isAccessible: true };
        }

        // Check if previous step's videos are all completed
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
   * All videos in current step must be completed
   */
  const canProgressToNextStep = useMemo(() => {
    const nextStepId = currentStepId + 1;
    if (nextStepId > 5) return false; // No more steps

    // Check if ALL videos in current step are completed
    return currentStep.videos.every(video => completedVideos.has(video.id));
  }, [currentStepId, currentStep, completedVideos]);

  /**
   * Handle step navigation click
   */
  const handleStepClick = useCallback((stepId: number) => {
    const targetStep = steps.find(step => step.id === stepId);

    // Allow access if:
    // 1. Going back to previous step
    // 2. Step is marked as accessible
    // 3. It's the current step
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

    // Load first video of new step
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
   * Handle video progress update (timeupdate event)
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
   * Handle video completion (95%+ threshold)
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

  return (
    <div className="h-full flex flex-col md:flex-row gap-4 bg-gradient-to-br from-slate-50 to-slate-100 p-4">
      {/* Left Panel - Video Player (70% width on desktop) */}
      <div className="flex-1 md:w-[70%] flex flex-col gap-4">
        {/* Current Step Info */}
        <div className="bg-white rounded-lg p-4 shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">{currentStep.id}</span>
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-slate-800">{currentStep.title}</h3>
              <p className="text-sm text-slate-600">{currentStep.description}</p>
            </div>
          </div>
        </div>

        {/* Video Player - Main Area */}
        {currentVideo && (
          <div className="flex-1 bg-white rounded-lg shadow-xl overflow-hidden flex flex-col min-h-0">
            <div className="p-4 border-b border-slate-200">
              <h3 className="text-lg font-semibold text-slate-800">
                {currentVideo.title}
              </h3>
              <p className="text-sm text-slate-600">
                영상 {currentVideo.videoIndex} / {currentStep.videos.length}
              </p>
            </div>

            {/* Video Player */}
            <div className="flex-shrink-0 bg-black">
              <VideoPlayerSequential
                videoId={currentVideo.id}
                videoUrl={currentVideo.videoUrl}
                stepId={currentVideo.stepId}
                onProgress={handleVideoProgress}
                onCompleted={handleVideoCompleted}
                className="w-full"
              />
            </div>

            {/* Video Script/Content */}
            {currentVideoScript && (
              <div className="flex-1 overflow-y-auto p-4 bg-slate-50">
                <h4 className="text-sm font-semibold text-slate-700 mb-2">📝 영상 내용</h4>
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {currentVideoScript}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Instructions */}
        <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
          <p className="text-sm text-blue-800">
            <strong>안내:</strong> 각 영상을 95% 이상 시청해야 다음 영상을 볼 수 있습니다.
            모든 영상을 완료하면 다음 단계로 진행할 수 있습니다.
          </p>
        </div>
      </div>

      {/* Right Panel - Navigation & Video Selector (30% width on desktop) */}
      <div className="md:w-[30%] flex flex-col gap-4">
        {/* Step Navigation Header */}
        <div className="bg-white rounded-lg p-4 shadow-md">
          <h2 className="text-lg font-bold text-slate-800 mb-3">단계별 상담 (영상)</h2>

          {/* Step Indicators */}
          <div className="flex items-center justify-center gap-2 mb-3">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <button
                  onClick={() => handleStepClick(step.id)}
                  disabled={!(step.isAccessible || step.id <= currentStepId)}
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-200 ${
                    step.isCompleted
                      ? 'bg-gradient-to-r from-green-500 to-green-600 text-white'
                      : step.id === currentStepId
                      ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white ring-2 ring-blue-300'
                      : (step.isAccessible || step.id <= currentStepId)
                      ? 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  }`}
                  title={step.title}
                >
                  {step.isCompleted ? '✓' : step.id}
                </button>
                {index < steps.length - 1 && (
                  <div className="w-6 h-0.5 bg-slate-300 mx-1"></div>
                )}
              </div>
            ))}
          </div>

          {/* Navigation Controls */}
          <div className="flex gap-2">
            <button
              onClick={handlePrevStep}
              disabled={currentStepId <= 1}
              className={`flex-1 py-2 px-3 rounded-lg font-medium transition-all duration-200 text-sm ${
                currentStepId <= 1
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
              }`}
            >
              이전
            </button>
            <button
              onClick={handleNextStep}
              disabled={!canProgressToNextStep}
              title={getNextButtonTooltip}
              className={`flex-1 py-2 px-3 rounded-lg font-medium transition-all duration-200 text-sm ${
                !canProgressToNextStep
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white hover:from-blue-600 hover:to-cyan-600'
              }`}
            >
              다음
            </button>
          </div>
        </div>

        {/* Video Selector */}
        <div className="flex-1 bg-white rounded-lg shadow-md overflow-hidden flex flex-col min-h-0">
          <div className="p-3 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-slate-800">영상 목록</h3>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            <VideoSelector
              videos={currentStep.videos}
              currentVideoId={currentVideoId}
              completedVideos={completedVideos}
              onVideoSelect={handleVideoSelect}
            />
          </div>
        </div>

        {/* Progress Bar */}
        <div className="bg-white rounded-lg p-3 shadow-md">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-slate-600">전체 진행률</span>
            <span className="font-semibold text-slate-800">
              {completedVideos.size} / {steps.reduce((acc, step) => acc + step.videos.length, 0)} 영상 완료
            </span>
          </div>
          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 transition-all duration-500"
              style={{
                width: `${(completedVideos.size / steps.reduce((acc, step) => acc + step.videos.length, 0)) * 100}%`
              }}
            ></div>
          </div>
        </div>
      </div>
    </div>
  );
};
