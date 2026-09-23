import { env } from '../../config/env.js';
import { transporter } from '../transporter.js';
import { getAccountCreatedHtml } from '../templates/account-created.js';
import { getForgotPasswordHtml } from '../templates/forgot-password.js';
import { getResetPasswordSuccessHtml } from '../templates/reset-password-success.js';
import { getSubadminCreatedHtml } from '../templates/subadmin-created.js';
import { AccountCreatedContext, ForgotPasswordContext, ResetPasswordSuccessContext, SubadminCreatedContext } from '../types.js';

export class EmailService {
  private static fromEmail = env.EMAIL_FROM || 'noreply@pdchecker.example';

  /**
   * Send email helper with try/catch wrapping to isolate failures.
   */
  private static async sendMail(to: string, subject: string, html: string): Promise<boolean> {
    try {
      if (!env.SMTP_HOST) {
        console.log(`[MOCK EMAIL] To: ${to} | Subject: ${subject}`);
        return true;
      }

      await transporter.sendMail({
        from: this.fromEmail,
        to,
        subject,
        html,
      });

      console.log(`[EMAIL] Email delivered to ${to} (Subject: "${subject}")`);
      return true;
    } catch (error: any) {
      console.error(`[EMAIL ERROR] Failed to send email to ${to}:`, error.message || error);
      return false;
    }
  }

  /**
   * Send Welcome & Account Credentials Welcome Email
   */
  public static async sendAccountCreatedEmail(to: string, ctx: AccountCreatedContext): Promise<boolean> {
    const html = getAccountCreatedHtml({
      ...ctx,
      frontendUrl: env.FRONTEND_URL,
    });
    return this.sendMail(to, 'Welcome to PD Checker — Your Account Credentials', html);
  }

  /**
   * Send Subadmin Account Credentials Email
   */
  public static async sendSubadminCreatedEmail(to: string, ctx: SubadminCreatedContext): Promise<boolean> {
    const html = getSubadminCreatedHtml({
      ...ctx,
      frontendUrl: env.FRONTEND_URL,
    });
    return this.sendMail(to, `Welcome to ${ctx.websiteName} — Subadmin Credentials`, html);
  }

  /**
   * Send Reset Password Link Email
   */
  public static async sendForgotPasswordEmail(to: string, ctx: ForgotPasswordContext): Promise<boolean> {
    const html = getForgotPasswordHtml({
      ...ctx,
      frontendUrl: env.FRONTEND_URL,
    });
    return this.sendMail(to, 'Reset Your Password — PD Checker', html);
  }

  /**
   * Send Password Reset Success Notification Email
   */
  public static async sendPasswordResetSuccessEmail(to: string, ctx: ResetPasswordSuccessContext): Promise<boolean> {
    const html = getResetPasswordSuccessHtml({
      ...ctx,
      frontendUrl: env.FRONTEND_URL,
    });
    return this.sendMail(to, 'Password Changed Successfully — PD Checker', html);
  }

  /**
   * Send Support Response Email to Customer
   */
  public static async sendSupportReplyEmail(
    to: string,
    customerName: string,
    ticketNumber: string,
    subject: string,
    replyMessage: string
  ): Promise<boolean> {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; rounded: 12px;">
        <h2 style="color: #4f46e5; margin-bottom: 16px;">Customer Support Response</h2>
        <p>Dear <strong>${customerName}</strong>,</p>
        <p>Thank you for contacting customer support. We have updated your inquiry (<strong>${ticketNumber}</strong>):</p>
        <div style="background-color: #f8fafc; border-left: 4px solid #4f46e5; padding: 16px; margin: 16px 0; border-radius: 4px;">
          <p style="margin: 0; color: #1e293b; white-space: pre-wrap; font-size: 14px;">${replyMessage}</p>
        </div>
        <p style="font-size: 12px; color: #64748b; margin-top: 24px;">If you have further questions, feel free to reply to this email or submit another inquiry.</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="font-size: 11px; color: #94a3b8; text-align: center;">Support Team</p>
      </div>
    `;
    return this.sendMail(to, `[Re: ${ticketNumber}] ${subject}`, html);
  }
}
