/**
 * Patient Registration Handler (Doctor Only)
 * Creates patient with auto-generated credentials
 */

import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';
import { PutCommand } from '@aws-sdk/lib-dynamodb';
import { v4 as uuidv4 } from 'uuid';
import { ddbDocClient, TABLES } from '../utils/db';
import { generatePatientNumber, generatePasswordFromBirthdate, hashPassword, validateBirthdate } from '../utils/credentials';
import { extractToken, verifyToken, hasRole } from '../utils/auth';
import { validatePatientRegistration } from '../utils/validation';
import { 
  successResponse, 
  errorResponse, 
  ValidationError, 
  AuthenticationError,
  ForbiddenError
} from '../middleware/errorHandler';

export const handler = async (
  event: APIGatewayProxyEvent,
  context: Context
): Promise<APIGatewayProxyResult> => {
  try {
    // 1. Validate authentication
    const token = extractToken(event.headers.Authorization || event.headers.authorization);
    
    if (!token) {
      throw new AuthenticationError('인증 토큰이 필요합니다');
    }

    const decoded = verifyToken(token);
    
    if (!decoded) {
      throw new AuthenticationError('유효하지 않은 인증 토큰입니다');
    }

    // 2. Check role authorization (doctor or admin only)
    if (!hasRole(decoded, ['doctor', 'admin'])) {
      throw new ForbiddenError('의사 또는 관리자만 환자를 등록할 수 있습니다');
    }

    // 3. Parse and validate request body
    if (!event.body) {
      throw new ValidationError('요청 본문이 필요합니다');
    }

    const requestData = JSON.parse(event.body);

    const validation = validatePatientRegistration(requestData);
    
    if (!validation.valid) {
      throw new ValidationError('입력 데이터가 올바르지 않습니다', validation.errors);
    }

    // 4. Additional birthdate validation
    if (!validateBirthdate(requestData.birthdate)) {
      throw new ValidationError('유효하지 않은 생년월일입니다', {
        field: 'birthdate',
        message: '올바른 날짜를 입력해주세요 (YYYY-MM-DD)'
      });
    }

    // 5. Generate patient credentials
    const patientNumber = await generatePatientNumber();
    const patientId = uuidv4();
    const password = generatePasswordFromBirthdate(requestData.birthdate);
    const passwordHash = await hashPassword(password);

    // 6. Create patient record
    const patient = {
      patientNumber,
      patientId,
      fullName: requestData.fullName,
      birthdate: requestData.birthdate,
      passwordHash,
      contactPhone: requestData.contactPhone || '',
      contactEmail: requestData.contactEmail || '',
      assignedDoctorId: decoded.sub, // Doctor who created the patient
      createdAt: new Date().toISOString(),
      accountStatus: 'active',
      metadata: requestData.metadata || {}
    };

    // 7. Store in DynamoDB
    const putCommand = new PutCommand({
      TableName: TABLES.PATIENTS,
      Item: patient,
      ConditionExpression: 'attribute_not_exists(patientNumber)'
    });

    await ddbDocClient.send(putCommand);

    // 8. Initialize video progress records (all 5 stages)
    const videoStages = [
      { stage: 1, title: '정보개요' },
      { stage: 2, title: '수술 과정' },
      { stage: 3, title: '인공수정체 선택' },
      { stage: 4, title: '수술 후 관리' },
      { stage: 5, title: '합병증 및 예방' }
    ];

    const videoProgressPromises = videoStages.map(async (stageInfo) => {
      const progressCommand = new PutCommand({
        TableName: TABLES.VIDEO_PROGRESS,
        Item: {
          patientId,
          stage: stageInfo.stage,
          videoTitle: stageInfo.title,
          completed: false,
          watchTime: 0,
          videoDuration: 0,
          completionPercentage: 0,
          attemptCount: 0,
          lastWatchedPosition: 0,
          assignedDoctorId: decoded.sub,
          createdAt: new Date().toISOString()
        }
      });
      
      return ddbDocClient.send(progressCommand);
    });

    await Promise.all(videoProgressPromises);

    // 9. Audit log
    console.log('Patient created:', {
      action: 'PATIENT_CREATED',
      actorId: decoded.sub,
      actorType: decoded['custom:userType'],
      patientNumber,
      patientId,
      timestamp: new Date().toISOString()
    });

    // 10. Return credentials (one-time display)
    return successResponse({
      patientNumber,
      password,
      patientId,
      fullName: requestData.fullName,
      assignedDoctorId: decoded.sub,
      createdAt: patient.createdAt,
      message: '환자가 성공적으로 등록되었습니다. 아래 로그인 정보를 환자에게 안전하게 전달해주세요.',
      warning: '⚠️ 이 정보는 한 번만 표시됩니다. 반드시 기록하여 환자에게 전달해주세요.'
    }, 201);

  } catch (error) {
    console.error('Error in registerPatient:', error);
    return errorResponse(error as Error, event, context);
  }
};
