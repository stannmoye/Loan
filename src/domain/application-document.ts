import { z } from 'zod';

export const documentUploadRequestSchema = z.object({
  fileName: z.string().trim().min(1).max(255).refine((value) => !value.includes('/') && !value.includes(String.fromCharCode(92)) && !value.split('').some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)),
  contentType: z.enum(['application/pdf', 'image/jpeg', 'image/png']),
  sizeBytes: z.number().int().min(1).max(10 * 1024 * 1024),
  sha256: z.string().regex(/^[a-fA-F0-9]{64}$/).optional(),
}).strict();

export const documentReviewSchema = z.object({
  decision: z.enum(['accepted', 'rejected']),
  reason: z.string().trim().min(5).max(2000),
}).strict();

export type DocumentUploadRequestInput = z.infer<typeof documentUploadRequestSchema>;
export type DocumentReviewInput = z.infer<typeof documentReviewSchema>;
