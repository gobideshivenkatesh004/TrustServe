export interface ValidationRule {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  custom?: (value: any) => boolean;
  message?: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export const validateField = (value: any, rules: ValidationRule): ValidationResult => {
  const errors: string[] = [];

  // Required validation
  if (rules.required && (!value || value.toString().trim() === '')) {
    errors.push(rules.message || 'This field is required');
    return { isValid: false, errors };
  }

  if (value && value.toString().trim() !== '') {
    // Min length validation
    if (rules.minLength && value.toString().length < rules.minLength) {
      errors.push(rules.message || `Minimum length is ${rules.minLength} characters`);
    }

    // Max length validation
    if (rules.maxLength && value.toString().length > rules.maxLength) {
      errors.push(rules.message || `Maximum length is ${rules.maxLength} characters`);
    }

    // Pattern validation
    if (rules.pattern && !rules.pattern.test(value.toString())) {
      errors.push(rules.message || 'Invalid format');
    }

    // Custom validation
    if (rules.custom && !rules.custom(value)) {
      errors.push(rules.message || 'Invalid value');
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

export const validateForm = (data: Record<string, any>, rules: Record<string, ValidationRule>): Record<string, ValidationResult> => {
  const results: Record<string, ValidationResult> = {};

  Object.keys(rules).forEach(field => {
    results[field] = validateField(data[field], rules[field]);
  });

  return results;
};

export const isFormValid = (validationResults: Record<string, ValidationResult>): boolean => {
  return Object.values(validationResults).every(result => result.isValid);
};

// Common validation rules
export const commonRules = {
  email: {
    required: true,
    pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    message: 'Please enter a valid email address'
  },
  password: {
    required: true,
    minLength: 6,
    message: 'Password must be at least 6 characters long'
  },
  phone: {
    required: true,
    pattern: /^[0-9]{10}$/,
    message: 'Please enter a valid 10-digit phone number'
  },
  name: {
    required: true,
    minLength: 2,
    maxLength: 50,
    message: 'Name must be between 2 and 50 characters'
  }
};
