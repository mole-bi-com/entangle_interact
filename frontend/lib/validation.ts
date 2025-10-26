export interface ValidationRule {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  custom?: (value: any) => string | undefined;
  message?: string;
}

export interface ValidationRules {
  [field: string]: ValidationRule | ValidationRule[];
}

export interface ValidationErrors {
  [field: string]: string;
}

export const patterns = {
  email: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
  phoneKR: /^01[0-9]-?[0-9]{3,4}-?[0-9]{4}$/,
  password: /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*?&]{8,}$/,
  koreanName: /^[가-힣]{2,10}$/,
  englishName: /^[a-zA-Z\s]{2,30}$/,
  licenseNumber: /^\d{5,10}$/,
  birthDate: /^\d{4}-\d{2}-\d{2}$/
};

export const messages = {
  required: (field: string) => `${field}을(를) 입력해주세요.`,
  email: '올바른 이메일 형식이 아닙니다.',
  phoneKR: '올바른 휴대폰 번호 형식이 아닙니다. (예: 010-1234-5678)',
  password: '비밀번호는 8자리이며, 영문자와 숫자를 포함해야 합니다.',
  passwordConfirm: '비밀번호가 일치하지 않습니다.',
  koreanName: '한글 이름을 2-10자로 입력해주세요.',
  englishName: '영문 이름을 2-30자로 입력해주세요.',
  licenseNumber: '올바른 의사 면허번호를 입력해주세요.',
  birthDate: '올바른 생년월일 형식입니다. (YYYY-MM-DD)',
  minLength: (field: string, min: number) => `${field}은(는) 최소 ${min}자 이상이어야 합니다.`,
  maxLength: (field: string, max: number) => `${field}은(는) 최대 ${max}자까지 입력 가능합니다.`,
  terms: '이용약관에 동의해주세요.'
};

export function validate(
  values: Record<string, any>,
  rules: ValidationRules
): ValidationErrors {
  const errors: ValidationErrors = {};

  Object.keys(rules).forEach(field => {
    const fieldRules = Array.isArray(rules[field]) 
      ? rules[field] as ValidationRule[]
      : [rules[field] as ValidationRule];
    
    const value = values[field];

    for (const rule of fieldRules) {
      // Required check
      if (rule.required && (!value || value === '')) {
        errors[field] = rule.message || messages.required(field);
        break;
      }

      // Skip other validations if field is empty and not required
      if (!value && !rule.required) {
        continue;
      }

      // Min length check
      if (rule.minLength && value.length < rule.minLength) {
        errors[field] = rule.message || messages.minLength(field, rule.minLength);
        break;
      }

      // Max length check
      if (rule.maxLength && value.length > rule.maxLength) {
        errors[field] = rule.message || messages.maxLength(field, rule.maxLength);
        break;
      }

      // Pattern check
      if (rule.pattern && !rule.pattern.test(value)) {
        errors[field] = rule.message || `올바른 ${field} 형식이 아닙니다.`;
        break;
      }

      // Custom validation
      if (rule.custom) {
        const error = rule.custom(value);
        if (error) {
          errors[field] = error;
          break;
        }
      }
    }
  });

  return errors;
}

// 로그인 폼 검증 규칙
export const loginValidationRules: ValidationRules = {
  email: {
    required: true,
    pattern: patterns.email,
    message: messages.email
  },
  password: {
    required: true,
    minLength: 8,
    message: messages.password
  }
};

// 회원가입 폼 검증 규칙 (환자)
export const signupPatientValidationRules: ValidationRules = {
  fullName: {
    required: true,
    minLength: 2,
    maxLength: 30
  },
  email: {
    required: true,
    pattern: patterns.email,
    message: messages.email
  },
  phoneNumber: {
    required: true,
    pattern: patterns.phoneKR,
    message: messages.phoneKR
  },
  password: {
    required: true,
    pattern: patterns.password,
    message: messages.password
  },
  confirmPassword: {
    required: true,
    custom: (value: string) => undefined // Will be handled separately for comparison
  },
  birthDate: {
    required: true,
    pattern: patterns.birthDate,
    message: messages.birthDate
  },
  gender: {
    required: true,
    message: '성별을 선택해주세요.'
  }
};

// 회원가입 폼 검증 규칙 (의사)
export const signupDoctorValidationRules: ValidationRules = {
  fullName: {
    required: true,
    minLength: 2,
    maxLength: 30
  },
  email: {
    required: true,
    pattern: patterns.email,
    message: messages.email
  },
  phoneNumber: {
    required: true,
    pattern: patterns.phoneKR,
    message: messages.phoneKR
  },
  password: {
    required: true,
    pattern: patterns.password,
    message: messages.password
  },
  confirmPassword: {
    required: true,
    custom: (value: string) => undefined // Will be handled separately for comparison
  },
  licenseNumber: {
    required: true,
    pattern: patterns.licenseNumber,
    message: messages.licenseNumber
  },
  hospital: {
    required: true,
    minLength: 2,
    maxLength: 50
  },
  specialty: {
    required: false,
    minLength: 2,
    maxLength: 30
  }
};

// 비밀번호 재설정 폼 검증 규칙
export const forgotPasswordValidationRules: ValidationRules = {
  email: {
    required: true,
    pattern: patterns.email,
    message: messages.email
  }
};

// 프로필 업데이트 검증 규칙
export const profileUpdateValidationRules: ValidationRules = {
  fullName: {
    required: true,
    minLength: 2,
    maxLength: 30
  },
  phoneNumber: {
    required: false,
    pattern: patterns.phoneKR,
    message: messages.phoneKR
  }
};