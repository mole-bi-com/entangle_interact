import { APIGatewayProxyHandler } from 'aws-lambda';
import { PatientService } from '../services/patient';
import { successResponse, errorResponse } from '../utils/response';
import * as jwt from 'jsonwebtoken';

const patientService = new PatientService();
const JWT_SECRET = process.env.JWT_SECRET || 'entangle-secret-key-prod-2025';

interface PatientLoginRequest {
  patientNumber: string;
  birthdate: string;
}

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    if (!event.body) {
      return errorResponse('Request body is required');
    }

    const { patientNumber, birthdate }: PatientLoginRequest = JSON.parse(event.body);

    if (!patientNumber || !birthdate) {
      return errorResponse('Patient number and birthdate are required');
    }

    // Verify patient credentials
    const patient = await patientService.verifyPatientPassword(patientNumber, birthdate);

    if (!patient) {
      return errorResponse('Invalid patient number or birthdate', 401);
    }

    // Generate JWT tokens (without Cognito for patients)
    const accessToken = jwt.sign(
      {
        userId: patient.userId,
        patientNumber: patient.patientNumber,
        role: 'patient',
        assignedDoctorId: patient.assignedDoctorId
      },
      JWT_SECRET,
      { expiresIn: '7d' } // 7 days for patients
    );

    const refreshToken = jwt.sign(
      {
        userId: patient.userId,
        patientNumber: patient.patientNumber,
        type: 'refresh'
      },
      JWT_SECRET,
      { expiresIn: '30d' } // 30 days
    );

    return successResponse({
      accessToken,
      idToken: accessToken, // Same as access token for patients
      refreshToken,
      user: {
        userId: patient.userId,
        patientNumber: patient.patientNumber,
        fullName: patient.fullName,
        birthDate: patient.birthDate,
        phoneNumber: patient.phoneNumber,
        email: patient.email,
        role: 'patient',
        assignedDoctorId: patient.assignedDoctorId,
      },
    });
  } catch (error: any) {
    console.error('Patient login error:', error);
    return errorResponse(error.message || 'Patient login failed', 500);
  }
};
