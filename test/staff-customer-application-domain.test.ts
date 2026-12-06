import { describe, expect, it } from 'vitest';
import {
  canStaffTransitionApplication, staffApplicationQueueQuerySchema,
  staffApplicationTransitionSchema,
} from '../src/domain/staff-customer-applications.js';

describe('staff customer application review contracts', () => {
  it('allows only explicit non-final review transitions', () => {
    expect(canStaffTransitionApplication('submitted', 'under_review')).toBe(true);
    expect(canStaffTransitionApplication('submitted', 'declined')).toBe(true);
    expect(canStaffTransitionApplication('awaiting_documents', 'under_review')).toBe(true);
    expect(canStaffTransitionApplication('funded', 'declined')).toBe(false);
    expect(canStaffTransitionApplication('withdrawn', 'under_review')).toBe(false);
    expect(canStaffTransitionApplication('declined', 'approved_conditionally')).toBe(false);
  });

  it('requires a reason and rejects unknown transition fields', () => {
    expect(staffApplicationTransitionSchema.safeParse({ status: 'declined', reason: 'Affordability criteria not met' }).success).toBe(true);
    expect(staffApplicationTransitionSchema.safeParse({ status: 'declined', reason: 'no' }).success).toBe(false);
    expect(staffApplicationTransitionSchema.safeParse({ status: 'funded', reason: 'Manual override' }).success).toBe(false);
    expect(staffApplicationTransitionSchema.safeParse({ status: 'declined', reason: 'Valid reason', actorId: 'forged' }).success).toBe(false);
  });

  it('bounds queue pagination and accepts an optional status filter', () => {
    expect(staffApplicationQueueQuerySchema.safeParse({ limit: '50', status: 'submitted' }).success).toBe(true);
    expect(staffApplicationQueueQuerySchema.safeParse({ limit: '500' }).success).toBe(false);
    expect(staffApplicationQueueQuerySchema.safeParse({ status: 'funded' }).success).toBe(false);
  });
});
