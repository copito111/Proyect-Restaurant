export interface PasswordRuleStatus {
  readonly id: 'length' | 'upper' | 'lower' | 'number' | 'special';
  readonly label: string;
  readonly met: boolean;
}

export interface PasswordStrengthReport {
  readonly score: number; // 0..5
  readonly level: 'vacia' | 'debil' | 'media' | 'fuerte';
  readonly label: string;
  readonly rules: readonly PasswordRuleStatus[];
  readonly isValid: boolean;
}

export interface LoginValidationErrors {
  readonly email?: string;
  readonly password?: string;
}

export interface RegisterValidationErrors {
  readonly name?: string;
  readonly email?: string;
  readonly password?: string;
  readonly confirmPassword?: string;
  readonly acceptTerms?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
const NAME_PATTERN = /^[\p{L}\s'.-]+$/u;

export function validateEmailField(email: string): string | undefined {
  const clean = email.trim();
  if (!clean) return 'Ingresa tu correo electrónico.';
  if (/\s/.test(clean)) return 'El correo no debe contener espacios.';
  if (!EMAIL_PATTERN.test(clean)) {
    return 'Ingresa un correo válido (ej: nombre@dominio.com).';
  }
  return undefined;
}

export function validateNameField(name: string): string | undefined {
  const clean = name.trim();
  if (!clean) return 'Ingresa tu nombre completo.';
  if (clean.length < 3) return 'El nombre debe tener al menos 3 caracteres.';
  if (clean.length > 60) return 'El nombre no puede superar 60 caracteres.';
  if (!NAME_PATTERN.test(clean)) {
    return 'Usa únicamente letras y espacios (sin números ni símbolos).';
  }
  return undefined;
}

export function evaluatePasswordStrength(password: string): PasswordStrengthReport {
  const rules: readonly PasswordRuleStatus[] = [
    { id: 'length', label: 'Mín. 8 caracteres', met: password.length >= 8 },
    { id: 'upper', label: '1 mayúscula (A-Z)', met: /[A-Z]/.test(password) },
    { id: 'lower', label: '1 minúscula (a-z)', met: /[a-z]/.test(password) },
    { id: 'number', label: '1 número (0-9)', met: /\d/.test(password) },
    {
      id: 'special',
      label: '1 símbolo (!@#$%)',
      met: /[^A-Za-z0-9\s]/.test(password),
    },
  ];

  const score = rules.filter((r) => r.met).length;

  if (!password) {
    return { score: 0, level: 'vacia', label: '', rules, isValid: false };
  }
  if (score <= 2) {
    return { score, level: 'debil', label: 'Débil', rules, isValid: false };
  }
  if (score <= 4) {
    return { score, level: 'media', label: 'Media', rules, isValid: false };
  }
  return { score, level: 'fuerte', label: 'Segura', rules, isValid: true };
}

export function validateLoginForm(input: {
  readonly email: string;
  readonly password: string;
}): LoginValidationErrors {
  const emailError = validateEmailField(input.email);
  const passwordClean = input.password.trim();
  let passwordError: string | undefined;

  if (!passwordClean) {
    passwordError = 'Ingresa tu contraseña.';
  } else if (passwordClean.length < 6) {
    passwordError = 'La contraseña debe tener al menos 6 caracteres.';
  }

  return {
    ...(emailError ? { email: emailError } : {}),
    ...(passwordError ? { password: passwordError } : {}),
  };
}

export function validateRegisterForm(input: {
  readonly name: string;
  readonly email: string;
  readonly password: string;
  readonly confirmPassword: string;
  readonly acceptTerms: boolean;
}): RegisterValidationErrors {
  const nameError = validateNameField(input.name);
  const emailError = validateEmailField(input.email);
  const strength = evaluatePasswordStrength(input.password);

  let passwordError: string | undefined;
  if (!input.password) {
    passwordError = 'Crea una contraseña segura.';
  } else if (!strength.isValid) {
    passwordError =
      'Tu contraseña debe cumplir todos los requisitos de seguridad.';
  }

  let confirmError: string | undefined;
  if (!input.confirmPassword) {
    confirmError = 'Confirma tu contraseña.';
  } else if (input.password !== input.confirmPassword) {
    confirmError = 'Las contraseñas no coinciden.';
  }

  const termsError = input.acceptTerms
    ? undefined
    : 'Debes aceptar los términos y la política de privacidad.';

  return {
    ...(nameError ? { name: nameError } : {}),
    ...(emailError ? { email: emailError } : {}),
    ...(passwordError ? { password: passwordError } : {}),
    ...(confirmError ? { confirmPassword: confirmError } : {}),
    ...(termsError ? { acceptTerms: termsError } : {}),
  };
}
