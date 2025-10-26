/**
 * Split Panel Components for Guided Consultation
 *
 * These components allow GuidedConsultationTabView logic to be rendered
 * in separate left (video) and right (navigation) panels within InteractiveAvatar
 */

'use client';

import React from 'react';
import { StepData, VideoItem } from './types';
import { VideoPlayerSequential } from './VideoPlayerSequential';
import { VideoSelector } from './VideoSelector';

/**
 * Left Panel - Video Player and Content
 */
interface LeftPanelProps {
  currentStep: StepData;
  currentVideo: VideoItem | null;
  currentVideoScript: string | null;
  onVideoProgress: (percentage: number) => void;
  onVideoCompleted: (videoId: string, stepId: number, percentage: number) => void;
}

export const GuidedConsultationLeftPanel: React.FC<LeftPanelProps> = ({
  currentStep,
  currentVideo,
  currentVideoScript,
  onVideoProgress,
  onVideoCompleted
}) => {
  return (
    <div className="h-full flex flex-col gap-4">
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
              onProgress={onVideoProgress}
              onCompleted={onVideoCompleted}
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
  );
};

/**
 * Right Panel - Navigation and Video Selector
 */
interface RightPanelProps {
  steps: StepData[];
  currentStepId: number;
  currentVideoId: string | null;
  completedVideos: Set<string>;
  canProgressToNextStep: boolean;
  onStepClick: (stepId: number) => void;
  onPrevStep: () => void;
  onNextStep: () => void;
  onVideoSelect: (videoId: string) => void;
  getNextButtonTooltip: string;
}

export const GuidedConsultationRightPanel: React.FC<RightPanelProps> = ({
  steps,
  currentStepId,
  currentVideoId,
  completedVideos,
  canProgressToNextStep,
  onStepClick,
  onPrevStep,
  onNextStep,
  onVideoSelect,
  getNextButtonTooltip
}) => {
  const currentStep = steps.find(step => step.id === currentStepId) || steps[0];

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Step Navigation Header */}
      <div className="bg-white rounded-lg p-4 shadow-md">
        <h2 className="text-lg font-bold text-slate-800 mb-3">단계별 상담 (영상)</h2>

        {/* Step Indicators */}
        <div className="flex items-center justify-center gap-2 mb-3">
          {steps.map((step, index) => (
            <div key={step.id} className="flex items-center">
              <button
                onClick={() => onStepClick(step.id)}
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
            onClick={onPrevStep}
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
            onClick={onNextStep}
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
            onVideoSelect={onVideoSelect}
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
  );
};
