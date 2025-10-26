/**
 * Authentication and Authorization Utilities
 * JWT token generation and validation
 */

import * as jwt from 'jsonwebtoken';
import { TokenPayload } from '../types';

const JWT_SECRET = process.env.JWT_SECRET || 'development-secret-change-in-production';
const REFRESH_TOKEN_EXPIRY_DAYS = 30; // 30 days in seconds: 30 * 24 * 60 * 60

/**
 * Generate JWT access token
 */
export function generateToken(payload: Partial<TokenPayload>): string {
  const tokenPayload: TokenPayload = {
    sub: payload.sub!,
    'cognito:username': payload['cognito:username']!,
    'custom:userType': payload['custom:userType']!,
    'custom:doctorId': payload['custom:doctorId'],
    'custom:patientNumber': payload['custom:patientNumber'],
    exp: Math.floor(Date.now() / 1000) + (3600), // 1 hour
    iat: Math.floor(Date.now() / 1000)
  };

  return jwt.sign(tokenPayload, JWT_SECRET, { algorithm: 'HS256' });
}

/**
 * Generate refresh token
 */
export function generateRefreshToken(userId: string): string {
  const exp = Math.floor(Date.now() / 1000) + (REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60);
  return jwt.sign(
    { sub: userId, type: 'refresh', exp },
    JWT_SECRET,
    { algorithm: 'HS256' }
  );
}

/**
 * Verify JWT token
 */
export function verifyToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET, {
      algorithms: ['HS256']
    }) as TokenPayload;

    if (!decoded.sub || !decoded['custom:userType']) {
      throw new Error('Invalid token structure');
    }

    return decoded;
  } catch (error) {
    console.error('Token verification failed:', error);
    return null;
  }
}

/**
 * Extract token from Authorization header
 */
export function extractToken(authHeader?: string): string | null {
  if (!authHeader) {
    return null;
  }

  const parts = authHeader.split(' ');
  
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }

  return parts[1];
}

/**
 * Check if user has required role
 */
export function hasRole(token: TokenPayload, allowedRoles: string[]): boolean {
  return allowedRoles.includes(token['custom:userType']);
}

/**
 * Validate if user can access patient data
 */
export function canAccessPatient(
  token: TokenPayload,
  patientId: string,
  assignedDoctorId?: string
): boolean {
  const userType = token['custom:userType'];

  // Admin can access all
  if (userType === 'admin') {
    return true;
  }

  // Patient can only access own data
  if (userType === 'patient') {
    return token.sub === patientId;
  }

  // Doctor can access assigned patients
  if (userType === 'doctor' && assignedDoctorId) {
    return token.sub === assignedDoctorId;
  }

  return false;
}
