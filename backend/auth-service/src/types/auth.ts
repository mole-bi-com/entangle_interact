export interface User {
  userId: string;
  email: string;
  fullName: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  role: 'patient' | 'admin' | 'doctor';
  assignedDoctorId?: string;
  createdAt: string;
  updatedAt: string;
  lastLogin?: string;
  isActive: boolean;
  isEmailVerified?: boolean;
  emailVerifiedAt?: string;
  // Doctor-specific fields
  licenseNumber?: string;
  hospital?: string;
  specialty?: string;
  avatarConfig?: {
    avatarId: string;
    avatarName: string;
    voiceId: string;
    voiceEmotion: string;
    specialty: string;
  };
  // Patient-specific fields
  patientNumber?: string;
  birthDate?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  idToken: string;
  user: User;
}

export interface RegisterRequest {
  email: string;
  password: string;
  fullName: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  role?: 'patient' | 'doctor' | 'admin';
  // Doctor-specific fields
  licenseNumber?: string;
  hospital?: string;
  specialty?: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface UpdateProfileRequest {
  fullName?: string;
  phoneNumber?: string;
  dateOfBirth?: string;
}