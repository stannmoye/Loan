export type DocumentUploadGrantInput = {
  storageKey: string;
  contentType: string;
  maxBytes: number;
  expectedSha256?: string;
  expiresInSeconds: number;
};

export type DocumentUploadGrant = {
  url: string;
  method: 'PUT';
  headers: Record<string, string>;
  expiresAt: string;
};

export type StoredDocumentMetadata = {
  contentType: string;
  sizeBytes: number;
  sha256: string | null;
};

export interface DocumentStorageProvider {
  createUploadGrant(input: DocumentUploadGrantInput): Promise<DocumentUploadGrant>;
  finalizeUploadedObject(storageKey: string): Promise<(StoredDocumentMetadata & { immutableStorageKey: string }) | null>;
  createDownloadGrant(storageKey: string, expiresInSeconds: number): Promise<{ url: string; expiresAt: string }>;
}

export interface DocumentScanner {
  scan(storageKey: string): Promise<'clean' | 'infected' | 'unavailable'>;
}

export class DocumentStorageUnavailableError extends Error {
  readonly statusCode = 503;
  constructor() {
    super('Private document storage is not configured');
    this.name = 'DocumentStorageUnavailableError';
  }
}

export class UnavailableDocumentStorageProvider implements DocumentStorageProvider {
  async createUploadGrant(): Promise<DocumentUploadGrant> {
    throw new DocumentStorageUnavailableError();
  }
  async finalizeUploadedObject(): Promise<(StoredDocumentMetadata & { immutableStorageKey: string }) | null> {
    throw new DocumentStorageUnavailableError();
  }
  async createDownloadGrant(): Promise<{ url: string; expiresAt: string }> {
    throw new DocumentStorageUnavailableError();
  }
}

export class UnavailableDocumentScanner implements DocumentScanner {
  async scan(): Promise<'unavailable'> {
    return 'unavailable';
  }
}

export const documentStorageProvider: DocumentStorageProvider = new UnavailableDocumentStorageProvider();
export const documentScanner: DocumentScanner = new UnavailableDocumentScanner();
