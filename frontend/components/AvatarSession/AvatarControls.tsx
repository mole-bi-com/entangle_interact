import { ToggleGroup, ToggleGroupItem } from "@radix-ui/react-toggle-group";
import React from "react";

import { useVoiceChat } from "../logic/useVoiceChat";
import { useStreamingAvatarSession } from "../logic/useStreamingAvatarSession";

import { AudioInput } from "./AudioInput";
import { TextInput } from "./TextInput";

interface AvatarControlsProps {
  isAvatarSpeaking?: boolean;
}

export const AvatarControls: React.FC<AvatarControlsProps> = ({ 
  isAvatarSpeaking = false
}) => {
  const {
    isVoiceChatLoading,
    isVoiceChatActive,
    startVoiceChat,
    stopVoiceChat,
  } = useVoiceChat();
  const { stopAvatar } = useStreamingAvatarSession();

  return (
    <div className="flex flex-col gap-4 relative w-full">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ToggleGroup
            className={`bg-slate-100 rounded-xl p-1 ${isVoiceChatLoading ? "opacity-50" : ""}`}
            disabled={isVoiceChatLoading}
            type="single"
            value={isVoiceChatActive || isVoiceChatLoading ? "voice" : "text"}
            onValueChange={(value) => {
              if (value === "voice" && !isVoiceChatActive && !isVoiceChatLoading) {
                startVoiceChat();
              } else if (
                value === "text" &&
                isVoiceChatActive &&
                !isVoiceChatLoading
              ) {
                stopVoiceChat();
              }
            }}
          >
            <ToggleGroupItem
              className="data-[state=on]:bg-white data-[state=on]:shadow-md rounded-lg px-2 py-1.5 md:px-3 md:py-2 text-xs md:text-sm font-medium transition-all text-slate-600 data-[state=on]:text-slate-900"
              value="voice"
            >
              음성 대화
            </ToggleGroupItem>
            <ToggleGroupItem
              className="data-[state=on]:bg-white data-[state=on]:shadow-md rounded-lg px-2 py-1.5 md:px-3 md:py-2 text-xs md:text-sm font-medium transition-all text-slate-600 data-[state=on]:text-slate-900"
              value="text"
            >
              텍스트 대화
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
        
        <button
          className="px-2 py-1.5 md:px-3 md:py-2 bg-red-100 text-red-700 rounded-lg text-xs md:text-sm font-medium hover:bg-red-200 transition-colors"
          onClick={stopAvatar}
        >
          상담 종료
        </button>
      </div>
      
      <div className="w-full">
        {isVoiceChatActive || isVoiceChatLoading ? (
          <AudioInput />
        ) : (
          <div className="space-y-2">
            <TextInput 
              isAvatarSpeaking={isAvatarSpeaking}
            />
          </div>
        )}
      </div>
    </div>
  );
};
