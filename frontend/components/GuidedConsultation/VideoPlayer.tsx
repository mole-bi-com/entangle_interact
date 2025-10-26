/**
 * VideoPlayer Component (Legacy - kept for backward compatibility)
 *
 * DEPRECATED: Use VideoPlayerSequential for new video-based system
 * This file is kept for compatibility with old question-based system
 */

'use client';

import { useState, useRef, useEffect } from 'react';
import { CheckCircle } from 'lucide-react';

interface VideoPlayerProps {
  stepId: number;
  videoUrl: string;
  onVideoEnd?: () => void;
  className?: string;
}

/**
 * Legacy video player component
 * For new implementations, use VideoPlayerSequential instead
 */
export function VideoPlayer({ stepId, videoUrl, onVideoEnd, className = '' }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showCompleteGuide, setShowCompleteGuide] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Track video time updates
    const handleTimeUpdate = () => {
      const current = video.currentTime;
      const duration = video.duration;

      if (duration > 0) {
        const percentage = (current / duration) * 100;

        // Mark as completed at 80% (legacy threshold)
        if (percentage >= 80 && !isCompleted) {
          setIsCompleted(true);
        }
      }
    };

    // Handle video end
    const handleEnded = () => {
      setIsCompleted(true);
      setShowCompleteGuide(true);
      setIsPlaying(false);
      onVideoEnd?.();
    };

    // Handle play/pause
    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
    };
  }, [stepId, isPlaying, isCompleted, onVideoEnd]);

  const handleCloseGuide = () => {
    setShowCompleteGuide(false);
  };

  return (
    <div className={`relative ${className}`}>
      <video
        ref={videoRef}
        src={videoUrl}
        controls
        controlsList="nodownload"
        className="w-full rounded-lg shadow-lg"
        playsInline
      >
        <source src={videoUrl} type="video/mp4" />
        Your browser does not support the video tag.
      </video>

      {/* Video completion indicator */}
      {isCompleted && !showCompleteGuide && (
        <div className="absolute top-4 right-4 bg-green-500 text-white px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-2">
          <CheckCircle className="w-4 h-4" />
          시청 완료
        </div>
      )}

      {/* Video completion guide overlay */}
      {showCompleteGuide && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-lg backdrop-blur-sm z-10">
          <div className="bg-white p-8 rounded-2xl shadow-2xl text-center max-w-md mx-4 animate-fade-in">
            <div className="text-6xl mb-4">✅</div>
            <h3 className="text-2xl font-bold text-gray-900 mb-3">
              영상 시청 완료!
            </h3>
            <p className="text-gray-600 mb-6 leading-relaxed">
              이제 아래 질문들을 확인하고<br />
              궁금한 내용을 AI에게 질문해보세요
            </p>
            <button
              onClick={handleCloseGuide}
              className="w-full px-6 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-lg hover:from-blue-600 hover:to-cyan-600 transition-all font-semibold shadow-lg"
            >
              확인
            </button>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}
