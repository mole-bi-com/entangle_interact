/**
 * Cognito User Migration Lambda Trigger
 *
 * This Lambda function is triggered when a user tries to sign in to the new Cognito User Pool
 * but doesn't exist yet. It checks the old User Pool and migrates the user if authentication succeeds.
 *
 * Trigger: UserMigration_Authentication
 */

import {
  CognitoIdentityProviderClient,
  AdminInitiateAuthCommand,
  AdminGetUserCommand,
  AuthFlowType,
} from '@aws-sdk/client-cognito-identity-provider';

// Old Cognito User Pool (Terraform-deployed)
const OLD_USER_POOL_ID = process.env.OLD_USER_POOL_ID || 'ap-northeast-2_hLtzisX43';
const OLD_CLIENT_ID = process.env.OLD_CLIENT_ID || '1bnbbja49kcpipo8naaaojqfke';
const AWS_REGION = process.env.AWS_REGION || 'ap-northeast-2';

const cognitoClient = new CognitoIdentityProviderClient({ region: AWS_REGION });

interface CognitoUserMigrationEvent {
  version: string;
  triggerSource: string;
  region: string;
  userPoolId: string;
  userName: string;
  request: {
    password?: string;
    validationData?: Record<string, string>;
  };
  response: {
    userAttributes?: Record<string, string>;
    finalUserStatus?: 'CONFIRMED' | 'RESET_REQUIRED';
    messageAction?: 'SUPPRESS';
    desiredDeliveryMediums?: string[];
  };
}

export const handler = async (event: CognitoUserMigrationEvent): Promise<CognitoUserMigrationEvent> => {
  console.log('Migration event received:', JSON.stringify(event, null, 2));

  const { userName, request, triggerSource } = event;
  const { password } = request;

  // Only handle UserMigration_Authentication trigger
  if (triggerSource !== 'UserMigration_Authentication') {
    console.log(`Ignoring trigger source: ${triggerSource}`);
    return event;
  }

  if (!password) {
    console.error('No password provided for authentication');
    throw new Error('Password is required for migration');
  }

  try {
    // Step 1: Try to authenticate user in old User Pool
    console.log(`Attempting to authenticate user in old pool: ${userName}`);

    const authCommand = new AdminInitiateAuthCommand({
      UserPoolId: OLD_USER_POOL_ID,
      ClientId: OLD_CLIENT_ID,
      AuthFlow: AuthFlowType.ADMIN_NO_SRP_AUTH,
      AuthParameters: {
        USERNAME: userName,
        PASSWORD: password,
      },
    });

    const authResponse = await cognitoClient.send(authCommand);

    if (!authResponse.AuthenticationResult) {
      console.error('Authentication failed - no auth result');
      throw new Error('Authentication failed');
    }

    console.log('✅ User authenticated successfully in old pool');

    // Step 2: Get user attributes from old pool
    const getUserCommand = new AdminGetUserCommand({
      UserPoolId: OLD_USER_POOL_ID,
      Username: userName,
    });

    const userResponse = await cognitoClient.send(getUserCommand);
    console.log('✅ User attributes retrieved from old pool');

    // Step 3: Build user attributes for new pool
    const userAttributes: Record<string, string> = {
      email: userName, // userName is the email
      email_verified: 'true',
    };

    // Copy additional attributes if they exist
    if (userResponse.UserAttributes) {
      for (const attr of userResponse.UserAttributes) {
        if (attr.Name && attr.Value) {
          // Copy relevant attributes
          if (attr.Name === 'name' || attr.Name === 'phone_number' || attr.Name === 'custom:role') {
            userAttributes[attr.Name] = attr.Value;
          }
        }
      }
    }

    // Step 4: Set response to migrate user to new pool
    event.response.userAttributes = userAttributes;
    event.response.finalUserStatus = 'CONFIRMED';
    event.response.messageAction = 'SUPPRESS'; // Don't send welcome email

    console.log('✅ User migration prepared successfully');
    console.log('User attributes:', userAttributes);

    return event;

  } catch (error: any) {
    console.error('❌ Migration error:', error);

    // If authentication fails in old pool, user doesn't exist or wrong password
    if (error.name === 'NotAuthorizedException' || error.name === 'UserNotFoundException') {
      console.log('User not found in old pool or wrong password');
      throw new Error('User not found or incorrect password');
    }

    // Other errors
    console.error('Unexpected error during migration:', error.message);
    throw error;
  }
};
