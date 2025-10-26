# Patients Table Schema for AWS DynamoDB

## Table Overview

**Table Name**: `entangle-patients-{stage}`
**Purpose**: Store patient medical information for doctor-patient management system
**Primary Key**: `patient_number` (String)

## DynamoDB Table Structure

### Primary Key Configuration
```
Partition Key: patient_number (String)
```

### Attributes

| Attribute Name | Type | Required | Description |
|---------------|------|----------|-------------|
| patient_number | String | Yes | Primary key - 7-digit patient identifier (e.g., "P000001") |
| patient_name | String | Yes | Patient's full name |
| gender | String | Yes | Gender ("남성", "여성", "기타") |
| birth_date | String | Yes | Birth date in ISO format (YYYY-MM-DD) |
| age | Number | Yes | Current age in years |
| phone_number | String | No | Contact phone number |
| address | String | No | Patient's address |
| emergency_contact | String | No | Emergency contact person name |
| emergency_phone | String | No | Emergency contact phone number |
| primary_doctor | String | Yes | Assigned doctor's name |
| assigned_doctor_id | String | No | FK to users.userId |
| surgery_eye | String | Yes | Surgery target ("우안", "좌안", "양안") |
| surgery_date | String | Yes | Surgery date in ISO format (YYYY-MM-DD) |
| surgery_time | String | No | Surgery time (HH:MM format) |
| diagnosis | Map | Yes | Diagnosis data (see structure below) |
| medical_history | String | No | Patient's medical history |
| allergies | String | No | Known allergies |
| medications | String | No | Current medications |
| ai_summary | Map | No | AI-generated summary (see structure below) |
| created_at | String | Yes | ISO timestamp of record creation |
| updated_at | String | Yes | ISO timestamp of last update |
| created_by_doctor | Boolean | Yes | Whether created by doctor (vs patient self-registration) |
| status | String | Yes | Record status ("registered", "scheduled", "completed", "cancelled") |

### Diagnosis Map Structure
```json
{
  "기본 진단": ["노인성 백내장"],
  "동반 질환": ["녹내장", "당뇨망막병증"],
  "특이사항": ["항응고제 복용"]
}
```

### AI Summary Map Structure
```json
{
  "currentStatus": "환자의 현재 상태 설명...",
  "surgeryNecessity": "수술 필요성 설명...",
  "precautions": ["주의사항 1", "주의사항 2", "주의사항 3"],
  "prognosis": "예상 경과 설명...",
  "generatedAt": "2024-09-14T12:00:00.000Z"
}
```

## Global Secondary Indexes (GSI)

### GSI 1: AssignedDoctorIndex
**Purpose**: Query all patients for a specific doctor
**Configuration**:
- Partition Key: `assigned_doctor_id` (String)
- Sort Key: `surgery_date` (String)
- Projection: ALL

**Use Case**: Get doctor's patient list sorted by surgery date
```
Query: assigned_doctor_id = "doctor-001" ORDER BY surgery_date
```

### GSI 2: SurgeryDateIndex
**Purpose**: Query patients by surgery date for scheduling
**Configuration**:
- Partition Key: `surgery_date` (String)
- Sort Key: `surgery_time` (String)
- Projection: ALL

**Use Case**: Get all surgeries scheduled for a specific date
```
Query: surgery_date = "2024-09-15" ORDER BY surgery_time
```

### GSI 3: StatusIndex
**Purpose**: Query patients by status for workflow management
**Configuration**:
- Partition Key: `status` (String)
- Sort Key: `created_at` (String)
- Projection: ALL

**Use Case**: Get all patients with specific status
```
Query: status = "registered" ORDER BY created_at
```

## Terraform Configuration

```hcl
resource "aws_dynamodb_table" "patients" {
  name           = "entangle-patients-${var.environment}"
  billing_mode   = "PAY_PER_REQUEST"
  hash_key       = "patient_number"

  attribute {
    name = "patient_number"
    type = "S"
  }

  attribute {
    name = "assigned_doctor_id"
    type = "S"
  }

  attribute {
    name = "surgery_date"
    type = "S"
  }

  attribute {
    name = "surgery_time"
    type = "S"
  }

  attribute {
    name = "status"
    type = "S"
  }

  attribute {
    name = "created_at"
    type = "S"
  }

  # GSI for doctor's patient list
  global_secondary_index {
    name            = "AssignedDoctorIndex"
    hash_key        = "assigned_doctor_id"
    range_key       = "surgery_date"
    projection_type = "ALL"
  }

  # GSI for surgery scheduling
  global_secondary_index {
    name            = "SurgeryDateIndex"
    hash_key        = "surgery_date"
    range_key       = "surgery_time"
    projection_type = "ALL"
  }

  # GSI for status-based queries
  global_secondary_index {
    name            = "StatusIndex"
    hash_key        = "status"
    range_key       = "created_at"
    projection_type = "ALL"
  }

  tags = {
    Name        = "entangle-patients-${var.environment}"
    Environment = var.environment
    Project     = "Entangle Platform"
  }
}
```

## Sample Data

```json
{
  "patient_number": "P000001",
  "patient_name": "홍길동",
  "gender": "남성",
  "birth_date": "1950-03-15",
  "age": 74,
  "phone_number": "010-1234-5678",
  "address": "서울시 강남구 테헤란로 123",
  "emergency_contact": "홍부인",
  "emergency_phone": "010-9876-5432",
  "primary_doctor": "Dr. 김의사",
  "assigned_doctor_id": "doctor-001",
  "surgery_eye": "우안",
  "surgery_date": "2024-10-15",
  "surgery_time": "09:30",
  "diagnosis": {
    "기본 진단": ["노인성 백내장"],
    "동반 질환": ["녹내장", "당뇨망막병증"],
    "특이사항": ["항응고제 복용"]
  },
  "medical_history": "고혈압 10년, 당뇨 5년",
  "allergies": "페니실린",
  "medications": "메트포르민, 아스피린",
  "ai_summary": {
    "currentStatus": "노인성 백내장으로 진단받으셨으며...",
    "surgeryNecessity": "백내장 수술이 필요한 이유는...",
    "precautions": [
      "항응고제 복용 관련 주의사항",
      "당뇨 혈당 관리 필요",
      "수술 전 금식 필요"
    ],
    "prognosis": "수술 후 회복 기간은 약 4-6주...",
    "generatedAt": "2024-09-14T10:30:00.000Z"
  },
  "created_at": "2024-09-01T08:00:00.000Z",
  "updated_at": "2024-09-14T10:30:00.000Z",
  "created_by_doctor": true,
  "status": "scheduled"
}
```

## Query Patterns

### 1. Get all patients for a doctor
```javascript
const params = {
  TableName: 'entangle-patients-dev',
  IndexName: 'AssignedDoctorIndex',
  KeyConditionExpression: 'assigned_doctor_id = :doctorId',
  ExpressionAttributeValues: {
    ':doctorId': 'doctor-001'
  },
  ScanIndexForward: true // Sort by surgery_date ascending
};
```

### 2. Get today's surgeries
```javascript
const today = new Date().toISOString().split('T')[0];
const params = {
  TableName: 'entangle-patients-dev',
  IndexName: 'SurgeryDateIndex',
  KeyConditionExpression: 'surgery_date = :date',
  ExpressionAttributeValues: {
    ':date': today
  },
  ScanIndexForward: true // Sort by surgery_time
};
```

### 3. Get patient by patient number
```javascript
const params = {
  TableName: 'entangle-patients-dev',
  Key: {
    'patient_number': 'P000001'
  }
};
```

### 4. Update AI summary
```javascript
const params = {
  TableName: 'entangle-patients-dev',
  Key: {
    'patient_number': 'P000001'
  },
  UpdateExpression: 'SET ai_summary = :summary, updated_at = :timestamp',
  ExpressionAttributeValues: {
    ':summary': aiSummaryObject,
    ':timestamp': new Date().toISOString()
  },
  ReturnValues: 'ALL_NEW'
};
```

## Performance Considerations

1. **Read Capacity**: Use PAY_PER_REQUEST billing mode for variable workloads
2. **Batch Operations**: Use BatchGetItem for fetching multiple patients
3. **Query Optimization**: Always use GSI for filtered queries (don't scan)
4. **Data Size**: Consider item size limits (400 KB max per item)
5. **Caching**: Implement caching layer for frequently accessed patient data

## Security Considerations

1. **IAM Policies**: Restrict table access to authorized Lambda functions only
2. **Encryption**: Enable encryption at rest using AWS KMS
3. **Audit Logging**: Enable DynamoDB Streams for audit trail
4. **Data Privacy**: Implement field-level encryption for sensitive medical data
5. **Access Control**: Use Cognito user attributes to enforce row-level security

## Migration Path

If migrating from existing mock database:

1. Export data from mockDatabase.ts
2. Transform to DynamoDB item format
3. Use BatchWriteItem for bulk import
4. Validate data integrity
5. Update frontend to use new API endpoints

## Next Steps

1. Create Terraform configuration in `infrastructure/terraform/dynamodb.tf`
2. Deploy table with: `terraform apply`
3. Create Lambda functions for CRUD operations
4. Set up API Gateway endpoints
5. Update frontend to consume new APIs
