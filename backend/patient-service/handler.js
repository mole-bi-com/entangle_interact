/**
 * Patient Service Lambda Handler
 * Manages patient information CRUD operations with DynamoDB
 * Updated: 2025-10-10 - User-patient mapping implementation
 */

const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, PutCommand, GetCommand, QueryCommand, UpdateCommand, DeleteCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const { SSMClient, GetParameterCommand } = require('@aws-sdk/client-ssm');
const { LambdaClient, InvokeCommand } = require('@aws-sdk/client-lambda');

const client = new DynamoDBClient({ region: process.env.AWS_REGION || 'ap-northeast-2' });
const dynamodb = DynamoDBDocumentClient.from(client);
const ssmClient = new SSMClient({ region: process.env.AWS_REGION || 'ap-northeast-2' });
const lambdaClient = new LambdaClient({ region: process.env.AWS_REGION || 'ap-northeast-2' });

const PATIENTS_TABLE = process.env.PATIENTS_TABLE || 'entangle-patients-dev';
const USERS_TABLE = process.env.USERS_TABLE || 'entangle-users-dev';

// Lazy-load OpenAI client with API key from SSM Parameter Store
let openai = null;
async function getOpenAIClient() {
  if (openai) return openai;

  try {
    const OpenAI = require('openai');
    const command = new GetParameterCommand({
      Name: process.env.OPENAI_API_KEY_PARAM || '/entangle/dev/ai-key',
      WithDecryption: true
    });
    const response = await ssmClient.send(command);
    const apiKey = response.Parameter.Value;

    openai = new OpenAI({ apiKey });
    return openai;
  } catch (error) {
    console.error('Failed to retrieve OpenAI API key from SSM:', error);
    throw new Error('OpenAI API key configuration error');
  }
}

/**
 * Main Lambda handler
 * Routes requests to appropriate function based on HTTP method and path
 */
exports.handler = async (event) => {
  console.log('Event:', JSON.stringify(event, null, 2));

  const { httpMethod, path, pathParameters, body, requestContext } = event;

  try {
    // Handle OPTIONS for CORS preflight
    if (httpMethod === 'OPTIONS') {
      return {
        statusCode: 200,
        headers: corsHeaders(),
        body: '',
      };
    }

    // Extract authenticated user ID from authorizer context
    // Support both Custom authorizer (JWT) and Cognito authorizer
    const authenticatedUserId = requestContext?.authorizer?.sub || requestContext?.authorizer?.claims?.sub || null;
    const authorizerRole = requestContext?.authorizer?.role || null;
    const tokenType = requestContext?.authorizer?.tokenType || null;

    // Route request to appropriate handler
    if (httpMethod === 'POST' && path === '/patients') {
      return await createPatient(body, authenticatedUserId);
    }

    if (httpMethod === 'PUT' && path.includes('/patients/') && path.includes('/video-progress')) {
      const patientNumber = pathParameters.patientNumber;
      return await updateVideoProgress(patientNumber, body);
    }

    if (httpMethod === 'GET' && path.includes('/doctors/') && path.includes('/patients')) {
      const doctorId = pathParameters.doctorId;
      return await getDoctorPatients(doctorId);
    }

    if (httpMethod === 'GET' && path.includes('/users/') && path.includes('/patient-record')) {
      const userId = pathParameters.userId;
      return await getPatientByUserId(userId, authenticatedUserId);
    }

    if (httpMethod === 'PUT' && path.includes('/patients/') && path.includes('/link-user')) {
      const patientNumber = pathParameters.patientNumber;
      return await linkUserToPatient(patientNumber, body, authenticatedUserId);
    }

    if (httpMethod === 'POST' && path.includes('/patients/') && path.includes('/generate-ai-summary')) {
      const patientNumber = pathParameters.patientNumber;
      return await generateAISummary(patientNumber);
    }

    if (httpMethod === 'PUT' && path.includes('/patients/') && path.includes('/ai-summary')) {
      const patientNumber = pathParameters.patientNumber;
      return await updateAISummary(patientNumber, body);
    }

    if (httpMethod === 'GET' && path.includes('/patients/')) {
      const patientNumber = pathParameters.patientNumber;
      return await getPatient(patientNumber);
    }

    if (httpMethod === 'PUT' && path.includes('/patients/')) {
      const patientNumber = pathParameters.patientNumber;
      return await updatePatient(patientNumber, body);
    }

    if (httpMethod === 'DELETE' && path.includes('/patients/')) {
      const patientNumber = pathParameters.patientNumber;
      return await deletePatient(patientNumber);
    }

    return {
      statusCode: 404,
      headers: corsHeaders(),
      body: JSON.stringify({ message: 'Route not found' }),
    };
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      headers: corsHeaders(),
      body: JSON.stringify({
        message: 'Internal server error',
        error: error.message,
      }),
    };
  }
};

/**
 * Create new patient record
 * Now supports user_id field for user-patient mapping
 */
async function createPatient(bodyString, authenticatedUserId) {
  const patientData = JSON.parse(bodyString);

  // Validate required fields
  const requiredFields = [
    'patient_name',
    'gender',
    'birth_date',
    'age',
    'primary_doctor',
    'surgery_eye',
    'diagnosis',
  ];

  for (const field of requiredFields) {
    if (!patientData[field]) {
      return {
        statusCode: 400,
        headers: corsHeaders(),
        body: JSON.stringify({
          message: `Missing required field: ${field}`,
        }),
      };
    }
  }

  // Generate patient number if not provided
  if (!patientData.patient_number) {
    patientData.patient_number = await generatePatientNumber();
  }

  // Add user_id if provided (for user-patient mapping)
  if (patientData.user_id) {
    // Validate user_id format (Cognito sub format: UUID)
    if (!isValidUserId(patientData.user_id)) {
      return {
        statusCode: 400,
        headers: corsHeaders(),
        body: JSON.stringify({
          message: 'Invalid user_id format',
        }),
      };
    }

    // Check if user_id is already linked to another patient
    const existingPatient = await findPatientByUserId(patientData.user_id);
    if (existingPatient) {
      return {
        statusCode: 409,
        headers: corsHeaders(),
        body: JSON.stringify({
          message: 'User is already linked to another patient record',
          existing_patient_number: existingPatient.patient_number,
        }),
      };
    }
  }

  // Set timestamps and metadata
  const timestamp = new Date().toISOString();
  const item = {
    ...patientData,
    assigned_doctor_id: patientData.primary_doctor, // Add assigned_doctor_id for GSI
    user_id: patientData.user_id || patientData.patient_number, // Use patient_number as default user_id for patient login
    created_at: timestamp,
    updated_at: timestamp,
    created_by_doctor: patientData.created_by_doctor || true,
    status: patientData.status || 'registered',
  };

  // Save to DynamoDB
  try {
    await dynamodb.send(new PutCommand({
      TableName: PATIENTS_TABLE,
      Item: item,
      ConditionExpression: 'attribute_not_exists(patient_number)',
    }));

    // Auto-generate AI summary using Lambda async invocation
    // This ensures the AI generation runs in a separate Lambda execution context
    // and won't be killed when this function returns
    try {
      const stage = process.env.STAGE || 'dev';
      const functionName = `entangle-patient-service-${stage}-generateAISummary`;

      const invokeCommand = new InvokeCommand({
        FunctionName: functionName,
        InvocationType: 'Event', // Async invocation (fire-and-forget)
        Payload: JSON.stringify({
          httpMethod: 'POST',
          path: `/patients/${item.patient_number}/generate-ai-summary`,
          pathParameters: { patientNumber: item.patient_number },
        }),
      });

      await lambdaClient.send(invokeCommand);
      console.log(`[createPatient] Triggered async AI summary generation for patient ${item.patient_number}`);
    } catch (invocationError) {
      console.error('[createPatient] Failed to trigger AI summary generation:', invocationError);
      // Don't fail patient creation if AI generation trigger fails
    }

    return {
      statusCode: 201,
      headers: corsHeaders(),
      body: JSON.stringify(item),
    };
  } catch (error) {
    if (error.name === 'ConditionalCheckFailedException') {
      return {
        statusCode: 409,
        headers: corsHeaders(),
        body: JSON.stringify({
          message: '환자 번호가 이미 존재합니다.',
        }),
      };
    }
    throw error;
  }
}

/**
 * Get all patients for a specific doctor
 */
async function getDoctorPatients(doctorId) {
  const params = {
    TableName: PATIENTS_TABLE,
    IndexName: 'AssignedDoctorIndex',
    KeyConditionExpression: 'assigned_doctor_id = :doctorId',
    ExpressionAttributeValues: {
      ':doctorId': doctorId,
    },
    ScanIndexForward: true,
  };

  const result = await dynamodb.send(new QueryCommand(params));

  return {
    statusCode: 200,
    headers: corsHeaders(),
    body: JSON.stringify({
      patients: result.Items || [],
      count: result.Count,
    }),
  };
}

/**
 * Get doctor information from users table
 */
async function getDoctorInfo(doctorId) {
  if (!doctorId) return null;

  try {
    const params = {
      TableName: USERS_TABLE,
      Key: { userId: doctorId },
    };

    const result = await dynamodb.send(new GetCommand(params));
    return result.Item || null;
  } catch (error) {
    console.error('Error fetching doctor info:', error);
    return null;
  }
}

/**
 * Get patient record by user ID (Cognito sub)
 * Uses UserIdIndex GSI for efficient querying
 * Security: Validates that authenticated user matches requested user_id
 */
async function getPatientByUserId(userId, authenticatedUserId) {
  // Security validation: Ensure authenticated user matches requested user
  if (authenticatedUserId && authenticatedUserId !== userId) {
    return {
      statusCode: 403,
      headers: corsHeaders(),
      body: JSON.stringify({
        message: '다른 사용자의 환자 정보에 접근할 수 없습니다.',
      }),
    };
  }

  // Validate user_id format
  if (!isValidUserId(userId)) {
    return {
      statusCode: 400,
      headers: corsHeaders(),
      body: JSON.stringify({
        message: 'Invalid user_id format',
      }),
    };
  }

  try {
    // Query UserIdIndex GSI
    const params = {
      TableName: PATIENTS_TABLE,
      IndexName: 'UserIdIndex',
      KeyConditionExpression: 'user_id = :userId',
      ExpressionAttributeValues: {
        ':userId': userId,
      },
      Limit: 1,
    };

    const result = await dynamodb.send(new QueryCommand(params));

    if (!result.Items || result.Items.length === 0) {
      return {
        statusCode: 404,
        headers: corsHeaders(),
        body: JSON.stringify({
          message: '환자 정보를 찾을 수 없습니다.',
        }),
      };
    }

    const patient = result.Items[0];

    // Fetch doctor information if available
    if (patient.primary_doctor || patient.assigned_doctor_id) {
      const doctorId = patient.primary_doctor || patient.assigned_doctor_id;
      const doctor = await getDoctorInfo(doctorId);

      if (doctor) {
        patient.doctor_name = doctor.fullName;
        patient.doctor_hospital = doctor.hospital;
        patient.doctor_specialty = doctor.specialty;
      }
    }

    return {
      statusCode: 200,
      headers: corsHeaders(),
      body: JSON.stringify(patient),
    };
  } catch (error) {
    console.error('Error querying UserIdIndex:', error);

    // Fallback to scan if index doesn't exist yet (backward compatibility)
    console.log('Falling back to scan operation...');
    const patient = await findPatientByUserId(userId);

    if (!patient) {
      return {
        statusCode: 404,
        headers: corsHeaders(),
        body: JSON.stringify({
          message: '환자 정보를 찾을 수 없습니다.',
          note: 'UserIdIndex GSI may not be created yet. Please run migration script.',
        }),
      };
    }

    // Fetch doctor information if available
    if (patient.primary_doctor || patient.assigned_doctor_id) {
      const doctorId = patient.primary_doctor || patient.assigned_doctor_id;
      const doctor = await getDoctorInfo(doctorId);

      if (doctor) {
        patient.doctor_name = doctor.fullName;
        patient.doctor_hospital = doctor.hospital;
        patient.doctor_specialty = doctor.specialty;
      }
    }

    return {
      statusCode: 200,
      headers: corsHeaders(),
      body: JSON.stringify(patient),
    };
  }
}

/**
 * Link user_id to existing patient record
 * Security: Validates authenticated user and prevents unauthorized linking
 */
async function linkUserToPatient(patientNumber, bodyString, authenticatedUserId) {
  const { user_id } = JSON.parse(bodyString);

  // Validate required field
  if (!user_id) {
    return {
      statusCode: 400,
      headers: corsHeaders(),
      body: JSON.stringify({
        message: 'user_id is required',
      }),
    };
  }

  // Validate user_id format
  if (!isValidUserId(user_id)) {
    return {
      statusCode: 400,
      headers: corsHeaders(),
      body: JSON.stringify({
        message: 'Invalid user_id format',
      }),
    };
  }

  // Security: Ensure authenticated user matches the user_id being linked
  if (authenticatedUserId && authenticatedUserId !== user_id) {
    return {
      statusCode: 403,
      headers: corsHeaders(),
      body: JSON.stringify({
        message: '다른 사용자를 환자 정보에 연결할 수 없습니다.',
      }),
    };
  }

  try {
    // Check if patient exists
    const patientResult = await dynamodb.send(new GetCommand({
      TableName: PATIENTS_TABLE,
      Key: { patient_number: patientNumber },
    }));

    if (!patientResult.Item) {
      return {
        statusCode: 404,
        headers: corsHeaders(),
        body: JSON.stringify({
          message: '환자를 찾을 수 없습니다.',
        }),
      };
    }

    // Check if patient already has a user_id
    if (patientResult.Item.user_id) {
      return {
        statusCode: 409,
        headers: corsHeaders(),
        body: JSON.stringify({
          message: '이미 사용자가 연결된 환자입니다.',
          existing_user_id: patientResult.Item.user_id,
        }),
      };
    }

    // Check if user_id is already linked to another patient
    const existingPatient = await findPatientByUserId(user_id);
    if (existingPatient && existingPatient.patient_number !== patientNumber) {
      return {
        statusCode: 409,
        headers: corsHeaders(),
        body: JSON.stringify({
          message: 'User is already linked to another patient record',
          existing_patient_number: existingPatient.patient_number,
        }),
      };
    }

    // Link user_id to patient
    const updateResult = await dynamodb.send(new UpdateCommand({
      TableName: PATIENTS_TABLE,
      Key: { patient_number: patientNumber },
      UpdateExpression: 'SET user_id = :userId, updated_at = :timestamp',
      ExpressionAttributeValues: {
        ':userId': user_id,
        ':timestamp': new Date().toISOString(),
      },
      ReturnValues: 'ALL_NEW',
    }));

    return {
      statusCode: 200,
      headers: corsHeaders(),
      body: JSON.stringify({
        message: '사용자-환자 연결이 완료되었습니다.',
        patient: updateResult.Attributes,
      }),
    };
  } catch (error) {
    console.error('Error linking user to patient:', error);
    throw error;
  }
}

/**
 * Generate AI summary for patient using OpenAI GPT-4
 * Creates patient-friendly medical assessment based on diagnosis and medical data
 */
async function generateAISummary(patientNumber) {
  try {
    // Get patient data from database
    const patientResult = await dynamodb.send(new GetCommand({
      TableName: PATIENTS_TABLE,
      Key: { patient_number: patientNumber },
    }));

    if (!patientResult.Item) {
      return {
        statusCode: 404,
        headers: corsHeaders(),
        body: JSON.stringify({
          message: '환자를 찾을 수 없습니다.',
        }),
      };
    }

    const patient = patientResult.Item;

    // Create AI prompt
    const prompt = createPatientAISummaryPrompt(patient);

    // Get OpenAI client and call API
    const openaiClient = await getOpenAIClient();
    const completion = await openaiClient.chat.completions.create({
      model: 'gpt-4-turbo',
      messages: [
        {
          role: 'system',
          content: '당신은 환자에게 자신의 건강 상태를 이해하기 쉽게 설명하는 친절한 안과 전문의입니다.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: 2000,
    });

    const rawResponse = completion.choices[0].message.content;
    console.log('GPT-4 Raw Response:', rawResponse);

    // Parse AI response
    const aiSummary = parseAISummaryResponse(rawResponse);
    aiSummary.generatedAt = new Date().toISOString();

    // Save AI summary to database
    const updateResult = await dynamodb.send(new UpdateCommand({
      TableName: PATIENTS_TABLE,
      Key: { patient_number: patientNumber },
      UpdateExpression: 'SET ai_summary = :summary, updated_at = :timestamp',
      ExpressionAttributeValues: {
        ':summary': aiSummary,
        ':timestamp': new Date().toISOString(),
      },
      ReturnValues: 'ALL_NEW',
    }));

    return {
      statusCode: 200,
      headers: corsHeaders(),
      body: JSON.stringify({
        message: 'AI 소견이 성공적으로 생성되었습니다.',
        aiSummary: aiSummary,
        patient: updateResult.Attributes,
      }),
    };
  } catch (error) {
    console.error('AI summary generation failed:', error);

    // Return fallback summary on error
    const fallbackSummary = generateFallbackSummary(patientNumber);

    return {
      statusCode: 500,
      headers: corsHeaders(),
      body: JSON.stringify({
        message: 'AI 소견 생성 중 오류가 발생했습니다.',
        error: error.message,
        fallbackSummary: fallbackSummary,
      }),
    };
  }
}

/**
 * Internal helper for async AI summary generation (fire-and-forget)
 * Used for background generation on patient creation
 */
async function generateAISummaryInternal(patientNumber) {
  try {
    console.log(`[generateAISummaryInternal] Starting AI summary generation for patient ${patientNumber}`);

    // Get patient data from database
    const patientResult = await dynamodb.send(new GetCommand({
      TableName: PATIENTS_TABLE,
      Key: { patient_number: patientNumber },
    }));

    if (!patientResult.Item) {
      console.error(`[generateAISummaryInternal] Patient ${patientNumber} not found`);
      return;
    }

    const patient = patientResult.Item;
    console.log(`[generateAISummaryInternal] Patient data retrieved for ${patientNumber}`);

    // Create AI prompt
    const prompt = createPatientAISummaryPrompt(patient);

    // Get OpenAI client and call API
    const openaiClient = await getOpenAIClient();
    console.log(`[generateAISummaryInternal] Calling GPT-5 API for patient ${patientNumber}`);

    const completion = await openaiClient.chat.completions.create({
      model: 'gpt-4-turbo',
      messages: [
        {
          role: 'system',
          content: '당신은 환자에게 자신의 건강 상태를 이해하기 쉽게 설명하는 친절한 안과 전문의입니다.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: 2000,
    });

    const rawResponse = completion.choices[0].message.content;
    console.log(`[generateAISummaryInternal] GPT-5 response received for patient ${patientNumber}`);

    // Parse AI response
    const aiSummary = parseAISummaryResponse(rawResponse);
    aiSummary.generatedAt = new Date().toISOString();

    // Save AI summary to database
    await dynamodb.send(new UpdateCommand({
      TableName: PATIENTS_TABLE,
      Key: { patient_number: patientNumber },
      UpdateExpression: 'SET ai_summary = :summary, updated_at = :timestamp',
      ExpressionAttributeValues: {
        ':summary': aiSummary,
        ':timestamp': new Date().toISOString(),
      },
    }));

    console.log(`[generateAISummaryInternal] AI summary successfully saved for patient ${patientNumber}`);
  } catch (error) {
    console.error(`[generateAISummaryInternal] Failed to generate AI summary for patient ${patientNumber}:`, error);
    // Don't throw - this is fire-and-forget
  }
}

/**
 * Create AI prompt for patient summary generation
 */
function createPatientAISummaryPrompt(patient) {
  const diagnosisText = patient.diagnosis
    ? Object.entries(patient.diagnosis)
        .filter(([_, items]) => items != null && items !== '')
        .map(([category, items]) => {
          const itemText = Array.isArray(items) ? items.join(', ') : String(items);
          return `${category}: ${itemText}`;
        })
        .join('\n')
    : '정보 없음';

  return `당신은 환자에게 자신의 건강 상태를 이해하기 쉽게 설명하는 안과 전문의입니다.

환자 정보:
- 이름: ${patient.patient_name}
- 성별/나이: ${patient.gender}, ${patient.age}세
- 수술 예정: ${patient.surgery_eye} ${patient.surgery_date}

진단 정보:
${diagnosisText}

과거 병력: ${patient.medical_history || '없음'}
알레르기: ${patient.allergies || '없음'}
복용 약물: ${patient.medications || '없음'}

다음 형식으로 환자용 종합 소견을 작성하세요:

1. **현재 상태 요약** (2-3문장)
   - 환자가 이해하기 쉬운 언어로 현재 눈 상태를 설명하세요.

2. **수술 필요성** (2-3문장)
   - 왜 이 수술이 필요한지, 수술을 하지 않으면 어떤 문제가 있는지 설명하세요.

3. **주의사항** (3-4개 항목)
   - 동반 질환이나 특이사항을 고려한 수술 전후 주의사항을 나열하세요.

4. **예상 경과** (2-3문장)
   - 수술 후 회복 과정과 기대할 수 있는 결과를 설명하세요.

친절하고 이해하기 쉬운 언어를 사용하세요. 환자가 안심할 수 있도록 작성하되, 필요한 주의사항은 명확히 전달하세요.`;
}

/**
 * Parse AI response into structured format
 */
function parseAISummaryResponse(rawText) {
  return {
    currentStatus: extractSection(rawText, '현재 상태 요약'),
    surgeryNecessity: extractSection(rawText, '수술 필요성'),
    precautions: extractListSection(rawText, '주의사항'),
    prognosis: extractSection(rawText, '예상 경과'),
  };
}

/**
 * Extract single section from AI response
 */
function extractSection(text, sectionTitle) {
  const numberedRegex = new RegExp(
    `\\d+\\.\\s*\\*{0,2}${sectionTitle}[^\\n]*?\\*{0,2}[:\\s]*\\n([^]+?)(?=\\n\\d+\\.|$)`,
    'is'
  );
  let match = text.match(numberedRegex);

  if (match) {
    const content = match[1].trim();
    return content
      .split('\n')
      .map(line => line.replace(/^[-•]\s*/, '').trim())
      .filter(line => line.length > 0)
      .join(' ');
  }

  const regex = new RegExp(`\\*\\*${sectionTitle}\\*\\*[:\\s]*([^\\*]+)`, 'i');
  match = text.match(regex);
  return match ? match[1].trim() : `${sectionTitle} 정보를 생성할 수 없습니다.`;
}

/**
 * Extract list section from AI response
 */
function extractListSection(text, sectionTitle) {
  const numberedRegex = new RegExp(
    `\\d+\\.\\s*\\*{0,2}${sectionTitle}[^\\n]*?\\*{0,2}[:\\s]*\\n([^]+?)(?=\\n\\d+\\.|$)`,
    'is'
  );
  let match = text.match(numberedRegex);

  if (match) {
    const content = match[1].trim();
    const items = [];

    content.split('\n').forEach(line => {
      line = line.trim();
      if (line.startsWith('-') || line.startsWith('•')) {
        const cleaned = line.replace(/^[-•]\s*/, '').trim();
        if (cleaned.length > 0) {
          items.push(cleaned);
        }
      }
    });

    return items.length > 0 ? items : [`${sectionTitle} 정보를 생성할 수 없습니다.`];
  }

  const regex = new RegExp(`\\*\\*${sectionTitle}\\*\\*[:\\s]*([^\\*]+)`, 'i');
  match = text.match(regex);
  if (!match) return [`${sectionTitle} 정보를 생성할 수 없습니다.`];

  return match[1]
    .split('\n')
    .map(line => line.trim())
    .filter(line => line && (line.startsWith('-') || line.startsWith('•')))
    .map(line => line.replace(/^[-•]\s*/, ''));
}

/**
 * Generate fallback summary for AI service failures
 */
function generateFallbackSummary(patientNumber) {
  return {
    currentStatus: '환자의 상태에 대한 자세한 정보는 담당 의사와 직접 상담하시기 바랍니다.',
    surgeryNecessity: '귀하의 상태에 대한 자세한 수술 필요성은 담당 의사와 직접 상담하시기 바랍니다.',
    precautions: [
      '수술 전후 담당 의사의 지시를 정확히 따르세요.',
      '복용 중인 약물에 대해 의료진에게 알려주세요.',
      '수술 후 정기적인 경과 관찰이 필요합니다.',
    ],
    prognosis: '담당 의사와 상담하여 개인별 예상 경과를 확인하시기 바랍니다.',
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Update patient AI summary
 */
async function updateAISummary(patientNumber, bodyString) {
  const { ai_summary } = JSON.parse(bodyString);

  const params = {
    TableName: PATIENTS_TABLE,
    Key: { patient_number: patientNumber },
    UpdateExpression: 'SET ai_summary = :summary, updated_at = :timestamp',
    ExpressionAttributeValues: {
      ':summary': ai_summary,
      ':timestamp': new Date().toISOString(),
    },
    ReturnValues: 'ALL_NEW',
  };

  const result = await dynamodb.send(new UpdateCommand(params));

  return {
    statusCode: 200,
    headers: corsHeaders(),
    body: JSON.stringify(result.Attributes),
  };
}

/**
 * Get single patient by patient number
 */
async function getPatient(patientNumber) {
  const params = {
    TableName: PATIENTS_TABLE,
    Key: { patient_number: patientNumber },
  };

  const result = await dynamodb.send(new GetCommand(params));

  if (!result.Item) {
    return {
      statusCode: 404,
      headers: corsHeaders(),
      body: JSON.stringify({
        message: '환자를 찾을 수 없습니다.',
      }),
    };
  }

  return {
    statusCode: 200,
    headers: corsHeaders(),
    body: JSON.stringify(result.Item),
  };
}

/**
 * Update patient information
 */
async function updatePatient(patientNumber, bodyString) {
  const updates = JSON.parse(bodyString);

  // Build update expression dynamically
  const updateExpressions = [];
  const attributeValues = {};
  const attributeNames = {};

  Object.keys(updates).forEach((key, index) => {
    if (key !== 'patient_number') {
      const placeholder = `#attr${index}`;
      const valuePlaceholder = `:val${index}`;
      updateExpressions.push(`${placeholder} = ${valuePlaceholder}`);
      attributeNames[placeholder] = key;
      attributeValues[valuePlaceholder] = updates[key];
    }
  });

  // Always update timestamp
  attributeNames['#updatedAt'] = 'updated_at';
  attributeValues[':updatedAt'] = new Date().toISOString();
  updateExpressions.push('#updatedAt = :updatedAt');

  const params = {
    TableName: PATIENTS_TABLE,
    Key: { patient_number: patientNumber },
    UpdateExpression: `SET ${updateExpressions.join(', ')}`,
    ExpressionAttributeNames: attributeNames,
    ExpressionAttributeValues: attributeValues,
    ReturnValues: 'ALL_NEW',
  };

  const result = await dynamodb.send(new UpdateCommand(params));

  return {
    statusCode: 200,
    headers: corsHeaders(),
    body: JSON.stringify(result.Attributes),
  };
}

/**
 * Delete patient record
 */
async function deletePatient(patientNumber) {
  const params = {
    TableName: PATIENTS_TABLE,
    Key: { patient_number: patientNumber },
  };

  await dynamodb.send(new DeleteCommand(params));

  return {
    statusCode: 204,
    headers: corsHeaders(),
    body: '',
  };
}

/**
 * Update video progress for patient
 */
async function updateVideoProgress(patientNumber, bodyString) {
  const { video_progress } = JSON.parse(bodyString);

  const params = {
    TableName: PATIENTS_TABLE,
    Key: { patient_number: patientNumber },
    UpdateExpression: 'SET video_progress = :progress, updated_at = :timestamp',
    ExpressionAttributeValues: {
      ':progress': video_progress,
      ':timestamp': new Date().toISOString(),
    },
    ReturnValues: 'ALL_NEW',
  };

  const result = await dynamodb.send(new UpdateCommand(params));

  return {
    statusCode: 200,
    headers: corsHeaders(),
    body: JSON.stringify({
      message: '영상 진행률이 저장되었습니다.',
      video_progress: result.Attributes.video_progress,
    }),
  };
}

/**
 * Generate unique patient number: P{YYYYMMDD}{SEQUENCE}
 */
async function generatePatientNumber() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const datePrefix = `P${year}${month}${day}`;

  try {
    const params = {
      TableName: PATIENTS_TABLE,
      FilterExpression: 'begins_with(patient_number, :prefix)',
      ExpressionAttributeValues: {
        ':prefix': datePrefix,
      },
      ProjectionExpression: 'patient_number',
    };

    const result = await dynamodb.send(new ScanCommand(params));

    let nextSequence = 1;

    if (result.Items && result.Items.length > 0) {
      const sequences = result.Items
        .map(item => {
          const patientNum = item.patient_number;
          if (patientNum && patientNum.length === 12) {
            return parseInt(patientNum.slice(-3), 10);
          }
          return 0;
        })
        .filter(num => !isNaN(num) && num > 0);

      if (sequences.length > 0) {
        nextSequence = Math.max(...sequences) + 1;
      }
    }

    const patientNumber = `${datePrefix}${String(nextSequence).padStart(3, '0')}`;
    return patientNumber;
  } catch (error) {
    console.error('Error generating patient number:', error);
    const timestamp = Date.now().toString().slice(-6);
    return `${datePrefix}${timestamp}`;
  }
}

/**
 * Helper: Find patient by user_id using scan (fallback method)
 * Also checks patient_number for backward compatibility with patient login
 */
async function findPatientByUserId(userId) {
  const params = {
    TableName: PATIENTS_TABLE,
    FilterExpression: 'user_id = :userId OR patient_number = :userId',
    ExpressionAttributeValues: {
      ':userId': userId,
    },
    Limit: 1,
  };

  const result = await dynamodb.send(new ScanCommand(params));
  return result.Items && result.Items.length > 0 ? result.Items[0] : null;
}

/**
 * Helper: Validate user_id format (Cognito sub format: UUID)
 */
function isValidUserId(userId) {
  if (!userId || typeof userId !== 'string') {
    return false;
  }

  // Accept both formats:
  // 1. Cognito sub format: UUID (for doctors/admins)
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  // 2. Patient number format: P + 10-11 digits (for patients)
  const patientNumberRegex = /^P\d{10,11}$/;

  return uuidRegex.test(userId) || patientNumberRegex.test(userId);
}

/**
 * CORS headers for API Gateway
 */
function corsHeaders() {
  return {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization,X-Amz-Date,X-Api-Key,X-Amz-Security-Token',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  };
}
