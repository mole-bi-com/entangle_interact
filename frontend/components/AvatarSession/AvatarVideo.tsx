import React, { forwardRef, useEffect, useRef, useState } from "react";

// HeyGen imports - COMMENTED OUT for pure video implementation
/*
import { useStreamingAvatarSession } from "../logic/useStreamingAvatarSession";
import { StreamingAvatarSessionState } from "../logic";
*/

interface AvatarVideoProps {
  guidedVideoSrc?: string;
  showGuidedVideo?: boolean;
  onVideoEnd?: () => void;
  onVideoProgress?: (progress: number) => void; // Progress percentage (0-100)
  onVideoCompleted?: (videoId: string) => void; // Called when video reaches 95%+
  videoId?: string; // Unique identifier for the video
}

export const AvatarVideo = forwardRef<HTMLVideoElement, AvatarVideoProps>(
  ({ guidedVideoSrc, showGuidedVideo, onVideoEnd, onVideoProgress, onVideoCompleted, videoId }, ref) => {
    // HeyGen session state - COMMENTED OUT for pure video implementation
    /*
    const { sessionState } = useStreamingAvatarSession();
    const isLoaded = sessionState === StreamingAvatarSessionState.CONNECTED;
    */

    // For video-only system, always consider loaded
    const isLoaded = true;

    // Track completion status
    const [hasMarkedComplete, setHasMarkedComplete] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);

    // Reset completion tracking when video changes
    useEffect(() => {
      setHasMarkedComplete(false);
    }, [guidedVideoSrc, videoId]);

    // Video progress tracking
    const handleTimeUpdate = (e: React.SyntheticEvent<HTMLVideoElement>) => {
      const video = e.currentTarget;
      const currentTime = video.currentTime;
      const duration = video.duration;

      if (duration > 0) {
        const progress = (currentTime / duration) * 100;

        // Report progress to parent
        if (onVideoProgress) {
          onVideoProgress(progress);
        }

        // Mark as completed at 95% threshold
        if (progress >= 95 && !hasMarkedComplete && videoId && onVideoCompleted) {
          console.log("[DEBUG AvatarVideo] Video 95% complete, marking as completed:", videoId);
          setHasMarkedComplete(true);
          onVideoCompleted(videoId);
        }
      }
    };

    // Show guided consultation video if available
    if (showGuidedVideo && guidedVideoSrc) {
      console.log("[DEBUG AvatarVideo] 가이드 비디오 표시 중");
      console.log("[DEBUG AvatarVideo] 비디오 경로:", guidedVideoSrc);
      console.log("[DEBUG AvatarVideo] 비디오 ID:", videoId);

      return (
        <>
          <video
            ref={videoRef}
            key={guidedVideoSrc} // Force re-render when video source changes
            autoPlay
            playsInline
            controls
            onEnded={onVideoEnd}
            onTimeUpdate={handleTimeUpdate}
            onError={(e) => {
              console.error("[DEBUG AvatarVideo] 비디오 로드 오류:", e);
            }}
            onLoadStart={() => {
              console.log("[DEBUG AvatarVideo] 비디오 로드 시작");
            }}
            onCanPlay={() => {
              console.log("[DEBUG AvatarVideo] 비디오 재생 준비 완료");
            }}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "contain",
            }}
          >
            <source src={guidedVideoSrc} type="video/mp4" />
            <track kind="captions" />
            Your browser does not support the video tag.
          </video>
        </>
      );
    }

    // Show avatar video stream
    return (
      <>
        <video
          ref={ref}
          autoPlay
          playsInline
          style={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
          }}
        >
          <track kind="captions" />
        </video>
        {!isLoaded && (
          <div className="w-full h-full flex items-center justify-center absolute top-0 left-0">
            Loading...
          </div>
        )}
      </>
    );
  }
);
AvatarVideo.displayName = "AvatarVideo";
