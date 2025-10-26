import { APIGatewayProxyHandler } from 'aws-lambda';
import { UserService } from '../services/dynamodb';
import { PatientService } from '../services/patient';
import { successResponse, errorResponse } from '../utils/response';
import * as jwt from 'jsonwebtoken';
import { CognitoJwtVerifier } from 'aws-jwt-verify';

const userService = new UserService();
const patientService = new PatientService();

// Environment variables
const JWT_SECRET = process.env.JWT_SECRET || 'entangle-secret-key-prod-2025';
const USER_POOL_ID = 'ap-northeast-2_pkcnyoUZl';
const CLIENT_ID = '2qftebvqpsf9spe57tdkvfudaa';

// Create Cognito verifier
const cognitoVerifier = CognitoJwtVerifier.create({
  userPoolId: USER_POOL_ID,
  tokenUse: 'id',
  clientId: CLIENT_ID,
});

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    // Get token from Authorization header
    const token = event.headers.Authorization?.replace('Bearer ', '') ||
                  event.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      return errorResponse('No token provided', 401);
    }

    let userId: string;
    let isPatient = false;

    // Try to verify as Cognito token first
    try {
      const payload = await cognitoVerifier.verify(token);
      userId = payload.sub;
      console.log('[getUserProfile] Cognito token verified, userId:', userId);
    } catch (cognitoError) {
      // If Cognito verification fails, try custom JWT (for patients)
      try {
        const decoded = jwt.verify(token, JWT_SECRET) as any;
        userId = decoded.userId;
        isPatient = decoded.role === 'patient' || userId.startsWith('P');
        console.log('[getUserProfile] JWT token verified, userId:', userId, 'isPatient:', isPatient);
      } catch (jwtError) {
        console.error('[getUserProfile] Token verification failed:', jwtError);
        return errorResponse('Invalid token', 401);
      }
    }

    console.log('[getUserProfile] userId:', userId, 'isPatient:', isPatient);

    // Get user from appropriate table
    let userProfile;
    if (isPatient) {
      // For patients, query patients table
      const patient = await patientService.getPatientByNumber(userId);
      if (!patient) {
        console.error('[getUserProfile] Patient not found:', userId);
        return errorResponse('Patient not found', 404);
      }

      // Convert patient record to user profile format
      userProfile = {
        userId: patient.userId,
        patientNumber: patient.patientNumber,
        fullName: patient.fullName,
        birthDate: patient.birthDate,
        gender: patient.gender,
        phoneNumber: patient.phoneNumber,
        email: patient.email || '',
        role: 'patient',
        assignedDoctorId: patient.assignedDoctorId,
        status: patient.status,
        createdAt: patient.createdAt,
        updatedAt: patient.updatedAt
      };
      console.log('[getUserProfile] Patient profile loaded:', userProfile.patientNumber);
    } else {
      // For doctors/admins, query users table
      const user = await userService.getUserById(userId);
      if (!user) {
        console.error('[getUserProfile] User not found:', userId);
        return errorResponse('User not found', 404);
      }

      // Remove sensitive fields that shouldn't be sent to frontend
      const { isActive, ...profile } = user;
      userProfile = profile;
      console.log('[getUserProfile] User profile loaded:', userProfile.userId);
    }

    return successResponse(userProfile);
  } catch (error: any) {
    console.error('Get profile error:', error);
    return errorResponse(error.message || 'Failed to get profile', 500);
  }
};