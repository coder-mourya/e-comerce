export interface BaseEmailContext {
  logoUrl?: string;
  year?: number;
  frontendUrl?: string;
}

export interface AccountCreatedContext extends BaseEmailContext {
  name: string;
  email: string;
  password?: string;
  userType: string;
  role?: string;
}

export interface ForgotPasswordContext extends BaseEmailContext {
  name: string;
  resetLink: string;
}

export interface ResetPasswordSuccessContext extends BaseEmailContext {
  name: string;
}

export interface SubadminCreatedContext extends BaseEmailContext {
  name: string;
  email: string;
  temporaryPassword: string;
  websiteName: string;
}
