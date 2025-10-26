const { sendVerificationEmail } = require('../utils/emailService');

// CORS headers
const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
};

// Helper function to create response
const createResponse = (statusCode, body) => ({
  statusCode,
  headers,
  body: JSON.stringify(body)
});

/**
 * Resend verification email
 */
module.exports.handler = async (event) => {
  try {
    const { email, fullName } = JSON.parse(event.body);

    // Validate required fields
    if (!email || !fullName) {
      return createResponse(400, { error: '이메일과 이름을 입력해주세요.' });
    }

    // Send verification email
    try {
      await sendVerificationEmail(email, fullName);

      return createResponse(200, {
        success: true,
        message: '인증번호가 재전송되었습니다.'
      });
    } catch (emailError) {
      console.error('Failed to resend verification email:', emailError);
      return createResponse(500, {
        error: '인증 이메일 재전송에 실패했습니다. 잠시 후 다시 시도해주세요.'
      });
    }
  } catch (error) {
    console.error('Resend verification error:', error);
    return createResponse(500, { error: '서버 오류가 발생했습니다.' });
  }
};
