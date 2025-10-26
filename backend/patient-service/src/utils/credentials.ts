/**
 * Patient Credentials Utility
 * Handles patient number generation and password creation from birthdate
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand } from '@aws-sdk/lib-dynamodb';
import * as bcrypt from 'bcrypt';

const client = new DynamoDBClient({ region: process.env.REGION || 'ap-northeast-2' });
const ddbDocClient = DynamoDBDocumentClient.from(client);

const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS || '12', 10);

/**
 * Generate sequential patient number: P{YYYYMMDD}{SEQUENCE}
 * Example: P20251009001, P20251009002, etc.
 * Format: P + 8-digit date + 3-digit sequence
 */
export async function generatePatientNumber(): Promise<string> {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const datePrefix = `P${year}${month}${day}`;

  try {
    // Query for the latest patient number today
    const command = new QueryCommand({
      TableName: process.env.PATIENTS_TABLE!,
      IndexName: 'patientNumber-index',
      KeyConditionExpression: 'begins_with(patientNumber, :prefix)',
      ExpressionAttributeValues: {
        ':prefix': datePrefix
      },
      ScanIndexForward: false, // Descending order
      Limit: 1
    });

    const result = await ddbDocClient.send(command);

    let nextSequence = 1;

    if (result.Items && result.Items.length > 0) {
      const latestNumber = result.Items[0].patientNumber as string;
      // Extract sequence number from P20251009001 → 001
      const sequenceStr = latestNumber.slice(-3);
      nextSequence = parseInt(sequenceStr, 10) + 1;
    }

    // Format: P20251009001 (P + YYYYMMDD + 001)
    const patientNumber = `${datePrefix}${String(nextSequence).padStart(3, '0')}`;

    return patientNumber;
  } catch (error) {
    console.error('Error generating patient number:', error);
    // Fallback to timestamp-based if query fails
    const timestamp = Date.now().toString().slice(-6);
    return `${datePrefix}${timestamp}`;
  }
}

/**
 * Extract password from birthdate: 1997-01-15 → 970115 (YYMMDD)
 */
export function generatePasswordFromBirthdate(birthdate: string): string {
  // birthdate format: YYYY-MM-DD
  if (!validateBirthdate(birthdate)) {
    throw new Error('Invalid birthdate format. Expected YYYY-MM-DD');
  }

  const parts = birthdate.split('-');
  const year = parts[0].slice(-2); // 1997 → 97
  const month = parts[1]; // 01
  const day = parts[2]; // 15

  return `${year}${month}${day}`; // 970115
}

/**
 * Hash password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  try {
    const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    return hash;
  } catch (error) {
    console.error('Error hashing password:', error);
    throw new Error('Failed to hash password');
  }
}

/**
 * Verify password against hash (timing-safe comparison)
 */
export async function verifyPassword(plainPassword: string, hashedPassword: string): Promise<boolean> {
  try {
    const isValid = await bcrypt.compare(plainPassword, hashedPassword);
    return isValid;
  } catch (error) {
    console.error('Error verifying password:', error);
    return false;
  }
}

/**
 * Validate birthdate format (YYYY-MM-DD)
 */
export function validateBirthdate(birthdate: string): boolean {
  const regex = /^\d{4}-\d{2}-\d{2}$/;
  
  if (!regex.test(birthdate)) {
    return false;
  }

  const [year, month, day] = birthdate.split('-').map(Number);

  // Check if date is valid
  const date = new Date(year, month - 1, day);
  
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return false;
  }

  // Check if birthdate is not in the future
  if (date > new Date()) {
    return false;
  }

  // Check if birthdate is reasonable (not older than 120 years)
  const minDate = new Date();
  minDate.setFullYear(minDate.getFullYear() - 120);
  
  if (date < minDate) {
    return false;
  }

  return true;
}

/**
 * Format patient number for display
 */
export function formatPatientNumber(patientNumber: string): string {
  // P20251009001 → P20251009-001 (for readability)
  if (patientNumber.length === 12 && patientNumber.startsWith('P')) {
    return `${patientNumber.slice(0, 9)}-${patientNumber.slice(9)}`;
  }
  return patientNumber;
}
