const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, ScanCommand, GetCommand, PutCommand, UpdateCommand, DeleteCommand } = require('@aws-sdk/lib-dynamodb');
const jwt = require('jsonwebtoken');

const client = new DynamoDBClient({ region: process.env.AWS_REGION || 'ap-northeast-2' });
const dynamoDB = DynamoDBDocumentClient.from(client);
const USERS_TABLE = process.env.USERS_TABLE || 'entangle-users-dev';
const DOCTORS_TABLE = process.env.DOCTORS_TABLE || 'entangle-doctors-dev';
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

// Verify admin role
const verifyAdmin = (token) => {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== 'admin') {
      throw new Error('Unauthorized');
    }
    return decoded;
  } catch (error) {
    throw new Error('Unauthorized');
  }
};

// Get all users
module.exports.getAllUsers = async (event) => {
  try {
    const token = event.headers.Authorization?.replace('Bearer ', '');
    verifyAdmin(token);

    const params = {
      TableName: USERS_TABLE,
    };

    // Add role filter if provided
    const role = event.queryStringParameters?.role;
    if (role) {
      params.FilterExpression = '#role = :role';
      params.ExpressionAttributeNames = { '#role': 'role' };
      params.ExpressionAttributeValues = { ':role': role };
    }

    const result = await dynamoDB.scan(params).promise();
    
    // Remove passwords from response
    const users = result.Items.map(user => {
      delete user.password;
      return user;
    });

    return createResponse(200, { users });
  } catch (error) {
    console.error('Get all users error:', error);
    if (error.message === 'Unauthorized') {
      return createResponse(403, { error: 'Admin access required' });
    }
    return createResponse(500, { error: 'Internal server error' });
  }
};

// Update user status
module.exports.updateUserStatus = async (event) => {
  try {
    const token = event.headers.Authorization?.replace('Bearer ', '');
    verifyAdmin(token);

    const { userId } = event.pathParameters;
    const { status } = JSON.parse(event.body);

    if (!['active', 'pending', 'suspended'].includes(status)) {
      return createResponse(400, { error: 'Invalid status' });
    }

    // First get user to find their email (primary key)
    const scanResult = await dynamoDB.send(new ScanCommand({
      TableName: USERS_TABLE,
      FilterExpression: 'userId = :userId',
      ExpressionAttributeValues: {
        ':userId': userId
      }
    }));

    if (!scanResult.Items || scanResult.Items.length === 0) {
      return createResponse(404, { error: 'User not found' });
    }

    const user = scanResult.Items[0];

    // Update status
    const result = await dynamoDB.send(new UpdateCommand({
      TableName: USERS_TABLE,
      Key: { email: user.email },
      UpdateExpression: 'SET #status = :status',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: { ':status': status },
      ReturnValues: 'ALL_NEW'
    }));

    delete result.Attributes.password;

    return createResponse(200, { 
      message: '사용자 상태가 업데이트되었습니다.',
      user: result.Attributes 
    });
  } catch (error) {
    console.error('Update user status error:', error);
    if (error.message === 'Unauthorized') {
      return createResponse(403, { error: 'Admin access required' });
    }
    return createResponse(500, { error: 'Internal server error' });
  }
};

// Delete user
module.exports.deleteUser = async (event) => {
  try {
    const token = event.headers.Authorization?.replace('Bearer ', '');
    const admin = verifyAdmin(token);

    const { userId } = event.pathParameters;

    // Prevent self-deletion
    if (userId === admin.userId) {
      return createResponse(400, { error: '자기 자신은 삭제할 수 없습니다.' });
    }

    // Find user by userId
    const scanResult = await dynamoDB.send(new ScanCommand({
      TableName: USERS_TABLE,
      FilterExpression: 'userId = :userId',
      ExpressionAttributeValues: {
        ':userId': userId
      }
    }));

    if (!scanResult.Items || scanResult.Items.length === 0) {
      return createResponse(404, { error: 'User not found' });
    }

    const user = scanResult.Items[0];

    // Delete user
    await dynamoDB.send(new DeleteCommand({
      TableName: USERS_TABLE,
      Key: { email: user.email }
    }));

    return createResponse(200, { message: '사용자가 삭제되었습니다.' });
  } catch (error) {
    console.error('Delete user error:', error);
    if (error.message === 'Unauthorized') {
      return createResponse(403, { error: 'Admin access required' });
    }
    return createResponse(500, { error: 'Internal server error' });
  }
};

// Approve/Reject doctor
module.exports.updateDoctorStatus = async (event) => {
  try {
    const token = event.headers.Authorization?.replace('Bearer ', '');
    verifyAdmin(token);

    const { doctorId } = event.pathParameters;
    const { status, reason } = JSON.parse(event.body);

    if (!['active', 'suspended', 'pending'].includes(status)) {
      return createResponse(400, { error: 'Invalid status' });
    }

    // Find doctor by doctorId
    const scanResult = await dynamoDB.send(new ScanCommand({
      TableName: USERS_TABLE,
      FilterExpression: 'userId = :userId AND #role = :role',
      ExpressionAttributeNames: { '#role': 'role' },
      ExpressionAttributeValues: {
        ':userId': doctorId,
        ':role': 'doctor'
      }
    }));

    if (!scanResult.Items || scanResult.Items.length === 0) {
      return createResponse(404, { error: 'Doctor not found' });
    }

    const doctor = scanResult.Items[0];

    // Update doctor status
    const updateParams = {
      TableName: USERS_TABLE,
      Key: { email: doctor.email },
      UpdateExpression: 'SET #status = :status',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: { ':status': status }
    };

    // Add rejection reason if provided
    if (status === 'suspended' && reason) {
      updateParams.UpdateExpression += ', rejectionReason = :reason';
      updateParams.ExpressionAttributeValues[':reason'] = reason;
    }

    updateParams.ReturnValues = 'ALL_NEW';

    const result = await dynamoDB.update(updateParams).promise();
    delete result.Attributes.password;

    return createResponse(200, { 
      message: status === 'active' ? '의사 계정이 승인되었습니다.' : '의사 계정이 거부되었습니다.',
      doctor: result.Attributes 
    });
  } catch (error) {
    console.error('Update doctor status error:', error);
    if (error.message === 'Unauthorized') {
      return createResponse(403, { error: 'Admin access required' });
    }
    return createResponse(500, { error: 'Internal server error' });
  }
};

// Assign avatar to doctor
module.exports.assignAvatar = async (event) => {
  try {
    const token = event.headers.Authorization?.replace('Bearer ', '');
    verifyAdmin(token);

    const { doctorId } = event.pathParameters;
    const avatarConfig = JSON.parse(event.body);

    // Validate avatar config
    if (!avatarConfig.avatarId || !avatarConfig.avatarName) {
      return createResponse(400, { error: 'Invalid avatar configuration' });
    }

    // Find doctor
    const scanResult = await dynamoDB.send(new ScanCommand({
      TableName: USERS_TABLE,
      FilterExpression: 'userId = :userId AND #role = :role',
      ExpressionAttributeNames: { '#role': 'role' },
      ExpressionAttributeValues: {
        ':userId': doctorId,
        ':role': 'doctor'
      }
    }));

    if (!scanResult.Items || scanResult.Items.length === 0) {
      return createResponse(404, { error: 'Doctor not found' });
    }

    const doctor = scanResult.Items[0];

    // Update avatar configuration
    const result = await dynamoDB.send(new UpdateCommand({
      TableName: USERS_TABLE,
      Key: { email: doctor.email },
      UpdateExpression: 'SET avatarConfig = :config',
      ExpressionAttributeValues: {
        ':config': avatarConfig
      },
      ReturnValues: 'ALL_NEW'
    }));

    delete result.Attributes.password;

    return createResponse(200, { 
      message: '아바타 설정이 완료되었습니다.',
      doctor: result.Attributes 
    });
  } catch (error) {
    console.error('Assign avatar error:', error);
    if (error.message === 'Unauthorized') {
      return createResponse(403, { error: 'Admin access required' });
    }
    return createResponse(500, { error: 'Internal server error' });
  }
};

// Patient-Doctor matching
module.exports.assignDoctorToPatient = async (event) => {
  try {
    const token = event.headers.Authorization?.replace('Bearer ', '');
    verifyAdmin(token);

    const { patientId, doctorId } = JSON.parse(event.body);

    // Find patient
    const patientScan = await dynamoDB.send(new ScanCommand({
      TableName: USERS_TABLE,
      FilterExpression: 'userId = :userId AND #role = :role',
      ExpressionAttributeNames: { '#role': 'role' },
      ExpressionAttributeValues: {
        ':userId': patientId,
        ':role': 'patient'
      }
    }));

    if (!patientScan.Items || patientScan.Items.length === 0) {
      return createResponse(404, { error: 'Patient not found' });
    }

    const patient = patientScan.Items[0];

    // If removing assignment
    if (!doctorId) {
      // Remove from previous doctor's list if exists
      if (patient.assignedDoctorId) {
        await removePatientFromDoctor(patient.assignedDoctorId, patientId);
      }

      // Clear patient's doctor assignment
      await dynamoDB.send(new UpdateCommand({
        TableName: USERS_TABLE,
        Key: { email: patient.email },
        UpdateExpression: 'REMOVE assignedDoctorId',
        ReturnValues: 'ALL_NEW'
      }));

      return createResponse(200, { message: '의사 배정이 해제되었습니다.' });
    }

    // Find doctor
    const doctorScan = await dynamoDB.send(new ScanCommand({
      TableName: USERS_TABLE,
      FilterExpression: 'userId = :userId AND #role = :role',
      ExpressionAttributeNames: { '#role': 'role' },
      ExpressionAttributeValues: {
        ':userId': doctorId,
        ':role': 'doctor'
      }
    }));

    if (!doctorScan.Items || doctorScan.Items.length === 0) {
      return createResponse(404, { error: 'Doctor not found' });
    }

    const doctor = doctorScan.Items[0];

    // Remove from previous doctor if exists
    if (patient.assignedDoctorId && patient.assignedDoctorId !== doctorId) {
      await removePatientFromDoctor(patient.assignedDoctorId, patientId);
    }

    // Assign new doctor to patient
    await dynamoDB.send(new UpdateCommand({
      TableName: USERS_TABLE,
      Key: { email: patient.email },
      UpdateExpression: 'SET assignedDoctorId = :doctorId',
      ExpressionAttributeValues: {
        ':doctorId': doctorId
      }
    }));

    // Add patient to doctor's list
    const assignedPatients = doctor.assignedPatients || [];
    if (!assignedPatients.includes(patientId)) {
      assignedPatients.push(patientId);
      await dynamoDB.send(new UpdateCommand({
        TableName: USERS_TABLE,
        Key: { email: doctor.email },
        UpdateExpression: 'SET assignedPatients = :patients',
        ExpressionAttributeValues: {
          ':patients': assignedPatients
        }
      }));
    }

    return createResponse(200, { 
      message: `${doctor.fullName} 의사가 배정되었습니다.` 
    });
  } catch (error) {
    console.error('Assign doctor to patient error:', error);
    if (error.message === 'Unauthorized') {
      return createResponse(403, { error: 'Admin access required' });
    }
    return createResponse(500, { error: 'Internal server error' });
  }
};

// Helper function to remove patient from doctor's list
async function removePatientFromDoctor(doctorId, patientId) {
  const doctorScan = await dynamoDB.send(new ScanCommand({
    TableName: USERS_TABLE,
    FilterExpression: 'userId = :userId',
    ExpressionAttributeValues: {
      ':userId': doctorId
    }
  }));

  if (doctorScan.Items && doctorScan.Items.length > 0) {
    const doctor = doctorScan.Items[0];
    const assignedPatients = (doctor.assignedPatients || []).filter(id => id !== patientId);
    
    await dynamoDB.send(new UpdateCommand({
      TableName: USERS_TABLE,
      Key: { email: doctor.email },
      UpdateExpression: 'SET assignedPatients = :patients',
      ExpressionAttributeValues: {
        ':patients': assignedPatients
      }
    }));
  }
}