import { IStorageService } from './storage.service.js';
import { minioStorageService } from './minio.service.js';

export * from './storage.service.js';
export * from './minio.service.js';

// Default application storage provider (can be swapped for S3/GCS in future without changing callers)
export const storageService: IStorageService = minioStorageService;
