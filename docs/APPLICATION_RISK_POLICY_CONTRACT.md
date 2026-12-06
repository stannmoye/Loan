# Versioned advisory risk policy contract

**Stage:** Stage 7 foundation  
**Status:** Versioned policy drafts and maker-checker publication implemented; no assessment engine or production risk model is active.

## Staff endpoints

| Method | Path | Permission | Purpose |
|---|---|---|---|
| GET | `/api/v1/admin/risk-policies` | `risk_policies:write` | List policy versions |
| POST | `/api/v1/admin/risk-policies` | `risk_policies:write` | Create an immutable draft definition |
| POST | `/api/v1/admin/risk-policies/:policyId/publish` | `risk_policies:publish` | Publish a draft using an independent checker |

## Definition rules

- Each policy has a stable code and monotonically increasing version number.
- Criteria have unique codes, a declared source category, required/optional status and integer basis-point weight.
- Criterion weights must total exactly 10,000 basis points; risk-band thresholds must be strictly increasing.
- The definition is canonicalized and SHA-256 hashed when saved. The hash and complete JSON definition are persisted together. Reads and publication revalidate the schema, policy code and canonical hash; corrupted or tampered definitions fail closed.
- Publication is maker-checker: the author cannot publish their own draft. A database check constraint independently enforces this rule.
- Only one version per policy code may be published at a time. Publishing a later version supersedes the previous published version in the same transaction.
- The only accepted decision mode is `advisory_only`. Policy publication does not approve, decline, fund, or otherwise change an application.

## Current limitations

- This increment stores and versions policy definitions only. It does not calculate credit scores, classify applicants, estimate affordability, or make automated risk decisions.
- No credit bureau or financial-data provider is configured. No unverified or synthetic signal may be treated as customer evidence.
- Assessment execution must later pin an immutable policy version and source-evidence snapshot, explain every signal and limitation, and require human underwriting review.
