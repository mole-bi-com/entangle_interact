export const AVATAR_CONFIG = {
  // 의사 정보
  doctor: {
    name: "Dexter",
    title: "의사",
    hospital: "heygen",
    specialty: "수술 전문의"
  },
  
  // HeyGen Avatar 설정
  avatar: {
    avatarId: "Dexter_Doctor_Standing2_public",
    quality: "high" as const,
    language: "ko",
    voice: {
      voiceId: "21m00Tcm4TlvDq8ikWAM", // ElevenLabs multilingual_v2
      emotion: "SERIOUS" as const,
      speed: 1.0,
      pitch: 0
    }
  },
  
  // STT/TTS 설정
  stt: {
    provider: "Deepgram",
    language: "ko"
  },
  
  // UI 설정
  ui: {
    showSubtitles: false,
    enableInterrupt: false
  }
};

export type AvatarConfig = typeof AVATAR_CONFIG;