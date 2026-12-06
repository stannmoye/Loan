import { describe, expect, it } from 'vitest';
import {
  applicationDocumentRequestSchema,
  applicationWorkflowTransitionSchema,
  validateApplicationWorkflowTransition,
} from '../src/domain/application-workflow.js';

describe('application workflow policy', () => {
  it('allows only the configured operational transitions', () => {
    expect(validateApplicationWorkflowTransition('submitted', 'under_review', 'Assigned for review')).toBeNull();
    expect(validateApplicationWorkflowTransition('under_review', 'awaiting_documents', 'Evidence is incomplete')).toBeNull();
    expect(validateApplicationWorkflowTransition('awaiting_documents', 'under_review', 'Documents received for review')).toBeNull();
    expect(validateApplicationWorkflowTransition('draft', 'under_review', 'Start review')).not.toBeNull();
    expect(validateApplicationWorkflowTransition('under_review', 'funded', 'Fund it now')).not.toBeNull();
    expect(validateApplicationWorkflowTransition('declined', 'under_review', 'Reopen')).not.toBeNull();
  });

  it('requires a meaningful reason for every staff transition', () => {
    expect(validateApplicationWorkflowTransition('submitted', 'under_review', 'no')).not.toBeNull();
    expect(applicationWorkflowTransitionSchema.safeParse({ toStatus: 'under_review', reason: 'Assign to reviewer' }).success).toBe(true);
    expect(applicationWorkflowTransitionSchema.safeParse({ toStatus: 'funded', reason: 'Fund it' }).success).toBe(false);
    expect(applicationWorkflowTransitionSchema.safeParse({ toStatus: 'under_review', reason: 'okay', status: 'approved' }).success).toBe(false);
  });

  it('validates document requests and rejects duplicate codes or extra fields', () => {
    const valid = { reason: 'Required evidence for initial review', documents: [
      { code: 'proof_of_address', title: 'Proof of address', instructions: 'Provide a recent accepted address document', required: true },
      { code: 'income_evidence', title: 'Income evidence', instructions: 'Provide an appropriate income record', required: false },
    ] };
    expect(applicationDocumentRequestSchema.safeParse(valid).success).toBe(true);
    expect(applicationDocumentRequestSchema.safeParse({ ...valid, documents: [valid.documents[0], valid.documents[0]] }).success).toBe(false);
    expect(applicationDocumentRequestSchema.safeParse({ ...valid, customerId: 'other-customer' }).success).toBe(false);
  });
});
