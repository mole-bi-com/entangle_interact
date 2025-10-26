import React, { useState, useCallback } from 'react';
import { StepNavigation } from './StepNavigation';
import { StepContent } from './StepContent';
import { stepData } from './stepData';
import { GuidedConsultationProps, StepData } from './types';

export const GuidedConsultation: React.FC<GuidedConsultationProps> = ({
  onQuestionClick,
  isAvatarSpeaking
}) => {
  const [steps, setSteps] = useState<StepData[]>(stepData);
  const [currentStepId, setCurrentStepId] = useState<number>(1);

  const currentStep = steps.find(step => step.id === currentStepId) || steps[0];

  const handleStepClick = useCallback((stepId: number) => {
    const targetStep = steps.find(step => step.id === stepId);
    // 접근 가능한 단계이거나 이미 완료된 단계, 또는 현재 활성화된 단계의 이전 단계들만 클릭 가능
    const canAccess = targetStep?.isAccessible || targetStep?.isCompleted || stepId <= currentStepId;
    if (!canAccess) return;

    setSteps(prevSteps =>
      prevSteps.map(step => ({
        ...step,
        isActive: step.id === stepId
      }))
    );
    setCurrentStepId(stepId);
  }, [steps, currentStepId]);

  const handleQuestionClick = useCallback((question: string) => {
    if (isAvatarSpeaking) return;

    // Mark question as asked
    setSteps(prevSteps =>
      prevSteps.map(step =>
        step.id === currentStepId
          ? {
              ...step,
              questions: step.questions.map(q =>
                q.question === question ? { ...q, isAsked: true } : q
              )
            }
          : step
      )
    );

    // Check if step is completed and unlock next step
    const updatedStep = steps.find(s => s.id === currentStepId);
    if (updatedStep) {
      const askedCount = updatedStep.questions.filter(q => q.isAsked).length + 1;
      const isStepCompleted = askedCount >= Math.ceil(updatedStep.questions.length * 0.5); // 50% completion

      if (isStepCompleted) {
        setSteps(prevSteps =>
          prevSteps.map(step => {
            if (step.id === currentStepId) {
              return { ...step, isCompleted: true };
            }
            if (step.id === currentStepId + 1) {
              return { ...step, isAccessible: true };
            }
            return step;
          })
        );
      }
    }

    // Call the parent's question handler
    onQuestionClick(question);
  }, [currentStepId, isAvatarSpeaking, onQuestionClick, steps]);

  const handleNextStep = useCallback(() => {
    const nextStepId = currentStepId + 1;
    const nextStep = steps.find(step => step.id === nextStepId);

    if (nextStep?.isAccessible) {
      handleStepClick(nextStepId);
    }
  }, [currentStepId, steps, handleStepClick]);

  const handlePrevStep = useCallback(() => {
    const prevStepId = currentStepId - 1;
    if (prevStepId >= 1) {
      handleStepClick(prevStepId);
    }
  }, [currentStepId, handleStepClick]);

  return (
    <div className="min-h-screen bg-slate-50 py-4 sm:py-6 lg:py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-full">
        <div className="h-[calc(100vh-2rem)] sm:h-[calc(100vh-3rem)] lg:h-[calc(100vh-4rem)] flex flex-col lg:flex-row gap-4 sm:gap-6 lg:gap-8">
          {/* Step Navigation - Left side on desktop, top on mobile */}
          <div className="w-full lg:w-80 xl:w-96 2xl:w-[400px] flex-shrink-0">
            <div className="sticky top-4 h-fit max-h-[calc(100vh-8rem)] overflow-y-auto">
              <StepNavigation
                steps={steps}
                currentStep={currentStepId}
                onStepClick={handleStepClick}
              />

              {/* Navigation Controls */}
              <div className="mt-4 sm:mt-6 flex gap-2 sm:gap-3">
                <button
                  onClick={handlePrevStep}
                  disabled={currentStepId <= 1}
                  className={`flex-1 py-3 px-4 sm:py-4 sm:px-6 rounded-xl font-medium transition-all duration-200 text-sm sm:text-base ${
                    currentStepId <= 1
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      : 'bg-gradient-to-r from-slate-200 to-slate-300 text-slate-700 hover:from-slate-300 hover:to-slate-400 hover:shadow-md'
                  }`}
                >
                  이전 단계
                </button>
                <button
                  onClick={handleNextStep}
                  disabled={!steps.find(step => step.id === currentStepId + 1)?.isAccessible}
                  className={`flex-1 py-3 px-4 sm:py-4 sm:px-6 rounded-xl font-medium transition-all duration-200 text-sm sm:text-base ${
                    !steps.find(step => step.id === currentStepId + 1)?.isAccessible
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      : 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white hover:from-blue-600 hover:to-cyan-600 hover:shadow-lg'
                  }`}
                >
                  다음 단계
                </button>
              </div>
            </div>
          </div>

          {/* Step Content - Right side on desktop, bottom on mobile */}
          <div className="flex-1 min-w-0 lg:min-w-[500px]">
            <div className="h-full">
              <StepContent
                step={currentStep}
                onQuestionClick={handleQuestionClick}
                isAvatarSpeaking={isAvatarSpeaking}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};