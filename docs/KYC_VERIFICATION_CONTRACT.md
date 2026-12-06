# KYC Verification Case Contract

## Current capability

The Stage 7 foundation provides an application-scoped KYC review case. A case is opened by an authenticated staff member with the dedicated `verification:review` permission. The API exposes a bounded queue, case detail with append-only events, and controlled review-state transitions.

Case states are:

- `pending`: case created and waiting for review.
- `in_review`: an authorized reviewer is actively examining the case.
- `needs_customer`: additional customer evidence or clarification is required.
- `escalated`: the case requires a higher level of human review.
- `closed_unverified`: the case was closed without an identity-verification result.

A unique database constraint permits only one active case per application. The case, event history and audit record are written transactionally. A closed-unverified case is terminal; a later review requires a separately authorized new case after operational policy is defined.

## Provider and evidence boundaries

No identity provider is configured or called by this increment. Opening a case, moving it to review, or closing it does not verify identity, authenticate a document, establish beneficial ownership, or satisfy a legal KYC obligation.

The provider-attempt schema stores only a provider code, environment, constrained outcome, optional hashed provider reference, safe result code/summary, actor and timestamp. Raw provider payloads, identity images, biometric templates, document bytes, access tokens and full identity numbers must not be stored in this table.

Production provider outcomes are constrained to `unavailable` until a provider-specific production integration has been separately reviewed and accepted. A sandbox result must remain labelled sandbox and must never be presented as a production verification.

## API

- `GET /api/v1/admin/verification-cases?limit=50&status=pending`
- `POST /api/v1/admin/verification-cases` with `applicationId` and a reason.
- `GET /api/v1/admin/verification-cases/:caseId`
- `POST /api/v1/admin/verification-cases/:caseId/transition` with `toStatus` and a reason.

Every route requires the dedicated `verification:review` permission. Customer ownership is derived from the application row; it is never accepted from the staff request body.

## Acceptance still required

- Select and configure an actual KYC provider only after jurisdiction, lawful basis, data-processing terms, security review and sandbox access are approved.
- Implement provider-specific request signing, idempotency, timeouts, retries, webhook verification, correlation and safe result normalization.
- Preserve source, provider, environment, provider reference hash, timestamps, limitations and reviewer accountability.
- Add customer notice/consent and controlled evidence collection/retention before transmitting personal data.
- Test unavailable, timeout, malformed, duplicate, inconclusive, mismatch and confirmed-result cases without any real production identity checks.
- Add independent human review and appeal paths. No provider result may silently approve a loan or create a financial obligation.
