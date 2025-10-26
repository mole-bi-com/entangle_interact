import { APIGatewayProxyHandler } from 'aws-lambda';
import { UserService } from '../services/dynamodb';
import { successResponse, errorResponse } from '../utils/response';
import { RegisterRequest, User } from '../types/auth';
import { v4 as uuidv4 } from 'uuid';

const userService = new UserService();

// Import email service (JavaScript module)
const { sendVerificationEmail } = require('../utils/emailService');

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    if (!event.body) {
      return errorResponse('Request body is required');
    }

    const {
      email,
      password,
      fullName,
      phoneNumber,
      role,
      licenseNumber,
      hospital,
      specialty,
    }: RegisterRequest = JSON.parse(event.body);

    // Validate required fields
    if (!email || !password || !fullName) {
      return errorResponse('Email, password, and full name are required');
    }

    // Validate password strength
    if (password.length < 8) {
      return errorResponse('Password must be at least 8 characters long');
    }

    // Validate doctor-specific fields
    if (role === 'doctor') {
      if (!licenseNumber || !hospital) {
        return errorResponse('License number and hospital are required for doctor registration');
      }
    }

    // Check if user already exists
    const existingUser = await userService.getUserByEmail(email);
    if (existingUser) {
      // Check if user is unverified and created more than 10 minutes ago
      const isUnverified = !existingUser.isEmailVerified;
      const createdAt = new Date(existingUser.createdAt);
      const now = new Date();
      const minutesSinceCreation = (now.getTime() - createdAt.getTime()) / (1000 * 60);

      if (isUnverified && minutesSinceCreation > 10) {
        // Delete expired unverified user from DynamoDB
        console.log(`Deleting expired unverified user: ${email} (created ${minutesSinceCreation.toFixed(1)} minutes ago)`);

        try {
          await userService.deleteUser(existingUser.userId);
          console.log(`Successfully deleted expired user: ${email}`);
        } catch (dbError: any) {
          console.error(`Failed to delete expired user ${email}:`, dbError);
          return errorResponse(
            'Failed to clean up expired registration. Please try again in a few moments.',
            500
          );
        }

        // Continue with registration after successful deletion
      } else if (isUnverified) {
        // User exists but not verified, less than 10 minutes
        // Allow resending verification email
        console.log(`Resending verification email to pending user: ${email}`);

        try {
          await sendVerificationEmail(email, fullName);

          return successResponse({
            message: 'Verification email resent successfully',
            email: email,
            status: 'pending',
          });
        } catch (emailError: any) {
          console.error('Email resending error:', emailError);
          return errorResponse('Failed to resend verification email. Please try again.', 500);
        }
      } else {
        // User is verified
        return errorResponse('User with this email already exists', 409);
      }
    }

    // Create pending user in DynamoDB (not in Cognito yet)
    const now = new Date().toISOString();
    const userId = `pending-${uuidv4()}`;

    const pendingUser: User = {
      userId,
      email,
      fullName,
      phoneNumber: phoneNumber || '',
      role: role || 'doctor',
      isActive: false, // Not active until email verified
      isEmailVerified: false, // Pending email verification
      createdAt: now,
      updatedAt: now,
    };

    // Note: Password is NOT stored in DynamoDB for security
    // Frontend will send it again during email verification
    // This prevents password exposure if DynamoDB is compromised

    // Add doctor-specific fields if role is doctor
    if (role === 'doctor') {
      (pendingUser as any).licenseNumber = licenseNumber;
      (pendingUser as any).hospital = hospital;
      (pendingUser as any).specialty = specialty || '안과 전문의';
      (pendingUser as any).status = 'pending'; // Pending approval
    }

    await userService.createUser(pendingUser);

    // Send verification email
    try {
      await sendVerificationEmail(email, fullName);

      return successResponse({
        message: 'Verification email sent successfully',
        email: email,
        status: 'pending',
      });
    } catch (emailError: any) {
      console.error('Email sending error:', emailError);

      // Rollback: delete pending user if email fails
      try {
        await userService.deleteUser(userId);
      } catch (rollbackError) {
        console.error('Rollback error:', rollbackError);
      }

      return errorResponse('Failed to send verification email. Please try again.', 500);
    }
  } catch (error: any) {
    console.error('Registration error:', error);
    return errorResponse(error.message || 'Registration failed', 500);
  }
};
