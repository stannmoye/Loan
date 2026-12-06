import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  MAX_CUSTOMER_DOCUMENT_BYTES, normalizeCustomerDocumentFilename, validateCustomerDocument,
  CustomerDocumentValidationError,
} from '../src/domain/customer-application-documents.js';

const pdf = Buffer.from('%PDF-1.7 synthetic test fixture');

describe('customer application document validation', () => {
  it('accepts supported file signatures and computes a content hash', () => {
    const result = validateCustomerDocument('application/pdf', pdf);
    expect(result.contentType).toBe('application/pdf');
    expect(result.sizeBytes).toBe(pdf.length);
    expect(result.sha256).toBe(createHash('sha256').update(pdf).digest('hex'));
  });

  it('rejects unsupported content types and mismatched signatures', () => {
    expect(() => validateCustomerDocument('text/plain', pdf)).toThrow(CustomerDocumentValidationError);
    expect(() => validateCustomerDocument('image/png', pdf)).toThrow(/does not match/);
  });

  it('enforces the upload size limit', () => {
    expect(() => validateCustomerDocument('application/pdf', Buffer.alloc(MAX_CUSTOMER_DOCUMENT_BYTES + 1))).toThrow(/between 8 bytes and 10 MB/);
    expect(() => validateCustomerDocument('application/pdf', Buffer.alloc(7))).toThrow(/between 8 bytes and 10 MB/);
  });

  it('normalizes safe filenames and rejects path traversal and control characters', () => {
    expect(normalizeCustomerDocumentFilename('proof of address (1).pdf')).toBe('proof of address (1).pdf');
    expect(() => normalizeCustomerDocumentFilename('../private.pdf')).toThrow(CustomerDocumentValidationError);
    expect(() => normalizeCustomerDocumentFilename('..')).toThrow(CustomerDocumentValidationError);
    expect(() => normalizeCustomerDocumentFilename('proof\\n.pdf')).toThrow(CustomerDocumentValidationError);
  });
});
