import { useToastStore } from '@/stores/toastStore';

export type ErrorType = 
  | 'NETWORK_ERROR'
  | 'AUTH_ERROR'
  | 'VALIDATION_ERROR'
  | 'SERVER_ERROR'
  | 'NOT_FOUND'
  | 'PERMISSION_DENIED'
  | 'UNKNOWN_ERROR';

export interface AppError extends Error {
  type: ErrorType;
  statusCode?: number;
  details?: any;
}

export class NetworkError extends Error implements AppError {
  type: ErrorType = 'NETWORK_ERROR';
  statusCode?: number;
  details?: any;

  constructor(message: string, statusCode?: number, details?: any) {
    super(message);
    this.name = 'NetworkError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

export class AuthError extends Error implements AppError {
  type: ErrorType = 'AUTH_ERROR';
  statusCode?: number;
  details?: any;

  constructor(message: string, statusCode?: number, details?: any) {
    super(message);
    this.name = 'AuthError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

export class ValidationError extends Error implements AppError {
  type: ErrorType = 'VALIDATION_ERROR';
  statusCode?: number;
  details?: any;

  constructor(message: string, details?: any) {
    super(message);
    this.name = 'ValidationError';
    this.statusCode = 400;
    this.details = details;
  }
}

export class ServerError extends Error implements AppError {
  type: ErrorType = 'SERVER_ERROR';
  statusCode?: number;
  details?: any;

  constructor(message: string, statusCode: number = 500, details?: any) {
    super(message);
    this.name = 'ServerError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

export class NotFoundError extends Error implements AppError {
  type: ErrorType = 'NOT_FOUND';
  statusCode: number = 404;
  details?: any;

  constructor(message: string, details?: any) {
    super(message);
    this.name = 'NotFoundError';
    this.details = details;
  }
}

export class PermissionError extends Error implements AppError {
  type: ErrorType = 'PERMISSION_DENIED';
  statusCode: number = 403;
  details?: any;

  constructor(message: string, details?: any) {
    super(message);
    this.name = 'PermissionError';
    this.details = details;
  }
}

// 에러 메시지 매핑
const errorMessages: Record<ErrorType, string> = {
  NETWORK_ERROR: '네트워크 연결을 확인해주세요.',
  AUTH_ERROR: '인증이 필요합니다. 다시 로그인해주세요.',
  VALIDATION_ERROR: '입력한 정보를 확인해주세요.',
  SERVER_ERROR: '서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.',
  NOT_FOUND: '요청한 리소스를 찾을 수 없습니다.',
  PERMISSION_DENIED: '접근 권한이 없습니다.',
  UNKNOWN_ERROR: '알 수 없는 오류가 발생했습니다.'
};

// 에러 타입 판별
export function getErrorType(error: any): ErrorType {
  if (error instanceof NetworkError) return 'NETWORK_ERROR';
  if (error instanceof AuthError) return 'AUTH_ERROR';
  if (error instanceof ValidationError) return 'VALIDATION_ERROR';
  if (error instanceof ServerError) return 'SERVER_ERROR';
  if (error instanceof NotFoundError) return 'NOT_FOUND';
  if (error instanceof PermissionError) return 'PERMISSION_DENIED';
  
  // HTTP 상태 코드로 판별
  if (error.statusCode || error.response?.status) {
    const status = error.statusCode || error.response?.status;
    if (status === 401) return 'AUTH_ERROR';
    if (status === 403) return 'PERMISSION_DENIED';
    if (status === 404) return 'NOT_FOUND';
    if (status >= 400 && status < 500) return 'VALIDATION_ERROR';
    if (status >= 500) return 'SERVER_ERROR';
  }
  
  // 네트워크 에러 판별
  if (error.message?.toLowerCase().includes('network') || 
      error.message?.toLowerCase().includes('fetch')) {
    return 'NETWORK_ERROR';
  }
  
  return 'UNKNOWN_ERROR';
}

// 사용자 친화적인 에러 메시지 생성
export function getErrorMessage(error: any): string {
  const errorType = getErrorType(error);
  
  // 커스텀 메시지가 있으면 사용
  if (error.message && !error.message.includes('fetch') && !error.message.includes('Network')) {
    return error.message;
  }
  
  return errorMessages[errorType];
}

// 전역 에러 핸들러
export function handleError(error: any, showToast: boolean = true): void {
  console.error('Error occurred:', error);
  
  const message = getErrorMessage(error);
  const errorType = getErrorType(error);
  
  if (showToast) {
    const { addToast } = useToastStore.getState();
    
    switch (errorType) {
      case 'AUTH_ERROR':
        addToast(message, 'error');
        // 로그인 페이지로 리다이렉트
        setTimeout(() => {
          window.location.href = '/login';
        }, 2000);
        break;
      
      case 'PERMISSION_DENIED':
        addToast(message, 'warning');
        break;
      
      case 'NETWORK_ERROR':
        addToast(message, 'error', 10000); // 네트워크 에러는 더 오래 표시
        break;
      
      default:
        addToast(message, 'error');
    }
  }
  
  // 개발 모드에서는 상세 에러 로그
  if (process.env.NODE_ENV === 'development') {
    console.group('Error Details');
    console.log('Type:', errorType);
    console.log('Message:', message);
    console.log('Stack:', error.stack);
    console.log('Details:', error.details);
    console.groupEnd();
  }
}

// API 요청 래퍼
export async function apiRequest<T = any>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
    
    if (!response.ok) {
      let errorMessage = `요청 실패 (${response.status})`;
      let errorDetails = null;
      
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorMessage;
        errorDetails = errorData;
      } catch {
        // JSON 파싱 실패는 무시
      }
      
      switch (response.status) {
        case 401:
          throw new AuthError(errorMessage, response.status, errorDetails);
        case 403:
          throw new PermissionError(errorMessage, errorDetails);
        case 404:
          throw new NotFoundError(errorMessage, errorDetails);
        case 400:
        case 422:
          throw new ValidationError(errorMessage, errorDetails);
        default:
          if (response.status >= 500) {
            throw new ServerError(errorMessage, response.status, errorDetails);
          }
          throw new NetworkError(errorMessage, response.status, errorDetails);
      }
    }
    
    // 응답이 비어있지 않은 경우에만 JSON 파싱
    const text = await response.text();
    if (text) {
      return JSON.parse(text);
    }
    return {} as T;
    
  } catch (error) {
    // fetch 자체가 실패한 경우 (네트워크 오류 등)
    if (error instanceof TypeError && error.message === 'Failed to fetch') {
      throw new NetworkError('네트워크 연결을 확인해주세요.');
    }
    
    // 이미 처리된 에러는 그대로 전달
    if (error instanceof NetworkError || 
        error instanceof AuthError || 
        error instanceof ValidationError || 
        error instanceof ServerError || 
        error instanceof NotFoundError || 
        error instanceof PermissionError) {
      throw error;
    }
    
    // 예상치 못한 에러
    throw new NetworkError('요청 중 오류가 발생했습니다.');
  }
}

// 재시도 로직이 포함된 API 요청
export async function apiRequestWithRetry<T = any>(
  url: string,
  options: RequestInit = {},
  maxRetries: number = 3,
  retryDelay: number = 1000
): Promise<T> {
  let lastError;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await apiRequest<T>(url, options);
    } catch (error) {
      lastError = error;
      
      // 재시도할 수 없는 에러는 즉시 throw
      if (error instanceof AuthError || 
          error instanceof PermissionError || 
          error instanceof ValidationError ||
          error instanceof NotFoundError) {
        throw error;
      }
      
      // 마지막 시도가 아니면 대기 후 재시도
      if (i < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, retryDelay * (i + 1)));
      }
    }
  }
  
  throw lastError;
}