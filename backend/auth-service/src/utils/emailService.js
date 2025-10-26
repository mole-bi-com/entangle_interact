const { SESClient, SendEmailCommand } = require('@aws-sdk/client-ses');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, PutCommand, GetCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb');
const fs = require('fs');
const path = require('path');

const region = process.env.REGION || 'ap-northeast-2';

const sesClient = new SESClient({ region });
const ddbClient = new DynamoDBClient({ region });
const dynamoDB = DynamoDBDocumentClient.from(ddbClient);

const VERIFICATION_TOKENS_TABLE = process.env.VERIFICATION_TOKENS_TABLE || 'entangle-email-verification-tokens-dev';
const FROM_EMAIL = process.env.FROM_EMAIL || 'no-reply@entanglecare.com';

/**
 * Generate a 6-digit verification code
 */
function generateVerificationCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Load and process email template
 */
function loadTemplate(templateName, variables) {
  const templatePath = path.join(__dirname, '../../templates', `${templateName}.html`);
  const textTemplatePath = path.join(__dirname, '../../templates', `${templateName}.txt`);

  let htmlContent = fs.readFileSync(templatePath, 'utf8');
  let textContent = fs.readFileSync(textTemplatePath, 'utf8');

  // Replace variables in template
  Object.keys(variables).forEach(key => {
    const regex = new RegExp(`{{${key}}}`, 'g');
    htmlContent = htmlContent.replace(regex, variables[key]);
    textContent = textContent.replace(regex, variables[key]);
  });

  return { htmlContent, textContent };
}

/**
 * Store verification code in DynamoDB
 */
async function storeVerificationCode(email, code, fullName) {
  const expiresAt = Math.floor(Date.now() / 1000) + 1800; // 30 minutes from now in Unix timestamp

  const params = {
    TableName: VERIFICATION_TOKENS_TABLE,
    Item: {
      email,
      code,
      fullName,
      expiresAt,
      createdAt: new Date().toISOString(),
      verified: false,
      attempts: 0
    }
  };

  await dynamoDB.send(new PutCommand(params));
  console.log(`Verification code stored for ${email}`);
}

/**
 * Send verification email
 */
async function sendVerificationEmail(email, fullName) {
  try {
    // Generate verification code
    const verificationCode = generateVerificationCode();

    // Store verification code in DynamoDB
    await storeVerificationCode(email, verificationCode, fullName);

    // Load email templates
    const { htmlContent, textContent } = loadTemplate('email-verification', {
      fullName,
      verificationCode
    });

    // Send email via SES
    const params = {
      Source: FROM_EMAIL,
      Destination: {
        ToAddresses: [email]
      },
      Message: {
        Subject: {
          Data: '[Entangle] 이메일 인증번호',
          Charset: 'UTF-8'
        },
        Body: {
          Html: {
            Data: htmlContent,
            Charset: 'UTF-8'
          },
          Text: {
            Data: textContent,
            Charset: 'UTF-8'
          }
        }
      }
    };

    const command = new SendEmailCommand(params);
    const result = await sesClient.send(command);
    console.log(`Verification email sent to ${email}:`, result.MessageId);

    return {
      success: true,
      messageId: result.MessageId
    };
  } catch (error) {
    console.error('Failed to send verification email:', error);
    throw error;
  }
}

/**
 * Verify the verification code
 */
async function verifyCode(email, code) {
  try {
    // Get verification record from DynamoDB
    const params = {
      TableName: VERIFICATION_TOKENS_TABLE,
      Key: { email }
    };

    const result = await dynamoDB.send(new GetCommand(params));

    if (!result.Item) {
      return {
        success: false,
        error: '인증번호를 찾을 수 없습니다. 다시 요청해주세요.'
      };
    }

    const record = result.Item;

    // Check if already verified
    if (record.verified) {
      return {
        success: false,
        error: '이미 인증이 완료되었습니다.'
      };
    }

    // Check expiration
    const now = Math.floor(Date.now() / 1000);
    if (now > record.expiresAt) {
      return {
        success: false,
        error: '인증번호가 만료되었습니다. 다시 요청해주세요.'
      };
    }

    // Check attempts limit (max 5 attempts)
    if (record.attempts >= 5) {
      return {
        success: false,
        error: '인증 시도 횟수를 초과했습니다. 다시 요청해주세요.'
      };
    }

    // Verify code
    if (record.code !== code) {
      // Increment attempts
      await dynamoDB.send(new UpdateCommand({
        TableName: VERIFICATION_TOKENS_TABLE,
        Key: { email },
        UpdateExpression: 'SET attempts = attempts + :inc',
        ExpressionAttributeValues: {
          ':inc': 1
        }
      }));

      return {
        success: false,
        error: `인증번호가 일치하지 않습니다. (${record.attempts + 1}/5)`
      };
    }

    // Mark as verified
    await dynamoDB.send(new UpdateCommand({
      TableName: VERIFICATION_TOKENS_TABLE,
      Key: { email },
      UpdateExpression: 'SET verified = :verified, verifiedAt = :verifiedAt',
      ExpressionAttributeValues: {
        ':verified': true,
        ':verifiedAt': new Date().toISOString()
      }
    }));

    return {
      success: true,
      message: '이메일 인증이 완료되었습니다.'
    };
  } catch (error) {
    console.error('Failed to verify code:', error);
    throw error;
  }
}

/**
 * Check if email is verified
 */
async function isEmailVerified(email) {
  try {
    const params = {
      TableName: VERIFICATION_TOKENS_TABLE,
      Key: { email }
    };

    const result = await dynamoDB.send(new GetCommand(params));

    if (!result.Item) {
      return false;
    }

    return result.Item.verified === true;
  } catch (error) {
    console.error('Failed to check email verification:', error);
    return false;
  }
}

module.exports = {
  sendVerificationEmail,
  verifyCode,
  isEmailVerified,
  generateVerificationCode
};
