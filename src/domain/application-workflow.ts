import { z } from 'zod';

export const applicationWorkflowStatuses = [
  'draft', 'submitted', 'under_review', 'awaiting_documents',
  'approved_conditionally', 'declined', 'withdrawn', 'cancelled',
  'funding_pending', 'funded',
] as const;

export type ApplicationWorkflowStatus = typeof applicationWorkflowStatuses[number];

const allowedTransitions: Partial<Record<ApplicationWorkflowStatus, readonly ApplicationWorkflowStatus[]>> = {
  submitted: ['under_review'],
  under_review: ['awaiting_documents'],
  awaiting_documents: ['under_review'],
};

export function validateApplicationWorkflowTransition(
  from: ApplicationWorkflowStatus,
  to: ApplicationWorkflowStatus,
  reason: string,
): string | null {
  if (!allowedTransitions[from]?.includes(to)) return `Transition from ${from} to ${to} is not permitted`;
  if (reason.trim().length < 5) return 'A reason of at least 5 characters is required';
  return null;
}

export const applicationWorkflowTransitionSchema = z.object({
  toStatus: z.enum(['under_review', 'awaiting_documents']),
  reason: z.string().trim().min(5).max(2000),
}).strict();

export const applicationDocumentRequestSchema = z.object({
  documents: z.array(z.object({
    code: z.string().regex(/^[a-z][a-z0-9_-]{1,63}$/),
    title: z.string().trim().min(2).max(160),
    instructions: z.string().trim().min(5).max(1000),
    required: z.boolean().default(true),
  }).strict()).min(1).max(10),
  reason: z.string().trim().min(5).max(2000),
}).strict().superRefine((value, context) => {
  const codes = value.documents.map((document) => document.code);
  if (new Set(codes).size !== codes.length) {
    context.addIssue({ code: 'custom', path: ['documents'], message: 'Document codes must be unique' });
  }
});

export type ApplicationDocumentRequestInput = z.infer<typeof applicationDocumentRequestSchema>;
