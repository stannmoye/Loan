# Manual Underwriting Review Contract

## Purpose and boundaries

This workspace records a human underwriting review of a submitted application. It is an evidence and recommendation workflow only. It does not calculate a credit score, approve or decline an application, create an offer, authorize funding, or create a credit obligation.

No automated model or third-party credit bureau is configured. The API does not infer income, affordability, employment, credit history or fraud status from synthetic or missing data.

## Case lifecycle

- `pending`: case opened and awaiting assignment.
- `in_review`: an authorized reviewer is conducting the human review.
- `needs_information`: the review cannot continue until additional information is available.
- `escalated`: a higher-level reviewer is required.
- `closed_no_recommendation`: case closed without a recommendation; terminal.

Only the explicit transition graph in the domain module is accepted. One active underwriting case per application is enforced by a generated database key and unique index.

## Independent reviewer control

The staff member who opens a case cannot record a recommendation on that case. A recommendation can only be recorded while the case is in `in_review`. The service locks the case row in a transaction, verifies the case author differs from the reviewer, allocates the next immutable revision, writes the case event and audit record, and commits the recommendation atomically.

Each recommendation revision records:
- reviewer subject;
- one constrained recommendation type;
- rationale;
- a safe evidence summary;
- immutable creation timestamp.

Allowed recommendation types:
- `further_human_review`
- `request_information`
- `escalate`
- `no_recommendation`

There is deliberately no `approve` or `decline` recommendation. A recommendation does not mutate the application status or activate another workflow.

## API

All routes require the dedicated `underwriting:review` permission:

- `GET /api/v1/admin/underwriting-cases?limit=50&status=pending`
- `POST /api/v1/admin/underwriting-cases` with applicationId and reason.
- `GET /api/v1/admin/underwriting-cases/:caseId`
- `POST /api/v1/admin/underwriting-cases/:caseId/transition` with toStatus and reason.
- `POST /api/v1/admin/underwriting-cases/:caseId/recommendations` with recommendation, rationale and evidenceSummary.

## Acceptance still required

- Configure real and lawfully obtained credit-data sources only after jurisdictional, consent, data-protection and provider review.
- Define and validate any risk policy/model independently before any scoring is introduced; preserve source, version, limitations, explainability and validation evidence.
- Add structured affordability and fraud investigation workflows without silently automating high-impact decisions.
- Build the authenticated staff interface and demonstrate independent maker-checker behavior with real identity claims.
- Add appeal, correction, access, retention and data-subject controls.
- Keep all recommendations nonbinding until a separately approved decision authority and end-to-end control framework exists.
