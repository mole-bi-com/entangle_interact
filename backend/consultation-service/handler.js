const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, QueryCommand, ScanCommand, GetCommand, PutCommand, UpdateCommand, DeleteCommand } = require('@aws-sdk/lib-dynamodb');
const { S3Client, PutObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const client = new DynamoDBClient({ region: process.env.AWS_REGION || 'ap-northeast-2' });
const dynamoDB = DynamoDBDocumentClient.from(client);
const s3 = new S3Client({ region: process.env.AWS_REGION || 'ap-northeast-2' });

const CONSULTATIONS_TABLE = process.env.CONSULTATIONS_TABLE || 'entangle-consultations-dev';
const MESSAGES_TABLE = process.env.MESSAGES_TABLE || 'entangle-messages-dev';
const GUIDED_SESSIONS_TABLE = process.env.GUIDED_SESSIONS_TABLE || 'entangle-guided-sessions-dev';
const S3_BUCKET = process.env.S3_BUCKET || 'entangle-consultations-dev';
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const USERS_TABLE = process.env.USERS_TABLE || 'entangle-users-dev';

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

// Verify token and get user info
const verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    throw new Error('Unauthorized');
  }
};

// Get user role from DynamoDB (more reliable than Cognito claims)
const getUserRole = async (userId) => {
  try {
    const result = await dynamoDB.send(new GetCommand({
      TableName: USERS_TABLE,
      Key: { userId }
    }));

    if (!result.Item) {
      console.log(`[getUserRole] User not found in DynamoDB: ${userId}`);
      return null;
    }

    return result.Item.role || 'patient';
  } catch (error) {
    console.error(`[getUserRole] Error fetching user role:`, error);
    return null;
  }
};

// Create new consultation
module.exports.createConsultation = async (event) => {
  try {
    // Get user info from Cognito authorizer claims
    const claims = event.requestContext.authorizer.claims;
    const user = {
      userId: claims.sub,
      email: claims.email,
      role: claims['custom:role'] || 'patient',
      fullName: claims.name || claims.email
    };

    if (user.role !== 'patient') {
      return createResponse(403, { error: 'Only patients can create consultations' });
    }

    const { doctorId, chiefComplaint, symptoms } = JSON.parse(event.body);

    const consultationId = uuidv4();
    const consultation = {
      consultationId,
      patientId: user.userId,
      doctorId: doctorId || user.assignedDoctorId,
      status: 'active',
      chiefComplaint,
      symptoms,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: []
    };

    await dynamoDB.send(new PutCommand({
      TableName: CONSULTATIONS_TABLE,
      Item: consultation
    }));

    return createResponse(201, { 
      message: '상담이 시작되었습니다.',
      consultation 
    });
  } catch (error) {
    console.error('Create consultation error:', error);
    if (error.message === 'Unauthorized') {
      return createResponse(401, { error: 'Invalid token' });
    }
    return createResponse(500, { error: 'Internal server error' });
  }
};

// Get consultation by ID
module.exports.getConsultation = async (event) => {
  try {
    // Get user info from Cognito authorizer claims
    const claims = event.requestContext.authorizer.claims;
    const user = {
      userId: claims.sub,
      email: claims.email,
      role: claims['custom:role'] || 'patient',
      fullName: claims.name || claims.email
    };
    const { consultationId } = event.pathParameters;

    const result = await dynamoDB.send(new GetCommand({
      TableName: CONSULTATIONS_TABLE,
      Key: { consultationId }
    }));

    if (!result.Item) {
      return createResponse(404, { error: 'Consultation not found' });
    }

    const consultation = result.Item;

    // Check access permission
    if (user.role === 'patient' && consultation.patientId !== user.userId) {
      return createResponse(403, { error: 'Access denied' });
    }
    if (user.role === 'doctor' && consultation.doctorId !== user.userId) {
      return createResponse(403, { error: 'Access denied' });
    }

    return createResponse(200, { consultation });
  } catch (error) {
    console.error('Get consultation error:', error);
    if (error.message === 'Unauthorized') {
      return createResponse(401, { error: 'Invalid token' });
    }
    return createResponse(500, { error: 'Internal server error' });
  }
};

// Get user's consultations
module.exports.getUserConsultations = async (event) => {
  try {
    // Get user info from Cognito authorizer claims
    const claims = event.requestContext.authorizer.claims;
    const user = {
      userId: claims.sub,
      email: claims.email,
      role: claims['custom:role'] || 'patient',
      fullName: claims.name || claims.email
    };

    let params = {
      TableName: CONSULTATIONS_TABLE,
    };

    if (user.role === 'patient') {
      params.FilterExpression = 'patientId = :userId';
      params.ExpressionAttributeValues = { ':userId': user.userId };
    } else if (user.role === 'doctor') {
      params.FilterExpression = 'doctorId = :userId';
      params.ExpressionAttributeValues = { ':userId': user.userId };
    } else {
      // Admin can see all
    }

    const result = await dynamoDB.send(new ScanCommand(params));
    
    // Sort by creation date (newest first)
    const consultations = result.Items.sort((a, b) => 
      new Date(b.createdAt) - new Date(a.createdAt)
    );

    return createResponse(200, { consultations });
  } catch (error) {
    console.error('Get user consultations error:', error);
    if (error.message === 'Unauthorized') {
      return createResponse(401, { error: 'Invalid token' });
    }
    return createResponse(500, { error: 'Internal server error' });
  }
};

// Add message to consultation
module.exports.addMessage = async (event) => {
  try {
    // Get user info from Cognito authorizer claims
    const claims = event.requestContext.authorizer.claims;
    const user = {
      userId: claims.sub,
      email: claims.email,
      role: claims['custom:role'] || 'patient',
      fullName: claims.name || claims.email
    };
    const { consultationId } = event.pathParameters;
    const { message, type = 'text' } = JSON.parse(event.body);

    // Get consultation to verify access
    const consultation = await dynamoDB.send(new GetCommand({
      TableName: CONSULTATIONS_TABLE,
      Key: { consultationId }
    }));

    if (!consultation.Item) {
      return createResponse(404, { error: 'Consultation not found' });
    }

    // Check access permission
    if (user.role === 'patient' && consultation.Item.patientId !== user.userId) {
      return createResponse(403, { error: 'Access denied' });
    }
    if (user.role === 'doctor' && consultation.Item.doctorId !== user.userId) {
      return createResponse(403, { error: 'Access denied' });
    }

    // Create message
    const messageId = uuidv4();
    const newMessage = {
      messageId,
      consultationId,
      senderId: user.userId,
      senderRole: user.role,
      message,
      type,
      createdAt: new Date().toISOString()
    };

    // Save message
    await dynamoDB.send(new PutCommand({
      TableName: MESSAGES_TABLE,
      Item: newMessage
    }));

    // Update consultation's last activity
    await dynamoDB.send(new UpdateCommand({
      TableName: CONSULTATIONS_TABLE,
      Key: { consultationId },
      UpdateExpression: 'SET updatedAt = :now, lastMessage = :message',
      ExpressionAttributeValues: {
        ':now': new Date().toISOString(),
        ':message': message.substring(0, 100) // Store preview
      }
    }));

    return createResponse(201, { 
      message: '메시지가 전송되었습니다.',
      data: newMessage 
    });
  } catch (error) {
    console.error('Add message error:', error);
    if (error.message === 'Unauthorized') {
      return createResponse(401, { error: 'Invalid token' });
    }
    return createResponse(500, { error: 'Internal server error' });
  }
};

// Get consultation messages
module.exports.getMessages = async (event) => {
  try {
    // Get user info from Cognito authorizer claims
    const claims = event.requestContext.authorizer.claims;
    const user = {
      userId: claims.sub,
      email: claims.email,
      role: claims['custom:role'] || 'patient',
      fullName: claims.name || claims.email
    };
    const { consultationId } = event.pathParameters;

    // Get consultation to verify access
    const consultation = await dynamoDB.send(new GetCommand({
      TableName: CONSULTATIONS_TABLE,
      Key: { consultationId }
    }));

    if (!consultation.Item) {
      return createResponse(404, { error: 'Consultation not found' });
    }

    // Check access permission
    if (user.role === 'patient' && consultation.Item.patientId !== user.userId) {
      return createResponse(403, { error: 'Access denied' });
    }
    if (user.role === 'doctor' && consultation.Item.doctorId !== user.userId) {
      return createResponse(403, { error: 'Access denied' });
    }

    // Get messages
    const result = await dynamoDB.send(new ScanCommand({
      TableName: MESSAGES_TABLE,
      FilterExpression: 'consultationId = :consultationId',
      ExpressionAttributeValues: {
        ':consultationId': consultationId
      }
    }));

    // Sort by creation date
    const messages = result.Items.sort((a, b) => 
      new Date(a.createdAt) - new Date(b.createdAt)
    );

    return createResponse(200, { messages });
  } catch (error) {
    console.error('Get messages error:', error);
    if (error.message === 'Unauthorized') {
      return createResponse(401, { error: 'Invalid token' });
    }
    return createResponse(500, { error: 'Internal server error' });
  }
};

// End consultation
module.exports.endConsultation = async (event) => {
  try {
    // Get user info from Cognito authorizer claims
    const claims = event.requestContext.authorizer.claims;
    const user = {
      userId: claims.sub,
      email: claims.email,
      role: claims['custom:role'] || 'patient',
      fullName: claims.name || claims.email
    };
    const { consultationId } = event.pathParameters;
    const { summary, recommendations } = JSON.parse(event.body) || {};

    // Get consultation
    const result = await dynamoDB.send(new GetCommand({
      TableName: CONSULTATIONS_TABLE,
      Key: { consultationId }
    }));

    if (!result.Item) {
      return createResponse(404, { error: 'Consultation not found' });
    }

    const consultation = result.Item;

    // Check permission (doctor or patient can end)
    if (user.role === 'patient' && consultation.patientId !== user.userId) {
      return createResponse(403, { error: 'Access denied' });
    }
    if (user.role === 'doctor' && consultation.doctorId !== user.userId) {
      return createResponse(403, { error: 'Access denied' });
    }

    // Update consultation status
    const updateParams = {
      TableName: CONSULTATIONS_TABLE,
      Key: { consultationId },
      UpdateExpression: 'SET #status = :status, updatedAt = :now, endedAt = :now',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: {
        ':status': 'completed',
        ':now': new Date().toISOString()
      }
    };

    // Add summary if doctor is ending
    if (user.role === 'doctor' && summary) {
      updateParams.UpdateExpression += ', summary = :summary';
      updateParams.ExpressionAttributeValues[':summary'] = summary;
    }
    if (user.role === 'doctor' && recommendations) {
      updateParams.UpdateExpression += ', recommendations = :recommendations';
      updateParams.ExpressionAttributeValues[':recommendations'] = recommendations;
    }

    await dynamoDB.send(new UpdateCommand(updateParams));

    return createResponse(200, { 
      message: '상담이 종료되었습니다.' 
    });
  } catch (error) {
    console.error('End consultation error:', error);
    if (error.message === 'Unauthorized') {
      return createResponse(401, { error: 'Invalid token' });
    }
    return createResponse(500, { error: 'Internal server error' });
  }
};

// Upload consultation file
module.exports.uploadFile = async (event) => {
  try {
    // Get user info from Cognito authorizer claims
    const claims = event.requestContext.authorizer.claims;
    const user = {
      userId: claims.sub,
      email: claims.email,
      role: claims['custom:role'] || 'patient',
      fullName: claims.name || claims.email
    };
    const { consultationId } = event.pathParameters;
    
    // Parse multipart form data (simplified - in production use busboy or similar)
    const { fileName, fileType, fileContent } = JSON.parse(event.body);
    
    if (!fileName || !fileContent) {
      return createResponse(400, { error: 'File name and content are required' });
    }

    // Verify consultation access
    const consultation = await dynamoDB.send(new GetCommand({
      TableName: CONSULTATIONS_TABLE,
      Key: { consultationId }
    }));

    if (!consultation.Item) {
      return createResponse(404, { error: 'Consultation not found' });
    }

    // Check access permission
    if (user.role === 'patient' && consultation.Item.patientId !== user.userId) {
      return createResponse(403, { error: 'Access denied' });
    }
    if (user.role === 'doctor' && consultation.Item.doctorId !== user.userId) {
      return createResponse(403, { error: 'Access denied' });
    }

    // Generate unique file key
    const fileKey = `consultations/${consultationId}/${uuidv4()}-${fileName}`;
    
    // Upload to S3
    const uploadParams = {
      Bucket: S3_BUCKET,
      Key: fileKey,
      Body: Buffer.from(fileContent, 'base64'),
      ContentType: fileType || 'application/octet-stream'
    };

    await s3.send(new PutObjectCommand(uploadParams));

    // Generate presigned URL for download (valid for 1 hour)
    const downloadUrl = s3.getSignedUrl('getObject', {
      Bucket: S3_BUCKET,
      Key: fileKey,
      Expires: 3600
    });

    // Save file reference as message
    const messageId = uuidv4();
    const fileMessage = {
      messageId,
      consultationId,
      senderId: user.userId,
      senderRole: user.role,
      message: fileName,
      type: 'file',
      fileKey,
      fileUrl: downloadUrl,
      createdAt: new Date().toISOString()
    };

    await dynamoDB.send(new PutCommand({
      TableName: MESSAGES_TABLE,
      Item: fileMessage
    }));

    return createResponse(201, {
      message: '파일이 업로드되었습니다.',
      fileUrl: downloadUrl,
      messageId
    });
  } catch (error) {
    console.error('Upload file error:', error);
    if (error.message === 'Unauthorized') {
      return createResponse(401, { error: 'Invalid token' });
    }
    return createResponse(500, { error: 'Internal server error' });
  }
};

// ============================================================
// Guided Consultation Session Management
// ============================================================

// Create new guided session
module.exports.createGuidedSession = async (event) => {
  try {
    // Get user info from custom authorizer context
    const authorizer = event.requestContext.authorizer || {};
    const userId = authorizer.principalId || authorizer.sub;
    const role = authorizer.role || '';
    const assignedDoctorId = authorizer.assignedDoctorId || '';

    console.log('[createGuidedSession] User:', { userId, role, assignedDoctorId });

    if (!userId) {
      console.log('[createGuidedSession] No userId in authorizer context');
      return createResponse(401, { error: 'Unauthorized' });
    }

    if (role !== 'patient') {
      console.log('[createGuidedSession] User is not a patient, role:', role);
      return createResponse(403, { error: 'Only patients can create guided sessions' });
    }

    const { doctorId } = JSON.parse(event.body || '{}');

    const sessionId = uuidv4();
    const session = {
      sessionId,
      patientId: userId,
      doctorId: doctorId || assignedDoctorId,
      status: 'in_progress',
      currentStepId: 'basic-info',
      completedSteps: [],
      videoProgress: {},
      qaHistory: [],
      completionPercentage: 0,
      startedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    console.log('[createGuidedSession] Creating session:', { sessionId, patientId: userId, doctorId: session.doctorId });

    await dynamoDB.send(new PutCommand({
      TableName: GUIDED_SESSIONS_TABLE,
      Item: session
    }));

    console.log('[createGuidedSession] Session created successfully');

    return createResponse(201, {
      message: 'Guided session created successfully',
      session
    });
  } catch (error) {
    console.error('[createGuidedSession] Error:', error);
    if (error.message === 'Unauthorized') {
      return createResponse(401, { error: 'Invalid token' });
    }
    return createResponse(500, { error: 'Internal server error', details: error.message });
  }
};

// Get guided session by ID
module.exports.getGuidedSession = async (event) => {
  try {
    // Get user info from custom authorizer context
    const authorizer = event.requestContext.authorizer || {};
    const userId = authorizer.principalId || authorizer.sub;
    const role = authorizer.role || '';

    console.log('[getGuidedSession] User:', { userId, role });

    if (!userId) {
      console.log('[getGuidedSession] No userId in authorizer context');
      return createResponse(401, { error: 'Unauthorized' });
    }

    const { sessionId } = event.pathParameters;

    const result = await dynamoDB.send(new GetCommand({
      TableName: GUIDED_SESSIONS_TABLE,
      Key: { sessionId }
    }));

    if (!result.Item) {
      return createResponse(404, { error: 'Session not found' });
    }

    const session = result.Item;

    // Check access permission
    if (role === 'patient' && session.patientId !== userId) {
      return createResponse(403, { error: 'Access denied' });
    }
    if (role === 'doctor' && session.doctorId !== userId) {
      return createResponse(403, { error: 'Access denied' });
    }

    return createResponse(200, { session });
  } catch (error) {
    console.error('[getGuidedSession] Error:', error);
    if (error.message === 'Unauthorized') {
      return createResponse(401, { error: 'Invalid token' });
    }
    return createResponse(500, { error: 'Internal server error', details: error.message });
  }
};

// Update guided session progress
module.exports.updateGuidedSession = async (event) => {
  try {
    // Get user info from custom authorizer context
    const authorizer = event.requestContext.authorizer || {};
    const userId = authorizer.principalId || authorizer.sub;
    const role = authorizer.role || '';

    console.log('[updateGuidedSession] User:', { userId, role });

    if (!userId) {
      console.log('[updateGuidedSession] No userId in authorizer context');
      return createResponse(401, { error: 'Unauthorized' });
    }

    const { sessionId } = event.pathParameters;
    const updates = JSON.parse(event.body || '{}');

    // Get session to verify access
    const result = await dynamoDB.send(new GetCommand({
      TableName: GUIDED_SESSIONS_TABLE,
      Key: { sessionId }
    }));

    if (!result.Item) {
      return createResponse(404, { error: 'Session not found' });
    }

    const session = result.Item;

    // Check permission (only patient can update their session)
    if (role === 'patient' && session.patientId !== userId) {
      return createResponse(403, { error: 'Access denied' });
    }

    // Build update expression
    const updateExpressions = [];
    const expressionAttributeNames = {};
    const expressionAttributeValues = {
      ':now': new Date().toISOString()
    };

    if (updates.currentStepId !== undefined) {
      updateExpressions.push('currentStepId = :currentStepId');
      expressionAttributeValues[':currentStepId'] = updates.currentStepId;
    }

    if (updates.completedSteps !== undefined) {
      updateExpressions.push('completedSteps = :completedSteps');
      expressionAttributeValues[':completedSteps'] = updates.completedSteps;
    }

    if (updates.videoProgress !== undefined) {
      updateExpressions.push('videoProgress = :videoProgress');
      expressionAttributeValues[':videoProgress'] = updates.videoProgress;
    }

    if (updates.completionPercentage !== undefined) {
      updateExpressions.push('completionPercentage = :completionPercentage');
      expressionAttributeValues[':completionPercentage'] = updates.completionPercentage;
    }

    updateExpressions.push('updatedAt = :now');

    await dynamoDB.send(new UpdateCommand({
      TableName: GUIDED_SESSIONS_TABLE,
      Key: { sessionId },
      UpdateExpression: `SET ${updateExpressions.join(', ')}`,
      ExpressionAttributeNames: Object.keys(expressionAttributeNames).length > 0 ? expressionAttributeNames : undefined,
      ExpressionAttributeValues: expressionAttributeValues
    }));

    console.log('[updateGuidedSession] Session updated successfully');

    return createResponse(200, {
      message: 'Session updated successfully'
    });
  } catch (error) {
    console.error('[updateGuidedSession] Error:', error);
    if (error.message === 'Unauthorized') {
      return createResponse(401, { error: 'Invalid token' });
    }
    return createResponse(500, { error: 'Internal server error', details: error.message });
  }
};

// End guided session
module.exports.endGuidedSession = async (event) => {
  try {
    // Get user info from custom authorizer context
    const authorizer = event.requestContext.authorizer || {};
    const userId = authorizer.principalId || authorizer.sub;
    const role = authorizer.role || '';

    console.log('[endGuidedSession] User:', { userId, role });

    if (!userId) {
      console.log('[endGuidedSession] No userId in authorizer context');
      return createResponse(401, { error: 'Unauthorized' });
    }

    const { sessionId } = event.pathParameters;
    const { aiSummary } = JSON.parse(event.body || '{}');

    // Get session
    const result = await dynamoDB.send(new GetCommand({
      TableName: GUIDED_SESSIONS_TABLE,
      Key: { sessionId }
    }));

    if (!result.Item) {
      return createResponse(404, { error: 'Session not found' });
    }

    const session = result.Item;

    // Check permission
    if (role === 'patient' && session.patientId !== userId) {
      return createResponse(403, { error: 'Access denied' });
    }

    const updateParams = {
      TableName: GUIDED_SESSIONS_TABLE,
      Key: { sessionId },
      UpdateExpression: 'SET #status = :status, updatedAt = :now, completedAt = :now',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: {
        ':status': 'completed',
        ':now': new Date().toISOString()
      }
    };

    // Add AI summary if provided
    if (aiSummary) {
      updateParams.UpdateExpression += ', aiSummary = :aiSummary';
      updateParams.ExpressionAttributeValues[':aiSummary'] = aiSummary;
    }

    await dynamoDB.send(new UpdateCommand(updateParams));

    console.log('[endGuidedSession] Session completed successfully');

    return createResponse(200, {
      message: 'Guided session completed successfully'
    });
  } catch (error) {
    console.error('[endGuidedSession] Error:', error);
    if (error.message === 'Unauthorized') {
      return createResponse(401, { error: 'Invalid token' });
    }
    return createResponse(500, { error: 'Internal server error', details: error.message });
  }
};

// Get patient's guided sessions
module.exports.getPatientGuidedSessions = async (event) => {
  try {
    // Get user info from custom authorizer context
    const authorizer = event.requestContext.authorizer || {};
    const userId = authorizer.principalId || authorizer.userId;
    const email = authorizer.email || '';
    const role = authorizer.role || '';
    const { patientId } = event.pathParameters;

    console.log('[getPatientGuidedSessions] User:', {
      userId,
      email,
      role,
      requestedPatientId: patientId
    });

    if (!userId) {
      console.log('[getPatientGuidedSessions] No userId in authorizer context');
      return createResponse(401, { error: 'Unauthorized' });
    }

    if (!role) {
      console.log('[getPatientGuidedSessions] User role not found');
      return createResponse(403, { error: 'User not found' });
    }

    // Check permission:
    // - Patients can only view their own sessions
    // - Doctors and admins can view any patient's sessions
    if (role === 'patient' && userId !== patientId) {
      console.log('[getPatientGuidedSessions] Access denied: Patient trying to access another patient\'s sessions');
      return createResponse(403, { error: 'Access denied' });
    }

    // Allow doctors and admins to access any patient's sessions
    if (role !== 'patient' && role !== 'doctor' && role !== 'admin') {
      console.log('[getPatientGuidedSessions] Access denied: Invalid role', role);
      return createResponse(403, { error: 'Access denied' });
    }

    console.log('[getPatientGuidedSessions] Permission granted, querying sessions for patient:', patientId);

    const result = await dynamoDB.send(new QueryCommand({
      TableName: GUIDED_SESSIONS_TABLE,
      IndexName: 'patientId-startedAt-index',
      KeyConditionExpression: 'patientId = :patientId',
      ExpressionAttributeValues: {
        ':patientId': patientId
      },
      ScanIndexForward: false // Sort by startedAt descending (newest first)
    }));

    console.log('[getPatientGuidedSessions] Found', result.Items?.length || 0, 'sessions');

    return createResponse(200, {
      sessions: result.Items || []
    });
  } catch (error) {
    console.error('[getPatientGuidedSessions] Error:', error);
    if (error.message === 'Unauthorized') {
      return createResponse(401, { error: 'Invalid token' });
    }
    return createResponse(500, { error: 'Internal server error', details: error.message });
  }
};

// Get doctor's guided sessions (all assigned patients)
module.exports.getDoctorGuidedSessions = async (event) => {
  try {
    // Get user info from Cognito authorizer claims
    const claims = event.requestContext.authorizer.claims;
    const user = {
      userId: claims.sub,
      email: claims.email,
      role: claims['custom:role'] || 'patient',
      fullName: claims.name || claims.email
    };
    const { doctorId } = event.pathParameters;

    console.log('getDoctorGuidedSessions called:', { doctorId, userId: user.userId, role: user.role });

    // Check permission
    if (user.role === 'doctor' && user.userId !== doctorId) {
      console.log('Access denied: doctor userId mismatch');
      return createResponse(403, { error: 'Access denied' });
    }

    console.log('Querying DynamoDB:', { table: GUIDED_SESSIONS_TABLE, doctorId });

    const result = await dynamoDB.send(new QueryCommand({
      TableName: GUIDED_SESSIONS_TABLE,
      IndexName: 'doctorId-startedAt-index',
      KeyConditionExpression: 'doctorId = :doctorId',
      ExpressionAttributeValues: {
        ':doctorId': doctorId
      },
      ScanIndexForward: false // Sort by startedAt descending
    }));

    console.log('Query successful:', { itemCount: result.Items?.length || 0 });

    return createResponse(200, {
      sessions: result.Items || []
    });
  } catch (error) {
    console.error('Error in getDoctorGuidedSessions:', error);
    if (error.message === 'Unauthorized') {
      return createResponse(401, { error: 'Invalid token' });
    }
    return createResponse(500, { error: 'Internal server error', details: error.message });
  }
};

// Save video progress
module.exports.saveVideoProgress = async (event) => {
  try {
    // Get user info from custom authorizer context
    const authorizer = event.requestContext.authorizer || {};
    const userId = authorizer.principalId || authorizer.sub;
    const role = authorizer.role || '';

    console.log('[saveVideoProgress] User:', { userId, role });

    if (!userId) {
      console.log('[saveVideoProgress] No userId in authorizer context');
      return createResponse(401, { error: 'Unauthorized' });
    }

    const { sessionId } = event.pathParameters;
    const { videoId, progress } = JSON.parse(event.body || '{}');

    // Get session to verify access
    const result = await dynamoDB.send(new GetCommand({
      TableName: GUIDED_SESSIONS_TABLE,
      Key: { sessionId }
    }));

    if (!result.Item) {
      return createResponse(404, { error: 'Session not found' });
    }

    const session = result.Item;

    // Check permission
    if (role === 'patient' && session.patientId !== userId) {
      return createResponse(403, { error: 'Access denied' });
    }

    // Update video progress
    const videoProgress = session.videoProgress || {};
    videoProgress[videoId] = progress;

    await dynamoDB.send(new UpdateCommand({
      TableName: GUIDED_SESSIONS_TABLE,
      Key: { sessionId },
      UpdateExpression: 'SET videoProgress = :videoProgress, updatedAt = :now',
      ExpressionAttributeValues: {
        ':videoProgress': videoProgress,
        ':now': new Date().toISOString()
      }
    }));

    console.log('[saveVideoProgress] Video progress saved successfully');

    return createResponse(200, {
      message: 'Video progress saved successfully'
    });
  } catch (error) {
    console.error('[saveVideoProgress] Error:', error);
    if (error.message === 'Unauthorized') {
      return createResponse(401, { error: 'Invalid token' });
    }
    return createResponse(500, { error: 'Internal server error', details: error.message });
  }
};

// Add Q&A to session
module.exports.addQAToSession = async (event) => {
  try {
    // Get user info from custom authorizer context
    const authorizer = event.requestContext.authorizer || {};
    const userId = authorizer.principalId || authorizer.sub;
    const role = authorizer.role || '';

    console.log('[addQAToSession] User:', { userId, role });

    if (!userId) {
      console.log('[addQAToSession] No userId in authorizer context');
      return createResponse(401, { error: 'Unauthorized' });
    }

    const { sessionId } = event.pathParameters;
    const { question, answer, stepId } = JSON.parse(event.body || '{}');

    // Get session to verify access
    const result = await dynamoDB.send(new GetCommand({
      TableName: GUIDED_SESSIONS_TABLE,
      Key: { sessionId }
    }));

    if (!result.Item) {
      return createResponse(404, { error: 'Session not found' });
    }

    const session = result.Item;

    // Check permission
    if (role === 'patient' && session.patientId !== userId) {
      return createResponse(403, { error: 'Access denied' });
    }

    // Add to Q&A history
    const qaHistory = session.qaHistory || [];
    qaHistory.push({
      question,
      answer,
      stepId,
      timestamp: new Date().toISOString()
    });

    await dynamoDB.send(new UpdateCommand({
      TableName: GUIDED_SESSIONS_TABLE,
      Key: { sessionId },
      UpdateExpression: 'SET qaHistory = :qaHistory, updatedAt = :now',
      ExpressionAttributeValues: {
        ':qaHistory': qaHistory,
        ':now': new Date().toISOString()
      }
    }));

    console.log('[addQAToSession] Q&A added successfully');

    return createResponse(200, {
      message: 'Q&A added successfully'
    });
  } catch (error) {
    console.error('[addQAToSession] Error:', error);
    if (error.message === 'Unauthorized') {
      return createResponse(401, { error: 'Invalid token' });
    }
    return createResponse(500, { error: 'Internal server error', details: error.message });
  }
};