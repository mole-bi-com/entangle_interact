import React, { useEffect, useRef } from "react";

import { useMessageHistory, MessageSender } from "../logic";
import { AVATAR_CONFIG } from "@/app/config/avatar.config";

export const MessageHistory: React.FC = () => {
  const { messages } = useMessageHistory();
  const containerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 메시지가 추가될 때마다 스크롤
  useEffect(() => {
    const scrollToBottom = () => {
      messagesEndRef.current?.scrollIntoView({ 
        behavior: 'smooth',
        block: 'end'
      });
    };

    // 새 메시지가 추가되거나 컴포넌트가 마운트될 때 스크롤
    if (messages.length > 0) {
      setTimeout(scrollToBottom, 100);
    }
  }, [messages]);

  // 컴포넌트가 처음 렌더링될 때도 스크롤
  useEffect(() => {
    if (containerRef.current && messages.length > 0) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, []);

  return (
    <div
      ref={containerRef}
      className="w-full h-full overflow-y-auto flex flex-col gap-3 message-history-container"
    >
      {messages.map((message) => (
        <div
          key={message.id}
          className={`flex flex-col gap-1 ${
            message.sender === MessageSender.CLIENT
              ? "items-end"
              : "items-start"
          }`}
        >
          <p className="text-xs md:text-sm lg:text-base text-slate-500 font-medium">
            {message.sender === MessageSender.AVATAR ? `${AVATAR_CONFIG.doctor.name} ${AVATAR_CONFIG.doctor.title}` : "나"}
          </p>
          <div className={`max-w-[85%] px-3 py-2 md:px-4 md:py-2 rounded-2xl ${
            message.sender === MessageSender.CLIENT
              ? "bg-gradient-to-r from-blue-500 to-cyan-500 text-white"
              : "bg-slate-100 text-slate-800"
          }`}>
            <p className="text-sm md:text-base lg:text-lg">{message.content}</p>
          </div>
        </div>
      ))}
      {/* 스크롤을 위한 빈 요소 */}
      <div ref={messagesEndRef} />
    </div>
  );
};
