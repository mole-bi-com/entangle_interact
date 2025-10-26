/**
 * VideoPlayerSequential Component
 *
 * HTML5 video player with strict 95% completion tracking
 * - Tracks watch progress with timeupdate event
 * - Marks complete at 95% threshold
 * - Shows completion indicator
 * - Handles replay without resetting completion
 */

'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { VideoPlayerProps } from './types';

export const VideoPlayerSequential: React.FC<VideoPlayerProps> = ({
  videoId,
  videoUrl,
  stepId,
  onProgress,
  onCompleted,
  className = ''
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hasTriggeredCompletion, setHasTriggeredCompletion] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  /**
   * Reset completion state when video changes
   */
  useEffect(() => {
    setHasTriggeredCompletion(false);
    setCurrentTime(0);
    setIsLoading(true);
    setHasError(false);
  }, [videoId]);

  /**
   * Handle video time updates - PRIMARY completion detection
   * Triggers at 95% watch percentage
   */
  const handleTimeUpdate = useCallback((e: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = e.currentTarget;
    const current = video.currentTime;
    const total = video.duration;

    setCurrentTime(current);

    if (total > 0) {
      const percentage = (current / total) * 100;

      // Update progress
      onProgress(percentage);

      // Mark complete at 95% threshold
      if (percentage >= 95 && !hasTriggeredCompletion) {
        setHasTriggeredCompletion(true);
        onCompleted(videoId, stepId, percentage);
      }
    }
  }, [videoId, stepId, hasTriggeredCompletion, onProgress, onCompleted]);

  /**
   * Handle video end - FALLBACK completion detection
   */
  const handleEnded = useCallback(() => {
    if (!hasTriggeredCompletion) {
      setHasTriggeredCompletion(true);
      onCompleted(videoId, stepId, 100);
    }
    setIsPlaying(false);
  }, [videoId, stepId, hasTriggeredCompletion, onCompleted]);

  /**
   * Handle video metadata loaded
   */
  const handleLoadedMetadata = useCallback((e: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = e.currentTarget;
    setDuration(video.duration);
    setIsLoading(false);
  }, []);

  /**
   * Handle video play/pause events
   */
  const handlePlay = useCallback(() => {
    setIsPlaying(true);
  }, []);

  const handlePause = useCallback(() => {
    setIsPlaying(false);
  }, []);

  /**
   * Handle video loading errors
   */
  const handleError = useCallback(() => {
    setHasError(true);
    setIsLoading(false);
  }, []);

  /**
   * Retry loading video after error
   */
  const handleRetry = useCallback(() => {
    setHasError(false);
    setIsLoading(true);
    if (videoRef.current) {
      videoRef.current.load();
    }
  }, []);

  /**
   * Format time in MM:SS format
   */
  const formatTime = (seconds: number): string => {
    if (!isFinite(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Attach event listeners
    video.addEventListener('timeupdate', handleTimeUpdate as any);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('loadedmetadata', handleLoadedMetadata as any);
    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('error', handleError);

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate as any);
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata as any);
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('error', handleError);
    };
  }, [handleTimeUpdate, handleEnded, handleLoadedMetadata, handlePlay, handlePause, handleError]);

  return (
    <div className={`relative bg-slate-900 rounded-lg overflow-hidden ${className}`}>
      {/* Loading State */}
      {isLoading && !hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-800 z-10">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-3"></div>
            <p className="text-white text-sm">영상을 불러오는 중...</p>
          </div>
        </div>
      )}

      {/* Error State */}
      {hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-800 z-10">
          <div className="text-center px-4">
            <div className="text-red-500 text-5xl mb-4">⚠️</div>
            <p className="text-white text-lg font-semibold mb-2">영상을 불러올 수 없습니다</p>
            <p className="text-slate-300 text-sm mb-4">
              네트워크 연결을 확인하고 다시 시도해주세요
            </p>
            <button
              onClick={handleRetry}
              className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
            >
              다시 시도
            </button>
          </div>
        </div>
      )}

      {/* Video Element */}
      <video
        ref={videoRef}
        src={videoUrl}
        controls
        controlsList="nodownload"
        className="w-full aspect-video"
        playsInline
        preload="metadata"
      >
        <source src={videoUrl} type="video/mp4" />
        브라우저가 비디오 재생을 지원하지 않습니다.
      </video>

      {/* Completion Badge */}
      {hasTriggeredCompletion && (
        <div className="absolute top-4 right-4 bg-green-500 text-white px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-2 shadow-lg">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          시청 완료
        </div>
      )}

      {/* Time Display */}
      {!isLoading && !hasError && duration > 0 && (
        <div className="absolute bottom-16 right-4 bg-black/60 text-white px-3 py-1 rounded text-xs font-mono backdrop-blur-sm">
          {formatTime(currentTime)} / {formatTime(duration)}
        </div>
      )}

      {/* Playing Indicator */}
      {isPlaying && !hasTriggeredCompletion && (
        <div className="absolute top-4 left-4 bg-blue-500 text-white px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-2">
          <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
          재생 중
        </div>
      )}
    </div>
  );
};
