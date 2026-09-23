import { wrapInBaseLayout } from './index.js';
import { ForgotPasswordContext } from '../types.js';

export function getForgotPasswordHtml(ctx: ForgotPasswordContext): string {
  const innerHtml = `
    <h1 style="margin: 0 0 20px 0; font-size: 24px; font-weight: 800; color: #111827; letter-spacing: -0.5px;">Reset Your Password</h1>
    <p style="margin: 0 0 16px 0; font-size: 16px; color: #374151; font-weight: 600;">Hello ${ctx.name},</p>
    <p style="margin: 0 0 32px 0; font-size: 15px; color: #4b5563; line-height: 1.6;">We received a request to reset the password for your account on i-Mag. Please click the button below to proceed:</p>

    <!-- CTA Section -->
    <table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin: 32px 0; text-align: center;">
      <tr>
        <td align="center">
          <a href="${ctx.resetLink}" class="button-link" target="_blank" style="background-color: #813bf4; color: #ffffff !important; display: inline-block; padding: 14px 32px; font-size: 15px; font-weight: 700; text-decoration: none; border-radius: 8px; border: 1px solid #813bf4; text-align: center; box-shadow: 0 4px 10px rgba(129, 59, 244, 0.25);">Reset Password</a>
        </td>
      </tr>
    </table>

    <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 32px 0;" />

    <!-- Fallback Link Section -->
    <p style="margin: 0 0 8px 0; font-size: 13px; color: #6b7280; font-weight: 600;">If the button doesn't work, copy and paste this link into your browser:</p>
    <div style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 14px 18px; word-break: break-all; text-align: left; font-family: monospace; font-size: 13px; color: #813bf4; margin-bottom: 32px;">
      <a href="${ctx.resetLink}" style="color: #813bf4 !important; text-decoration: underline;">${ctx.resetLink}</a>
    </div>

    <!-- Security Warning Card -->
    <div style="background-color: #fffbeb; border: 1px solid #fde68a; border-left: 4px solid #f59e0b; padding: 18px; border-radius: 8px; text-align: left; margin-top: 32px;">
      <p style="margin: 0 0 10px 0; font-size: 14px; font-weight: 700; color: #78350f; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 16px;">⚠️</span> Security Notice
      </p>
      <ul style="margin: 0; padding: 0 0 0 20px; font-size: 13px; color: #78350f; line-height: 1.6;">
        <li style="margin-bottom: 4px;">This link expires in 30 minutes.</li>
        <li style="margin-bottom: 4px;">The link can only be used once.</li>
        <li>Ignore this email if you didn't request a password reset.</li>
      </ul>
    </div>
    
    <p style="margin: 36px 0 0 0; font-size: 15px; color: #4b5563; line-height: 1.6;">Best regards,<br><strong style="color: #111827;">The i-Mag Team</strong></p>
  `;

  return wrapInBaseLayout('Reset Your Password — i-Mag', innerHtml);
}
