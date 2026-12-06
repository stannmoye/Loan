import { describe, expect, it } from 'vitest';
import { assertIndependentVerificationReviewer } from '../src/services/application-verification.js';
import {
  createVerificationCaseSchema,
  unavailableVerificationProvider,
  verificationQueueQuerySchema,
  verificationReviewSchema,
} from '../src/domain/application-verification.js';

describe('application verification contract', () => {
  it('requires a linked document for document authenticity checks', () => {
    expect(createVerificationCaseSchema.safeParse({
      verificationType: 'document_authenticity',
      reason: 'Check the authenticity of the supplied proof of address',
    }).success).toBe(false);
    expect(createVerificationCaseSchema.safeParse({
      verificationType: 'document_authenticity',
      documentSubmissionId: 'a48d7f98-4da7-4550-a1a3-38c32ed5b4e6',
      reason: 'Check the authenticity of the supplied proof of address',
    }).success).toBe(true);
  });

  it('rejects linking a document to unrelated verification types', () => {
    expect(createVerificationCaseSchema.safeParse({
      verificationType: 'identity',
      documentSubmissionId: 'a48d7f98-4da7-4550-a1a3-38c32ed5b4e6',
      reason: 'Check the identity evidence supplied by the applicant',
    }).success).toBe(false);
  });

  it('accepts only supported manual decisions and meaningful reasons', () => {
    expect(verificationReviewSchema.safeParse({
      decision: 'verified',
      reason: 'Evidence reviewed and matched to the declared applicant record.',
    }).success).toBe(true);
    expect(verificationReviewSchema.safeParse({
      decision: 'approve_loan',
      reason: 'Evidence reviewed and matched to the declared applicant record.',
    }).success).toBe(false);
    expect(verificationReviewSchema.safeParse({ decision: 'rejected', reason: 'no' }).success).toBe(false);
  });

  it('bounds and validates verification queue filters', () => {
    expect(verificationQueueQuerySchema.safeParse({ limit: '25', status: 'open' }).success).toBe(true);
    expect(verificationQueueQuerySchema.safeParse({ limit: '500', status: 'open' }).success).toBe(false);
    expect(verificationQueueQuerySchema.safeParse({ status: 'funded' }).success).toBe(false);
  });

  it('reports provider unavailability honestly instead of fabricating a check', async () => {
    const result = await unavailableVerificationProvider.verify({
      caseId: 'case',
      applicationId: 'application',
      customerId: 'customer',
      verificationType: 'identity',
    });
    expect(result).toMatchObject({
      providerCode: 'not_configured',
      environment: 'unconfigured',
      outcome: 'unavailable',
      resultCode: 'provider_not_configured',
    });
    expect(result.outcome).not.toBe('verified');
  });

  it('prevents a verification case creator from reviewing their own case', () => {
    expect(() => assertIndependentVerificationReviewer('staff-maker', 'staff-maker')).toThrow(/cannot review their own/i);
    expect(() => assertIndependentVerificationReviewer('staff-maker', 'staff-checker')).not.toThrow();
  });

});
