import React, { useCallback, useEffect, useState } from "react";

import { useTextChat } from "../logic/useTextChat";

interface TextInputProps {
  isAvatarSpeaking?: boolean;
}

export const TextInput: React.FC<TextInputProps> = ({ 
  isAvatarSpeaking = false
}) => {
  const { sendMessage } = useTextChat();
  const [message, setMessage] = useState("");

  const handleSend = useCallback(() => {
    if (message.trim() === "" || isAvatarSpeaking) {
      return;
    }
    
    sendMessage(message);
    setMessage("");
  }, [message, sendMessage, isAvatarSpeaking]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Enter") {
        handleSend();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleSend]);

  return (
    <div className="flex flex-row gap-2 items-center w-full">
      <input
        className={`flex-1 px-3 py-2 md:px-5 md:py-4 lg:px-6 lg:py-5 border border-slate-200 rounded-xl text-sm md:text-lg lg:text-xl placeholder-slate-400 transition-all ${
          isAvatarSpeaking 
            ? "bg-slate-100 text-slate-500 cursor-not-allowed" 
            : "bg-slate-50 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        }`}
        placeholder={isAvatarSpeaking ? "아바타가 답변 중입니다..." : "증상이나 궁금한 점을 입력하세요..."}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        disabled={isAvatarSpeaking}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            handleSend();
          }
        }}
      />
      <button
        className={`px-4 py-2 md:px-6 md:py-4 lg:px-8 lg:py-5 rounded-xl text-sm md:text-lg lg:text-xl font-medium transition-all duration-200 flex items-center gap-2 ${
          isAvatarSpeaking 
            ? "bg-slate-300 text-slate-500 cursor-not-allowed" 
            : "bg-gradient-to-r from-blue-500 to-cyan-500 text-white hover:shadow-lg transform hover:scale-[1.02]"
        }`}
        onClick={handleSend}
        disabled={isAvatarSpeaking}
      >
        <svg className="w-4 h-4 md:w-5 md:h-5 lg:w-6 lg:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
        </svg>
        전송
      </button>
    </div>
  );
};
