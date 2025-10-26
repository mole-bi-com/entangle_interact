import { APIGatewayProxyHandler } from 'aws-lambda';
import { CognitoService } from '../services/cognito';
import { UserService } from '../services/dynamodb';
import { successResponse, errorResponse } from '../utils/response';
import { User } from '../types/auth';

const cognitoService = new CognitoService();
const userService = new UserService();

// Import email verification service (JavaScript module)
const { verifyCode } = require('../utils/emailService');

export const handler: APIGatewayProxyHandler = async (event) => {
  let cognitoUserId: string | undefined = undefined;

  try {
    if (!event.body) {
      return errorResponse('Request body is required');
    }

    const { email, code, password } = JSON.parse(event.body);

    // Validate required fields
    if (!email || !code) {
      return errorResponse('Email and verification code are required');
    }

    if (!password) {
      return errorResponse('Password is required', 400);
    }

    // Validate password strength
    if (password.length < 8) {
      return errorResponse('Password must be at least 8 characters long');
    }

    // Verify the code
    const verificationResult = await verifyCode(email, code);

    if (!verificationResult.success) {
      return errorResponse(verificationResult.error || 'Verification failed', 400);
    }

    // Get pending user from DynamoDB
    const pendingUser = await userService.getUserByEmail(email);

    if (!pendingUser) {
      return errorResponse('Pending registration not found. Please register again.', 404);
    }

    if (pendingUser.isEmailVerified) {
      return errorResponse('Email already verified. Please login.', 409);
    }

    // Get stored registration data
    const fullName = pendingUser.fullName;
    const phoneNumber = pendingUser.phoneNumber;
    const role = pendingUser.role;
    const licenseNumber = (pendingUser as any).licenseNumber;
    const hospital = (pendingUser as any).hospital;
    const specialty = (pendingUser as any).specialty;

    try {
      // Create user in Cognito
      cognitoUserId = await cognitoService.createUser(
        email,
        password,
        fullName
      );

      if (!cognitoUserId) {
        throw new Error('Failed to create user in Cognito');
      }

      // Update pending user to verified user
      const now = new Date().toISOString();

      // Delete old pending user
      await userService.deleteUser(pendingUser.userId);

      // Create verified user with Cognito userId
      const verifiedUser: User = {
        userId: cognitoUserId,
        email,
        fullName,
        phoneNumber: phoneNumber || '',
        role: role || 'patient',
        isActive: true, // All users active after email verification
        isEmailVerified: true,
        emailVerifiedAt: now,
        createdAt: pendingUser.createdAt, // Keep original creation time
        updatedAt: now,
      };

      // Add doctor-specific fields if role is doctor
      if (role === 'doctor') {
        (verifiedUser as any).licenseNumber = licenseNumber;
        (verifiedUser as any).hospital = hospital;
        (verifiedUser as any).specialty = specialty || '안과 전문의';
        (verifiedUser as any).status = 'active'; // Active immediately after verification
      }

      await userService.createUser(verifiedUser);

      // Send Slack notification for new doctor signup (non-blocking)
      if (role === 'doctor') {
        sendSlackNotification({
          email,
          fullName,
          hospital,
          specialty,
          licenseNumber,
        }).catch(slackError => {
          console.error('Slack notification failed:', slackError);
          // Don't fail registration if Slack notification fails
        });
      }

      // Auto-login after registration
      const tokens = await cognitoService.authenticate(email, password);

      return successResponse({
        message: 'Email verified and registration successful',
        accessToken: tokens.accessToken,
        idToken: tokens.idToken,
        refreshToken: tokens.refreshToken,
        user: {
          userId: verifiedUser.userId,
          email: verifiedUser.email,
          fullName: verifiedUser.fullName,
          role: verifiedUser.role,
        },
      });
    } catch (innerError: any) {
      // Rollback: Delete Cognito user if it was created
      if (cognitoUserId) {
        console.log(`Rollback: Attempting to delete Cognito user ${email}`);
        try {
          await cognitoService.deleteUser(email);
          console.log(`Rollback successful: Deleted Cognito user ${email}`);
        } catch (rollbackError: any) {
          console.error('CRITICAL: Cognito rollback failed:', rollbackError);
          // Log this for manual cleanup - alert administrators
          console.error(`Manual cleanup required for Cognito user: ${email} (userId: ${cognitoUserId})`);
        }
      }

      throw innerError;
    }
  } catch (error: any) {
    console.error('Email verification error:', error);
    return errorResponse(error.message || 'Email verification failed', 500);
  }
};

/**
 * Send Slack notification for new doctor signup
 */
async function sendSlackNotification(doctor: {
  email: string;
  fullName: string;
  hospital?: string;
  specialty?: string;
  licenseNumber?: string;
}) {
  const SLACK_WEBHOOK_URL = process.env.SLACK_WEBHOOK_URL;

  if (!SLACK_WEBHOOK_URL) {
    console.log('Slack webhook URL not configured');
    return;
  }

  const message = {
    text: '🎉 새로운 의사 회원가입',
    blocks: [
      {
        type: 'header',
        text: {
          type: 'plain_text',
          text: '🏥 새로운 의사 계정 생성',
          emoji: true
        }
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*이름:*\n${doctor.fullName}`
          },
          {
            type: 'mrkdwn',
            text: `*이메일:*\n${doctor.email}`
          },
          {
            type: 'mrkdwn',
            text: `*병원:*\n${doctor.hospital || '-'}`
          },
          {
            type: 'mrkdwn',
            text: `*전문분야:*\n${doctor.specialty || '-'}`
          },
          {
            type: 'mrkdwn',
            text: `*면허번호:*\n${doctor.licenseNumber || '-'}`
          },
          {
            type: 'mrkdwn',
            text: `*가입일시:*\n${new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}`
          }
        ]
      },
      {
        type: 'context',
        elements: [
          {
            type: 'mrkdwn',
            text: '✅ 이메일 인증 완료 | ✅ 계정 활성화됨'
          }
        ]
      }
    ]
  };

  const response = await fetch(SLACK_WEBHOOK_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(message),
  });

  if (!response.ok) {
    throw new Error(`Slack notification failed: ${response.statusText}`);
  }

  console.log(`Slack notification sent for ${doctor.email}`);
}
