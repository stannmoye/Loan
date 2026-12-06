import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { access, chmod, link, mkdir, open, readFile, stat, statfs, unlink } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { env } from '../config/env.js';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png']);
const ENVELOPE_MAGIC = Buffer.from('LOANDOC1', 'ascii');
const ENVELOPE_HEADER_BYTES = 36;

export type DocumentUploadGrantInput = {
  storageKey: string; contentType: string; maxBytes: number;
  expectedSha256?: string; expiresInSeconds: number;
};
export type DocumentUploadGrant = {
  url: string; method: 'PUT'; headers: Record<string, string>; expiresAt: string;
};
export type StoredDocumentMetadata = { contentType: string; sizeBytes: number; sha256: string | null };
export type StoredDocumentContent = { contentType: string; bytes: Buffer };

export interface DocumentStorageProvider {
  createUploadGrant(input: DocumentUploadGrantInput): Promise<DocumentUploadGrant>;
  finalizeUploadedObject(storageKey: string): Promise<(StoredDocumentMetadata & { immutableStorageKey: string }) | null>;
  createDownloadGrant(storageKey: string, expiresInSeconds: number): Promise<{ url: string; expiresAt: string }>;
  storeUploadedBytes?(storageKey: string, contentType: string, bytes: Buffer): Promise<void>;
  readStoredObject?(storageKey: string): Promise<StoredDocumentContent | null>;
  deleteStagedObject?(storageKey: string): Promise<void>;
  quarantineObject?(storageKey: string): Promise<void>;
  readQuarantinedObject?(storageKey: string): Promise<StoredDocumentContent | null>;
}
export interface DocumentScanner {
  scan(storageKey: string): Promise<'clean' | 'infected' | 'unavailable'>;
  isReady?(): Promise<boolean>;
}

export class DocumentStorageUnavailableError extends Error {
  readonly statusCode = 503;
  constructor() {
    super('Private server document storage is not configured');
    this.name = 'DocumentStorageUnavailableError';
  }
}

function parseStorageKey(storageKey: string): string[] {
  const parts = storageKey.split('/');
  if (parts.length !== 7 || parts[0] !== 'customers' || parts[2] !== 'applications' ||
      parts[4] !== 'documents' || parts.some(part => !/^[a-zA-Z0-9-]{1,64}$/.test(part))) {
    throw new Error('Invalid server document storage key');
  }
  return parts;
}


function parseEncryptionKey(value: string | null): Buffer {
  if (!value || !/^[a-fA-F0-9]{64}$/.test(value)) throw new DocumentStorageUnavailableError();
  return Buffer.from(value, 'hex');
}

function encryptDocument(bytes: Buffer, key: Buffer, storageKey: string): Buffer {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(storageKey, 'utf8'));
  const ciphertext = Buffer.concat([cipher.update(bytes), cipher.final()]);
  return Buffer.concat([ENVELOPE_MAGIC, iv, cipher.getAuthTag(), ciphertext]);
}

function decryptDocument(envelope: Buffer, key: Buffer, storageKey: string): Buffer {
  if (envelope.length < ENVELOPE_HEADER_BYTES || !envelope.subarray(0, 8).equals(ENVELOPE_MAGIC)) {
    throw new Error('Stored document envelope is invalid');
  }
  const iv = envelope.subarray(8, 20);
  const tag = envelope.subarray(20, 36);
  const ciphertext = envelope.subarray(36);
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAAD(Buffer.from(storageKey, 'utf8'));
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

function contentTypeFromBytes(bytes: Buffer): string | null {
  if (bytes.length >= 5 && bytes.subarray(0, 5).toString('ascii') === '%PDF-') return 'application/pdf';
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
  return null;
}

export class ServerFilesystemDocumentStorageProvider implements DocumentStorageProvider {
  constructor(private readonly storageRoot: string | null, private readonly requireMount = false, private readonly minimumFreeBytes = 0, private readonly encryptionKeyHex: string | null = null) {}
  private encryptionKey(): Buffer { return parseEncryptionKey(this.encryptionKeyHex); }
  private root(): string {
    if (!this.storageRoot || !path.isAbsolute(this.storageRoot)) throw new DocumentStorageUnavailableError();
    const resolved = path.resolve(this.storageRoot);
    if (this.requireMount) {
      let mountInfo: string;
      try { mountInfo = readFileSync('/proc/self/mountinfo', 'utf8'); }
      catch { throw new DocumentStorageUnavailableError(); }
      if (/[\s\\]/.test(resolved)) throw new DocumentStorageUnavailableError();
      const mounted = mountInfo.split('\n').some(line => line.split(' ')[4] === resolved);
      if (!mounted) throw new DocumentStorageUnavailableError();
    }
    return resolved;
  }
  async isReady(): Promise<boolean> {
    try {
      const root = this.root();
      this.encryptionKey();
      const info = await stat(root);
      if (!info.isDirectory()) return false;
      await access(root, 2);
      const capacity = await statfs(root);
      return Number(capacity.bavail) * Number(capacity.bsize) >= this.minimumFreeBytes;
    } catch { return false; }
  }
  private objectPath(storageKey: string): string {
    const result = path.resolve(this.root(), 'objects', ...parseStorageKey(storageKey));
    if (!result.startsWith(path.resolve(this.root()) + path.sep)) throw new Error('Invalid document path');
    return result;
  }
  private stagingPath(storageKey: string): string {
    const result = path.resolve(this.root(), '.staging', ...parseStorageKey(storageKey)) + '.part';
    if (!result.startsWith(path.resolve(this.root()) + path.sep)) throw new Error('Invalid staging path');
    return result;
  }
  async createUploadGrant(input: DocumentUploadGrantInput): Promise<DocumentUploadGrant> {
    parseStorageKey(input.storageKey);
    if (!await this.isReady()) throw new DocumentStorageUnavailableError();
    if (!ALLOWED_TYPES.has(input.contentType) || input.maxBytes < 1 || input.maxBytes > MAX_DOCUMENT_BYTES) {
      throw new Error('Unsupported document type or size');
    }
    const submissionId = input.storageKey.split('/').at(-1)!;
    return {
      url: '/api/v1/customer/me/document-submissions/' + submissionId + '/content',
      method: 'PUT',
      headers: { 'Content-Type': input.contentType },
      expiresAt: new Date(Date.now() + Math.min(input.expiresInSeconds, 600) * 1000).toISOString(),
    };
  }
  async storeUploadedBytes(storageKey: string, contentType: string, bytes: Buffer): Promise<void> {
    if (!ALLOWED_TYPES.has(contentType) || bytes.length < 1 || bytes.length > MAX_DOCUMENT_BYTES) {
      throw new Error('Unsupported document type or size');
    }
    if (contentTypeFromBytes(bytes) !== contentType) throw new Error('Document signature does not match declared type');
    const key = this.encryptionKey();
    const target = this.stagingPath(storageKey);
    const finalPath = this.objectPath(storageKey);
    const incomingHash = createHash('sha256').update(bytes).digest('hex');
    const existingMatches = async (filePath: string): Promise<boolean | null> => {
      try {
        const existing = decryptDocument(await readFile(filePath), key, storageKey);
        return createHash('sha256').update(existing).digest('hex') === incomingHash;
      } catch (error) {
        if ((error as { code?: string }).code === 'ENOENT') return null;
        return false;
      }
    };
    const finalizedMatch = await existingMatches(finalPath);
    if (finalizedMatch === true) {
      try { await unlink(target); } catch { /* No incomplete copy to remove. */ }
      return;
    }
    if (finalizedMatch === false) throw Object.assign(new Error('A different immutable document already exists'), { code: 'EEXIST' });
    const stagedMatch = await existingMatches(target);
    if (stagedMatch === true) return;
    if (stagedMatch === false) throw Object.assign(new Error('A different document upload is already staged'), { code: 'EEXIST' });

    const encryptedBytes = encryptDocument(bytes, key, storageKey);
    await mkdir(this.root(), { recursive: true, mode: 0o700 });
    await chmod(this.root(), 0o700);
    await mkdir(path.dirname(target), { recursive: true, mode: 0o700 });
    await chmod(path.dirname(target), 0o700);
    const capacity = await statfs(this.root());
    const freeBytes = Number(capacity.bavail) * Number(capacity.bsize);
    if (freeBytes < encryptedBytes.length + this.minimumFreeBytes) {
      throw Object.assign(new Error('Insufficient free document storage capacity'), { code: 'ENOSPC' });
    }
    const handle = await open(target, 'wx', 0o600);
    try {
      await handle.writeFile(encryptedBytes);
      await handle.sync();
    } finally {
      await handle.close();
    }
  }

  async finalizeUploadedObject(storageKey: string): Promise<(StoredDocumentMetadata & { immutableStorageKey: string }) | null> {
    const staged = this.stagingPath(storageKey);
    const finalPath = this.objectPath(storageKey);
    let encrypted: Buffer;
    try { encrypted = await readFile(staged); }
    catch {
      try { encrypted = await readFile(finalPath); } catch { return null; }
      let existing: Buffer;
      try { existing = decryptDocument(encrypted, this.encryptionKey(), storageKey); } catch { return null; }
      const existingType = contentTypeFromBytes(existing);
      if (!existingType) return null;
      return { immutableStorageKey: storageKey, contentType: existingType, sizeBytes: existing.length,
        sha256: createHash('sha256').update(existing).digest('hex') };
    }
    let bytes: Buffer;
    try { bytes = decryptDocument(encrypted, this.encryptionKey(), storageKey); } catch { return null; }
    const contentType = contentTypeFromBytes(bytes);
    if (!contentType || bytes.length < 1 || bytes.length > MAX_DOCUMENT_BYTES) return null;
    await mkdir(path.dirname(finalPath), { recursive: true, mode: 0o700 });
    await chmod(path.dirname(finalPath), 0o700);
    await link(staged, finalPath);
    await chmod(finalPath, 0o400);
    await unlink(staged);
    return { immutableStorageKey: storageKey, contentType, sizeBytes: bytes.length,
      sha256: createHash('sha256').update(bytes).digest('hex') };
  }
  async createDownloadGrant(storageKey: string, expiresInSeconds: number): Promise<{ url: string; expiresAt: string }> {
    parseStorageKey(storageKey);
    this.root();
    const submissionId = storageKey.split('/').at(-1)!;
    return { url: '/api/v1/customer/me/document-submissions/' + submissionId + '/content',
      expiresAt: new Date(Date.now() + Math.min(expiresInSeconds, 300) * 1000).toISOString() };
  }
  async quarantineObject(storageKey: string): Promise<void> {
    const parts = parseStorageKey(storageKey);
    const source = this.objectPath(storageKey);
    const target = path.resolve(this.root(), 'quarantine', ...parts);
    if (!target.startsWith(path.resolve(this.root()) + path.sep)) throw new Error('Invalid quarantine path');
    await mkdir(path.dirname(target), { recursive: true, mode: 0o700 });
    await chmod(path.dirname(target), 0o700);
    try {
      await link(source, target);
      await chmod(target, 0o400);
      await unlink(source);
    } catch (error) {
      if ((error as { code?: string }).code === 'EEXIST') {
        try { await unlink(source); } catch (unlinkError) {
          if ((unlinkError as { code?: string }).code !== 'ENOENT') throw unlinkError;
        }
        return;
      }
      if ((error as { code?: string }).code === 'ENOENT') return;
      throw error;
    }
  }
  async readQuarantinedObject(storageKey: string): Promise<StoredDocumentContent | null> {
    const parts = parseStorageKey(storageKey);
    const filePath = path.resolve(this.root(), 'quarantine', ...parts);
    if (!filePath.startsWith(path.resolve(this.root()) + path.sep)) return null;
    try {
      const encrypted = await readFile(filePath);
      const bytes = decryptDocument(encrypted, this.encryptionKey(), storageKey);
      const contentType = contentTypeFromBytes(bytes);
      return contentType ? { contentType, bytes } : null;
    } catch { return null; }
  }
  async deleteStagedObject(storageKey: string): Promise<void> {
    try { await unlink(this.stagingPath(storageKey)); }
    catch (error) {
      if ((error as { code?: string }).code !== 'ENOENT') throw error;
    }
  }
  async readStoredObject(storageKey: string): Promise<StoredDocumentContent | null> {
    try {
      const encrypted = await readFile(this.objectPath(storageKey));
      const bytes = decryptDocument(encrypted, this.encryptionKey(), storageKey);
      const contentType = contentTypeFromBytes(bytes);
      return contentType ? { contentType, bytes } : null;
    } catch { return null; }
  }
}

export class ClamAvDocumentScanner implements DocumentScanner {
  constructor(
    private readonly storageRoot: string | null,
    private readonly command = 'clamscan',
    private readonly encryptionKeyHex: string | null = null,
  ) {}
  async isReady(): Promise<boolean> {
    if (!this.storageRoot || !path.isAbsolute(this.storageRoot)) return false;
    try {
      parseEncryptionKey(this.encryptionKeyHex);
      await execFileAsync(this.command, ['--no-summary', '/dev/null'], { timeout: 10_000, maxBuffer: 1024 * 1024 });
      return true;
    } catch { return false; }
  }
  async scan(storageKey: string): Promise<'clean' | 'infected' | 'unavailable'> {
    if (!this.storageRoot || !path.isAbsolute(this.storageRoot)) return 'unavailable';
    let storedPath: string;
    try {
      storedPath = path.resolve(this.storageRoot, 'objects', ...parseStorageKey(storageKey));
      if (!storedPath.startsWith(path.resolve(this.storageRoot) + path.sep)) return 'unavailable';
    } catch { return 'unavailable'; }
    const tempPath = path.join(tmpdir(), randomUUID() + '.loan-document-scan');
    try {
      const encrypted = await readFile(storedPath);
      const bytes = decryptDocument(encrypted, parseEncryptionKey(this.encryptionKeyHex), storageKey);
      if (!contentTypeFromBytes(bytes)) return 'unavailable';
      const handle = await open(tempPath, 'wx', 0o600);
      try { await handle.writeFile(bytes); await handle.sync(); } finally { await handle.close(); }
      try {
        await execFileAsync(this.command, ['--no-summary', tempPath], { timeout: 30_000, maxBuffer: 1024 * 1024 });
        return 'clean';
      } catch (error) {
        const result = error as { code?: number | string };
        if (result.code === 1) return 'infected';
        return 'unavailable';
      }
    } catch { return 'unavailable'; }
    finally {
      try { await unlink(tempPath); } catch { /* Temporary scan file may not have been created. */ }
    }
  }
}

export class UnavailableDocumentStorageProvider extends ServerFilesystemDocumentStorageProvider {
  constructor() { super(null); }
}
export class UnavailableDocumentScanner implements DocumentScanner {
  async scan(): Promise<'unavailable'> { return 'unavailable'; }
}

const storageRoot = env.DOCUMENT_STORAGE_ROOT ?? null;
export const documentStorageProvider = new ServerFilesystemDocumentStorageProvider(storageRoot, env.DOCUMENT_STORAGE_REQUIRE_MOUNT, env.DOCUMENT_STORAGE_MIN_FREE_BYTES, env.DOCUMENT_ENCRYPTION_KEY_HEX ?? null);
export async function isDocumentStorageReady(): Promise<boolean> {
  if (!await documentStorageProvider.isReady()) return false;
  return documentScanner.isReady ? documentScanner.isReady() : false;
}
export const documentScanner: DocumentScanner = new ClamAvDocumentScanner(storageRoot, env.DOCUMENT_SCANNER_COMMAND, env.DOCUMENT_ENCRYPTION_KEY_HEX ?? null);
