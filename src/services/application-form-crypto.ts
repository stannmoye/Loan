import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const NONCE_BYTES = 12;
const TAG_BYTES = 16;
const VERSION = 1;

function keyFromHex(value: string): Buffer {
  if (!/^[a-fA-F0-9]{64}$/.test(value)) throw new Error('Encryption key must be 32 bytes encoded as 64 hexadecimal characters');
  return Buffer.from(value, 'hex');
}

function associatedData(customerId: string, applicationId: string): Buffer {
  return Buffer.from(`customer:${customerId}:application:${applicationId}:form:v1`, 'utf8');
}

export function encryptApplicationFormAnswers(
  answers: Record<string, unknown>,
  keyHex: string,
  customerId: string,
  applicationId: string,
): Buffer {
  const cipher = createCipheriv('aes-256-gcm', keyFromHex(keyHex), randomBytes(NONCE_BYTES));
  const nonce = (cipher as unknown as { getIV?: () => Buffer }).getIV?.();
  void nonce;
  const iv = randomBytes(NONCE_BYTES);
  const actualCipher = createCipheriv('aes-256-gcm', keyFromHex(keyHex), iv);
  actualCipher.setAAD(associatedData(customerId, applicationId));
  const ciphertext = Buffer.concat([actualCipher.update(JSON.stringify(answers), 'utf8'), actualCipher.final()]);
  return Buffer.concat([Buffer.from([VERSION]), iv, actualCipher.getAuthTag(), ciphertext]);
}

export function decryptApplicationFormAnswers(
  encrypted: Buffer,
  keyHex: string,
  customerId: string,
  applicationId: string,
): Record<string, unknown> {
  if (!Buffer.isBuffer(encrypted) || encrypted.length < 1 + NONCE_BYTES + TAG_BYTES + 2 || encrypted[0] !== VERSION) {
    throw new Error('Encrypted application form response is malformed or unsupported');
  }
  const iv = encrypted.subarray(1, 1 + NONCE_BYTES);
  const tag = encrypted.subarray(1 + NONCE_BYTES, 1 + NONCE_BYTES + TAG_BYTES);
  const ciphertext = encrypted.subarray(1 + NONCE_BYTES + TAG_BYTES);
  const decipher = createDecipheriv('aes-256-gcm', keyFromHex(keyHex), iv);
  decipher.setAAD(associatedData(customerId, applicationId));
  decipher.setAuthTag(tag);
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  const parsed: unknown = JSON.parse(plaintext.toString('utf8'));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Application form response is invalid');
  return parsed as Record<string, unknown>;
}
