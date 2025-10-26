import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';

// Try to load bcryptjs, but make it optional
let bcrypt: any = null;
try {
  bcrypt = require('bcryptjs');
} catch (e) {
  console.warn('bcryptjs not available, using fallback authentication');
}

const client = new DynamoDBClient({ region: process.env.REGION || 'ap-northeast-2' });
const ddbDocClient = DynamoDBDocumentClient.from(client);

const PATIENTS_TABLE = process.env.PATIENTS_TABLE || 'entangle-patients-dev';

export interface PatientRecord {
  patientNumber: string;
  userId: string;
  fullName: string;
  birthDate: string;
  gender: 'male' | 'female' | 'other';
  phoneNumber: string;
  email?: string;
  assignedDoctorId: string;
  hashedPassword?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export class PatientService {
  /**
   * Get patient by patient number
   */
  async getPatientByNumber(patientNumber: string): Promise<PatientRecord | null> {
    try {
      const command = new GetCommand({
        TableName: PATIENTS_TABLE,
        Key: { patient_number: patientNumber }
      });

      const result = await ddbDocClient.send(command);

      if (!result.Item) {
        return null;
      }

      return {
        patientNumber: result.Item.patient_number,
        // Use user_id if exists, otherwise use patient_id or patient_number as fallback
        userId: result.Item.user_id || result.Item.patient_id || result.Item.patient_number,
        // Support both full_name and patient_name (for backward compatibility)
        fullName: result.Item.full_name || result.Item.patient_name,
        birthDate: result.Item.birth_date,
        gender: result.Item.gender,
        phoneNumber: result.Item.phone_number,
        email: result.Item.email,
        assignedDoctorId: result.Item.assigned_doctor_id,
        hashedPassword: result.Item.hashed_password,
        status: result.Item.status,
        createdAt: result.Item.created_at,
        updatedAt: result.Item.updated_at
      };
    } catch (error) {
      console.error('Error getting patient:', error);
      throw error;
    }
  }

  /**
   * Verify patient password (birthdate-based)
   */
  async verifyPatientPassword(patientNumber: string, birthdate: string): Promise<PatientRecord | null> {
    try {
      const patient = await this.getPatientByNumber(patientNumber);

      if (!patient) {
        return null;
      }

      // Generate password from birthdate (YYMMDD format)
      const birthDateParts = birthdate.split('-');
      if (birthDateParts.length !== 3) {
        return null;
      }

      const expectedPassword = birthDateParts[0].slice(-2) + birthDateParts[1] + birthDateParts[2]; // 970115

      // Verify against hashed password if exists and bcrypt is available
      if (patient.hashedPassword && bcrypt) {
        const isValid = await bcrypt.compare(expectedPassword, patient.hashedPassword);
        if (!isValid) {
          return null;
        }
      } else {
        // Fallback: compare birthdate directly (for backward compatibility or when bcrypt unavailable)
        if (patient.birthDate !== birthdate) {
          return null;
        }
      }

      return patient;
    } catch (error) {
      console.error('Error verifying patient password:', error);
      throw error;
    }
  }

  /**
   * Generate password from birthdate
   */
  generatePasswordFromBirthdate(birthdate: string): string {
    const parts = birthdate.split('-');
    if (parts.length !== 3) {
      throw new Error('Invalid birthdate format. Expected YYYY-MM-DD');
    }
    const year = parts[0].slice(-2); // 1997 → 97
    const month = parts[1]; // 01
    const day = parts[2]; // 15
    return `${year}${month}${day}`; // 970115
  }
}
