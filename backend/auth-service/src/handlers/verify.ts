import { APIGatewayProxyHandler } from 'aws-lambda';
import { UserService } from '../services/dynamodb';
import { successResponse, errorResponse } from '../utils/response';

const userService = new UserService();

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    // Get user ID from Cognito authorizer
    const userId = event.requestContext.authorizer?.claims?.sub;

    if (!userId) {
      return errorResponse('User ID not found in token', 401);
    }

    // Get user from DynamoDB
    const user = await userService.getUserById(userId);

    if (!user) {
      return errorResponse('User not found', 404);
    }

    if (!user.isActive) {
      return errorResponse('User account is inactive', 403);
    }

    return successResponse({
      user: {
        userId: user.userId,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        assignedDoctorId: user.assignedDoctorId,
        phoneNumber: user.phoneNumber,
        dateOfBirth: user.dateOfBirth,
      },
    });
  } catch (error: any) {
    console.error('Verify error:', error);
    return errorResponse(error.message || 'Verification failed', 500);
  }
};