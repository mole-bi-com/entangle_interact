/**
 * Patient Login Handler
 * Authenticate patient with patient number + birthdate password
 */

import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';
import { QueryCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { ddbDocClient, TABLES } from '../utils/db';
import { verifyPassword } from '../utils/credentials';
import { generateToken, generateRefreshToken } from '../utils/auth';
import { validatePatientLogin } from '../utils/validation';
import { 
  successResponse, 
  errorResponse, 
  ValidationError,
  AuthenticationError
} from '../middleware/errorHandler';

export const handler = async (
  event: APIGatewayProxyEvent,
  context: Context
): Promise<APIGatewayProxyResult> => {
  try {
    // 1. Parse and validate request
    if (!event.body) {
      throw new ValidationError('요청 본문이 필요합니다');
    }

    const body = JSON.parse(event.body);
    const { patientNumber, password, birthdate } = body;

    // Accept either password or birthdate field
    const validation = validatePatientLogin({ patientNumber, password, birthdate });

    if (!validation.valid) {
      throw new ValidationError('입력 데이터가 올바르지 않습니다', validation.errors);
    }

    // Convert birthdate to password format if birthdate was provided
    let passwordToVerify = password;
    if (birthdate && !password) {
      // birthdate format: YYYY-MM-DD → convert to YYMMDD
      const parts = birthdate.split('-');
      const year = parts[0].slice(-2); // 2021 → 21
      const month = parts[1]; // 06
      const day = parts[2]; // 09
      passwordToVerify = `${year}${month}${day}`; // 210609
    }

    // 2. Query patient by patient number
    const queryCommand = new QueryCommand({
      TableName: TABLES.PATIENTS,
      KeyConditionExpression: 'patientNumber = :pn',
      ExpressionAttributeValues: {
        ':pn': patientNumber
      }
    });

    const result = await ddbDocClient.send(queryCommand);

    if (!result.Items || result.Items.length === 0) {
      throw new AuthenticationError('환자 번호 또는 비밀번호가 일치하지 않습니다');
    }

    const patient = result.Items[0];

    // 3. Check account status
    if (patient.accountStatus !== 'active') {
      throw new AuthenticationError('계정이 비활성화되었습니다. 담당 의사에게 문의하세요');
    }

    // 4. Verify password (timing-safe comparison)
    const isPasswordValid = await verifyPassword(passwordToVerify, patient.passwordHash);

    if (!isPasswordValid) {
      // Log failed attempt
      console.warn('Failed login attempt:', {
        patientNumber,
        timestamp: new Date().toISOString(),
        sourceIp: event.requestContext?.identity?.sourceIp
      });

      throw new AuthenticationError('환자 번호 또는 비밀번호가 일치하지 않습니다');
    }

    // 5. Generate JWT tokens (accessToken, idToken, refreshToken)
    const tokenPayload = {
      sub: patient.patientId,
      'cognito:username': patientNumber,
      'custom:userType': 'patient' as const,
      'custom:doctorId': patient.assignedDoctorId,
      'custom:patientNumber': patientNumber
    };

    const accessToken = generateToken(tokenPayload);
    const idToken = generateToken(tokenPayload); // Same payload for simplicity
    const refreshToken = generateRefreshToken(patient.patientId); // 30-day refresh token

    // 6. Update last login timestamp
    const updateCommand = new UpdateCommand({
      TableName: TABLES.PATIENTS,
      Key: { patientNumber },
      UpdateExpression: 'SET lastLoginAt = :now',
      ExpressionAttributeValues: {
        ':now': new Date().toISOString()
      }
    });

    await ddbDocClient.send(updateCommand);

    // 7. Log successful login
    console.log('Patient login successful:', {
      action: 'PATIENT_LOGIN',
      patientNumber,
      patientId: patient.patientId,
      timestamp: new Date().toISOString()
    });

    // 8. Return authentication success with all tokens
    return successResponse({
      accessToken,
      idToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: {
        userId: patient.patientId,
        patientNumber: patient.patientNumber,
        fullName: patient.fullName,
        email: patient.email || '',
        phoneNumber: patient.phoneNumber || '',
        birthDate: patient.birthDate,
        assignedDoctorId: patient.assignedDoctorId
      }
    });

  } catch (error) {
    console.error('Error in patientLogin:', error);
    return errorResponse(error as Error, event, context);
  }
};
