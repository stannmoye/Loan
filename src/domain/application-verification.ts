import { z } from 'zod';

export const verificationTypeSchema = z.enum([
  'identity',
  'document_authenticity',
  'income',
  'employment',
  'bank_account',
]);

export const createVerificationCaseSchema = z.object({
  verificationType: verificationTypeSchema,
  reason: z.string().trim().min(10).max(2000),
  documentSubmissionId: z.string().uuid().optional(),
}).strict().superRefine((value, context) => {
  if (value.verificationType === 'document_authenticity' && !value.documentSubmissionId) {
    context.addIssue({
      code: 'custom',
      path: ['documentSubmissionId'],
      message: 'A document submission is required for document authenticity review',
    });
  }
  if (value.verificationType !== 'document_authenticity' && value.documentSubmissionId) {
    context.addIssue({
      code: 'custom',
      path: ['documentSubmissionId'],
      message: 'A document submission is only valid for document authenticity review',
    });
  }
});

export const verificationReviewSchema = z.object({
  decision: z.enum(['verified', 'rejected', 'needs_more_information', 'escalated']),
  reason: z.string().trim().min(10).max(2000),
}).strict();

export const verificationQueueQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  status: z.enum([
    'open', 'provider_unavailable', 'requires_manual_review',
    'manual_verified', 'manual_rejected', 'needs_more_information', 'closed',
  ]).optional(),
  verificationType: verificationTypeSchema.optional(),
}).strict();

export type CreateVerificationCaseInput = z.infer<typeof createVerificationCaseSchema>;
export type VerificationReviewInput = z.infer<typeof verificationReviewSchema>;
export type VerificationType = z.infer<typeof verificationTypeSchema>;
export type VerificationCaseStatus = z.infer<typeof verificationQueueQuerySchema>['status'];

export type VerificationProviderOutcome = 'verified' | 'not_verified' | 'inconclusive' | 'unavailable';
export type VerificationProviderEnvironment = 'unconfigured' | 'sandbox' | 'production';

export type VerificationProviderRequest = {
  caseId: string;
  applicationId: string;
  customerId: string;
  verificationType: VerificationType;
  documentSubmissionId?: string;
};

export type VerificationProviderResult = {
  providerCode: string;
  environment: VerificationProviderEnvironment;
  outcome: VerificationProviderOutcome;
  providerReference?: string;
  resultCode: string;
  summary: string;
  resultDigest?: string;
  receivedAt?: string;
};

/**
 * Providers must return provenance and a non-sensitive summary only.
 * Do not persist raw identity payloads, identity numbers, document bytes,
 * selfies, bank credentials or unredacted provider responses here.
 */
export interface VerificationProvider {
  verify(request: VerificationProviderRequest): Promise<VerificationProviderResult>;
}

export const unavailableVerificationProvider: VerificationProvider = {
  async verify() {
    return {
      providerCode: 'not_configured',
      environment: 'unconfigured',
      outcome: 'unavailable',
      resultCode: 'provider_not_configured',
      summary: 'No identity or authenticity provider is configured. Human review remains required.',
    };
  },
};
