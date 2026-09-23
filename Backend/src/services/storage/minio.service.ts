import { getMinioClient, getMinioConfig } from '../../config/minio.config.js';
import { AppError } from '../../common/errors/app-error.js';
import { IStorageService, UploadOptions, UploadResult } from './storage.service.js';

export class MinioStorageService implements IStorageService {
  private getExtension(mimeType: string, filename?: string): string {
    if (filename && filename.includes('.')) {
      const parts = filename.split('.');
      const ext = parts[parts.length - 1].toLowerCase();
      if (['jpg', 'jpeg', 'png', 'webp', 'svg', 'gif', 'pdf'].includes(ext)) {
        return ext;
      }
    }

    switch (mimeType.toLowerCase()) {
      case 'image/jpeg':
      case 'image/jpg':
        return 'jpg';
      case 'image/png':
        return 'png';
      case 'image/webp':
        return 'webp';
      case 'image/svg+xml':
        return 'svg';
      case 'image/gif':
        return 'gif';
      case 'application/pdf':
        return 'pdf';
      default:
        return 'bin';
    }
  }

  getPublicUrl(key: string): string {
    const config = getMinioConfig();
    const rawEndpoint = process.env.MINIO_ENDPOINT || 'https://minioapi.appadvent.in';
    const cleanEndpoint = rawEndpoint.endsWith('/') ? rawEndpoint.slice(0, -1) : rawEndpoint;
    const cleanKey = key.startsWith('/') ? key.slice(1) : key;
    return `${cleanEndpoint}/${config.bucket}/${cleanKey}`;
  }

  async upload(
    fileBuffer: Buffer,
    mimeType: string,
    options?: UploadOptions
  ): Promise<UploadResult> {
    const config = getMinioConfig();

    if (!config.accessKey || !config.secretKey) {
      throw new AppError(
        'CONFIG_ERROR',
        'MinIO credentials (MINIO_ACCESS_KEY / MINIO_SECRET_KEY) are missing in server environment.',
        500
      );
    }

    const minioClient = getMinioClient();
    const folder = (options?.folder || 'products').replace(/^\/+|\/+$/g, '');
    const ext = this.getExtension(mimeType, options?.originalFilename);
    const uniqueId = Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
    const key = `${folder}/${uniqueId}.${ext}`;

    try {
      // Ensure bucket exists or put object directly
      const exists = await minioClient.bucketExists(config.bucket).catch(() => false);
      if (!exists) {
        await minioClient.makeBucket(config.bucket, config.region).catch((err) => {
          console.warn(`Bucket '${config.bucket}' creation check warning:`, err?.message);
        });
      }

      await minioClient.putObject(
        config.bucket,
        key,
        fileBuffer,
        fileBuffer.length,
        {
          'Content-Type': mimeType,
        }
      );

      const url = this.getPublicUrl(key);
      return { url, key };
    } catch (err: any) {
      console.error('MinIO upload error:', err);
      throw new AppError(
        'STORAGE_ERROR',
        `Failed to upload file to object storage: ${err?.message || 'MinIO connection error'}`,
        502
      );
    }
  }

  async delete(key: string): Promise<boolean> {
    if (!key || typeof key !== 'string') {
      throw new AppError('BAD_REQUEST', 'Object key is required for deletion', 400);
    }

    const config = getMinioConfig();

    if (!config.accessKey || !config.secretKey) {
      throw new AppError(
        'CONFIG_ERROR',
        'MinIO credentials (MINIO_ACCESS_KEY / MINIO_SECRET_KEY) are missing in server environment.',
        500
      );
    }

    const cleanKey = key.startsWith('/') ? key.slice(1) : key;
    const minioClient = getMinioClient();

    try {
      await minioClient.removeObject(config.bucket, cleanKey);
      return true;
    } catch (err: any) {
      console.error(`MinIO delete error for key '${cleanKey}':`, err);
      throw new AppError(
        'STORAGE_ERROR',
        `Failed to delete object from storage: ${err?.message || 'MinIO error'}`,
        502
      );
    }
  }
}

export const minioStorageService = new MinioStorageService();
