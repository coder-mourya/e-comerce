import { wrapInBaseLayout } from './index.js';
import { AccountCreatedContext } from '../types.js';

export function getAccountCreatedHtml(ctx: AccountCreatedContext): string {
  const loginUrl = ctx.frontendUrl || 'http://localhost:7002/login';
  const roleDisplay = ctx.role ? ctx.role : 'N/A';

  const innerHtml = `
    <h1 style="margin: 0 0 20px 0; font-size: 24px; font-weight: 800; color: #111827; letter-spacing: -0.5px;">Welcome to i-Mag</h1>
    <p style="margin: 0 0 16px 0; font-size: 16px; color: #374151; font-weight: 600;">Hello ${ctx.name},</p>
    <p style="margin: 0 0 32px 0; font-size: 15px; color: #4b5563; line-height: 1.6;">Your account has been successfully created. You can now log in using the details below:</p>
    
    <!-- Account Information Card -->
    <div style="background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; margin: 24px 0; overflow: hidden;">
      <div style="background-color: #f9fafb; padding: 12px 18px; font-size: 13px; font-weight: 700; text-transform: uppercase; color: #4b5563; border-bottom: 1px solid #e5e7eb; letter-spacing: 0.5px;">
        Account Credentials
      </div>
      <table width="100%" border="0" cellspacing="0" cellpadding="0" style="width: 100%;">
        <tr>
          <td style="padding: 14px 18px; border-bottom: 1px solid #e5e7eb; font-size: 14px; font-weight: 600; color: #4b5563; width: 160px;">Name</td>
          <td style="padding: 14px 18px; border-bottom: 1px solid #e5e7eb; font-size: 14px; color: #111827;">${ctx.name}</td>
        </tr>
        <tr>
          <td style="padding: 14px 18px; border-bottom: 1px solid #e5e7eb; font-size: 14px; font-weight: 600; color: #4b5563;">Email Address</td>
          <td style="padding: 14px 18px; border-bottom: 1px solid #e5e7eb; font-size: 14px; color: #111827;">${ctx.email}</td>
        </tr>
        ${ctx.password ? `
        <tr>
          <td style="padding: 14px 18px; border-bottom: 1px solid #e5e7eb; font-size: 14px; font-weight: 600; color: #4b5563;">Temporary Password</td>
          <td style="padding: 14px 18px; border-bottom: 1px solid #e5e7eb; font-size: 14px; color: #111827;"><strong style="font-family: monospace; font-size: 15px; color: #813bf4;">${ctx.password}</strong></td>
        </tr>
        ` : ''}
        <tr>
          <td style="padding: 14px 18px; border-bottom: 1px solid #e5e7eb; font-size: 14px; font-weight: 600; color: #4b5563;">User Type</td>
          <td style="padding: 14px 18px; border-bottom: 1px solid #e5e7eb; font-size: 14px; color: #111827;">
            <span style="display: inline-block; padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 700; background-color: #f3e8ff; color: #6b21a8; text-transform: uppercase; letter-spacing: 0.5px;">${ctx.userType}</span>
          </td>
        </tr>
        <tr>
          <td style="padding: 14px 18px; font-size: 14px; font-weight: 600; color: #4b5563;">Assigned Role</td>
          <td style="padding: 14px 18px; font-size: 14px; color: #111827;">${roleDisplay}</td>
        </tr>
      </table>
    </div>
    
    <!-- CTA Button -->
    <table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin: 32px 0; text-align: center;">
      <tr>
        <td align="center">
          <a href="${loginUrl}" class="button-link" target="_blank" style="background-color: #813bf4; color: #ffffff !important; display: inline-block; padding: 14px 32px; font-size: 15px; font-weight: 700; text-decoration: none; border-radius: 8px; border: 1px solid #813bf4; text-align: center; box-shadow: 0 4px 10px rgba(129, 59, 244, 0.25);">Login Now</a>
        </td>
      </tr>
    </table>

    <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 32px 0;" />

    <!-- Fallback Link Section -->
    <p style="margin: 0 0 8px 0; font-size: 13px; color: #6b7280; font-weight: 600;">If the button doesn't work, copy and paste this link into your browser:</p>
    <div style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 14px 18px; word-break: break-all; text-align: left; font-family: monospace; font-size: 13px; color: #813bf4; margin-bottom: 32px;">
      <a href="${loginUrl}" style="color: #813bf4 !important; text-decoration: underline;">${loginUrl}</a>
    </div>

    <!-- Security Warning Card -->
    <div style="background-color: #fffbeb; border: 1px solid #fde68a; border-left: 4px solid #f59e0b; padding: 18px; border-radius: 8px; text-align: left; margin-top: 32px;">
      <p style="margin: 0 0 10px 0; font-size: 14px; font-weight: 700; color: #78350f; display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 16px;">⚠️</span> Security Notice
      </p>
      <ul style="margin: 0; padding: 0 0 0 20px; font-size: 13px; color: #78350f; line-height: 1.6;">
        <li style="margin-bottom: 4px;">For security reasons, please change your password after your first login.</li>
        <li style="margin-bottom: 4px;">Keep your credentials secure and do not share them.</li>
        <li>If you did not expect this email, please contact the system administrator immediately.</li>
      </ul>
    </div>
    
    <p style="margin: 36px 0 0 0; font-size: 15px; color: #4b5563; line-height: 1.6;">Best regards,<br><strong style="color: #111827;">The i-Mag Team</strong></p>
  `;

  return wrapInBaseLayout('Welcome to i-Mag — Account Created', innerHtml);
}
