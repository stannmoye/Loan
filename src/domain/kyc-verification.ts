import { z } from 'zod';

export const kycCaseStatuses = [
  'pending', 'in_review', 'needs_customer', 'escalated', 'closed_unverified',
] as const;
export type KycCaseStatus = typeof kycCaseStatuses[number];

export const createKycCaseSchema = z.object({
  applicationId: z.string().uuid(),
  reason: z.string().trim().min(5).max(2000),
}).strict();

export const transitionKycCaseSchema = z.object({
  toStatus: z.enum(['in_review', 'needs_customer', 'escalated', 'closed_unverified']),
  reason: z.string().trim().min(5).max(2000),
}).strict();

const permittedKycTransitions: Record<KycCaseStatus, readonly KycCaseStatus[]> = {
  pending: ['in_review', 'needs_customer', 'escalated', 'closed_unverified'],
  in_review: ['needs_customer', 'escalated', 'closed_unverified'],
  needs_customer: ['in_review', 'escalated', 'closed_unverified'],
  escalated: ['in_review', 'closed_unverified'],
  closed_unverified: [],
};

export function validateKycCaseTransition(from: KycCaseStatus, to: KycCaseStatus): boolean {
  return permittedKycTransitions[from].includes(to);
}
