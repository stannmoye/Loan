import { describe, expect, it } from 'vitest';
import { applicationFormDefinitionSchema, validateApplicationFormAnswers } from '../src/domain/application-form.js';

const form = {
  code: 'customer-loan-application',
  version: 1,
  title: 'Application details',
  description: 'Provide details for this request.',
  fields: [
    { code: 'loan_purpose', label: 'Loan purpose', type: 'select', required: true, options: ['Education', 'Business'] },
    { code: 'employment_status', label: 'Employment status', type: 'select', required: true, options: ['Employed', 'Student'] },
    { code: 'additional_context', label: 'Additional context', type: 'textarea', required: false, maxLength: 2000 },
  ],
};

describe('versioned application form contracts', () => {
  it('accepts valid form definitions and rejects duplicate field identifiers', () => {
    expect(applicationFormDefinitionSchema.safeParse(form).success).toBe(true);
    expect(applicationFormDefinitionSchema.safeParse({ ...form, fields: [form.fields[0], form.fields[0]] }).success).toBe(false);
  });

  it('validates required fields and configured select options', () => {
    expect(validateApplicationFormAnswers(form, { loan_purpose: 'Education', employment_status: 'Student' }).success).toBe(true);
    expect(validateApplicationFormAnswers(form, { loan_purpose: 'Crypto', employment_status: 'Student' }).success).toBe(false);
    expect(validateApplicationFormAnswers(form, { loan_purpose: 'Education' }).success).toBe(false);
  });

  it('rejects unknown fields, invalid values and oversized text', () => {
    expect(validateApplicationFormAnswers(form, { loan_purpose: 'Education', employment_status: 'Student', adminApproved: true }).success).toBe(false);
    expect(validateApplicationFormAnswers(form, { loan_purpose: 'Education', employment_status: 'Student', additional_context: 'x'.repeat(2001) }).success).toBe(false);
    expect(validateApplicationFormAnswers(form, ['Education']).success).toBe(false);
  });
});
