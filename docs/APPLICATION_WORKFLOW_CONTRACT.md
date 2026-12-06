# Application workflow, forms and document-request contract

**Stage:** Stage 6 foundation  
**Status:** Implemented increment; exact-head CI pending  
**Scope:** Versioned application forms and workflow definitions, customer application tracking, staff review transitions and document-request metadata.

This contract describes the current API foundation. It does not claim that customer authentication, document storage, KYC, underwriting or lending is live.

## Customer endpoints

All endpoints require a verified customer bearer token. Customer identity is derived from the token and local customer session; request bodies cannot select a customer ID.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/customer/me/applications` | List the caller's applications |
| GET | `/api/v1/customer/me/applications/:applicationId` | Read one owned application and its timeline |
| GET | `/api/v1/customer/me/applications/:applicationId/form` | Read the form definition and response version pinned to the application |
| PUT | `/api/v1/customer/me/applications/:applicationId/form` | Validate and save a new encrypted response revision while the application is a draft |
| GET | `/api/v1/customer/me/applications/:applicationId/documents` | List document requests for the caller's own application |
| POST | `/api/v1/customer/me/applications/:applicationId/submit` | Submit only after a response exists for the exact pinned form version |
| POST | `/api/v1/customer/me/applications/:applicationId/withdraw` | Withdraw only while the configured workflow permits it |

Form answers are validated against the immutable form snapshot: unknown fields, missing required values, unsupported choices and oversized text are rejected. Each save creates an append-only response version. Answers are encrypted with AES-256-GCM using `CUSTOMER_APPLICATION_FORM_ENCRYPTION_KEY_HEX`, separate from the profile key; customer and application IDs are authenticated as additional data. Configure the key in a secret manager. The portal client is typed but remains unwired until an identity provider and deployment secrets are approved.

## Staff endpoints and permissions

| Method | Path | Required permission | Purpose |
|---|---|---|---|
| GET | `/api/v1/admin/application-workflows` | `application_workflows:write` | List workflow versions |
| POST | `/api/v1/admin/application-workflows` | `application_workflows:write` | Create a new workflow draft |
| POST | `/api/v1/admin/application-workflows/:workflowId/activate` | `application_workflows:publish` | Activate a workflow version |
| GET | `/api/v1/admin/application-forms` | `application_forms:write` | List form versions |
| POST | `/api/v1/admin/application-forms` | `application_forms:write` | Create a new form draft |
| POST | `/api/v1/admin/application-forms/:formId/activate` | `application_forms:publish` | Activate a form version |
| GET | `/api/v1/admin/applications` | `applications:review` | List the review queue |
| GET | `/api/v1/admin/applications/:applicationId` | `applications:review` | Read review details, transitions and document requests |
| POST | `/api/v1/admin/applications/:applicationId/transition` | `applications:review` | Apply an allowed stage transition with a reason |
| POST | `/api/v1/admin/applications/:applicationId/document-requests` | `applications:review` | Request customer documents and move the application to the document stage |

Form/workflow authoring and publishing use separate permissions. The staff member who authored a version cannot activate it. Version creation and activation are serialized with MySQL advisory locks and written to the audit log.

## Workflow policy

Each application pins one workflow-definition row. Activating a newer version affects only future applications; it does not rewrite existing instances. Customer submission/withdrawal, staff transitions and document requests validate against the pinned definition.

The configurable schema requires the core lifecycle stages and transitions and allows only platform-approved operational edges. The current default flow is:

```text
draft -> submitted
submitted -> under_review
submitted -> awaiting_documents
under_review -> awaiting_documents
awaiting_documents -> under_review
draft/submitted/awaiting_documents -> withdrawn (where permitted)
```

Approval, decline, underwriting, funding, disbursement, repayment and payment transitions cannot be introduced through this workflow editor. Those require later stages and separate controls. Every persisted transition includes actor, source stage, target stage, reason and timestamp. Customer submission/withdrawal and staff changes also append application/audit events.

## Document boundary

Staff can create customer-scoped document requests and customers can list them. The current increment stores request metadata and append-only request events only. It does **not** accept file bytes or expose upload/download links. Private object storage, malware scanning, file-type/size validation, retention, signed access grants and review/resubmission evidence are not configured. Do not mark document requirements as satisfied or claim that a file was verified.

## Acceptance evidence still required

- Exact-head backend and portal CI.
- MySQL 8.4 integration and route tests on the current branch head.
- A selected private document-storage provider and malware-scanning adapter, with provider-specific sandbox tests.
- Secure upload/download authorization and metadata-integrity tests.
- End-to-end synthetic application lifecycle through document request, secure submission, review and resubmission.
- Customer identity provider, deployment secrets and approved jurisdiction/product controls before portal/API activation.

Stage 6 remains **IN PROGRESS** until those gates pass. Stage 7 must not be treated as started or accepted ahead of the Stage 6 gate.
