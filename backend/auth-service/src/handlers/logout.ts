import { APIGatewayProxyHandler } from 'aws-lambda';
import { successResponse, errorResponse } from '../utils/response';

export const handler: APIGatewayProxyHandler = async (_event) => {
  try {
    // Cognito handles token invalidation on the client side
    // Here we can add additional cleanup logic if needed
    // For example: logging, session tracking, etc.

    return successResponse({
      message: 'Logout successful',
    });
  } catch (error: any) {
    console.error('Logout error:', error);
    return errorResponse(error.message || 'Logout failed', 500);
  }
};