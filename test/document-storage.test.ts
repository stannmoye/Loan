import { chmod, mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { ServerFilesystemDocumentStorageProvider } from '../src/services/document-storage.js';
import { assertSecureGrantUrl } from '../src/services/application-documents.js';

const storageKey = 'customers/11111111-1111-4111-8111-111111111111/applications/22222222-2222-4222-8222-222222222222/documents/33333333-3333-4333-8333-333333333333/44444444-4444-4444-8444-444444444444';
const pdf = Buffer.from('%PDF-1.7\nserver stored test document\n');
const alternatePdf = Buffer.from('%PDF-1.7\ndifferent document body\n');
const encryptionKey = 'ab'.repeat(32);

describe('server filesystem document storage', () => {
  let root: string | undefined;
  afterEach(async () => {
    if (root) await rm(root, { recursive: true, force: true });
    root = undefined;
  });

  it('stores uploads privately, finalizes immutably and verifies the content checksum', async () => {
    root = await mkdtemp(path.join(os.tmpdir(), 'loan-documents-'));
    const storage = new ServerFilesystemDocumentStorageProvider(root, false, 0, encryptionKey);
    const grant = await storage.createUploadGrant({
      storageKey, contentType: 'application/pdf', maxBytes: pdf.length, expiresInSeconds: 600,
    });
    expect(grant.url).toContain('/api/v1/customer/me/document-submissions/');
    expect(grant.method).toBe('PUT');

    await storage.storeUploadedBytes(storageKey, 'application/pdf', pdf);
    const result = await storage.finalizeUploadedObject(storageKey);
    expect(result).toMatchObject({
      immutableStorageKey: storageKey,
      contentType: 'application/pdf',
      sizeBytes: pdf.length,
    });
    expect(result?.sha256).toMatch(/^[a-f0-9]{64}$/);

    const content = await storage.readStoredObject(storageKey);
    expect(content?.bytes.equals(pdf)).toBe(true);
    const filePath = path.join(root, 'objects', ...storageKey.split('/'));
    expect((await stat(filePath)).mode & 0o777).toBe(0o400);
    const encryptedFile = await readFile(filePath);
    expect(encryptedFile.subarray(0, 8).toString('ascii')).toBe('LOANDOC1');
    expect(encryptedFile.includes(pdf)).toBe(false);
  });

  it('rejects path traversal and content-type spoofing', async () => {
    root = await mkdtemp(path.join(os.tmpdir(), 'loan-documents-'));
    const storage = new ServerFilesystemDocumentStorageProvider(root, false, 0, encryptionKey);
    await expect(storage.storeUploadedBytes('../outside', 'application/pdf', pdf)).rejects.toThrow();
    await expect(storage.storeUploadedBytes(storageKey, 'image/png', pdf)).rejects.toThrow(/signature/i);
  });

  it('does not overwrite an already finalized immutable object', async () => {
    root = await mkdtemp(path.join(os.tmpdir(), 'loan-documents-'));
    const storage = new ServerFilesystemDocumentStorageProvider(root, false, 0, encryptionKey);
    await storage.storeUploadedBytes(storageKey, 'application/pdf', pdf);
    await storage.finalizeUploadedObject(storageKey);
    await expect(storage.storeUploadedBytes(storageKey, 'application/pdf', alternatePdf)).rejects.toMatchObject({ code: 'EEXIST' });
    await expect(storage.readStoredObject(storageKey)).resolves.toMatchObject({ bytes: pdf });
  });

  it('fails closed when the persistent storage root is not configured', async () => {
    const storage = new ServerFilesystemDocumentStorageProvider(null);
    await expect(storage.createUploadGrant({
      storageKey, contentType: 'application/pdf', maxBytes: pdf.length, expiresInSeconds: 600,
    })).rejects.toMatchObject({ statusCode: 503 });
  });


  it('moves malware-positive documents out of the normal object namespace', async () => {
    root = await mkdtemp(path.join(os.tmpdir(), 'loan-documents-'));
    const storage = new ServerFilesystemDocumentStorageProvider(root, false, 0, encryptionKey);
    await storage.storeUploadedBytes(storageKey, 'application/pdf', pdf);
    await storage.finalizeUploadedObject(storageKey);
    await storage.quarantineObject(storageKey);
    await expect(storage.readStoredObject(storageKey)).resolves.toBeNull();
    await expect(storage.readQuarantinedObject(storageKey)).resolves.toMatchObject({ contentType: 'application/pdf', bytes: pdf });
    const quarantinedPath = path.join(root, 'quarantine', ...storageKey.split('/'));
    const quarantinedBytes = await readFile(quarantinedPath);
    expect(quarantinedBytes.subarray(0, 8).toString('ascii')).toBe('LOANDOC1');
    expect(quarantinedBytes.includes(pdf)).toBe(false);
    expect((await stat(quarantinedPath)).mode & 0o777).toBe(0o400);
  });



  it('refuses a configured directory that is not a mounted persistent volume when mount enforcement is enabled', async () => {
    root = await mkdtemp(path.join(os.tmpdir(), 'loan-documents-'));
    const storage = new ServerFilesystemDocumentStorageProvider(root, true, 0, encryptionKey);
    await expect(storage.isReady()).resolves.toBe(false);
    await expect(storage.createUploadGrant({
      storageKey, contentType: 'application/pdf', maxBytes: pdf.length, expiresInSeconds: 600,
    })).rejects.toMatchObject({ statusCode: 503 });
  });



  it('accepts same-origin API grants and rejects protocol-relative or insecure document URLs', () => {
    const expiry = new Date(Date.now() + 60_000).toISOString();
    expect(() => assertSecureGrantUrl('/api/v1/customer/me/document-submissions/123/content', expiry, 300)).not.toThrow();
    expect(() => assertSecureGrantUrl('//evil.example/api/v1/document', expiry, 300)).toThrow();
    expect(() => assertSecureGrantUrl('http://storage.example/api/v1/document', expiry, 300)).toThrow();
    expect(() => assertSecureGrantUrl('https://storage.example/upload?signature=valid', expiry, 300)).not.toThrow();
  });



  it('refuses upload grants when the configured disk reserve cannot be maintained', async () => {
    root = await mkdtemp(path.join(os.tmpdir(), 'loan-documents-'));
    const storage = new ServerFilesystemDocumentStorageProvider(root, false, Number.MAX_SAFE_INTEGER, encryptionKey);
    await expect(storage.createUploadGrant({
      storageKey, contentType: 'application/pdf', maxBytes: pdf.length, expiresInSeconds: 600,
    })).rejects.toMatchObject({ statusCode: 503 });
  });



  it('removes only the incomplete staging copy during expiry cleanup', async () => {
    root = await mkdtemp(path.join(os.tmpdir(), 'loan-documents-'));
    const storage = new ServerFilesystemDocumentStorageProvider(root, false, 0, encryptionKey);
    await storage.storeUploadedBytes(storageKey, 'application/pdf', pdf);
    await storage.deleteStagedObject(storageKey);
    await expect(storage.finalizeUploadedObject(storageKey)).resolves.toBeNull();
  });



  it('fails closed when the AES-256 document encryption key is missing', async () => {
    root = await mkdtemp(path.join(os.tmpdir(), 'loan-documents-'));
    const storage = new ServerFilesystemDocumentStorageProvider(root);
    await expect(storage.isReady()).resolves.toBe(false);
    await expect(storage.createUploadGrant({
      storageKey, contentType: 'application/pdf', maxBytes: pdf.length, expiresInSeconds: 600,
    })).rejects.toMatchObject({ statusCode: 503 });
  });



  it('fails authentication when the encrypted object is read with the wrong AES key', async () => {
    root = await mkdtemp(path.join(os.tmpdir(), 'loan-documents-'));
    const writer = new ServerFilesystemDocumentStorageProvider(root, false, 0, encryptionKey);
    const reader = new ServerFilesystemDocumentStorageProvider(root, false, 0, 'cd'.repeat(32));
    await writer.storeUploadedBytes(storageKey, 'application/pdf', pdf);
    await writer.finalizeUploadedObject(storageKey);
    await expect(reader.readStoredObject(storageKey)).resolves.toBeNull();
  });



  it('binds encrypted file contents to their storage key to prevent cross-customer object substitution', async () => {
    root = await mkdtemp(path.join(os.tmpdir(), 'loan-documents-'));
    const storage = new ServerFilesystemDocumentStorageProvider(root, false, 0, encryptionKey);
    const otherKey = storageKey.replace('44444444-4444-4444-8444-444444444444', '55555555-5555-4555-8555-555555555555');
    await storage.storeUploadedBytes(storageKey, 'application/pdf', pdf);
    await storage.finalizeUploadedObject(storageKey);
    const originalPath = path.join(root, 'objects', ...storageKey.split('/'));
    const substitutedPath = path.join(root, 'objects', ...otherKey.split('/'));
    await mkdir(path.dirname(substitutedPath), { recursive: true, mode: 0o700 });
    await writeFile(substitutedPath, await readFile(originalPath), { mode: 0o400 });
    await chmod(substitutedPath, 0o400);
    await expect(storage.readStoredObject(otherKey)).resolves.toBeNull();
  });



  it('treats a repeated identical upload as idempotent without creating a second object', async () => {
    root = await mkdtemp(path.join(os.tmpdir(), 'loan-documents-'));
    const storage = new ServerFilesystemDocumentStorageProvider(root, false, 0, encryptionKey);
    await storage.storeUploadedBytes(storageKey, 'application/pdf', pdf);
    await expect(storage.storeUploadedBytes(storageKey, 'application/pdf', pdf)).resolves.toBeUndefined();
    await expect(storage.finalizeUploadedObject(storageKey)).resolves.toMatchObject({
      immutableStorageKey: storageKey, sizeBytes: pdf.length,
    });
  });



  it('rejects ciphertext whose AES-GCM authentication tag no longer matches', async () => {
    root = await mkdtemp(path.join(os.tmpdir(), 'loan-documents-'));
    const storage = new ServerFilesystemDocumentStorageProvider(root, false, 0, encryptionKey);
    await storage.storeUploadedBytes(storageKey, 'application/pdf', pdf);
    await storage.finalizeUploadedObject(storageKey);
    const filePath = path.join(root, 'objects', ...storageKey.split('/'));
    const ciphertext = await readFile(filePath);
    ciphertext[ciphertext.length - 1] ^= 0xff;
    await chmod(filePath, 0o600);
    await writeFile(filePath, ciphertext);
    await chmod(filePath, 0o400);
    await expect(storage.readStoredObject(storageKey)).resolves.toBeNull();
  });

});
