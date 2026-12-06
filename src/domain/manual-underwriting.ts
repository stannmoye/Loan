import { z } from 'zod';

export const underwritingCaseStatuses = [
  'pending', 'in_review', 'needs_information', 'escalated', 'closed_no_recommendation',
] as const;
export type UnderwritingCaseStatus = typeof underwritingCaseStatuses[number];

export const openUnderwritingCaseSchema = z.object({
  applicationId: z.string().uuid(),
  reason: z.string().trim().min(5).max(2000),
}).strict();

export const transitionUnderwritingCaseSchema = z.object({
  toStatus: z.enum(['in_review', 'needs_information', 'escalated', 'closed_no_recommendation']),
  reason: z.string().trim().min(5).max(2000),
}).strict();

export const underwritingRecommendationSchema = z.object({
  recommendation: z.enum(['further_human_review', 'request_information', 'escalate', 'no_recommendation']),
  rationale: z.string().trim().min(10).max(4000),
  evidenceSummary: z.string().trim().min(5).max(2000),
}).strict();

const permittedTransitions: Record<UnderwritingCaseStatus, readonly UnderwritingCaseStatus[]> = {
  pending: ['in_review', 'needs_information', 'escalated', 'closed_no_recommendation'],
  in_review: ['needs_information', 'escalated', 'closed_no_recommendation'],
  needs_information: ['in_review', 'escalated', 'closed_no_recommendation'],
  escalated: ['in_review', 'closed_no_recommendation'],
  closed_no_recommendation: [],
};

export function validateUnderwritingCaseTransition(from: UnderwritingCaseStatus, to: UnderwritingCaseStatus): boolean {
  return permittedTransitions[from].includes(to);
}
