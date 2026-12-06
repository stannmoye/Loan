import { describe, expect, it } from 'vitest';
import { documentReviewSchema, documentUploadRequestSchema } from '../src/domain/application-document.js';
import { UnavailableDocumentScanner, UnavailableDocumentStorageProvider } from '../src/services/document-storage.js';

describe('private document submission boundary', () => {
  it('accepts only bounded PDF/JPEG/PNG upload metadata and safe filenames', () => {
    expect(documentUploadRequestSchema.safeParse({
      fileName: 'proof-of-address.pdf', contentType: 'application/pdf', sizeBytes: 250000,
      sha256: 'a'.repeat(64),
    }).success).toBe(true);
    expect(documentUploadRequestSchema.safeParse({
      fileName: '../private.pdf', contentType: 'application/pdf', sizeBytes: 250000,
    }).success).toBe(false);
    expect(documentUploadRequestSchema.safeParse({
      fileName: 'script.exe', contentType: 'application/x-msdownload', sizeBytes: 250000,
    }).success).toBe(false);
    expect(documentUploadRequestSchema.safeParse({
      fileName: 'oversized.pdf', contentType: 'application/pdf', sizeBytes: 11 * 1024 * 1024,
    }).success).toBe(false);
  });

  it('requires a reason for staff decisions', () => {
    expect(documentReviewSchema.safeParse({ decision: 'accepted', reason: 'Document is legible and valid' }).success).toBe(true);
    expect(documentReviewSchema.safeParse({ decision: 'accepted', reason: 'ok' }).success).toBe(false);
    expect(documentReviewSchema.safeParse({ decision: 'approved', reason: 'Document is valid' }).success).toBe(false);
  });

  it('fails closed when private storage is not configured and never assumes a clean scan', async () => {
    const storage = new UnavailableDocumentStorageProvider();
    const scanner = new UnavailableDocumentScanner();
    await expect(storage.createUploadGrant({
      storageKey: 'customers/c1/applications/a1/documents/d1/s1',
      contentType: 'application/pdf',
      maxBytes: 250000,
      expiresInSeconds: 600,
    })).rejects.toMatchObject({ statusCode: 503 });
    await expect(scanner.scan('private-object-key')).resolves.toBe('unavailable');
  });
});
