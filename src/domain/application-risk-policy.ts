import { z } from 'zod';

const riskSignalSources = [
  'identity_verification',
  'document_authenticity',
  'credit_bureau',
  'verified_income',
  'declared_income',
  'affordability',
  'fraud_signal',
  'repayment_history',
  'employment_verification',
] as const;

const riskCriterionSchema = z.object({
  code: z.string().regex(/^[a-z][a-z0-9_]{1,63}$/),
  label: z.string().trim().min(3).max(120),
  source: z.enum(riskSignalSources),
  weightBps: z.number().int().min(1).max(10000),
  required: z.boolean(),
}).strict();

export const riskPolicyDefinitionSchema = z.object({
  policyCode: z.string().regex(/^[a-z][a-z0-9_-]{1,79}$/),
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(2000),
  modelType: z.enum(['weighted_scorecard', 'manual_rubric']),
  criteria: z.array(riskCriterionSchema).min(1).max(20),
  riskBandThresholds: z.object({
    lowMaxScore: z.number().int().min(0).max(9999),
    moderateMaxScore: z.number().int().min(1).max(9999),
    highMaxScore: z.number().int().min(2).max(9999),
  }).strict(),
  decisionMode: z.literal('advisory_only'),
}).strict().superRefine((value, context) => {
  const codes = value.criteria.map(item => item.code);
  if (new Set(codes).size !== codes.length) {
    context.addIssue({ code: 'custom', path: ['criteria'], message: 'Risk criterion codes must be unique' });
  }
  const totalWeight = value.criteria.reduce((sum, item) => sum + item.weightBps, 0);
  if (totalWeight !== 10000) {
    context.addIssue({ code: 'custom', path: ['criteria'], message: 'Risk criterion weights must total exactly 10000 basis points' });
  }
  const { lowMaxScore, moderateMaxScore, highMaxScore } = value.riskBandThresholds;
  if (!(lowMaxScore < moderateMaxScore && moderateMaxScore < highMaxScore)) {
    context.addIssue({ code: 'custom', path: ['riskBandThresholds'], message: 'Risk band thresholds must be strictly increasing' });
  }
});

export const riskPolicyIdSchema = z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER);

export type RiskPolicyDefinition = z.infer<typeof riskPolicyDefinitionSchema>;
