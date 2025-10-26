/**
 * VideoSelector Component
 *
 * Displays video cards with accessibility control
 * - Shows locked/available/playing/completed states
 * - Enforces sequential access (previous video must be 95%+ complete)
 * - Visual feedback for each state
 * - Prevents clicking on locked videos
 */

'use client';

import React, { useMemo } from 'react';
import { VideoSelectorProps, VideoItem } from './types';

export const VideoSelector: React.FC<VideoSelectorProps> = ({
  videos,
  currentVideoId,
  completedVideos,
  onVideoSelect
}) => {
  /**
   * Determine if a video is accessible
   * Rule: First video (index 1) is always accessible
   * Rule: Other videos require previous video to be completed (95%+)
   */
  const canAccessVideo = useMemo(() => {
    return (video: VideoItem): boolean => {
      // First video in step is always accessible
      if (video.videoIndex === 1) return true;

      // Check if previous video is completed
      const previousVideoId = `step-${video.stepId}-video-${video.videoIndex - 1}`;
      return completedVideos.has(previousVideoId);
    };
  }, [completedVideos]);

  /**
   * Get visual state for a video card
   */
  const getVideoState = (video: VideoItem) => {
    const isPlaying = currentVideoId === video.id;
    const isCompleted = completedVideos.has(video.id);
    const isAccessible = canAccessVideo(video);
    const isLocked = !isAccessible;

    return { isPlaying, isCompleted, isAccessible, isLocked };
  };

  /**
   * Handle video card click
   */
  const handleVideoClick = (video: VideoItem) => {
    const { isAccessible } = getVideoState(video);
    if (isAccessible) {
      onVideoSelect(video.id);
    }
  };

  /**
   * Format duration in MM:SS
   */
  const formatDuration = (seconds: number): string => {
    if (seconds === 0) return '--:--';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-2">
      <div className="text-sm font-medium text-slate-600 mb-3">
        이 단계의 영상 ({videos.length}개)
      </div>

      <div className="space-y-2">
        {videos.map((video) => {
          const { isPlaying, isCompleted, isAccessible, isLocked } = getVideoState(video);

          return (
            <button
              key={video.id}
              onClick={() => handleVideoClick(video)}
              disabled={isLocked}
              className={`w-full text-left p-3 rounded-lg transition-all duration-200 border-2 ${
                isLocked
                  ? 'bg-slate-100 border-slate-200 cursor-not-allowed opacity-60'
                  : isPlaying
                  ? 'bg-blue-50 border-blue-400 ring-2 ring-blue-200'
                  : isCompleted
                  ? 'bg-green-50 border-green-300 hover:bg-green-100'
                  : 'bg-white border-slate-300 hover:bg-slate-50 hover:border-blue-300'
              }`}
              title={
                isLocked
                  ? '이전 영상을 먼저 시청하세요'
                  : isCompleted
                  ? '완료됨 - 다시 시청 가능'
                  : '클릭하여 시청'
              }
            >
              <div className="flex items-center gap-3">
                {/* Video Icon/Status */}
                <div
                  className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${
                    isLocked
                      ? 'bg-slate-200 text-slate-400'
                      : isPlaying
                      ? 'bg-blue-500 text-white'
                      : isCompleted
                      ? 'bg-green-500 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {isLocked ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                      />
                    </svg>
                  ) : isPlaying ? (
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  ) : isCompleted ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  )}
                </div>

                {/* Video Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded ${
                        isLocked
                          ? 'bg-slate-200 text-slate-500'
                          : isPlaying
                          ? 'bg-blue-500 text-white'
                          : isCompleted
                          ? 'bg-green-500 text-white'
                          : 'bg-slate-300 text-slate-700'
                      }`}
                    >
                      영상 {video.videoIndex}
                    </span>
                    {isPlaying && (
                      <span className="text-xs text-blue-600 font-medium">재생 중</span>
                    )}
                    {isCompleted && !isPlaying && (
                      <span className="text-xs text-green-600 font-medium">완료</span>
                    )}
                  </div>
                  <h4
                    className={`font-medium text-sm mb-1 ${
                      isLocked ? 'text-slate-400' : isPlaying ? 'text-blue-700' : 'text-slate-700'
                    }`}
                  >
                    {video.title}
                  </h4>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs ${
                        isLocked ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      {formatDuration(video.duration)}
                    </span>
                    {video.watchPercentage > 0 && video.watchPercentage < 95 && (
                      <div className="flex items-center gap-1">
                        <div className="w-16 h-1 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-500 transition-all"
                            style={{ width: `${video.watchPercentage}%` }}
                          ></div>
                        </div>
                        <span className="text-xs text-slate-500">
                          {Math.round(video.watchPercentage)}%
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Lock Icon (for locked videos) */}
                {isLocked && (
                  <div className="flex-shrink-0 text-slate-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                      />
                    </svg>
                  </div>
                )}
              </div>

              {/* Lock Message */}
              {isLocked && (
                <div className="mt-2 pt-2 border-t border-slate-200">
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    이전 영상을 먼저 시청하세요
                  </p>
                </div>
              )}

              {/* Completion Badge */}
              {isCompleted && !isPlaying && (
                <div className="mt-2 pt-2 border-t border-green-200">
                  <p className="text-xs text-green-600 flex items-center gap-1 font-medium">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    시청 완료 - 다시 보기 가능
                  </p>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Progress Summary */}
      <div className="mt-4 p-3 bg-slate-50 rounded-lg border border-slate-200">
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-600">시청 진행률</span>
          <span className="font-semibold text-slate-800">
            {completedVideos.size} / {videos.length} 완료
          </span>
        </div>
        <div className="mt-2 w-full h-2 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 transition-all duration-500"
            style={{ width: `${(completedVideos.size / videos.length) * 100}%` }}
          ></div>
        </div>
      </div>
    </div>
  );
};
