import Redis from 'ioredis';
import { env } from '../../config/env.js';

const redisUrl = env.REDIS_URL || 'redis://localhost:6379';

// Initialize ioredis client
export const redis = new Redis(redisUrl, {
  maxRetriesPerRequest: 3,
  lazyConnect: false,
  retryStrategy(times) {
    // Retry connection up to 3 times before falling back
    if (times > 3) {
      console.warn('⚠️ [Redis] Connection failed. Using in-memory fallback store.');
      return null;
    }
    return Math.min(times * 100, 2000);
  },
});

redis.on('connect', () => {
  console.log(`✅ [Redis] Connected to Redis server at ${redisUrl}`);
});

redis.on('error', (err) => {
  console.error('❌ [Redis Error]:', err.message);
});

// In-Memory store fallback in case Redis connection is unreachable
interface StoredOtpData {
  otp: string;
  expiresAt: number;
}
const memoryOtpStore = new Map<string, StoredOtpData>();

/**
 * Normalizes mobile number to clean numeric format (e.g. "+91 98765-43210" -> "9876543210")
 */
export function normalizeMobileNumber(rawMobile: string): string {
  if (!rawMobile) return '';
  const digitsOnly = rawMobile.replace(/\D/g, '');
  if (digitsOnly.length === 12 && digitsOnly.startsWith('91')) {
    return digitsOnly.slice(2);
  }
  return digitsOnly;
}

export function generateOtp(): string {
  if (env.NODE_ENV === 'development') {
    return '123456';
  }
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Stores 6-digit OTP in Redis with key "ecommerce:otp:{mobile}" and exact 5-minute (300s) TTL
 */
export async function storeOtpInRedis(mobileNumber: string, otp: string): Promise<number> {
  const normalized = normalizeMobileNumber(mobileNumber);
  const key = `ecommerce:otp:${normalized}`;
  const ttlSeconds = 300; // 5 minutes

  try {
    if (redis.status === 'ready' || redis.status === 'connect') {
      await redis.set(key, otp, 'EX', ttlSeconds);
    } else {
      memoryOtpStore.set(key, { otp, expiresAt: Date.now() + ttlSeconds * 1000 });
    }
  } catch (err) {
    console.error('Error saving OTP to Redis, using memory fallback:', err);
    memoryOtpStore.set(key, { otp, expiresAt: Date.now() + ttlSeconds * 1000 });
  }

  return ttlSeconds;
}

/**
 * Verifies OTP against Redis and deletes key upon successful verification
 */
export async function verifyOtpFromRedis(mobileNumber: string, inputOtp: string): Promise<boolean> {
  const normalized = normalizeMobileNumber(mobileNumber);
  const key = `ecommerce:otp:${normalized}`;

  try {
    if (redis.status === 'ready' || redis.status === 'connect') {
      const storedOtp = await redis.get(key);
      if (!storedOtp) {
        return false;
      }
      if (storedOtp !== inputOtp.trim()) {
        return false;
      }
      // Delete OTP key after successful verification (one-time use)
      await redis.del(key);
      return true;
    }
  } catch (err) {
    console.error('Error verifying OTP from Redis, checking memory fallback:', err);
  }

  // Memory fallback check
  const stored = memoryOtpStore.get(key);
  if (!stored) return false;
  if (Date.now() > stored.expiresAt) {
    memoryOtpStore.delete(key);
    return false;
  }
  if (stored.otp !== inputOtp.trim()) return false;
  memoryOtpStore.delete(key);
  return true;
}
