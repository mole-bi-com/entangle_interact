/**
 * Patient Data Models
 * Data types for doctor-patient information management system
 */

export interface PatientRecord {
  // Identity
  patient_number: string;
  patient_name: string;
  patientNumber?: string; // Alias for compatibility
  fullName?: string; // Alias for compatibility

  // Demographics
  gender: 'male' | 'female' | 'other';
  birth_date: string;
  birthDate?: string; // Alias for compatibility
  age: number;

  // Contact Information
  phone_number?: string;
  phoneNumber?: string; // Alias for compatibility
  address?: string;
  email?: string;
  emergency_contact?: string;
  emergency_phone?: string;

  // Medical Assignment
  primary_doctor: string;
  assigned_doctor_id?: string; // FK to users.userId
  assignedDoctorId?: string; // Alias for compatibility
  doctor_name?: string; // Doctor's name
  doctor_hospital?: string; // Doctor's hospital
  doctor_specialty?: string; // Doctor's specialty

  // Surgery Information
  surgery_eye: '우안' | '좌안' | '양안' | 'left' | 'right' | 'both';
  surgeryEye?: 'left' | 'right' | 'both'; // Alias for compatibility
  surgery_date: string;
  surgeryDate?: string; // Alias for compatibility
  surgery_time?: string;
  surgeryTime?: string; // Alias for compatibility

  // Medical Information
  diagnosis?: DiagnosisData | any;
  medical_history?: string;
  medicalHistory?: any; // Alias for compatibility
  allergies?: string | string[];
  medications?: string | string[];
  emergencyContact?: {
    name: string;
    relationship: string;
    phoneNumber: string;
  };

  // AI Generated Content
  ai_summary?: AISummary;
  aiSummary?: any; // Alias for compatibility
  aiDiagnosis?: any; // Mock data for now

  // Additional Fields
  userId?: string;
  totalConsultations?: number;
  lastConsultation?: string;
  registrationDate?: string;
  assignedDate?: string;
  consultationHistory?: any[]; // Historical consultation records
  recommendations?: any[];
  notes?: string;

  // Metadata
  created_at: string;
  createdAt?: string; // Alias for compatibility
  updated_at: string;
  updatedAt?: string; // Alias for compatibility
  created_by_doctor?: boolean;
  status: 'registered' | 'scheduled' | 'pre-op' | 'post-op' | 'completed' | 'cancelled';
}

export interface DiagnosisData {
  '기본 진단': string[];
  '동반 질환': string[];
  '특이사항': string[];
}

export interface AISummary {
  currentStatus: string;
  surgeryNecessity: string;
  precautions: string[];
  prognosis: string;
  generatedAt: string;
}

export interface DoctorStats {
  totalPatients: number;
  todaySurgeries: number;
  highRiskPatients: number;
  upcomingSurgeries: number;
}

export type RiskLevel = 'high' | 'medium' | 'low';

export interface PatientListItem extends PatientRecord {
  riskLevel: RiskLevel;
  lastConsultation?: string;
}

// ============================================================
// Patient Consultation System Types (Video-Based System)
// ============================================================

export interface Patient {
  id: string;
  patientNumber: string; // Format: P + 7 digits (e.g., P2024001)
  name: string;
  birthdate: string; // Format: YYYY-MM-DD
  contactInfo: ContactInfo;
  assignedDoctorId: string;
  createdAt: string;
  status: 'active' | 'suspended';
}

export interface ContactInfo {
  phoneNumber: string;
  email?: string;
}

export interface VideoProgress {
  patientId: string;
  stage: 1 | 2 | 3 | 4 | 5;
  completed: boolean;
  completedAt?: string;
  watchTime: number; // Seconds watched
  videoDuration: number; // Total video duration
  watchPercentage: number; // 0-100
  maxWatchedPosition: number; // Highest video position reached (for seek prevention)
}

export interface AIConversation {
  id: string;
  patientId: string;
  messages: Message[];
  sessionId: string;
  createdAt: string;
  completedAt?: string;
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  stageReference?: number; // Which stage this question relates to
}

export interface PatientCredentials {
  patientNumber: string;
  password: string; // Auto-generated from birthdate (YYMMDD)
}

export interface VideoStage {
  id: number;
  title: string;
  description: string;
  videoUrl: string;
  duration: number; // seconds
  questions?: string[];
}

export interface PatientProgress {
  patientNumber: string;
  videoProgress: VideoProgress[];
  aiChatUnlocked: boolean;
  overallCompletionPercentage: number; // 0-100
}

// Form validation types
export interface PatientLoginFormData {
  patientNumber: string;
  birthdate: string;
}

export interface PatientRegistrationFormData {
  fullName: string;
  birthdate: string;
  phoneNumber: string;
  gender: 'male' | 'female' | 'other';
  email?: string;
  medicalHistory?: string;
}
