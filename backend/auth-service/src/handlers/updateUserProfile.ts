import { APIGatewayProxyHandler } from 'aws-lambda';
import { UserService } from '../services/dynamodb';
import { successResponse, errorResponse } from '../utils/response';
import { UpdateProfileRequest } from '../types/auth';

const userService = new UserService();

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    if (!event.body) {
      return errorResponse('Request body is required');
    }

    // Get user ID from Cognito authorizer
    const userId = event.requestContext.authorizer?.claims?.sub;

    if (!userId) {
      return errorResponse('User ID not found in token', 401);
    }

    const updates: UpdateProfileRequest = JSON.parse(event.body);

    // Validate that at least one field is being updated
    if (
      !updates.fullName &&
      !updates.phoneNumber &&
      !updates.dateOfBirth
    ) {
      return errorResponse('At least one field must be provided for update');
    }

    // Update user in DynamoDB
    const updatedUser = await userService.updateUser(userId, updates);

    return successResponse({
      message: 'Profile updated successfully',
      profile: {
        userId: updatedUser.userId,
        email: updatedUser.email,
        fullName: updatedUser.fullName,
        phoneNumber: updatedUser.phoneNumber,
        dateOfBirth: updatedUser.dateOfBirth,
        role: updatedUser.role,
        assignedDoctorId: updatedUser.assignedDoctorId,
      },
    });
  } catch (error: any) {
    console.error('Update profile error:', error);
    return errorResponse(error.message || 'Failed to update profile', 500);
  }
};