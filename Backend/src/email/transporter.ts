import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

// Validate SMTP settings if SMTP is active
if (env.NODE_ENV === 'production' && (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS)) {
  console.error('CRITICAL: SMTP environment variables are required in production mode.');
}

const smtpConfig = {
  host: env.SMTP_HOST || 'localhost',
  port: env.SMTP_PORT || 587,
  secure: env.SMTP_PORT === 465,
  auth: (env.SMTP_USER && env.SMTP_PASS) ? {
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
  } : undefined,
};

export const transporter = nodemailer.createTransport(smtpConfig);

// Verify transport connection configuration on startup
if (env.SMTP_HOST) {
  transporter.verify((error) => {
    if (error) {
      console.error('Email Transporter verification failed:', error.message);
    } else {
      console.log('Email Transporter successfully verified and ready to deliver.');
    }
  });
} else {
  console.log('Email Transporter running in development/fallback mode (no SMTP_HOST configured).');
}
