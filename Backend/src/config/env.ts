import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(3000),
  API_PREFIX: z.string().default('/api/v1'),
  APP_URL: z.string().url().default('https://i-magapi.appadvent.in'),
  DATABASE_URL: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_EXPIRES_IN: z.string().default('7d'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  REDIS_URL: z.string().optional(),
  S3_ENDPOINT: z.string().optional(),
  S3_REGION: z.string().default('us-east-1'),
  S3_ACCESS_KEY: z.string().optional(),
  S3_SECRET_KEY: z.string().optional(),
  S3_BUCKET: z.string().default('pd-checker-uploads'),
  S3_USE_SSL: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  MINIO_ENDPOINT: z.string().default('https://minioapi.appadvent.in'),
  MINIO_ACCESS_KEY: z.string().optional(),
  MINIO_SECRET_KEY: z.string().optional(),
  MINIO_BUCKET: z.string().default('i-mag'),
  MINIO_REGION: z.string().default('ap-south-1'),
  SMTP_HOST: z.string().transform(val => val.trim() === '' ? undefined : val).optional(),
  SMTP_PORT: z.coerce.number().optional(),
  SMTP_USER: z.string().transform(val => val.trim() === '' ? undefined : val).optional(),
  SMTP_PASS: z.string().transform(val => val.trim() === '' ? undefined : val).optional(),
  EMAIL_FROM: z.string().transform(val => val.trim() === '' ? undefined : val).optional(),
  FRONTEND_URL: z.string().url().default('https://i-mag.appadvent.in'),
  CORS_ORIGINS: z.string().default('http://localhost:5173,http://localhost:3001,http://localhost:7002,https://i-mag.appadvent.in'),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    console.error('Invalid environment variables:');
    console.error(result.error.flatten().fieldErrors);
    process.exit(1);
  }

  return result.data;
}

export const env = loadEnv();

export function getCorsOrigins(): string[] {
  return env.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}
