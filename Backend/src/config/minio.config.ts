import { Client as MinioClient } from 'minio';
import { env } from './env.js';

export interface MinioConfig {
  endPoint: string;
  port?: number;
  useSSL: boolean;
  accessKey: string;
  secretKey: string;
  bucket: string;
  region: string;
}

function parseMinioEndpoint(rawEndpoint: string): { endPoint: string; port?: number; useSSL: boolean } {
  let urlStr = rawEndpoint.trim();
  if (!urlStr.startsWith('http://') && !urlStr.startsWith('https://')) {
    urlStr = `https://${urlStr}`;
  }

  const parsed = new URL(urlStr);
  const useSSL = parsed.protocol === 'https:';
  const endPoint = parsed.hostname;
  let port: number | undefined;

  if (parsed.port) {
    port = parseInt(parsed.port, 10);
  } else {
    port = useSSL ? 443 : 80;
  }

  return { endPoint, port, useSSL };
}

export function getMinioConfig(): MinioConfig {
  const endpointStr = env.MINIO_ENDPOINT || process.env.MINIO_ENDPOINT || 'https://minioapi.appadvent.in';
  const accessKey = env.MINIO_ACCESS_KEY || process.env.MINIO_ACCESS_KEY || '';
  const secretKey = env.MINIO_SECRET_KEY || process.env.MINIO_SECRET_KEY || '';
  const bucket = env.MINIO_BUCKET || process.env.MINIO_BUCKET || 'i-mag';
  const region = env.MINIO_REGION || process.env.MINIO_REGION || 'ap-south-1';

  const { endPoint, port, useSSL } = parseMinioEndpoint(endpointStr);

  return {
    endPoint,
    port,
    useSSL,
    accessKey,
    secretKey,
    bucket,
    region,
  };
}

let cachedMinioClient: MinioClient | null = null;

export function getMinioClient(): MinioClient {
  if (cachedMinioClient) {
    return cachedMinioClient;
  }

  const config = getMinioConfig();

  if (!config.accessKey || !config.secretKey) {
    console.warn(
      '[MinIO Warning] MINIO_ACCESS_KEY or MINIO_SECRET_KEY is missing in environment variables. Object storage operations will fail until credentials are provided.'
    );
  }

  cachedMinioClient = new MinioClient({
    endPoint: config.endPoint,
    port: config.port,
    useSSL: config.useSSL,
    accessKey: config.accessKey,
    secretKey: config.secretKey,
    region: config.region,
  });

  return cachedMinioClient;
}
