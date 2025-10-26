import { APIGatewayProxyHandler } from 'aws-lambda';
import { CognitoService } from '../services/cognito';
import { UserService } from '../services/dynamodb';
import { successResponse, errorResponse } from '../utils/response';

const cognitoService = new CognitoService();
const userService = new UserService();

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    // Get user ID and email from Cognito authorizer
    const userId = event.requestContext.authorizer?.claims?.sub;
    const email = event.requestContext.authorizer?.claims?.email;

    if (!userId || !email) {
      return errorResponse('User ID or email not found in token', 401);
    }

    // Get user from DynamoDB to verify existence
    const user = await userService.getUserById(userId);

    if (!user) {
      return errorResponse('User not found', 404);
    }

    // Store user role for logging
    const userRole = user.role;
    const userName = user.fullName;

    console.log(`[DELETE ACCOUNT] Starting account deletion for ${userName} (${email}), Role: ${userRole}, UserID: ${userId}`);

    // Step 1: Delete from Cognito first
    // If this fails, we haven't modified DynamoDB yet
    try {
      await cognitoService.deleteUser(email);
      console.log(`[DELETE ACCOUNT] Cognito user deleted successfully: ${email}`);
    } catch (cognitoError: any) {
      console.error(`[DELETE ACCOUNT] Cognito deletion failed for ${email}:`, cognitoError);
      return errorResponse(
        `Failed to delete Cognito account: ${cognitoError.message}`,
        500
      );
    }

    // Step 2: Delete from DynamoDB
    // If this fails, we need to rollback Cognito deletion (but can't - so log critical error)
    try {
      await userService.deleteUser(userId);
      console.log(`[DELETE ACCOUNT] DynamoDB user deleted successfully: ${userId}`);
    } catch (dynamoError: any) {
      console.error(`[DELETE ACCOUNT] CRITICAL: DynamoDB deletion failed for ${userId}:`, dynamoError);
      console.error(`[DELETE ACCOUNT] CRITICAL: Orphaned Cognito account exists for ${email}`);
      console.error(`[DELETE ACCOUNT] Manual cleanup required - User: ${userName}, Email: ${email}, UserID: ${userId}`);

      // Return error to user
      return errorResponse(
        'Account deletion partially failed. Please contact support for assistance.',
        500
      );
    }

    console.log(`[DELETE ACCOUNT] Account deletion completed successfully for ${email}`);

    return successResponse({
      success: true,
      message: 'Account deleted successfully',
      deletedUser: {
        email,
        role: userRole,
        deletedAt: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    console.error('[DELETE ACCOUNT] Unexpected error:', error);
    return errorResponse(
      error.message || 'Failed to delete account',
      500
    );
  }
};
