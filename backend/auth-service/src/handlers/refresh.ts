import { APIGatewayProxyHandler } from 'aws-lambda';
import { CognitoService } from '../services/cognito';
import { successResponse, errorResponse } from '../utils/response';
import { RefreshTokenRequest } from '../types/auth';
import * as jwt from 'jsonwebtoken';

const cognitoService = new CognitoService();
const JWT_SECRET = process.env.JWT_SECRET || 'entangle-secret-key-prod-2025';

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    if (!event.body) {
      return errorResponse('Request body is required');
    }

    const { refreshToken }: RefreshTokenRequest = JSON.parse(event.body);

    if (!refreshToken) {
      return errorResponse('Refresh token is required');
    }

    // Detect token type: JWT (patient) or Cognito
    // JWT tokens start with "eyJ", Cognito tokens don't follow this pattern
    const isPatientJWT = refreshToken.startsWith('eyJ');

    if (isPatientJWT) {
      // Handle patient JWT refresh token
      try {
        const decoded: any = jwt.verify(refreshToken, JWT_SECRET);

        // Verify it's a refresh token
        if (decoded.type !== 'refresh') {
          return errorResponse('Invalid refresh token type', 401);
        }

        // Generate new access token
        const newAccessToken = jwt.sign(
          {
            userId: decoded.userId,
            patientNumber: decoded.patientNumber,
            role: 'patient',
          },
          JWT_SECRET,
          { expiresIn: '7d' }
        );

        return successResponse({
          accessToken: newAccessToken,
          idToken: newAccessToken, // Same as access token for patients
        });
      } catch (jwtError: any) {
        console.error('Patient JWT refresh error:', jwtError);
        return errorResponse('Invalid or expired refresh token', 401);
      }
    } else {
      // Handle Cognito refresh token (doctors, admins)
      const tokens = await cognitoService.refreshToken(refreshToken);

      if (!tokens.accessToken || !tokens.idToken) {
        return errorResponse('Token refresh failed', 401);
      }

      return successResponse({
        accessToken: tokens.accessToken,
        idToken: tokens.idToken,
      });
    }
  } catch (error: any) {
    console.error('Refresh error:', error);
    return errorResponse(error.message || 'Token refresh failed', 500);
  }
};