// HeyGen SDK imports - COMMENTED OUT for pure video implementation
/*
import {
  AvatarQuality,
  StreamingEvents,
  VoiceChatTransport,
  VoiceEmotion,
  StartAvatarRequest,
  STTProvider,
  ElevenLabsModel,
} from "@heygen/streaming-avatar";
*/
import { useEffect, useRef, useState } from "react";
import { useMemoizedFn, useUnmount } from "ahooks";

import { AvatarVideo } from "./AvatarSession/AvatarVideo";
// import { useStreamingAvatarSession } from "./logic/useStreamingAvatarSession";
// Removed AvatarControls import as we're removing chat interface
// import { AvatarControls } from "./AvatarSession/AvatarControls";
// import { useVoiceChat } from "./logic/useVoiceChat";
// import { StreamingAvatarProvider, StreamingAvatarSessionState, useStreamingAvatarContext } from "./logic/context";
import { MessageHistory } from "./AvatarSession/MessageHistory";
// import { useTextChat } from "./logic/useTextChat";
import { AVATAR_CONFIG } from "@/app/config/avatar.config";
import { GuidedConsultation } from "./GuidedConsultation";
import { GuidedConsultationTabView } from "./GuidedConsultation";
import { GuidedConsultationLeftPanel, GuidedConsultationRightPanel } from "./GuidedConsultation/SplitPanels";
import { useGuidedConsultation } from "./GuidedConsultation/useGuidedConsultation";
import { AvatarResponsePanelSimple } from "./AvatarSession/AvatarResponsePanelSimple";
import { stepData } from "./GuidedConsultation/stepData";
import useAuthStore from "@/stores/authStore";
import { useConsultationStore } from "@/stores/consultationStore";
import { useToastStore } from "@/stores/toastStore";
import * as consultationApi from "@/lib/api/consultationApi";

// HeyGen configuration - COMMENTED OUT for pure video implementation
/*
const DEFAULT_CONFIG: StartAvatarRequest = {
  quality: AvatarQuality.High,
  avatarName: AVATAR_CONFIG.avatar.avatarId,
  knowledgeBase: "", // 동적으로 로드됨
  knowledgeId: undefined,
  voice: {
    rate: AVATAR_CONFIG.avatar.voice.speed,
    emotion: VoiceEmotion.SERIOUS,
    model: ElevenLabsModel.eleven_multilingual_v2,
  },
  language: AVATAR_CONFIG.avatar.language,
  voiceChatTransport: VoiceChatTransport.WEBSOCKET,
  sttSettings: {
    provider: STTProvider.DEEPGRAM,
  },
};
*/

// Video-only session states
enum VideoSessionState {
  INACTIVE = "inactive",
  ACTIVE = "active"
}

// Create a mapping of questions to answers from stepData
const createAnswerMapping = (): Record<string, string> => {
  const mapping: Record<string, string> = {};

  stepData.forEach(step => {
    step.questions.forEach(questionItem => {
      mapping[questionItem.question] = questionItem.content;
    });
  });

  return mapping;
};

// Use stepData content for answers
const STEP_DATA_ANSWERS = createAnswerMapping();

function InteractiveAvatar() {
  // HeyGen hooks - COMMENTED OUT for pure video implementation
  /*
  const { initAvatar, startAvatar, stopAvatar, sessionState, stream } =
    useStreamingAvatarSession();
  const { sendMessage } = useTextChat();
  const { isAvatarTalking } = useStreamingAvatarContext(); // Use HeyGen SDK's avatar talking state
  */

  // Video-only state management
  const [sessionState, setSessionState] = useState<VideoSessionState>(VideoSessionState.INACTIVE);
  const [isAvatarTalking, setIsAvatarTalking] = useState(false);

  const [selectedTab, setSelectedTab] = useState<"chat" | "guided">("guided");
  const [showAvatarInPanel, setShowAvatarInPanel] = useState(false); // Show avatar in left panel
  const [currentQuestion, setCurrentQuestion] = useState<string | null>(null); // Current question being asked
  const [currentAnswer, setCurrentAnswer] = useState<string | null>(null); // Current answer from avatar
  const [isResponseComplete, setIsResponseComplete] = useState(false); // Whether avatar response is complete
  const [isGuidedConsultationComplete, setIsGuidedConsultationComplete] = useState(true); // Track if all guided consultation steps are completed - temporarily set to true for testing
  const [currentGuidedStep, setCurrentGuidedStep] = useState<number>(1); // Track current guided consultation step
  const [showGuidedVideo, setShowGuidedVideo] = useState(false); // Show guided consultation video
  const [currentVideoPart, setCurrentVideoPart] = useState<number>(1); // Track current video part for multi-part steps
  const [isVideoSystemConfigured, setIsVideoSystemConfigured] = useState<boolean>(true); // Video system is always configured

  // Guided consultation state management
  const guidedConsultation = useGuidedConsultation();

  const qaHistory = useConsultationStore(state => state.currentSession?.qaHistory ?? []);
  const latestTranscriptFromHistory = qaHistory.length > 0 ? qaHistory[qaHistory.length - 1] : null;
  const activeTranscript = currentAnswer && currentAnswer.trim().length > 0 && currentQuestion
    ? { questionText: currentQuestion, answerText: currentAnswer as string }
    : null;
  const transcriptQuestion = activeTranscript?.questionText ?? latestTranscriptFromHistory?.questionText ?? null;
  const transcriptAnswer = activeTranscript?.answerText ?? latestTranscriptFromHistory?.answerText ?? null;
  const transcriptHistoryList = qaHistory
    .slice(0, activeTranscript ? qaHistory.length : Math.max(qaHistory.length - 1, 0))
    .slice(-4)
    .reverse();

  // const config = DEFAULT_CONFIG; // Commented out for video-only implementation

  // Function to get video source based on step and part - EXTENDED for steps 3-5
  const getVideoSrc = (step: number, part: number = 1): string => {
    switch (step) {
      case 1:
        return "/videos/guided-consultation/step-1-info.mp4";
      case 2:
        return `/videos/guided-consultation/step-2-process-part${part}.mp4`;
      case 3:
        return `/videos/guided-consultation/step-3-iol-part${part}.mp4`;
      case 4:
        return `/videos/guided-consultation/step-4-recovery-part${part}.mp4`;
      case 5:
        return "/videos/guided-consultation/step-5-complications.mp4";
      default:
        return "";
    }
  };

  // Function to get unique video ID based on step and part
  const getVideoId = (step: number, part: number = 1): string => {
    return `step-${step}-part-${part}`;
  };

  const mediaStream = useRef<HTMLVideoElement>(null);

  // HeyGen token fetch - COMMENTED OUT for pure video implementation
  /*
  async function fetchAccessToken() {
    try {
      const response = await fetch("/api/get-access-token", {
        method: "POST",
      });

      if (!response.ok) {
        console.warn(`API ${response.status} error - HeyGen API credentials not configured`);
        return null; // Return null instead of mock token
      }

      const token = await response.text();
      console.log("Access Token:", token);
      return token;
    } catch (error) {
      console.error("Error fetching access token:", error);
      return null; // Return null instead of mock token
    }
  }
  */

  // HeyGen session start - COMMENTED OUT for pure video implementation
  /*
  const startSessionV2 = useMemoizedFn(async () => {
    try {
      const token = await fetchAccessToken();

      if (!token) {
        console.warn("HeyGen API credentials not available. Please configure HEYGEN_API_KEY environment variable.");
        setIsHeyGenConfigured(false);
        return;
      }

      await startAvatar(config, token);
    } catch (error) {
      console.error("Error starting avatar session:", error);
      setIsHeyGenConfigured(false);
    }
  });
  */

  // Video-only session start with backend session creation
  const startVideoSession = useMemoizedFn(async () => {
    console.log("[DEBUG] Starting video-only consultation session");

    // 1. Get patient info from auth store
    const { user } = useAuthStore.getState();
    if (!user) {
      console.error('[ERROR] User is not authenticated');
      useToastStore.getState().addToast('로그인이 필요합니다.', 'error');
      return;
    }

    if (user.role !== 'patient') {
      console.error('[ERROR] User is not a patient, role:', user.role);
      useToastStore.getState().addToast('환자만 상담을 시작할 수 있습니다.', 'error');
      return;
    }

    try {
      // 2. Create backend session
      const patientId = user.userId; // Cognito userId
      const doctorId = user.assignedDoctorId; // Optional

      console.log('[DEBUG] Creating backend session for patient:', patientId);

      const newSession = await useConsultationStore.getState().startNewSession(patientId, doctorId);

      console.log('[SUCCESS] Backend session created:', newSession.sessionId);
      useToastStore.getState().addToast('상담 세션이 시작되었습니다.', 'success');

      // 3. Update local UI state
      setSessionState(VideoSessionState.ACTIVE);
    } catch (error: any) {
      console.error('[ERROR] Failed to create backend session:', error);
      useToastStore.getState().addToast('상담 세션 생성에 실패했습니다. 다시 시도해주세요.', 'error');
    }
  });

  const handleGuidedQuestionClick = (question: string) => {
    // Avatar talking check not needed for video-only system
    console.log("[DEBUG] 가이드 질문 클릭:", question);

    // Find which step this question belongs to and handle accordingly
    const step1QuestionsData = stepData[0]?.questions;
    const step2QuestionsData = stepData[1]?.questions;
    const step3QuestionsData = stepData[2]?.questions;
    const step4QuestionsData = stepData[3]?.questions;
    const step5QuestionsData = stepData[4]?.questions;

    const step1Question = step1QuestionsData?.find(q => q.question === question);
    const step2Question = step2QuestionsData?.find(q => q.question === question);
    const step3Question = step3QuestionsData?.find(q => q.question === question);
    const step4Question = step4QuestionsData?.find(q => q.question === question);
    const step5Question = step5QuestionsData?.find(q => q.question === question);

    // Handle Step 1 questions
    if (step1Question) {
      setCurrentGuidedStep(1);
      setCurrentVideoPart(1);
      setShowGuidedVideo(true);
      setShowAvatarInPanel(true);
      setCurrentQuestion(question);
      setCurrentAnswer(step1Question.content);
      setIsResponseComplete(true);

      console.log("[DEBUG] 1단계 정보개요 비디오 재생");
      console.log("[DEBUG] 비디오 경로:", getVideoSrc(1, 1));
      return;
    }

    // Handle Step 2 questions with specific video parts
    if (step2Question) {
      let videoPart = 1; // default

      switch (question) {
        case "백내장 수술은 어떻게 진행되나요?":
          videoPart = 1;
          break;
        case "백내장 수술시간은 어느정도 되나요?":
          videoPart = 2;
          break;
        case "백내장 수술 시 마취는 어떠한 방식으로 하나요?":
          videoPart = 3;
          break;
        default:
          videoPart = 1;
      }

      setCurrentGuidedStep(2);
      setCurrentVideoPart(videoPart);
      setShowGuidedVideo(true);
      setShowAvatarInPanel(true);
      setCurrentQuestion(question);
      setCurrentAnswer(step2Question.content);
      setIsResponseComplete(true);

      console.log(`[DEBUG] 2단계 수술과정이해 비디오 재생 (파트 ${videoPart})`);
      console.log("[DEBUG] 비디오 경로:", getVideoSrc(2, videoPart));
      return;
    }

    // Handle Step 3 questions (IOL)
    if (step3Question) {
      let videoPart = 1; // default

      // Map specific Step 3 questions to video parts
      switch (question) {
        case "인공수정체 기본 원리":
        case "다초점 인공수정체 (Multifocal)":
          videoPart = 1;
          break;
        case "강화 단초점 인공수정체":
        case "난시교정렌즈 (Toric)와 최종 결정":
          videoPart = 2;
          break;
        default:
          videoPart = 1;
      }

      setCurrentGuidedStep(3);
      setCurrentVideoPart(videoPart);
      setShowGuidedVideo(true);
      setShowAvatarInPanel(true);
      setCurrentQuestion(question);
      setCurrentAnswer(step3Question.content);
      setIsResponseComplete(true);

      console.log(`[DEBUG] 3단계 인공수정체 결정 비디오 재생 (파트 ${videoPart})`);
      console.log("[DEBUG] 비디오 경로:", getVideoSrc(3, videoPart));
      return;
    }

    // Handle Step 4 questions (Recovery)
    if (step4Question) {
      let videoPart = 1; // default

      // Map specific Step 4 questions to video parts
      switch (question) {
        case "백내장 수술 후에는 언제부터 잘 보이게 되나요?":
        case "백내장 수술 이후 일상생활은 언제부터 가능한가요?":
          videoPart = 1;
          break;
        case "백내장 수술 후에는 안약을 얼마나 사용하나요?":
        case "백내장 수술 후에는 병원에 얼마나 자주 와야하나요?":
          videoPart = 2;
          break;
        default:
          videoPart = 1;
      }

      setCurrentGuidedStep(4);
      setCurrentVideoPart(videoPart);
      setShowGuidedVideo(true);
      setShowAvatarInPanel(true);
      setCurrentQuestion(question);
      setCurrentAnswer(step4Question.content);
      setIsResponseComplete(true);

      console.log(`[DEBUG] 4단계 수술 후 시력/일상생활 비디오 재생 (파트 ${videoPart})`);
      console.log("[DEBUG] 비디오 경로:", getVideoSrc(4, videoPart));
      return;
    }

    // Handle Step 5 questions (Complications)
    if (step5Question) {
      setCurrentGuidedStep(5);
      setCurrentVideoPart(1); // Step 5 uses single video
      setShowGuidedVideo(true);
      setShowAvatarInPanel(true);
      setCurrentQuestion(question);
      setCurrentAnswer(step5Question.content);
      setIsResponseComplete(true);

      console.log("[DEBUG] 5단계 합병증과 부작용 비디오 재생");
      console.log("[DEBUG] 비디오 경로:", getVideoSrc(5, 1));
      return;
    }

    // Fallback for unmatched questions (should not happen with stepData)
    console.warn("[DEBUG] 질문이 stepData에서 찾을 수 없음:", question);
    setCurrentQuestion(question);
    setCurrentAnswer("죄송합니다. 해당 질문에 대한 비디오를 찾을 수 없습니다.");
    setIsResponseComplete(true);
    setShowAvatarInPanel(true);
    setShowGuidedVideo(false);
  };

  // Save Q&A to backend after question is clicked
  useEffect(() => {
    if (!currentQuestion || !currentAnswer) return;

    const saveQAToBackend = async () => {
      const { currentSession } = useConsultationStore.getState();

      if (!currentSession || !currentSession.sessionId) {
        console.warn('[WARN] No active session, skipping Q&A save to backend');
        return;
      }

      const sessionId = currentSession.sessionId;
      const stepId = currentGuidedStep.toString();

      try {
        console.log('[DEBUG] Saving Q&A to backend:', { sessionId, question: currentQuestion, stepId });

        // Backend API call
        await consultationApi.addQAToSession(sessionId, currentQuestion, currentAnswer, stepId);

        console.log('[SUCCESS] Q&A saved to backend');

        // Also update Zustand store for local state
        useConsultationStore.getState().addQAInteraction({
          stepId: currentGuidedStep,
          questionId: `q-${Date.now()}`,
          questionText: currentQuestion,
          answerText: currentAnswer,
          answerSource: 'ai',
          askedAt: new Date().toISOString(),
          responseCompletedAt: new Date().toISOString(),
          responseDuration: 0
        });
      } catch (error) {
        console.error('[ERROR] Failed to save Q&A to backend:', error);
        // Don't show error toast to user, just log it
      }
    };

    saveQAToBackend();
  }, [currentQuestion, currentAnswer, currentGuidedStep]);

  const handleNextQuestion = () => {
    console.log("[DEBUG] 다음 질문하기 클릭");
    setShowAvatarInPanel(false);
    setCurrentQuestion(null);
    setCurrentAnswer(null);
    setIsResponseComplete(false);
    setShowGuidedVideo(false);
  };

  // Handle video completion (95% threshold)
  const handleVideoCompleted = (videoId: string) => {
    console.log("[DEBUG] Video completed (95%):", videoId);

    // Save to Zustand store (which will sync to backend)
    useConsultationStore.getState().markVideoCompleted(videoId);

    console.log("[SUCCESS] Video completion saved to store:", videoId);
  };

  const handleVideoEnd = () => {
    console.log("[DEBUG] 비디오 재생 완료");

    // Handle multi-part videos for steps 2, 3, and 4
    if (currentGuidedStep === 2 && currentVideoPart < 3) {
      const nextPart = currentVideoPart + 1;
      setCurrentVideoPart(nextPart);
      setCurrentAnswer(`단계별 상담 2번 수술과정이해 비디오를 재생합니다. (${nextPart}/3)`);
      console.log(`[DEBUG] 2단계 비디오 다음 파트 재생: ${nextPart}/3`);
    } else if (currentGuidedStep === 3 && currentVideoPart < 2) {
      const nextPart = currentVideoPart + 1;
      setCurrentVideoPart(nextPart);
      setCurrentAnswer(`단계별 상담 3번 인공수정체 결정 비디오를 재생합니다. (${nextPart}/2)`);
      console.log(`[DEBUG] 3단계 비디오 다음 파트 재생: ${nextPart}/2`);
    } else if (currentGuidedStep === 4 && currentVideoPart < 2) {
      const nextPart = currentVideoPart + 1;
      setCurrentVideoPart(nextPart);
      setCurrentAnswer(`단계별 상담 4번 수술 후 시력/일상생활 비디오를 재생합니다. (${nextPart}/2)`);
      console.log(`[DEBUG] 4단계 비디오 다음 파트 재생: ${nextPart}/2`);
    } else {
      // Video series completed or single video ended
      console.log("[DEBUG] 비디오 시리즈 완료");
      setIsResponseComplete(true);
    }
  };

  // Video session stop function to replace avatar stop
  const stopVideoSession = () => {
    console.log("[DEBUG] Stopping video consultation session");
    setSessionState(VideoSessionState.INACTIVE);
    setShowAvatarInPanel(false);
    setCurrentQuestion(null);
    setCurrentAnswer(null);
    setIsResponseComplete(false);
    setShowGuidedVideo(false);
  };

  // Check video system configuration on mount - always configured for video-only system
  useEffect(() => {
    setIsVideoSystemConfigured(true);
  }, []);

  // Resume previous session on component mount
  useEffect(() => {
    const resumePreviousSession = async () => {
      const { user } = useAuthStore.getState();

      if (!user || user.role !== 'patient') {
        console.log('[DEBUG] Not a patient, skipping session resume');
        return;
      }

      const patientId = user.userId;
      console.log('[DEBUG] Checking for existing session for patient:', patientId);

      try {
        // Load patient's session history
        await useConsultationStore.getState().loadSessionHistory(patientId);

        // Get the most recent in-progress session
        const { sessionHistory } = useConsultationStore.getState();
        const inProgressSession = sessionHistory.find(s => s.status === 'in_progress');

        if (inProgressSession) {
          console.log('[DEBUG] Found in-progress session:', inProgressSession.sessionId);
          console.log('[DEBUG] Completed steps:', inProgressSession.completedSteps);

          // Resume the session
          await useConsultationStore.getState().resumeSession(inProgressSession.sessionId);

          // Restore UI state
          const lastCompletedStep = Math.max(...inProgressSession.completedSteps, 0);
          const nextStep = lastCompletedStep + 1;

          console.log('[DEBUG] Resuming from step:', nextStep);
          setCurrentGuidedStep(nextStep <= 5 ? nextStep : 5);
          setSessionState(VideoSessionState.ACTIVE);

          useToastStore.getState().addToast(`이전 상담을 이어서 진행합니다 (${nextStep}단계)`, 'info');
        } else {
          console.log('[DEBUG] No in-progress session found');
        }
      } catch (error) {
        console.error('[ERROR] Failed to resume session:', error);
        // Don't show error to user, just start fresh
      }
    };

    resumePreviousSession();
  }, []);

  // NOTE: Do NOT end session on unmount
  // Sessions should persist so patients can resume later
  // Sessions are only ended when explicitly clicking "상담 종료" button

  // HeyGen cleanup - COMMENTED OUT for pure video implementation
  /*
  useUnmount(() => {
    stopAvatar();
  });
  */

  // Video stream handling - NOT NEEDED for pre-recorded videos
  /*
  useEffect(() => {
    if (stream && mediaStream.current) {
      mediaStream.current.srcObject = stream;
      mediaStream.current.onloadedmetadata = () => {
        mediaStream.current!.play();
      };
    }
  }, [mediaStream, stream]);
  */

  return (
    <div className="w-full h-full flex flex-col md:flex-row gap-2 sm:gap-3">
      {/* Left Panel - Avatar Section (70% width) */}
      <div className="h-[60%] md:h-full md:w-[70%] flex flex-col min-h-0">
        {showAvatarInPanel && currentQuestion ? (
          <div className="bg-white rounded-3xl shadow-xl overflow-hidden flex-1 flex flex-col min-h-0">
            <AvatarResponsePanelSimple
              currentQuestion={currentQuestion}
              currentAnswer={currentAnswer}
              isResponseComplete={isResponseComplete}
              onClose={() => {
                setShowAvatarInPanel(false);
                setCurrentQuestion(null);
                setCurrentAnswer(null);
                setIsResponseComplete(false);
                setShowGuidedVideo(false);
              }}
              transcriptHistory={qaHistory}
              // Video props
              guidedVideoSrc={showGuidedVideo ? getVideoSrc(currentGuidedStep, currentVideoPart) : undefined}
              showGuidedVideo={showGuidedVideo}
              onVideoEnd={handleVideoEnd}
              videoId={showGuidedVideo ? getVideoId(currentGuidedStep, currentVideoPart) : undefined}
              onVideoCompleted={handleVideoCompleted}
            />
          </div>
        ) : (
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden flex-1 flex flex-col min-h-0">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-500 via-cyan-500 to-sky-500 p-2 sm:p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="w-6 h-6 sm:w-8 sm:h-8 bg-white/20 backdrop-blur rounded-lg flex items-center justify-center">
                  <svg className="w-4 h-4 sm:w-5 sm:h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                </div>
                <div>
                  <h1 className="text-sm sm:text-base font-bold text-white">Entangle</h1>
                  <p className="text-white/80 text-[10px] sm:text-xs">백내장센터 {AVATAR_CONFIG.doctor.name} {AVATAR_CONFIG.doctor.title}</p>
                </div>
              </div>
              <div className="hidden sm:flex items-center gap-2 text-white/80 text-xs">
                <span className="inline-flex h-2 w-2 rounded-full bg-emerald-300 animate-pulse"></span>
                실시간 자막 준비됨
              </div>
            </div>
          </div>

          <div className="flex-1 flex flex-row min-h-0 bg-white">
            {/* Video Area - Left Side */}
            <div className="relative flex-1 bg-gradient-to-br from-slate-50 to-slate-100 min-h-[240px]">
              {sessionState !== VideoSessionState.INACTIVE || showGuidedVideo || (sessionState === VideoSessionState.ACTIVE && selectedTab === "guided") ? (
                <AvatarVideo
                  ref={mediaStream}
                  guidedVideoSrc={(showGuidedVideo || (sessionState === VideoSessionState.ACTIVE && selectedTab === "guided" && guidedConsultation.currentVideo))
                    ? (guidedConsultation.currentVideo?.videoUrl || getVideoSrc(currentGuidedStep, currentVideoPart))
                    : undefined}
                  showGuidedVideo={showGuidedVideo || (sessionState === VideoSessionState.ACTIVE && selectedTab === "guided")}
                  onVideoEnd={handleVideoEnd}
                  videoId={(showGuidedVideo || (sessionState === VideoSessionState.ACTIVE && selectedTab === "guided"))
                    ? (guidedConsultation.currentVideo?.id || getVideoId(currentGuidedStep, currentVideoPart))
                    : undefined}
                  onVideoCompleted={handleVideoCompleted}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-6">
                  <div className="text-center max-w-sm">
                    <div className="w-28 h-28 sm:w-32 sm:h-32 mx-auto mb-5 bg-gradient-to-br from-blue-100 to-cyan-100 rounded-full flex items-center justify-center">
                      <svg className="w-16 h-16 sm:w-20 sm:h-20 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-slate-800 mb-2">
                      {AVATAR_CONFIG.doctor.name} {AVATAR_CONFIG.doctor.title}
                    </h2>
                    <p className="text-base sm:text-lg text-slate-500">안과 전문의 비디오 상담사</p>
                    <button
                      onClick={() => startVideoSession()}
                      className="mt-5 inline-flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-cyan-500 text-white text-base sm:text-lg font-semibold py-3 px-9 sm:py-3.5 sm:px-12 rounded-xl hover:shadow-lg transition-all duration-200 transform hover:scale-[1.02]"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                      비디오 상담 시작하기
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Transcript Area - Right Side */}
            <div className="w-[36%] flex flex-col border-l border-slate-200 bg-slate-50/70 backdrop-blur-sm">
              <div className="p-4 sm:p-5 border-b border-slate-200 bg-white/70">
                <div className="text-[11px] sm:text-xs font-semibold text-slate-500 uppercase tracking-wider">실시간 자막</div>
                <p className="mt-1 text-xs sm:text-sm text-slate-600">
                  상담 영상의 음성이 텍스트로 자동 전사되어 표시됩니다.
                </p>
              </div>
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
                <section>
                  <div className="rounded-2xl bg-white shadow-inner shadow-slate-200/50 border border-slate-100 p-4">
                    {selectedTab === "guided" && guidedConsultation.currentVideoScript ? (
                      <div className="space-y-3">
                        <p className="text-base sm:text-lg font-semibold text-slate-600">
                          📝 영상 내용
                        </p>
                        <p className="text-2xl sm:text-3xl text-slate-800 leading-relaxed whitespace-pre-wrap font-medium">
                          {guidedConsultation.currentVideoScript}
                        </p>
                      </div>
                    ) : selectedTab === "chat" && transcriptAnswer ? (
                      <div className="space-y-3">
                        {transcriptQuestion && (
                          <p className="text-base sm:text-lg font-semibold text-slate-600">{transcriptQuestion}</p>
                        )}
                        <p className="text-2xl sm:text-3xl text-slate-800 leading-relaxed whitespace-pre-wrap font-medium">
                          {transcriptAnswer}
                        </p>
                      </div>
                    ) : (
                      <p className="text-xl sm:text-2xl text-slate-400">
                        상담 영상을 재생하면 음성 자막이 이 영역에 표시됩니다.
                      </p>
                    )}
                  </div>
                </section>

                {transcriptHistoryList.length > 0 && (
                  <section>
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">이전 상담 기록</div>
                    <ul className="mt-3 space-y-3">
                      {transcriptHistoryList.map(qa => (
                        <li key={qa.id} className="rounded-2xl border border-slate-100 bg-white/80 p-3 sm:p-4">
                          <p className="text-[11px] sm:text-xs text-slate-500 font-medium">{qa.questionText}</p>
                          <p className="mt-2 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{qa.answerText}</p>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            </div>
          </div>
        </div>
        )}
      </div>

      {/* Info Panel - Right Side on tablet/desktop, Bottom on mobile */}
      <div className="h-[40%] md:h-full md:w-[30%] flex flex-col gap-2 sm:gap-3 lg:gap-4 min-h-0">
        {/* Stats Card - Only show when not connected and not in UI test mode */}
        {sessionState === VideoSessionState.INACTIVE && (
          <div className="bg-white rounded-3xl shadow-xl p-3 sm:p-4 md:p-5 lg:p-6">
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl sm:rounded-2xl p-3 sm:p-4">
                <div className="text-3xl sm:text-4xl lg:text-5xl font-bold text-blue-600">24/7</div>
                <div className="text-sm sm:text-base lg:text-lg text-slate-600 mt-0.5 sm:mt-1">상시 상담</div>
              </div>
              <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl sm:rounded-2xl p-3 sm:p-4">
                <div className="text-3xl sm:text-4xl lg:text-5xl font-bold text-green-600">전문의</div>
                <div className="text-sm sm:text-base lg:text-lg text-slate-600 mt-0.5 sm:mt-1">비디오 안과의</div>
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        {sessionState === VideoSessionState.ACTIVE && (
          <div className="bg-white rounded-3xl shadow-xl flex flex-col overflow-hidden flex-1 min-h-0">
            <div className="flex border-b border-slate-200">
              <button
                onClick={() => setSelectedTab("guided")}
                className={`py-2 px-2 sm:py-3 sm:px-3 md:py-4 md:px-4 text-xs sm:text-sm md:text-base lg:text-lg font-medium transition-colors ${
                  !isGuidedConsultationComplete ? 'flex-1' : 'flex-1'
                } ${
                  selectedTab === "guided"
                    ? "bg-gradient-to-r from-blue-500 to-cyan-500 text-white"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                단계별 상담
              </button>
              {isGuidedConsultationComplete && (
                <button
                  onClick={() => setSelectedTab("chat")}
                  className={`flex-1 py-2 px-2 sm:py-3 sm:px-3 md:py-4 md:px-4 text-xs sm:text-sm md:text-base lg:text-lg font-medium transition-colors ${
                    selectedTab === "chat"
                      ? "bg-gradient-to-r from-blue-500 to-cyan-500 text-white"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  대화 기록
                </button>
              )}
            </div>

            {selectedTab === "guided" ? (
              <div className="flex-1 overflow-hidden p-3 sm:p-4">
                <GuidedConsultationRightPanel
                  steps={guidedConsultation.steps}
                  currentStepId={guidedConsultation.currentStepId}
                  currentVideoId={guidedConsultation.currentVideoId}
                  completedVideos={guidedConsultation.completedVideos}
                  canProgressToNextStep={guidedConsultation.canProgressToNextStep}
                  onStepClick={guidedConsultation.handleStepClick}
                  onPrevStep={guidedConsultation.handlePrevStep}
                  onNextStep={guidedConsultation.handleNextStep}
                  onVideoSelect={guidedConsultation.handleVideoSelect}
                  getNextButtonTooltip={guidedConsultation.getNextButtonTooltip}
                />
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-3 sm:p-4 lg:p-6">
                <MessageHistory />
              </div>
            )}
          </div>
        )}

        {/* Initial Info Card */}
        {sessionState === VideoSessionState.INACTIVE && (
          <div className="bg-white rounded-3xl shadow-xl p-4 md:p-6 lg:p-8 flex-1 overflow-y-auto max-h-[calc(100vh-20rem)]">
            <h3 className="text-3xl font-bold text-slate-800 mb-4">
              안과 비디오 상담 서비스
            </h3>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <svg className="w-6 h-6 text-blue-500 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <p className="text-xl font-medium text-slate-800">즉시 상담 가능</p>
                  <p className="text-lg text-slate-600">대기 시간 없이 바로 비디오 상담을 시작하세요</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <svg className="w-6 h-6 text-blue-500 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <p className="text-xl font-medium text-slate-800">전문적인 상담</p>
                  <p className="text-lg text-slate-600">안과 전문 지식을 바탕으로 비디오로 설명합니다</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <svg className="w-6 h-6 text-blue-500 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <p className="text-xl font-medium text-slate-800">단계별 비디오 안내</p>
                  <p className="text-lg text-slate-600">체계적인 5단계 비디오 상담 프로그램</p>
                </div>
              </div>
            </div>

            <div className="mt-8 p-4 bg-amber-50 rounded-xl">
              <p className="text-lg text-amber-800">
                <strong>안내:</strong> 비디오 상담은 의료 조언을 대체할 수 없습니다.
                정확한 진단과 치료를 위해서는 반드시 의료기관을 방문하세요.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Simplified wrapper without HeyGen Provider
export default function InteractiveAvatarWrapper() {
  return <InteractiveAvatar />;
}