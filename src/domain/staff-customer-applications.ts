import { z } from 'zod';

export const staffApplicationTransitionSchema = z.object({
  status: z.enum(['under_review', 'awaiting_documents', 'approved_conditionally', 'declined']),
  reason: z.string().trim().min(5).max(2000),
}).strict();

export type StaffApplicationStatus = z.infer<typeof staffApplicationTransitionSchema>['status'];

export const staffApplicationQueueQuerySchema = z.object({
  status: z.enum(['submitted', 'under_review', 'awaiting_documents', 'approved_conditionally', 'declined']).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
}).strict();

export const staffApplicationIdSchema = z.string().uuid();

export function canStaffTransitionApplication(from: string, to: StaffApplicationStatus): boolean {
  const allowed: Record<string, readonly StaffApplicationStatus[]> = {
    submitted: ['under_review', 'awaiting_documents', 'approved_conditionally', 'declined'],
    under_review: ['awaiting_documents', 'approved_conditionally', 'declined'],
    awaiting_documents: ['under_review', 'approved_conditionally', 'declined'],
  };
  return allowed[from]?.includes(to) ?? false;
}
