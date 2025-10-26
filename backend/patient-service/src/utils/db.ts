/**
 * DynamoDB Client Configuration
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({
  region: process.env.REGION || 'ap-northeast-2'
});

// Create DynamoDB Document Client for simplified operations
export const ddbDocClient = DynamoDBDocumentClient.from(client, {
  marshallOptions: {
    convertEmptyValues: false,
    removeUndefinedValues: true,
    convertClassInstanceToMap: false
  },
  unmarshallOptions: {
    wrapNumbers: false
  }
});

// Table names from environment variables
export const TABLES = {
  PATIENTS: process.env.PATIENTS_TABLE || 'entangle-patients-dev',
  VIDEO_PROGRESS: process.env.VIDEO_PROGRESS_TABLE || 'entangle-video-progress-dev',
  CONVERSATIONS: process.env.CONVERSATIONS_TABLE || 'entangle-ai-conversations-dev',
  SESSIONS: process.env.SESSIONS_TABLE || 'entangle-consultation-sessions-dev'
};
