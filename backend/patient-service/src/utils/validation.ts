/**
 * Input Validation Utilities using Joi
 */

import * as Joi from 'joi';
import { ValidationResult } from '../types';

/**
 * Validate patient registration input
 */
export function validatePatientRegistration(data: any): ValidationResult {
  const schema = Joi.object({
    fullName: Joi.string()
      .min(2)
      .max(50)
      .pattern(/^[가-힣a-zA-Z\s]+$/)
      .required()
      .messages({
        'string.pattern.base': '이름은 한글 또는 영문만 입력 가능합니다',
        'string.min': '이름은 최소 2자 이상이어야 합니다',
        'string.max': '이름은 최대 50자까지 입력 가능합니다',
        'any.required': '이름은 필수 입력 항목입니다'
      }),

    birthdate: Joi.string()
      .pattern(/^\d{4}-\d{2}-\d{2}$/)
      .required()
      .messages({
        'string.pattern.base': '생년월일은 YYYY-MM-DD 형식이어야 합니다',
        'any.required': '생년월일은 필수 입력 항목입니다'
      }),

    contactPhone: Joi.string()
      .pattern(/^010-\d{4}-\d{4}$/)
      .allow('')
      .optional()
      .messages({
        'string.pattern.base': '전화번호 형식이 올바르지 않습니다 (010-XXXX-XXXX)'
      }),

    contactEmail: Joi.string()
      .email()
      .allow('')
      .optional()
      .messages({
        'string.email': '올바른 이메일 형식이 아닙니다'
      }),

    metadata: Joi.object().optional()
  });

  const { error } = schema.validate(data, {
    abortEarly: false,
    stripUnknown: true
  });

  if (error) {
    return {
      valid: false,
      errors: error.details.map(d => ({
        field: d.path.join('.'),
        message: d.message
      }))
    };
  }

  return { valid: true };
}

/**
 * Validate patient login input
 * Accepts both password (YYMMDD) and birthdate (YYYY-MM-DD) formats
 */
export function validatePatientLogin(data: any): ValidationResult {
  const schema = Joi.object({
    patientNumber: Joi.string()
      .pattern(/^P\d{11}$/)
      .required()
      .messages({
        'string.pattern.base': '환자 번호 형식이 올바르지 않습니다 (P + YYYYMMDD + 순번 3자리, 예: P20251025001)',
        'any.required': '환자 번호는 필수 입력 항목입니다'
      }),

    // Accept either password (6 digits YYMMDD) OR birthdate (YYYY-MM-DD) format
    password: Joi.string()
      .pattern(/^\d{6}$|^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .messages({
        'string.pattern.base': '비밀번호는 6자리 숫자(YYMMDD) 또는 생년월일(YYYY-MM-DD) 형식이어야 합니다'
      }),

    birthdate: Joi.string()
      .pattern(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .messages({
        'string.pattern.base': '생년월일은 YYYY-MM-DD 형식이어야 합니다'
      })
  })
  .or('password', 'birthdate') // At least one of password or birthdate must be provided
  .messages({
    'object.missing': '비밀번호 또는 생년월일은 필수 입력 항목입니다'
  });

  const { error } = schema.validate(data, {
    abortEarly: false,
    stripUnknown: true
  });

  if (error) {
    return {
      valid: false,
      errors: error.details.map(d => ({
        field: d.path.join('.'),
        message: d.message
      }))
    };
  }

  return { valid: true };
}

/**
 * Validate video progress update
 */
export function validateVideoProgress(data: any): ValidationResult {
  const schema = Joi.object({
    stage: Joi.number()
      .integer()
      .min(1)
      .max(5)
      .required()
      .messages({
        'number.min': '단계는 1-5 사이여야 합니다',
        'number.max': '단계는 1-5 사이여야 합니다',
        'any.required': '단계는 필수 입력 항목입니다'
      }),

    watchTime: Joi.number()
      .positive()
      .required()
      .messages({
        'number.positive': '시청 시간은 양수여야 합니다',
        'any.required': '시청 시간은 필수 입력 항목입니다'
      }),

    videoDuration: Joi.number()
      .positive()
      .required()
      .messages({
        'number.positive': '영상 길이는 양수여야 합니다',
        'any.required': '영상 길이는 필수 입력 항목입니다'
      }),

    completed: Joi.boolean().optional(),

    lastWatchedPosition: Joi.number().positive().optional()
  });

  const { error } = schema.validate(data, {
    abortEarly: false,
    stripUnknown: true
  });

  if (error) {
    return {
      valid: false,
      errors: error.details.map(d => ({
        field: d.path.join('.'),
        message: d.message
      }))
    };
  }

  return { valid: true };
}

/**
 * Validate conversation message
 */
export function validateMessage(data: any): ValidationResult {
  const schema = Joi.object({
    message: Joi.string()
      .max(4000)
      .required()
      .messages({
        'string.max': '메시지는 최대 4000자까지 입력 가능합니다',
        'any.required': '메시지는 필수 입력 항목입니다'
      }),

    sessionId: Joi.string()
      .uuid()
      .required()
      .messages({
        'string.uuid': '올바른 세션 ID 형식이 아닙니다',
        'any.required': '세션 ID는 필수 입력 항목입니다'
      }),

    questionId: Joi.string().optional(),

    metadata: Joi.object().optional()
  });

  const { error } = schema.validate(data, {
    abortEarly: false,
    stripUnknown: true
  });

  if (error) {
    return {
      valid: false,
      errors: error.details.map(d => ({
        field: d.path.join('.'),
        message: d.message
      }))
    };
  }

  return { valid: true };
}
