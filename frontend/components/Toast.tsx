'use client';

import { useEffect } from 'react';
import { useToastStore } from '@/stores/toastStore';
import { XMarkIcon, CheckCircleIcon, ExclamationCircleIcon, InformationCircleIcon, ExclamationTriangleIcon } from '@heroicons/react/24/solid';

const iconMap = {
  success: CheckCircleIcon,
  error: ExclamationCircleIcon,
  warning: ExclamationTriangleIcon,
  info: InformationCircleIcon
};

const bgColorMap = {
  success: 'bg-green-50 border-green-200',
  error: 'bg-red-50 border-red-200',
  warning: 'bg-yellow-50 border-yellow-200',
  info: 'bg-blue-50 border-blue-200'
};

const textColorMap = {
  success: 'text-green-800',
  error: 'text-red-800',
  warning: 'text-yellow-800',
  info: 'text-blue-800'
};

const iconColorMap = {
  success: 'text-green-400',
  error: 'text-red-400',
  warning: 'text-yellow-400',
  info: 'text-blue-400'
};

export default function Toast() {
  const { toasts, removeToast } = useToastStore();

  return (
    <div className="fixed bottom-0 right-0 z-50 p-4 space-y-2 pointer-events-none">
      {toasts.map((toast) => {
        const Icon = iconMap[toast.type];
        
        return (
          <div
            key={toast.id}
            className={`flex items-start p-4 mb-2 rounded-lg border shadow-lg pointer-events-auto transform transition-all duration-300 ease-in-out ${bgColorMap[toast.type]}`}
            style={{
              animation: 'slideIn 0.3s ease-out'
            }}
          >
            <Icon className={`h-5 w-5 ${iconColorMap[toast.type]} flex-shrink-0 mt-0.5`} />
            <div className={`ml-3 flex-1 ${textColorMap[toast.type]}`}>
              <p className="text-sm font-medium">{toast.message}</p>
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className={`ml-4 flex-shrink-0 ${textColorMap[toast.type]} hover:opacity-70 transition-opacity pointer-events-auto`}
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
        );
      })}
      
      <style jsx>{`
        @keyframes slideIn {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
}