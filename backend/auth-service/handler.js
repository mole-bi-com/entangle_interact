const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, QueryCommand, ScanCommand, GetCommand, PutCommand, UpdateCommand, DeleteCommand } = require('@aws-sdk/lib-dynamodb');

const client = new DynamoDBClient({ region: process.env.AWS_REGION || 'ap-northeast-2' });
const dynamoDB = DynamoDBDocumentClient.from(client);
const USERS_TABLE = process.env.USERS_TABLE || 'entangle-users-dev';
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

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

// Register new user
module.exports.register = async (event) => {
  try {
    const { email, password, fullName, phoneNumber, role, ...additionalData } = JSON.parse(event.body);

    // Validate required fields
    if (!email || !password || !fullName || !phoneNumber || !role) {
      return createResponse(400, { error: 'Missing required fields' });
    }

    // Check if user already exists
    const existingUser = await dynamoDB.send(new GetCommand({
      TableName: USERS_TABLE,
      Key: { email }
    }));

    if (existingUser.Item) {
      return createResponse(409, { error: '이미 등록된 이메일입니다.' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user object
    const userId = `${role}-${uuidv4()}`;
    const user = {
      userId,
      email,
      password: hashedPassword,
      fullName,
      phoneNumber,
      role,
      status: role === 'doctor' ? 'pending' : 'active',
      createdAt: new Date().toISOString(),
      lastLogin: null,
      ...additionalData
    };

    // Save to DynamoDB
    await dynamoDB.send(new PutCommand({
      TableName: USERS_TABLE,
      Item: user
    }));

    // Remove password from response
    delete user.password;

    // Generate token
    const token = jwt.sign({ userId, email, role }, JWT_SECRET, { expiresIn: '24h' });

    return createResponse(201, { 
      message: '회원가입이 완료되었습니다.',
      user,
      token
    });
  } catch (error) {
    console.error('Register error:', error);
    return createResponse(500, { error: 'Internal server error' });
  }
};

// Login user
module.exports.login = async (event) => {
  try {
    const { email, password } = JSON.parse(event.body);

    // Validate inputs
    if (!email || !password) {
      return createResponse(400, { error: 'Email and password are required' });
    }

    // Get user from DynamoDB
    const result = await dynamoDB.send(new GetCommand({
      TableName: USERS_TABLE,
      Key: { email }
    }));

    if (!result.Item) {
      return createResponse(401, { error: '이메일 또는 비밀번호가 올바르지 않습니다.' });
    }

    const user = result.Item;

    // Check password
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return createResponse(401, { error: '이메일 또는 비밀번호가 올바르지 않습니다.' });
    }

    // Check if account is suspended
    if (user.status === 'suspended') {
      return createResponse(403, { error: '계정이 정지되었습니다.' });
    }

    // Update last login
    await dynamoDB.send(new UpdateCommand({
      TableName: USERS_TABLE,
      Key: { email },
      UpdateExpression: 'SET lastLogin = :now',
      ExpressionAttributeValues: {
        ':now': new Date().toISOString()
      }
    }));

    // Remove password from response
    delete user.password;

    // Generate token
    const token = jwt.sign(
      { userId: user.userId, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    return createResponse(200, { user, token });
  } catch (error) {
    console.error('Login error:', error);
    return createResponse(500, { error: 'Internal server error' });
  }
};

// Get user profile
module.exports.getProfile = async (event) => {
  try {
    // Get user ID from token
    const token = event.headers.Authorization?.replace('Bearer ', '');
    if (!token) {
      return createResponse(401, { error: 'No token provided' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Get user from DynamoDB
    const result = await dynamoDB.send(new GetCommand({
      TableName: USERS_TABLE,
      Key: { email: decoded.email }
    }));

    if (!result.Item) {
      return createResponse(404, { error: 'User not found' });
    }

    const user = result.Item;
    delete user.password;

    return createResponse(200, { user });
  } catch (error) {
    console.error('Get profile error:', error);
    if (error.name === 'JsonWebTokenError') {
      return createResponse(401, { error: 'Invalid token' });
    }
    return createResponse(500, { error: 'Internal server error' });
  }
};

// Update user profile
module.exports.updateProfile = async (event) => {
  try {
    const token = event.headers.Authorization?.replace('Bearer ', '');
    if (!token) {
      return createResponse(401, { error: 'No token provided' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const updates = JSON.parse(event.body);

    // Remove fields that shouldn't be updated this way
    delete updates.email;
    delete updates.password;
    delete updates.userId;
    delete updates.role;

    // Build update expression
    const updateExpression = [];
    const expressionAttributeValues = {};
    const expressionAttributeNames = {};

    Object.keys(updates).forEach(key => {
      updateExpression.push(`#${key} = :${key}`);
      expressionAttributeNames[`#${key}`] = key;
      expressionAttributeValues[`:${key}`] = updates[key];
    });

    if (updateExpression.length === 0) {
      return createResponse(400, { error: 'No valid fields to update' });
    }

    // Update in DynamoDB
    const result = await dynamoDB.send(new UpdateCommand({
      TableName: USERS_TABLE,
      Key: { email: decoded.email },
      UpdateExpression: `SET ${updateExpression.join(', ')}`,
      ExpressionAttributeNames: expressionAttributeNames,
      ExpressionAttributeValues: expressionAttributeValues,
      ReturnValues: 'ALL_NEW'
    }));

    const user = result.Attributes;
    delete user.password;

    return createResponse(200, { 
      message: '프로필이 업데이트되었습니다.',
      user 
    });
  } catch (error) {
    console.error('Update profile error:', error);
    if (error.name === 'JsonWebTokenError') {
      return createResponse(401, { error: 'Invalid token' });
    }
    return createResponse(500, { error: 'Internal server error' });
  }
};

// Reset password request
module.exports.requestPasswordReset = async (event) => {
  try {
    const { email } = JSON.parse(event.body);

    if (!email) {
      return createResponse(400, { error: 'Email is required' });
    }

    // Check if user exists
    const result = await dynamoDB.send(new GetCommand({
      TableName: USERS_TABLE,
      Key: { email }
    }));

    if (!result.Item) {
      // Don't reveal if email exists
      return createResponse(200, { message: '비밀번호 재설정 링크가 이메일로 전송되었습니다.' });
    }

    // Generate reset token
    const resetToken = uuidv4();
    const resetExpires = new Date(Date.now() + 3600000).toISOString(); // 1 hour

    // Save reset token
    await dynamoDB.send(new UpdateCommand({
      TableName: USERS_TABLE,
      Key: { email },
      UpdateExpression: 'SET resetToken = :token, resetExpires = :expires',
      ExpressionAttributeValues: {
        ':token': resetToken,
        ':expires': resetExpires
      }
    }));

    // In production, send email with reset link
    // For now, just return success
    console.log(`Reset token for ${email}: ${resetToken}`);

    return createResponse(200, { 
      message: '비밀번호 재설정 링크가 이메일로 전송되었습니다.',
      // Remove in production
      resetToken: resetToken
    });
  } catch (error) {
    console.error('Request password reset error:', error);
    return createResponse(500, { error: 'Internal server error' });
  }
};

// Reset password
module.exports.resetPassword = async (event) => {
  try {
    const { email, resetToken, newPassword } = JSON.parse(event.body);

    if (!email || !resetToken || !newPassword) {
      return createResponse(400, { error: 'Missing required fields' });
    }

    // Get user and verify reset token
    const result = await dynamoDB.send(new GetCommand({
      TableName: USERS_TABLE,
      Key: { email }
    }));

    if (!result.Item) {
      return createResponse(404, { error: 'Invalid reset token' });
    }

    const user = result.Item;

    if (user.resetToken !== resetToken) {
      return createResponse(400, { error: 'Invalid reset token' });
    }

    if (new Date(user.resetExpires) < new Date()) {
      return createResponse(400, { error: 'Reset token has expired' });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password and remove reset token
    await dynamoDB.send(new UpdateCommand({
      TableName: USERS_TABLE,
      Key: { email },
      UpdateExpression: 'SET password = :password REMOVE resetToken, resetExpires',
      ExpressionAttributeValues: {
        ':password': hashedPassword
      }
    }));

    return createResponse(200, { message: '비밀번호가 재설정되었습니다.' });
  } catch (error) {
    console.error('Reset password error:', error);
    return createResponse(500, { error: 'Internal server error' });
  }
};