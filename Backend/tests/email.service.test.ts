import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EmailService } from '../src/email/services/email.service.js';
import { transporter } from '../src/email/transporter.js';

vi.mock('../src/email/transporter.js', () => ({
  transporter: {
    sendMail: vi.fn().mockResolvedValue({ messageId: 'test-id' }),
  },
}));

vi.mock('../src/config/env.js', () => ({
  env: {
    SMTP_HOST: 'smtp.example.com',
    EMAIL_FROM: 'noreply@pdchecker.example',
    FRONTEND_URL: 'http://localhost:7002',
  },
}));

describe('EmailService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should format and send account created welcome email successfully', async () => {
    const success = await EmailService.sendAccountCreatedEmail('test@yopmail.com', {
      name: 'John Doe',
      email: 'test@yopmail.com',
      password: 'String@123',
      userType: 'EMPLOYEE',
      role: 'Manager',
    });

    expect(success).toBe(true);
    expect(transporter.sendMail).toHaveBeenCalledTimes(1);
    const callArgs = (transporter.sendMail as any).mock.calls[0][0];
    expect(callArgs.to).toBe('test@yopmail.com');
    expect(callArgs.subject).toContain('Your Account Credentials');
    expect(callArgs.html).toContain('John Doe');
    expect(callArgs.html).toContain('test@yopmail.com');
    expect(callArgs.html).toContain('String@123');
    expect(callArgs.html).toContain('EMPLOYEE');
    expect(callArgs.html).toContain('Manager');
  });

  it('should format and send forgot password reset link email successfully', async () => {
    const success = await EmailService.sendForgotPasswordEmail('test@yopmail.com', {
      name: 'John Doe',
      resetLink: 'http://localhost:7002/reset-password?token=123',
    });

    expect(success).toBe(true);
    expect(transporter.sendMail).toHaveBeenCalledTimes(1);
    const callArgs = (transporter.sendMail as any).mock.calls[0][0];
    expect(callArgs.html).toContain('http://localhost:7002/reset-password?token=123');
  });
});
