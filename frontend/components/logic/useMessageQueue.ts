import { useCallback, useEffect, useRef, useState } from "react";
import { TaskMode, TaskType } from "@heygen/streaming-avatar";
import { useStreamingAvatarContext } from "./context";

export const useMessageQueue = () => {
  const { avatarRef } = useStreamingAvatarContext();
  const [queue, setQueue] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const processingRef = useRef(false);

  // 메시지를 큐에 추가
  const addToQueue = useCallback((message: string) => {
    setQueue(prev => [...prev, message]);
  }, []);

  // 큐에서 메시지 처리
  const processQueue = useCallback(async () => {
    if (processingRef.current || !avatarRef.current) return;
    
    setQueue(currentQueue => {
      if (currentQueue.length === 0) {
        setIsProcessing(false);
        return currentQueue;
      }

      const [nextMessage, ...rest] = currentQueue;
      
      // 비동기로 메시지 처리
      processingRef.current = true;
      setIsProcessing(true);
      setIsSpeaking(true);
      
      avatarRef.current?.speak({
        text: nextMessage,
        taskType: TaskType.TALK,
        taskMode: TaskMode.ASYNC,
      }).then(() => {
        // 말하기 완료 후
        processingRef.current = false;
        setIsSpeaking(false);
        
        // 다음 메시지 처리를 위해 짧은 딜레이 후 재귀 호출
        setTimeout(() => {
          processQueue();
        }, 500);
      }).catch((error) => {
        console.error("Error speaking message:", error);
        processingRef.current = false;
        setIsSpeaking(false);
        setIsProcessing(false);
      });

      return rest;
    });
  }, [avatarRef]);

  // 큐가 변경될 때마다 처리 시작
  useEffect(() => {
    if (queue.length > 0 && !processingRef.current) {
      processQueue();
    }
  }, [queue, processQueue]);

  // 큐 초기화
  const clearQueue = useCallback(() => {
    setQueue([]);
    setIsProcessing(false);
    setIsSpeaking(false);
    processingRef.current = false;
  }, []);

  // 큐 상태 확인
  const getQueueStatus = useCallback(() => {
    return {
      queueLength: queue.length,
      isProcessing,
      isSpeaking,
      nextMessage: queue[0] || null
    };
  }, [queue, isProcessing, isSpeaking]);

  return {
    addToQueue,
    clearQueue,
    getQueueStatus,
    queueLength: queue.length,
    isProcessing,
    isSpeaking
  };
};