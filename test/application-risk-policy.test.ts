import { describe, expect, it } from 'vitest';
import { riskPolicyDefinitionSchema } from '../src/domain/application-risk-policy.js';
import { assertIndependentRiskPolicyPublisher, calculateRiskPolicyDefinitionHash, verifyRiskPolicyDefinitionIntegrity } from '../src/services/application-risk-policies.js';

const policy = {
  policyCode: 'consumer-credit-v1',
  title: 'Consumer credit advisory scorecard',
  description: 'An advisory scorecard requiring verified evidence and independent human review.',
  modelType: 'weighted_scorecard',
  criteria: [
    { code: 'verified_income', label: 'Verified income evidence', source: 'verified_income', weightBps: 6000, required: true },
    { code: 'repayment_history', label: 'Verified repayment history', source: 'repayment_history', weightBps: 4000, required: false },
  ],
  riskBandThresholds: { lowMaxScore: 2500, moderateMaxScore: 5000, highMaxScore: 7500 },
  decisionMode: 'advisory_only',
};

describe('versioned advisory risk policy contract', () => {
  it('accepts criteria whose integer basis-point weights total exactly 10000', () => {
    expect(riskPolicyDefinitionSchema.safeParse(policy).success).toBe(true);
  });

  it('rejects weights that do not total exactly 10000', () => {
    const invalid = { ...policy, criteria: policy.criteria.map((criterion, index) => ({
      ...criterion, weightBps: index === 0 ? 5999 : criterion.weightBps,
    })) };
    expect(riskPolicyDefinitionSchema.safeParse(invalid).success).toBe(false);
  });

  it('rejects duplicate criteria and unordered risk thresholds', () => {
    const duplicate = { ...policy, criteria: [policy.criteria[0], { ...policy.criteria[1], code: 'verified_income', weightBps: 4000 }] };
    const unordered = { ...policy, riskBandThresholds: { lowMaxScore: 5000, moderateMaxScore: 2500, highMaxScore: 7500 } };
    expect(riskPolicyDefinitionSchema.safeParse(duplicate).success).toBe(false);
    expect(riskPolicyDefinitionSchema.safeParse(unordered).success).toBe(false);
  });

  it('does not allow risk policies to request automatic lending decisions', () => {
    expect(riskPolicyDefinitionSchema.safeParse({ ...policy, decisionMode: 'automatic_approval' }).success).toBe(false);
  });

  it('requires a different publisher from the policy author', () => {
    expect(() => assertIndependentRiskPolicyPublisher('policy-author', 'policy-author')).toThrow(/cannot publish their own/i);
    expect(() => assertIndependentRiskPolicyPublisher('policy-author', 'independent-publisher')).not.toThrow();
  });

  it('verifies canonical policy definition hashes before a policy can be trusted', () => {
    const parsed = riskPolicyDefinitionSchema.parse(policy);
    const hash = calculateRiskPolicyDefinitionHash(parsed);
    expect(verifyRiskPolicyDefinitionIntegrity(parsed, hash, parsed.policyCode)).toEqual(parsed);
    expect(() => verifyRiskPolicyDefinitionIntegrity({ ...parsed, title: "Tampered policy title" }, hash, parsed.policyCode)).toThrow(/integrity check/i);
    expect(() => verifyRiskPolicyDefinitionIntegrity(parsed, hash, "different-policy-code")).toThrow(/does not match/i);
  });

});
