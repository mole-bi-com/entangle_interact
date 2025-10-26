import { APIGatewayProxyHandler } from 'aws-lambda';
import { CognitoService } from '../services/cognito';
import { UserService } from '../services/dynamodb';
import { successResponse, errorResponse } from '../utils/response';
import { LoginRequest } from '../types/auth';

const cognitoService = new CognitoService();
const userService = new UserService();

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    if (!event.body) {
      return errorResponse('Request body is required');
    }

    const { email, password }: LoginRequest = JSON.parse(event.body);

    if (!email || !password) {
      return errorResponse('Email and password are required');
    }

    // Authenticate with Cognito
    const tokens = await cognitoService.authenticate(email, password);

    if (!tokens.accessToken || !tokens.idToken || !tokens.refreshToken) {
      return errorResponse('Authentication failed', 401);
    }

    // Get user from DynamoDB
    const user = await userService.getUserByEmail(email);

    if (!user) {
      return errorResponse('User not found', 404);
    }

    // Update last login
    await userService.updateLastLogin(user.userId);

    // Return all user fields (including doctor-specific fields like licenseNumber, hospital, avatarConfig)
    const { isActive, ...userProfile } = user;

    return successResponse({
      accessToken: tokens.accessToken,
      idToken: tokens.idToken,
      refreshToken: tokens.refreshToken,
      user: userProfile,
    });
  } catch (error: any) {
    console.error('Login error:', error);
    return errorResponse(error.message || 'Login failed', 500);
  }
};