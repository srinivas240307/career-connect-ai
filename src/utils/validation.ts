export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

export function isSafeHttpUrl(url: string): boolean {
  if (!url.trim()) return true;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateLoginForm(email: string, password: string): ValidationResult {
  const errors: Record<string, string> = {};
  if (!email.trim()) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateRegistrationForm(input: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: 'seeker' | 'recruiter';
  companyName?: string;
}): ValidationResult {
  const errors: Record<string, string> = {};

  if (!input.name.trim() || input.name.trim().length < 2) {
    errors.name = 'Full name must be at least 2 characters.';
  }

  if (!input.email.trim()) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(input.email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!input.password || input.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }

  if (input.password !== input.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  if (input.role === 'recruiter' && (!input.companyName || input.companyName.trim().length < 2)) {
    errors.companyName = 'Company name is required for recruiter accounts.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateJobPostingForm(input: {
  title: string;
  companyName: string;
  location: string;
  salary: string;
  skills: string;
  description: string;
}): ValidationResult {
  const errors: Record<string, string> = {};

  if (!input.title.trim() || input.title.trim().length < 3) {
    errors.title = 'Job title must be at least 3 characters.';
  }
  if (!input.companyName.trim()) {
    errors.companyName = 'Company name is required.';
  }
  if (!input.location.trim()) {
    errors.location = 'Location is required.';
  }
  if (!input.salary.trim()) {
    errors.salary = 'Salary range is required.';
  }
  if (!input.skills.trim()) {
    errors.skills = 'List at least one required skill.';
  }
  if (!input.description.trim() || input.description.trim().length < 20) {
    errors.description = 'Provide a job description of at least 20 characters.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}
