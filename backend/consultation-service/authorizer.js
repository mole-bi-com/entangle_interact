/**
 * Custom Lambda Authorizer
 * Validates both Cognito tokens and Patient JWT tokens
 * Updated: 2025-10-26 - Fix dependency packaging
 */

const jwt = require('jsonwebtoken');
const { CognitoJwtVerifier } = require('aws-jwt-verify');

const JWT_SECRET = process.env.JWT_SECRET || 'entangle-secret-key-prod-2025';
const USER_POOL_ID = 'ap-northeast-2_pkcnyoUZl';
const CLIENT_ID = '2qftebvqpsf9spe57tdkvfudaa';

// Create Cognito verifier
const cognitoVerifier = CognitoJwtVerifier.create({
  userPoolId: USER_POOL_ID,
  tokenUse: 'id',
  clientId: CLIENT_ID,
});

/**
 * Generate IAM policy for API Gateway
 */
function generatePolicy(principalId, effect, resource, context = {}) {
  // Allow access to all methods and paths in the API
  // Extract API Gateway ARN prefix: arn:aws:execute-api:region:account:api-id/stage
  const arnParts = resource.split('/');
  const apiGatewayArnPrefix = arnParts.slice(0, 2).join('/');
  const wildcardResource = `${apiGatewayArnPrefix}/*`;

  const authResponse = {
    principalId,
    policyDocument: {
      Version: '2012-10-17',
      Statement: [
        {
          Action: 'execute-api:Invoke',
          Effect: effect,
          Resource: wildcardResource,
        },
      ],
    },
    context,
  };

  return authResponse;
}

/**
 * Main authorizer handler
 */
exports.handler = async (event) => {
  console.log('Authorizer event:', JSON.stringify(event, null, 2));

  const token = event.authorizationToken?.replace('Bearer ', '');

  if (!token) {
    throw new Error('Unauthorized - No token provided');
  }

  try {
    // First, try to verify as Cognito token
    try {
      const payload = await cognitoVerifier.verify(token);
      console.log('Cognito token verified:', payload);

      return generatePolicy(payload.sub, 'Allow', event.methodArn, {
        sub: payload.sub,
        email: payload.email || '',
        role: 'doctor', // Cognito users are doctors/admins
        tokenType: 'cognito',
      });
    } catch (cognitoError) {
      console.log('Not a Cognito token, trying JWT...', cognitoError.message);

      // If Cognito verification fails, try custom JWT
      const decoded = jwt.verify(token, JWT_SECRET);
      console.log('JWT token verified:', decoded);

      // JWT tokens are for patients
      if (decoded.role !== 'patient') {
        throw new Error('Invalid JWT token role');
      }

      return generatePolicy(decoded.userId, 'Allow', event.methodArn, {
        sub: decoded.userId,
        patientNumber: decoded.patientNumber || '',
        role: 'patient',
        assignedDoctorId: decoded.assignedDoctorId || '',
        tokenType: 'jwt',
      });
    }
  } catch (error) {
    console.error('Token verification failed:', error);
    throw new Error('Unauthorized - Invalid token');
  }
};
