import { z } from 'zod';

export const applicationWorkflowStatuses = [
  'draft', 'submitted', 'under_review', 'awaiting_documents',
  'approved_conditionally', 'declined', 'withdrawn', 'cancelled',
  'funding_pending', 'funded',
] as const;

export type ApplicationWorkflowStatus = typeof applicationWorkflowStatuses[number];

const configurableStages = ['draft', 'submitted', 'under_review', 'awaiting_documents', 'withdrawn', 'cancelled'] as const;
const safeTransitionPairs = [
  'draft->submitted',
  'draft->withdrawn',
  'submitted->under_review',
  'submitted->awaiting_documents',
  'submitted->withdrawn',
  'under_review->awaiting_documents',
  'awaiting_documents->under_review',
  'awaiting_documents->withdrawn',
] as const;

const workflowTransitionDefinitionSchema = z.object({
  from: z.enum(configurableStages),
  to: z.enum(configurableStages),
}).strict().superRefine((transition, context) => {
  if (!safeTransitionPairs.includes(`${transition.from}->${transition.to}` as typeof safeTransitionPairs[number])) {
    context.addIssue({ code: 'custom', path: ['to'], message: 'This workflow transition is not permitted by platform policy' });
  }
});

const applicationWorkflowDefinitionBaseSchema = z.object({
  code: z.literal('customer-loan-application'),
  stages: z.array(z.enum(configurableStages)).min(4).max(6),
  transitions: z.array(workflowTransitionDefinitionSchema).min(1).max(20),
}).strict();

function validateWorkflowDefinition(
  definition: { stages: string[]; transitions: Array<{ from: string; to: string }> },
  context: z.RefinementCtx,
) {
  if (new Set(definition.stages).size !== definition.stages.length) {
    context.addIssue({ code: 'custom', path: ['stages'], message: 'Workflow stages must be unique' });
  }
  const requiredStages = ['draft', 'submitted', 'under_review', 'awaiting_documents'];
  if (requiredStages.some((stage) => !definition.stages.includes(stage))) {
    context.addIssue({ code: 'custom', path: ['stages'], message: 'The core application stages must remain available' });
  }
  if (definition.transitions.some((transition) =>
    !definition.stages.includes(transition.from) || !definition.stages.includes(transition.to))) {
    context.addIssue({ code: 'custom', path: ['transitions'], message: 'Every transition endpoint must exist in the stage list' });
  }
  const pairs = definition.transitions.map((transition) => `${transition.from}->${transition.to}`);
  const requiredTransitions = ['draft->submitted', 'draft->withdrawn', 'submitted->under_review',
    'under_review->awaiting_documents', 'awaiting_documents->under_review'];
  if (requiredTransitions.some((pair) => !pairs.includes(pair))) {
    context.addIssue({ code: 'custom', path: ['transitions'], message: 'The core application lifecycle transitions must remain available' });
  }
  if (new Set(pairs).size !== pairs.length) {
    context.addIssue({ code: 'custom', path: ['transitions'], message: 'Workflow transitions must be unique' });
  }
}

export const applicationWorkflowDefinitionSchema = applicationWorkflowDefinitionBaseSchema.superRefine(validateWorkflowDefinition);
export const applicationWorkflowDefinitionDraftSchema = applicationWorkflowDefinitionBaseSchema.superRefine(validateWorkflowDefinition);
export type ApplicationWorkflowDefinition = z.infer<typeof applicationWorkflowDefinitionSchema>;
export type ApplicationWorkflowDefinitionDraft = z.infer<typeof applicationWorkflowDefinitionDraftSchema>;

export const defaultApplicationWorkflowDefinition: ApplicationWorkflowDefinition = {
  code: 'customer-loan-application',
  stages: ['draft', 'submitted', 'under_review', 'awaiting_documents', 'withdrawn', 'cancelled'],
  transitions: [
    { from: 'draft', to: 'submitted' },
    { from: 'draft', to: 'withdrawn' },
    { from: 'submitted', to: 'under_review' },
    { from: 'submitted', to: 'awaiting_documents' },
    { from: 'submitted', to: 'withdrawn' },
    { from: 'under_review', to: 'awaiting_documents' },
    { from: 'awaiting_documents', to: 'under_review' },
    { from: 'awaiting_documents', to: 'withdrawn' },
  ],
};

export function validateApplicationWorkflowTransition(
  from: ApplicationWorkflowStatus,
  to: ApplicationWorkflowStatus,
  reason: string,
  definition: unknown = defaultApplicationWorkflowDefinition,
): string | null {
  const parsed = applicationWorkflowDefinitionSchema.safeParse({ ...(definition as object), code: 'customer-loan-application' });
  if (!parsed.success) return 'The application workflow definition is invalid';
  if (!parsed.data.transitions.some((transition) => transition.from === from && transition.to === to)) {
    return `Transition from ${from} to ${to} is not permitted by this workflow version`;
  }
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
