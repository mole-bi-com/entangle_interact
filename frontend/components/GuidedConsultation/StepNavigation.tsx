import React from 'react';
import { StepNavigationProps } from './types';

export const StepNavigation: React.FC<StepNavigationProps> = ({
  steps,
  currentStep,
  onStepClick
}) => {
  return (
    <div className="bg-white rounded-3xl shadow-xl p-4 sm:p-6 lg:p-8">
      <div className="mb-4 sm:mb-6">
        <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-slate-800 mb-2">
          상담 진행 단계
        </h2>
        <p className="text-sm sm:text-base text-slate-600">
          단계별로 질문을 통해 상담을 진행해보세요
        </p>
      </div>

      <div className="relative">
        <div className="space-y-4 sm:space-y-6">
          {steps.map((step, index) => (
            <div key={step.id} className="relative flex items-start gap-4 sm:gap-6">
              {/* Connection Line - positioned relative to container */}
              {index < steps.length - 1 && (
                <div className="absolute left-6 sm:left-7 lg:left-8 top-12 sm:top-14 lg:top-16 w-0.5 h-8 sm:h-10 lg:h-12 bg-slate-200 z-0"></div>
              )}

              {/* Step Circle */}
              <div className="flex-shrink-0 z-10">
                <button
                  onClick={() => {
                    const canAccess = step.isAccessible || step.isCompleted || step.id <= currentStep;
                    if (canAccess) onStepClick(step.id);
                  }}
                  disabled={!(step.isAccessible || step.isCompleted || step.id <= currentStep)}
                  className={`w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 rounded-full flex items-center justify-center text-sm sm:text-base lg:text-lg font-semibold transition-all duration-200 shadow-lg ${
                    step.isCompleted
                      ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white hover:from-blue-600 hover:to-cyan-600'
                      : step.isActive
                      ? 'bg-gradient-to-r from-blue-100 to-cyan-100 text-blue-600 border-2 border-blue-300 ring-2 ring-blue-200'
                      : (step.isAccessible || step.id <= currentStep)
                      ? 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:shadow-lg'
                      : 'bg-slate-50 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {step.isCompleted ? (
                    <span className="text-lg sm:text-xl lg:text-2xl font-bold">✓</span>
                  ) : (
                    <span className="text-sm sm:text-base lg:text-lg font-bold">{step.id}</span>
                  )}
                </button>
              </div>

              {/* Step Content */}
              <div className="flex-1 min-w-0 pt-2 sm:pt-3">
                <button
                  onClick={() => {
                    const canAccess = step.isAccessible || step.isCompleted || step.id <= currentStep;
                    if (canAccess) onStepClick(step.id);
                  }}
                  disabled={!(step.isAccessible || step.isCompleted || step.id <= currentStep)}
                  className={`w-full text-left group ${
                    (step.isAccessible || step.isCompleted || step.id <= currentStep)
                      ? 'cursor-pointer hover:bg-slate-50 rounded-lg p-2 transition-colors duration-200'
                      : 'cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1 sm:mb-2">
                    <span className={`text-xs sm:text-sm font-medium uppercase tracking-wider ${
                      step.isActive ? 'text-blue-600' : (step.isAccessible || step.isCompleted || step.id <= currentStep) ? 'text-slate-600' : 'text-slate-400'
                    }`}>
                      Step {step.id}
                    </span>
                  </div>
                  <h3 className={`text-base sm:text-lg lg:text-xl font-bold mb-1 sm:mb-2 ${
                    step.isActive ? 'text-slate-800' : (step.isAccessible || step.isCompleted || step.id <= currentStep) ? 'text-slate-700' : 'text-slate-400'
                  }`}>
                    {step.title}
                  </h3>
                  <p className={`text-sm sm:text-base leading-relaxed ${
                    step.isActive ? 'text-slate-600' : (step.isAccessible || step.isCompleted || step.id <= currentStep) ? 'text-slate-500' : 'text-slate-400'
                  }`}>
                    {step.description}
                  </p>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};