import { createHash } from 'node:crypto';

export const MAX_CUSTOMER_DOCUMENT_BYTES = 10 * 1024 * 1024;
export const allowedCustomerDocumentTypes = ['application/pdf', 'image/jpeg', 'image/png'] as const;
export type CustomerDocumentContentType = typeof allowedCustomerDocumentTypes[number];

export class CustomerDocumentValidationError extends Error {
  readonly statusCode = 400;
  constructor(message: string) { super(message); this.name = 'CustomerDocumentValidationError'; }
}

export function normalizeCustomerDocumentFilename(value: string | undefined): string {
  if (!value || value.length > 255 || value.includes('/') || value.includes(String.fromCharCode(92)) ||
      [...value].some((character) => character.charCodeAt(0) < 32)) {
    throw new CustomerDocumentValidationError('A valid document filename is required');
  }
  const normalized = value.trim();
  if (!normalized || normalized === '.' || normalized === '..' || !/^[A-Za-z0-9][A-Za-z0-9 ._()\-]{0,254}$/.test(normalized)) {
    throw new CustomerDocumentValidationError('Document filename contains unsupported characters');
  }
  return normalized;
}

export function validateCustomerDocument(contentType: string | undefined, bytes: Buffer) {
  if (!contentType || !allowedCustomerDocumentTypes.includes(contentType as CustomerDocumentContentType)) {
    throw new CustomerDocumentValidationError('Only PDF, JPEG and PNG documents are accepted');
  }
  if (bytes.length < 8 || bytes.length > MAX_CUSTOMER_DOCUMENT_BYTES) {
    throw new CustomerDocumentValidationError('Document must be between 8 bytes and 10 MB');
  }
  const valid = contentType === 'application/pdf'
    ? bytes.subarray(0, 5).toString('ascii') === '%PDF-'
    : contentType === 'image/jpeg'
      ? bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
      : bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (!valid) throw new CustomerDocumentValidationError('Document content does not match its declared file type');
  return { contentType: contentType as CustomerDocumentContentType, sizeBytes: bytes.length,
    sha256: createHash('sha256').update(bytes).digest('hex') };
}