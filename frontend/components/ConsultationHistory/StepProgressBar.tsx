/**
 * StepProgressBar Component
 *
 * Visual progress indicator showing 5-step completion status
 * Used to display patient's consultation progress
 */

'use client';

import { CheckCircle, Circle, Lock } from 'lucide-react';

interface StepProgressBarProps {
  completedSteps: number[];
  currentStep: number;
  totalSteps: number;
  showLabels?: boolean;
  stepTitles?: string[];
}

export function StepProgressBar({
  completedSteps,
  currentStep,
  totalSteps,
  showLabels = false,
  stepTitles = []
}: StepProgressBarProps) {
  const getStepStatus = (stepNumber: number) => {
    if (completedSteps.includes(stepNumber)) return 'completed';
    if (stepNumber === currentStep) return 'current';
    if (stepNumber < currentStep) return 'accessible';
    return 'locked';
  };

  const getStepColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-500 text-white border-green-500';
      case 'current':
        return 'bg-blue-500 text-white border-blue-500 ring-4 ring-blue-200';
      case 'accessible':
        return 'bg-gray-300 text-gray-700 border-gray-300';
      case 'locked':
        return 'bg-gray-100 text-gray-400 border-gray-200';
      default:
        return 'bg-gray-100 text-gray-400 border-gray-200';
    }
  };

  const getConnectorColor = (stepNumber: number) => {
    if (completedSteps.includes(stepNumber)) {
      return 'bg-green-500';
    } else if (stepNumber < currentStep) {
      return 'bg-blue-300';
    } else {
      return 'bg-gray-200';
    }
  };

  return (
    <div className="w-full">
      <div className="flex items-center justify-between">
        {[...Array(totalSteps)].map((_, index) => {
          const stepNumber = index + 1;
          const status = getStepStatus(stepNumber);
          const stepColor = getStepColor(status);

          return (
            <div key={stepNumber} className="flex items-center flex-1">
              {/* Step Circle */}
              <div className="flex flex-col items-center relative">
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${stepColor}`}
                >
                  {status === 'completed' ? (
                    <CheckCircle className="w-7 h-7" />
                  ) : status === 'locked' ? (
                    <Lock className="w-6 h-6" />
                  ) : status === 'current' ? (
                    <Circle className="w-6 h-6 fill-current" />
                  ) : (
                    <span className="font-bold text-lg">{stepNumber}</span>
                  )}
                </div>

                {/* Step Label */}
                {showLabels && (
                  <div className="mt-2 text-center">
                    <p className="text-xs font-semibold text-gray-700">
                      {stepTitles[index] || `단계 ${stepNumber}`}
                    </p>
                    <p className={`text-xs mt-0.5 ${
                      status === 'completed' ? 'text-green-600' :
                      status === 'current' ? 'text-blue-600' :
                      'text-gray-400'
                    }`}>
                      {status === 'completed' ? '완료' :
                       status === 'current' ? '진행중' :
                       status === 'accessible' ? '대기' :
                       '잠금'}
                    </p>
                  </div>
                )}
              </div>

              {/* Connector Line */}
              {stepNumber < totalSteps && (
                <div className="flex-1 h-1 mx-2">
                  <div
                    className={`h-full transition-all duration-500 ${getConnectorColor(stepNumber)}`}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Mobile-friendly version (vertical) */}
      <div className="md:hidden mt-6 space-y-4">
        {[...Array(totalSteps)].map((_, index) => {
          const stepNumber = index + 1;
          const status = getStepStatus(stepNumber);
          const stepColor = getStepColor(status);

          return (
            <div key={stepNumber} className="flex items-center gap-4">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center border-2 flex-shrink-0 ${stepColor}`}
              >
                {status === 'completed' ? (
                  <CheckCircle className="w-6 h-6" />
                ) : status === 'locked' ? (
                  <Lock className="w-5 h-5" />
                ) : (
                  <span className="font-bold">{stepNumber}</span>
                )}
              </div>

              <div className="flex-1">
                <p className="font-semibold text-gray-900">
                  {stepTitles[index] || `단계 ${stepNumber}`}
                </p>
                <p className={`text-sm ${
                  status === 'completed' ? 'text-green-600' :
                  status === 'current' ? 'text-blue-600' :
                  'text-gray-400'
                }`}>
                  {status === 'completed' ? '완료됨' :
                   status === 'current' ? '현재 진행중' :
                   status === 'accessible' ? '접근 가능' :
                   '아직 잠금'}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
