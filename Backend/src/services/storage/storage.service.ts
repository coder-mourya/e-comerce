export interface UploadOptions {
  folder?: string;
  originalFilename?: string;
}

export interface UploadResult {
  url: string;
  key: string;
}

export interface IStorageService {
  upload(
    fileBuffer: Buffer,
    mimeType: string,
    options?: UploadOptions
  ): Promise<UploadResult>;

  delete(key: string): Promise<boolean>;

  getPublicUrl(key: string): string;
}
