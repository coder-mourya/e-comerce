import { wrapInBaseLayout } from './index.js';
import { ResetPasswordSuccessContext } from '../types.js';

export function getResetPasswordSuccessHtml(ctx: ResetPasswordSuccessContext): string {
  const innerHtml = `
    <h1 style="margin: 0 0 20px 0; font-size: 24px; font-weight: 800; color: #111827; letter-spacing: -0.5px;">Password Changed Successfully</h1>
    <p style="margin: 0 0 16px 0; font-size: 16px; color: #374151; font-weight: 600;">Hello ${ctx.name},</p>
    <p style="margin: 0 0 32px 0; font-size: 15px; color: #4b5563; line-height: 1.6;">This is to confirm that the password for your account on i-Mag has been successfully updated.</p>
    
    <!-- Security Warning Card -->
    <div style="background-color: #fffbeb; border: 1px solid #fde68a; border-left: 4px solid #f59e0b; padding: 18px; border-radius: 8px; text-align: left; margin-top: 32px;">
      <p style="margin: 0 0 10px 0; font-size: 14px; font-weight: 700; color: #78350f; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 16px;">⚠️</span> Important Security Notice
      </p>
      <p style="margin: 0; font-size: 13px; color: #78350f; line-height: 1.6;">
        If you did not make this change, please contact the system administrator immediately to secure your account and terminate any unauthorized access.
      </p>
    </div>
    
    <p style="margin: 36px 0 0 0; font-size: 15px; color: #4b5563; line-height: 1.6;">Best regards,<br><strong style="color: #111827;">The i-Mag Team</strong></p>
  `;

  return wrapInBaseLayout('Password Reset Success — i-Mag', innerHtml);
}
