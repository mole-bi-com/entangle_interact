import {
  CognitoIdentityProviderClient,
  AdminInitiateAuthCommand,
  AdminCreateUserCommand,
  AdminSetUserPasswordCommand,
  AdminGetUserCommand,
  AdminUpdateUserAttributesCommand,
  AdminDeleteUserCommand,
  InitiateAuthCommand,
} from '@aws-sdk/client-cognito-identity-provider';

const client = new CognitoIdentityProviderClient({
  region: process.env.REGION,
});

const USER_POOL_ID = process.env.COGNITO_USER_POOL_ID || '';
const CLIENT_ID = process.env.COGNITO_CLIENT_ID || '';

export class CognitoService {
  async authenticate(email: string, password: string) {
    try {
      const command = new AdminInitiateAuthCommand({
        UserPoolId: USER_POOL_ID,
        ClientId: CLIENT_ID,
        AuthFlow: 'ADMIN_NO_SRP_AUTH',
        AuthParameters: {
          USERNAME: email,
          PASSWORD: password,
        },
      });

      const response = await client.send(command);
      return {
        accessToken: response.AuthenticationResult?.AccessToken,
        idToken: response.AuthenticationResult?.IdToken,
        refreshToken: response.AuthenticationResult?.RefreshToken,
      };
    } catch (error: any) {
      console.error('Authentication error:', error);
      throw new Error(error.message || 'Authentication failed');
    }
  }

  async refreshToken(refreshToken: string) {
    try {
      const command = new InitiateAuthCommand({
        ClientId: CLIENT_ID,
        AuthFlow: 'REFRESH_TOKEN_AUTH',
        AuthParameters: {
          REFRESH_TOKEN: refreshToken,
        },
      });

      const response = await client.send(command);
      return {
        accessToken: response.AuthenticationResult?.AccessToken,
        idToken: response.AuthenticationResult?.IdToken,
      };
    } catch (error: any) {
      console.error('Token refresh error:', error);
      throw new Error(error.message || 'Token refresh failed');
    }
  }

  async createUser(email: string, password: string, fullName: string) {
    try {
      // Create user
      const createCommand = new AdminCreateUserCommand({
        UserPoolId: USER_POOL_ID,
        Username: email,
        UserAttributes: [
          { Name: 'email', Value: email },
          { Name: 'email_verified', Value: 'true' },
          { Name: 'name', Value: fullName },
        ],
        MessageAction: 'SUPPRESS', // Don't send welcome email
      });

      const createResponse = await client.send(createCommand);
      const userId = createResponse.User?.Attributes?.find(
        (attr) => attr.Name === 'sub'
      )?.Value;

      // Set permanent password
      const passwordCommand = new AdminSetUserPasswordCommand({
        UserPoolId: USER_POOL_ID,
        Username: email,
        Password: password,
        Permanent: true,
      });

      await client.send(passwordCommand);

      return userId;
    } catch (error: any) {
      console.error('User creation error:', error);
      throw new Error(error.message || 'User creation failed');
    }
  }

  async getUserAttributes(accessToken: string) {
    try {
      const command = new AdminGetUserCommand({
        UserPoolId: USER_POOL_ID,
        Username: accessToken,
      });

      const response = await client.send(command);
      return response.UserAttributes;
    } catch (error: any) {
      console.error('Get user attributes error:', error);
      throw new Error(error.message || 'Failed to get user attributes');
    }
  }

  async updateUserAttributes(
    username: string,
    attributes: Record<string, string>
  ) {
    try {
      const userAttributes = Object.entries(attributes).map(([key, value]) => ({
        Name: key,
        Value: value,
      }));

      const command = new AdminUpdateUserAttributesCommand({
        UserPoolId: USER_POOL_ID,
        Username: username,
        UserAttributes: userAttributes,
      });

      await client.send(command);
    } catch (error: any) {
      console.error('Update user attributes error:', error);
      throw new Error(error.message || 'Failed to update user attributes');
    }
  }

  async deleteUser(username: string) {
    try {
      const command = new AdminDeleteUserCommand({
        UserPoolId: USER_POOL_ID,
        Username: username,
      });

      await client.send(command);
    } catch (error: any) {
      console.error('Delete user error:', error);
      throw new Error(error.message || 'Failed to delete user');
    }
  }
}