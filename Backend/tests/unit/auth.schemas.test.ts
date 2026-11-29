import { describe, it, expect } from 'vitest';
import { loginSchema, changePasswordSchema, refreshTokenSchema } from '../../src/modules/auth/auth.schemas.js';

describe('Auth Validation Schemas', () => {
  describe('loginSchema', () => {
    it('validates correct email and password', () => {
      const result = loginSchema.safeParse({
        email: 'user@example.com',
        password: 'Password123!',
      });
      expect(result.success).toBe(true);
    });

    it('rejects invalid email formats', () => {
      const result = loginSchema.safeParse({
        email: 'invalid-email',
        password: 'Password123!',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Invalid email address');
      }
    });

    it('rejects empty password', () => {
      const result = loginSchema.safeParse({
        email: 'user@example.com',
        password: '',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('changePasswordSchema', () => {
    it('accepts new passwords of 6+ characters', () => {
      const result = changePasswordSchema.safeParse({
        currentPassword: 'oldPass',
        newPassword: 'newValidPass123',
      });
      expect(result.success).toBe(true);
    });

    it('rejects new passwords with fewer than 6 characters', () => {
      const result = changePasswordSchema.safeParse({
        currentPassword: 'oldPass',
        newPassword: '12345',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('refreshTokenSchema', () => {
    it('validates presence of refreshToken string', () => {
      expect(refreshTokenSchema.safeParse({ refreshToken: 'tok_123' }).success).toBe(true);
      expect(refreshTokenSchema.safeParse({ refreshToken: '' }).success).toBe(false);
    });
  });
});
