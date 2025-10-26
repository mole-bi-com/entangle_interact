'use client';

import ProtectedRoute from '@/components/ProtectedRoute';
import InteractiveAvatar from '@/components/InteractiveAvatar';
import useAuthStore from '@/stores/authStore';

export default function ConsultationPage() {
  const { user } = useAuthStore();

  return (
    <ProtectedRoute requireAuth={true} requireRole="patient">
      <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-br from-blue-50 via-white to-cyan-50">
        <div className="w-full h-[calc(100vh-4rem)] p-2 md:p-3 lg:p-4">
          <InteractiveAvatar />
        </div>
      </div>
    </ProtectedRoute>
  );
}