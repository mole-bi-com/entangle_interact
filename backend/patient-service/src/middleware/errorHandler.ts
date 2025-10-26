/**
 * Error Handling Middleware
 * Standardized error responses and logging
 */

import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { APIResponse } from '../types';

export class ApplicationError extends Error {
  constructor(
    public code: string,
    public message: string,
    public statusCode: number = 500,
    public details?: any
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends ApplicationError {
  constructor(message: string, details?: any) {
    super('VALIDATION_ERROR', message, 400, details);
  }
}

export class AuthenticationError extends ApplicationError {
  constructor(message: string = '인증에 실패했습니다') {
    super('AUTHENTICATION_FAILED', message, 401);
  }
}

export class ForbiddenError extends ApplicationError {
  constructor(message: string = '접근 권한이 없습니다') {
    super('FORBIDDEN', message, 403);
  }
}

export class NotFoundError extends ApplicationError {
  constructor(resource: string = '리소스') {
    super('NOT_FOUND', `${resource}를 찾을 수 없습니다`, 404);
  }
}

export class ConflictError extends ApplicationError {
  constructor(message: string = '이미 존재하는 데이터입니다') {
    super('CONFLICT', message, 409);
  }
}

export class RateLimitError extends ApplicationError {
  constructor(retryAfter: number = 60) {
    super('RATE_LIMIT_EXCEEDED', '요청 한도를 초과했습니다', 429, { retryAfter });
  }
}

/**
 * Error handler middleware
 */
export function handleError(
  error: Error | ApplicationError,
  event: APIGatewayProxyEvent,
  context: Context
): APIResponse {
  
  // Log error details
  console.error('Error occurred:', {
    error: error.message,
    code: (error as ApplicationError).code || 'UNKNOWN_ERROR',
    stack: error.stack,
    requestId: context.awsRequestId,
    event: {
      path: event.path,
      method: event.httpMethod,
      sourceIp: event.requestContext?.identity?.sourceIp
    }
  });

  // Determine status code
  const statusCode = (error as ApplicationError).statusCode || 500;

  // User-friendly message
  const userMessage = statusCode === 500
    ? '서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요'
    : error.message;

  return {
    success: false,
    error: {
      code: (error as ApplicationError).code || 'INTERNAL_SERVER_ERROR',
      message: userMessage,
      details: statusCode !== 500 ? (error as ApplicationError).details : undefined
    }
  };
}

/**
 * Success response builder
 */
export function successResponse<T>(data: T, statusCode: number = 200): {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
} {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Credentials': 'true'
    },
    body: JSON.stringify({
      success: true,
      data
    })
  };
}

/**
 * Error response builder
 */
export function errorResponse(
  error: Error | ApplicationError,
  event: APIGatewayProxyEvent,
  context: Context
): {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
} {
  const response = handleError(error, event, context);
  const statusCode = (error as ApplicationError).statusCode || 500;

  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Credentials': 'true'
    },
    body: JSON.stringify(response)
  };
}
