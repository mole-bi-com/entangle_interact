/**
 * Update Video Progress Handler
 * Track patient video watching progress with sequential completion validation
 */

import { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';
import { GetCommand, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { ddbDocClient, TABLES } from '../utils/db';
import { extractToken, verifyToken } from '../utils/auth';
import { validateVideoProgress } from '../utils/validation';
import {
  successResponse,
  errorResponse,
  ValidationError,
  AuthenticationError
} from '../middleware/errorHandler';

const COMPLETION_THRESHOLD = 0.9; // 90% watch time required

export const handler = async (
  event: APIGatewayProxyEvent,
  context: Context
): Promise<APIGatewayProxyResult> => {
  try {
    // 1. Authentication
    const token = extractToken(event.headers.Authorization || event.headers.authorization);
    
    if (!token) {
      throw new AuthenticationError('인증 토큰이 필요합니다');
    }

    const decoded = verifyToken(token);
    
    if (!decoded) {
      throw new AuthenticationError('유효하지 않은 인증 토큰입니다');
    }

    // 2. Get patientId from path parameters
    const patientId = event.pathParameters?.patientId;
    
    if (!patientId) {
      throw new ValidationError('환자 ID가 필요합니다');
    }

    // 3. Validate request body
    if (!event.body) {
      throw new ValidationError('요청 본문이 필요합니다');
    }

    const progressData = JSON.parse(event.body);

    const validation = validateVideoProgress(progressData);
    
    if (!validation.valid) {
      throw new ValidationError('입력 데이터가 올바르지 않습니다', validation.errors);
    }

    // 4. Validate sequential completion (stages must be completed in order)
    if (progressData.stage > 1) {
      const previousStageCommand = new GetCommand({
        TableName: TABLES.VIDEO_PROGRESS,
        Key: {
          patientId,
          stage: progressData.stage - 1
        }
      });

      const previousResult = await ddbDocClient.send(previousStageCommand);

      if (!previousResult.Item || !previousResult.Item.completed) {
        throw new ValidationError('순차적으로 영상을 시청해주세요', {
          message: `${progressData.stage - 1}단계 영상을 먼저 완료해주세요`,
          requiredStage: progressData.stage - 1
        });
      }
    }

    // 5. Calculate completion
    const completionPercentage = (progressData.watchTime / progressData.videoDuration) * 100;
    const completed = completionPercentage >= (COMPLETION_THRESHOLD * 100);

    // 6. Update video progress
    const updateItem = {
      patientId,
      stage: progressData.stage,
      watchTime: progressData.watchTime,
      videoDuration: progressData.videoDuration,
      completionPercentage: Math.min(completionPercentage, 100),
      completed,
      completedAt: completed ? new Date().toISOString() : null,
      lastWatchedAt: new Date().toISOString(),
      lastWatchedPosition: progressData.lastWatchedPosition || progressData.watchTime,
      attemptCount: progressData.attemptCount || 1
    };

    const putCommand = new PutCommand({
      TableName: TABLES.VIDEO_PROGRESS,
      Item: updateItem
    });

    await ddbDocClient.send(putCommand);

    // 7. Calculate overall progress
    const queryCommand = new QueryCommand({
      TableName: TABLES.VIDEO_PROGRESS,
      KeyConditionExpression: 'patientId = :pid',
      ExpressionAttributeValues: {
        ':pid': patientId
      }
    });

    const allProgressResult = await ddbDocClient.send(queryCommand);
    const allStages = allProgressResult.Items || [];
    const completedCount = allStages.filter((s: any) => s.completed).length;
    const totalStages = 5;

    const overallProgress = {
      completedStages: completedCount,
      totalStages,
      progressPercentage: (completedCount / totalStages) * 100,
      canProceedToConversation: completedCount === totalStages
    };

    // 8. Log progress
    console.log('Video progress updated:', {
      action: 'VIDEO_PROGRESS_UPDATED',
      patientId,
      stage: progressData.stage,
      completed,
      overallProgress: overallProgress.progressPercentage,
      timestamp: new Date().toISOString()
    });

    // 9. Return response
    return successResponse({
      stage: progressData.stage,
      completed,
      completionPercentage,
      overallProgress,
      message: completed 
        ? `${progressData.stage}단계 영상 시청을 완료했습니다! 🎉` 
        : `${progressData.stage}단계 영상 시청 중입니다`
    });

  } catch (error) {
    console.error('Error in updateVideoProgress:', error);
    return errorResponse(error as Error, event, context);
  }
};
