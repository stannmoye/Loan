# Project Progress

## 2026-11-20 — Customer application tracking integration increment (CI pending)

### Implemented on `feat/customer-operations-portal-shell`

- Extended the typed customer API client with authenticated application list/detail/submit/withdraw operations. Each request obtains a fresh provider token through the existing injected callback; identifiers are URL-encoded, cookies are omitted, caching is disabled, and redirects are rejected.
- Added typed application status, product-term snapshot and timeline contracts matching the customer application API response.
- Replaced the illustrative application journey with a live-record view when a trusted application API adapter is injected: loading, error/retry, empty, list/detail, immutable product-term context, recorded status timeline and eligible withdrawal states.
- Kept the existing sample journey strictly as a preview fallback when no authenticated application adapter is supplied. No fabricated record is represented as a real customer account.
- Exposed an optional application API adapter at the portal composition root. The app still does not instantiate one because no external identity provider/token callback has been selected or configured.
- Added API-client and component tests for customer-authenticated requests, application history, empty states and withdrawal refresh behavior.
- Added responsive styles for application records, status labels, timeline, empty/loading/error/success states.

### Security and product boundaries

- The application UI is not live in the default preview: no identity provider, customer token callback, API origin, JWT verification key or encryption key has been configured.
- Application creation remains outside this UI increment because the backend requires an approved declaration version and a server-owned product/country/currency corridor. No application is submitted by this interface increment.
- Withdrawal is shown only for backend-eligible statuses (draft, submitted and awaiting documents); the backend remains authoritative and may reject a stale transition.
- This does not implement KYC, underwriting, loan offers, contracts, disbursement, servicing, balances, payments or ledger operations.

### Verification

- Verification is pending for the new branch head. Do not treat earlier successful Portal CI / Stage 1 CI runs as validation of this increment.
- Next: run Portal CI and Stage 1 CI against the exact updated head, resolve all failures, then re-run. Keep PR #1 draft and unmerged until review and branch reconciliation are complete.

---

## 2026-11-20 — Customer loan application API foundation (verification pending)

### Implemented on `feat/customer-operations-portal-shell`

- Added migration `005_customer_loan_applications.sql` for customer-owned loan applications and append-only application timeline events. The application references the exact product-version row and stores a JSON snapshot of the published terms used at creation.
- Added strict Zod request validation: positive decimal amount with at most four fractional digits, supported currency-code shape, bounded duration, explicit affirmative declaration, and rejection of extra client-controlled fields such as `customerId` and `status`.
- Added authenticated customer endpoints to create a draft, list own applications, retrieve one own application with timeline, submit a draft, and withdraw only eligible pre-review applications.
- Server derives customer scope from the verified customer token and persisted session context. Reads and state changes filter by that customer ID; the client cannot select another customer.
- Product creation guard checks active product, published/effective product version, currency, active product-country corridor, enabled country/currency corridor, the encrypted profile's declared residence country, and published amount/duration bounds.
- Application creation and state transitions write application timeline and general audit records in the same transaction as the data change.
- Added mutation rate limits and a server-configured declaration-version gate. Creation remains disabled until the approved declaration version is configured.
- Made application service dependencies injectable into route tests; added route tests for authenticated-context use, invalid client identity/status overrides, stale declaration rejection and invalid application IDs.

### Verification state and limitations

- The earlier Stage 1 CI run `44602917837` failed at TypeScript compilation on an intermediate revision, with an invalid character in `src/routes/customer-accounts.ts`. The route source was subsequently normalized and corrected.
- Portal CI passed on the earlier revision, but it does not verify the new backend migration or application APIs.
- No successful CI run for the current head is evidenced yet. The GitHub Actions runs visible during this update still correspond to earlier commits; do not treat them as current-head verification.
- The new MySQL migration and service queries have not yet passed a current-head MySQL 8.4 integration run. Product-version locking, foreign keys, SQL compatibility, and transactional audit behavior remain unverified at runtime.
- The customer portal still displays sample application content and is not connected to these endpoints.
- This increment does not approve loans, make underwriting decisions, create contracts, disburse funds, create balances, or process repayments.

### Next acceptance gates

1. Run current-head backend TypeScript build and route/domain tests.
2. Run all migrations and seed against disposable MySQL 8.4, then add integration coverage for draft creation, submit/withdraw transitions, customer isolation, product limits, country/currency corridor checks, immutable product snapshots and audit rollback.
3. Correct every failure and repeat the full checks against the exact final head.
4. Only after those gates pass, add the typed portal application API integration with explicit loading, error, empty and disabled states; keep fixture mode clearly separate.
5. Keep PR #1 draft and unmerged pending review.


## 2026-11-19 — Plan publication and Stage 1 adoption

### Completed and published

- Identified `stannmoye/Loan` as the correct repository because it contains `loan-platform-stage1-mysql-ci.zip`; checked `stannmoye/Fintech` and found only a placeholder README there.
- Published the complete implementation plan, AI contributor rules, evidence-based 60-feature status register, project overview, and progress baseline first in commit `112d134` (`docs: publish lending platform implementation plan`).
- Preserved the original Stage 1 ZIP and copied its source into the repository root. Retained the starter README at `docs/STAGE_1_STARTER_README.md` and the starter status report as `STAGE_1_STATUS.md`.
- Installed project dependencies and generated `package-lock.json` for reproducible installation.
- Fixed a strict TypeScript error in `src/plugins/admin-auth.ts`: the handler now safely handles unknown thrown values rather than accessing `.message` on `unknown`.
- Upgraded the direct Vitest dependency to 5.1.1 after `npm audit` found one moderate and two critical transitive test-runner vulnerabilities in the original Vitest 3.x dependency tree.

### Checks executed

| Command | Result |
|---|---|
| `npm run test:static` | PASS — 19 categories, 66 unique types, and Stage 1 static invariants |
| `npm run build` | PASS — TypeScript production build |
| `npm test` | PASS — 1 file, 9 tests |
| `npm audit` | PASS — 0 vulnerabilities after the Vitest upgrade |
| MySQL ping | BLOCKED — no local MySQL server listening |
| Migrations, seed, MySQL integration test | NOT RUN — requires a disposable isolated MySQL 8.4 database |
| GitHub Actions | NOT CHECKED |

The original static-only test run passed before dependencies were installed. The full TypeScript build initially failed on `error.message` being accessed on an `unknown` value; that source defect was corrected and the build then passed.

### Still outstanding

- The current Stage 1 adoption and source changes are not yet committed/pushed as of this entry.
- No isolated MySQL 8.4 instance has been configured; database migrations, seeds, integration behavior and constraints are unverified.
- Remote CI status has not been checked.
- This is still a Stage 1 foundation, not the complete lending platform. There is no customer/admin portal, customer authentication, application workflow, KYC, underwriting, contract servicing, ledger, wallet, payments, withdrawals, or production provider integration.
- No jurisdictional legal approvals, production provider configuration, production deployment, or production financial service is evidenced.

### Next actions

1. Commit and push the adopted Stage 1 project, lockfile, source fix, and updated status documentation.
2. Obtain/configure a disposable MySQL 8.4 test database; run migrations, seed and MySQL integration tests after verifying the target.
3. Check GitHub Actions for the exact commit and resolve any failures.
4. Review the existing schema/auth/audit constraints, then begin Stage 2 only with its acceptance criteria and evidence.


## 2026-11-19 — CI confirmation and contributor/design guidance

GitHub Actions `Stage 1 CI` completed successfully for commit `78cdea4602c68c79e375daee386a531f2db139eb` (run [44539756823](https://github.com/stannmoye/Loan/actions/runs/44539756823)). Its workflow provisioned MySQL 8.4 and passed build, unit/static checks, migrations, seed, and `test:mysql`. This supersedes the earlier entry's pending/unchecked CI note; local MySQL still is not running in this sandbox.

Prepared `docs/AI_CONTRIBUTOR_PRESENTATION_SCRIPT.md` as an 8–10 minute spoken onboarding for other AI contributors, covering the plan, modular-monolith/API architecture, financial integrity, 12 acceptance-gated stages, and actual status evidence. Added `docs/DESIGN_DIRECTION.md` from the product owner's screenshot reference: premium financial-institution surfaces, restrained navy/blue/status palette, purposeful licensed imagery, coherent semantic banking icons, data-first admin case views, customer reassurance, accessibility and mobile behavior. The implementation plan, contributor instructions, README, feature register and Stage 1 report now point to or reflect these choices and the exact CI evidence.

These are documented design constraints, not implemented frontend screens or generated image assets. No customer/admin web UI exists yet. The UI work will follow the design system and be introduced at the planned portal stages.


## 2026-11-19 — First actual UI design stage opened

### Preparation published before application source

- Published the stage-specific implementation plan and full outcomes checklist in commit `eae1abf` before UI implementation; the repository worktree was clean after that push.
- Initialized the managed WebDev project `loanportal` for actual responsive React/TypeScript interface work and live preview. It has no managed server or database. The WebDev workspace is not the user's existing GitHub repository; `stannmoye/Loan` remains the authoritative source and progress destination.
- Registered the Sandbox-managed TypeScript diagnostics for the WebDev workspace before application source edits (`registered: true`, language `typescript`).
- Generated one original editorial finance-consultation image for the planned customer product-discovery panel. It contains no text, bank/provider marks, fabricated account evidence, cash, or approval promise. The 2368×1776 generated PNG was normalized to a 1600×1200, 193 KiB progressive JPEG at `apps/portal/public/images/customer-adviser.jpg`; the same image was uploaded into WebDev storage at `/manus-storage/customer-adviser_3f68ba2e.jpg`.
- Updated `plan.md` to record the actual preview/source relationship and existing repository sync requirement.

### Checks and blockers at this point

- Existing origin remains `https://github.com/stannmoye/Loan.git`; branch `main` was clean at the start of this stage.
- Sandbox versions are Node.js `v22.23.4`, npm `10.9.9`, and pnpm `11.25.0`. Registry metadata lookup for Vite succeeded.
- **No React application source, UI routes, backend route, or dev server has been created or started yet.** No new frontend build/tests or existing API tests have run for this UI stage.
- The first UI is confined to synthetic view data and presentation. The customer identity, applications, case management, ledger, balances, payments, approvals and provider integrations remain absent until separately implemented and evidenced.

### Next

Implement the customer overview and operations queue/case-detail interface in the managed preview workspace, synchronize identical source and evidence to `stannmoye/Loan`, run relevant quality checks, and record observed desktop/mobile preview results before the UI milestone commit.


## 2026-11-19 — First customer and operations portal source committed to GitHub feature branch

### Implemented in `feat/customer-operations-portal-shell`

- Added a separately buildable React 19 / TypeScript / Vite frontend under `apps/portal/`, preserving the existing root Fastify package and scripts.
- Added the route manifest before any dev-server start.
- Added a shared Northline provisional product identity, responsive application shell, institutional navy/blue design direction, semantic Lucide icon usage, keyboard focus styles and reduced-motion support.
- Added a customer overview with a clearly disclosed synthetic application journey, next-step information, sample activity and product discovery entry point.
- Added an operations case-review workspace with synthetic case fixtures, selectable case details, local text search, status filtering, timeline and evidence checklist.
- Added responsive layouts for mobile, tablet and desktop widths in CSS. No live balance, customer record, credit decision, approval, KYC result or payment is fabricated.
- Added a portal README with setup and scope boundaries.

### Files added

`apps/portal/package.json`, `index.html`, `tsconfig.json`, `vite.config.ts`, `public/manus-routes.json`, `src/main.tsx`, `src/App.tsx`, `src/styles.css`, `src/data/fixtures.ts`, and `README.md`.

### Verification status

- GitHub create-file operations succeeded on the feature branch.
- Frontend dependency installation, TypeScript build, Vite build, browser preview and responsive visual inspection have **not yet been run**.
- No backend routes, customer identity, live application data, KYC, underwriting, contracts, ledger, balances, payments or bank integrations were added.
- Existing API build/tests are not claimed to have been rerun in this increment.
- The UI TODO checklist remains open until build, diagnostics and responsive inspection evidence are available.

### Next

Add a frontend CI workflow, run its build/type-check gate, fix any compiler or bundler failures, then continue with the next connected backend/customer identity stage. Keep all sample fixtures isolated until real authenticated API contracts exist.


## 2026-11-19 — Customer portal visual design enrichment

### Implemented on \`feat/customer-operations-portal-shell\`

- Reworked the customer overview into a richer, customer-first financial workspace with a photographic welcome area, clearer hierarchy, application-progress visualization, next-step guidance, privacy/security messaging, activity and support sections.
- Added a four-category illustrated discovery area for personal, education, home/property and business finance. The category artwork is bespoke local SVG; the existing customer-adviser JPEG is reused from the repository.
- Expanded customer navigation with applications, loans, documents, help and security/profile entry points. Unimplemented destinations remain informative notices rather than pretending to be connected features.
- Standardized the visual treatment around the approved institutional design direction: navy and blue, restrained heritage-gold accents, white and cool-neutral surfaces, Lucide financial iconography, accessible labels, visible focus, responsive layouts and reduced-motion handling.
- Retained and restyled the operations case-review preview rather than removing it.
- Kept the sample-data disclosure visible. No real balance, account, product offer, rate, loan decision, uploaded document or financial transaction is represented.

### Files changed

- Reworked \`apps/portal/src/App.tsx\` and \`apps/portal/src/styles.css\`.
- Added \`apps/portal/public/images/personal-finance.svg\`, \`education-finance.svg\`, \`home-finance.svg\` and \`business-finance.svg\`.
- Reused \`apps/portal/public/images/customer-adviser.jpg\`.
- Updated portal instructions, the root README and the evidence/status register.

### Verification

- The latest visual-enrichment Portal CI passed (run 44558312757). Stage 1 CI also passed again (run 44558312945), including backend build, unit/static checks, MySQL migrations, seed and integration tests.
- Portal CI completed successfully for frontend source commit 0d1d86df498b57991ba4d4d57a22ee38e95c6f9 (run 44558312757): dependency installation, TypeScript type-check and Vite production build all passed.
- No browser-based visual inspection or device screenshot test has been performed in this increment. The responsive rules are implemented, but rendering must still be reviewed in an actual browser.
- No backend integration or production-lending feature is claimed.

### Next

Perform browser-based visual QA at mobile, tablet and desktop widths, including keyboard navigation, image loading/cropping, narrow-screen overflow and readable content density. Keep the customer dashboard feature in progress until that inspection and later authenticated API integration are evidenced.


## 2026-11-19 — Customer portal expansion: dedicated customer journeys and finance explorer

### Implemented on `feat/customer-operations-portal-shell`

- Replaced the original single-screen customer preview with six distinct customer areas: overview, finance explorer, application journey, document guidance, help centre, and security/profile guidance.
- Implemented customer-section navigation with stable URLs, browser back/forward handling and a responsive mobile navigation drawer.
- Expanded the finance explorer to the complete planned taxonomy: 19 categories and 66 product types. Product types are included in search; category filters, product-type counts and comparison guides are available locally.
- Added category detail guides describing product structures and due-diligence questions. Jurisdiction-specific product names are labelled as programme-dependent; no rates, prices, offers, eligibility or credit decisions are fabricated.
- Built an application journey page with clearly synthetic milestones; document guidance with uploads disabled; FAQ and impersonation-safety guidance; and a security/profile page that marks all controls as planned/not connected.
- Added additional original SVG finance illustrations for medical and vehicle categories, with the existing photographic customer-adviser asset and illustrated assets retained.
- Added Vitest + Testing Library interaction tests and explicit DOM cleanup. Root Stage 1 Vitest now excludes `apps/portal/**` so each workspace owns its dependencies and test suite.
- Added Playwright Chromium browser coverage for desktop/mobile overview rendering, adviser-image loading, responsive overflow, direct navigation, section routing, catalogue details, and disabled document upload. CI uploads browser QA result/report artifacts.

### Verification evidence and remaining gates

- A pre-taxonomy portal revision passed `tsc --noEmit`, Vite production build and all 7 component interaction tests in Portal CI run [44561236303](https://github.com/stannmoye/Loan/actions/runs/44561236303).
- The same pre-taxonomy revision passed Stage 1 CI run [44561246459](https://github.com/stannmoye/Loan/actions/runs/44561246459) after test-suite isolation.
- The latest taxonomy and Playwright additions are undergoing fresh GitHub Actions verification; do not treat earlier passing runs as verification of those later commits.
- Browser tests are intended to replace the prior manual-only screenshot QA gap. A successful latest Playwright run and its uploaded artifacts are required before marking the visual browser QA evidence as passed.
- All customer data remains fictional. There is no live authentication, account profile, application service, document upload/storage, support ticket service, finance offer, underwriting, contract, ledger, balance or payment connection.
- No feature is marked fully implemented or production available. Jurisdiction licensing, provider selection, privacy, security, ledger/reconciliation and human-review gates remain outstanding.


## 2026-11-19 — Portal cross-device browser QA and Stage 1 regression verified

### Exact branch revision

- Verified PR head: `5ff59000864f22b102538beb754e993eba8bc3e3` on `feat/customer-operations-portal-shell`.
- Draft PR: [#1 — expand customer portal and finance explorer](https://github.com/stannmoye/Loan/pull/1). It remains open and unmerged; `main` is unchanged by this feature branch.

### Portal CI — PASS

[Portal CI run 44562250414](https://github.com/stannmoye/Loan/actions/runs/44562250414) completed successfully for the exact PR head.

- Frontend dependency installation passed.
- `tsc --noEmit` and Vite production build passed.
- Component tests: 2 files, 8 tests passed.
- Playwright Chromium browser checks: 7 passed, 1 skipped. The single skip is the mobile-navigation-only case under the desktop Chromium project; the mobile Chromium version passed.
- Browser coverage verifies adviser image loading, responsive layout without horizontal overflow, finance catalogue count and category rendering, section navigation, product-type search and guide dialog, document-upload disabled state, and mobile menu behavior.
- The CI browser artifact contains desktop/mobile screenshots and the Playwright report: [customer-portal-browser-qa artifact](https://github.com/stannmoye/Loan/actions/runs/44562250414/artifacts/14550491683).
- Screenshots were separately inspected at desktop 1440×1050 and mobile 412×915. Both layouts were visually reviewed; the adviser image rendered, content reflowed to mobile, and the automated overflow assertion passed.

### Stage 1 regression CI — PASS

[Stage 1 CI run 44562250541](https://github.com/stannmoye/Loan/actions/runs/44562250541) completed successfully for the same branch head. It passed the backend build, root unit tests, static checks, MySQL 8.4 migration, seed and MySQL integration tests. Root tests exclude the portal workspace so Stage 1 and portal test dependencies remain isolated.

### Delivery boundary

The customer portal is a tested presentation layer using fictional fixtures, not a live lending service. No customer authentication, profile service, live application API, credit/underwriting decision, offer, KYC, contract, secure document upload/storage, support tickets, ledger, account balance, disbursement, repayment, payment or withdrawal has been activated. The 19-category/66-product catalogue is an educational preview; it does not represent country availability, live products, rates or eligibility.

Feature #05 remains `IN PROGRESS`: a verified responsive UI shell is not a complete authenticated customer dashboard. Features #07 and #19 remain `IN PROGRESS` for help guidance and a sample journey only, not live support or application workflow services. No feature is marked production available.


## 2026-11-19 — Customer My loans account centre

### Implemented on `feat/customer-operations-portal-shell`

- Added the seventh customer-facing view, **My loans**, with a dedicated route at `/customer/loans`, sidebar active state, direct route resolution and browser history navigation.
- Built a premium account-centre layout with a secure account-information hero, intentional empty-account state, and structured cards for account overview, repayment schedule, statements/receipts, and support.
- The empty state clearly says no loan accounts are connected. Repayment, statement and account details remain marked not connected; no principal, outstanding balance, due date, payment history or loan status is fabricated.
- Connected the page's safe next steps to the finance learning catalogue, sample application journey and help centre.
- Added a component test for the empty account state and its route action, plus a Playwright journey assertion for My loans.

### Latest verification — PASS

The current portal source head `1b7f6340ce67e7ea721754240ec94676e0020a69` passed [Portal CI run 44563163473](https://github.com/stannmoye/Loan/actions/runs/44563163473): TypeScript/Vite production build, 9 component tests, and 7 Playwright desktop/mobile checks passed with one intentionally skipped desktop-project mobile-menu case. The browser suite includes My loans navigation and empty-state assertions. [Browser QA artifact](https://github.com/stannmoye/Loan/actions/runs/44563163473/artifacts/14551077157).

[Stage 1 CI run 44563163330](https://github.com/stannmoye/Loan/actions/runs/44563163330) passed on the same source revision, including backend build, root tests, static checks and MySQL migration/seed/integration tests.

This remains a tested presentation layer. The real account service, ledger-backed balances, servicing schedules, statements, payments, receipts, customer authentication and support ticket service are not implemented or connected.


## 2026-11-19 — Customer notifications centre and full-page visual QA

### Implemented

- Added the eighth customer view, **Notifications**, with a direct `/customer/notifications` route, sidebar entry and top-bar bell navigation.
- Added a sample inbox with four visibly labelled examples across Application, Documents, Security and Learning categories.
- Added category filters and contextual links into the relevant customer sections. The notices are clearly marked fictional examples; no live message delivery, unread state, sender identity or customer notification preference is represented.
- Added responsive desktop/mobile inbox artwork, type-specific icons, sample labels and privacy guidance describing the controls required for a real notification provider.
- Added component tests for filtering and routing plus a Playwright end-to-end check from the header bell into a relevant customer section.
- Expanded the Playwright artifact to include full-page screenshots for the Overview, My loans and Notifications views at desktop and mobile breakpoints.

### Latest verification — PASS

- Current branch head: `a6f9a19e33992e674fecf44bb8530884689a1c25`.
- [Portal CI 44564294820](https://github.com/stannmoye/Loan/actions/runs/44564294820): frontend production build passed; 10 component tests passed; 9 Playwright browser checks passed and one desktop-only mobile-navigation test was intentionally skipped.
- [Stage 1 CI 44564294708](https://github.com/stannmoye/Loan/actions/runs/44564294708): backend build, root tests, static checks, MySQL 8.4 migration, seed and integration tests passed.
- [Browser QA artifact](https://github.com/stannmoye/Loan/actions/runs/44564294820/artifacts/14549567947) includes overview, My loans and notifications desktop/mobile full-page screenshots and the Playwright report. Screenshots were inspected; both new screens were legible and responsive, with no horizontal overflow.

### Boundaries

The notifications inbox is sample-only, not a live message system. It has no event store, delivery worker, email/SMS/push provider, delivery receipts, customer preferences, consent checks or sender verification service. The My loans centre has no live account data, ledger balance, repayment schedule, statements or payment history. Both screens remain UI previews.


## 2026-11-19 — Stage 2 customer-account API and identity security foundation

### Implemented on `feat/customer-operations-portal-shell`

- Added the first customer-account domain: strict onboarding/profile schemas, country/locale field validation, mandatory affirmative privacy/terms acknowledgements and rejection of identity/email claims supplied by a request body.
- Added dedicated customer RS256 access-token verification separate from the administrative JWT contract. It enforces the exact configured issuer/audience, `principal_type=customer`, verified email, subject/session claims, `iat`, signed expiry and a 15-minute maximum token lifetime with five seconds of clock tolerance.
- Added customer account/session API routes: onboarding, authenticated `/me`, profile patch, session list, per-customer session revocation and local logout. Customer routes remain disabled unless a distinct customer identity configuration is supplied.
- Added customer-account persistence for external identity links, active/suspended/closed lifecycle, encrypted profile blobs, hashed provider-session identifiers, versioned consent acknowledgements and security events.
- Added AES-256-GCM profile encryption with random 96-bit nonce, authenticated customer-ID context and envelope version marker. Profile email/verification are provider-owned; profile patches cannot override them.
- Removed the provider issuer from account-created audit/security metadata; only a non-identifying boolean and encryption version are recorded.
- Added migration 004 to store issuer and subject strings under a binary collation, preserving exact case-sensitive identity matching. The MySQL integration script now proves that identity pairs differing by issuer/subject case remain distinct while exact duplicate identities remain rejected.
- Added route-level onboarding rate-limit coverage (five per minute), explicit Vitest imports for the new domain test, and stronger signed-token lifetime tests.

### Test and integration notes

- Customer test coverage includes verified email, provider/admin principal separation, issuer/audience/expiry/issued-at checks, maximum token lifetime, bearer parsing, AES-GCM tampering/AAD isolation, onboarding consent gates, profile patch allow-lists, session ownership/revocation and logout.
- Root CI on commit `d3f90c84198189fb1eb735342ca43a2453fa3275` passed after fixing the Vitest test file's missing explicit imports. Stage 1 CI on commit `bc530cebe1540e207de061deee258ed7a9a0dd30` also passed with the enforced JWT `iat` and 15-minute lifetime rules.
- Two subsequent database CI attempts exposed migration-delimiter issues: a semicolon in a migration comment was split by the existing migration runner; a pre-collation integration test correctly failed because migration 004 had not yet been applied. The migration comment is now delimiter-safe, and a new exact-head CI run is in progress for `7d3085f9d46afe9057a4a9812d59f70cc834976a`. Do not mark the database change verified until that run completes.
- Portal CI on commit `de77a645a12737ba63fe15935ff19047a9612917` passed frontend build, component tests and Playwright browser checks; the Stage 1 database migration on that same revision failed, and is being rerun against the corrected migration revision.

### Explicit boundaries and remaining gaps

- No external customer identity provider has been selected or configured. The API expects a provider-issued token but does not issue passwords, OTPs, MFA, recovery challenges or authentication tokens itself.
- Customer identity keys, profile encryption key, privacy-notice version and terms-of-service version remain unset. Customer onboarding routes therefore remain unavailable by default.
- There is no live login/registration UI, no customer token storage in the browser and no portal-to-account API connection.
- JWKS/key rotation, provider introspection/back-channel logout, MFA/recovery, provider contact-change reconciliation, device metadata, security settings UI, database privilege grants, encryption-key rotation, retention controls and data-subject rights remain future work.
- The customer-declared country is not residence proof or lending eligibility. No lending product/country corridor is enabled; KYC, underwriting, contract, ledger, disbursement and payment functionality remain unimplemented.


## 2026-11-19 — Typed customer API client added to the portal

- Added `apps/portal/src/customer/customer-api.ts` with typed onboarding, profile read/update, session list/revoke and logout methods matching the Stage 2 Fastify contracts.
- The client resolves an access token through an injected callback for every request; it does not issue or persist credentials. Requests explicitly use `credentials: "omit"`, `cache: "no-store"` and `redirect: "error"`.
- Added response-envelope validation, safe error mapping, URL validation and session ID path encoding.
- Added `customer-api.test.ts` covering token callback refresh, authorization headers, safe callback errors, no-token behavior, onboarding field payloads, encoded session IDs, and malformed API responses.
- This API client is not yet connected to portal views because there is no configured customer identity provider or production identity/consent secrets. The customer UI remains sample-only and does not collect passwords or store access tokens.
- The first portal typecheck found a narrow test-mock inference issue; the test now uses a typed request recorder rather than an untyped mock call tuple. Exact-head Portal CI [44579153905](https://github.com/stannmoye/Loan/actions/runs/44579153905) passed: frontend TypeScript/Vite production build, 19 tests across 3 files, and 9 Playwright desktop/mobile checks passed with one desktop-only mobile-menu case intentionally skipped. The browser QA artifact [14556354151](https://github.com/stannmoye/Loan/actions/runs/44579153905/artifacts/14556354151) was uploaded. Stage 1 CI [44579153914](https://github.com/stannmoye/Loan/actions/runs/44579153914) passed the root TypeScript build, 41 tests across 5 files, static checks, MySQL 8.4 migrations, seed and customer identity integration. The customer API client now rejects remote HTTP API URLs, allows only HTTPS in remote environments and permits HTTP solely for local loopback development.


## 2026-11-19 — Stage 3 customer loan application foundation (verification pending)

- Added migration 005 for customer loan applications and append-only application timeline events, with ownership/product-version/currency foreign keys, constrained states, amount/duration checks and review-queue indexes.
- Added strict customer application input validation, including positive decimal amounts at four-decimal precision, bounded product/duration identifiers, affirmative declaration acknowledgement and rejection of client-supplied customer IDs or status.
- Added authenticated customer endpoints to create drafts, list and retrieve only the signed-in customer's applications, submit drafts and withdraw only permitted pre-decision states.
- Server-side creation checks the active published product version, effective dates, exact currency, enabled country/currency corridor, the customer's encrypted declared-residence country, and configured amount/duration limits. It persists an immutable terms snapshot so later product edits do not rewrite the application terms.
- Creation, submission and withdrawal write application timeline and audit records in the same database transaction. No customer endpoint can set an approval, decline, funding or funded status.
- Added domain tests for strict payload allow-lists, declaration acceptance, amount precision, UUIDs and withdrawal eligibility.
- CI is being rerun after early compile failures exposed escaped newline characters in generated source. Do not mark this stage verified until Stage 1 CI passes the TypeScript build, unit/static checks and MySQL migration/integration checks on the exact latest feature-branch head. Portal CI should also pass to confirm no regression.
- Remaining: staff review/decision workflow with permission separation and maker-checker, secure document collection, full customer application form and live portal integration, idempotency, applicant country verification, underwriting, offer/contract, ledger/funding and repayment servicing. Declared country is customer-provided profile data, not verified residency or KYC.


## 2026-11-20 — Portal visual design refresh (implementation in progress)

- Applied a presentation-only visual-system layer across the customer and operations portal: refined finance-oriented navy/blue/gold palette, softer layered page backgrounds, consistent radii and elevation, stronger navigation states, clearer typography, polished cards and panels, and restrained hover/focus feedback.
- Refined the customer overview, loan discovery, application history, loan centre, documents, notifications, help and security surfaces, plus the operations case queue and case-detail workspace.
- Improved responsive spacing and component treatment for tablet and mobile widths, while preserving existing routes, component structure, data contracts and interaction handlers.
- No backend or workflow behavior was changed in this design increment.
- Per the project direction on 2026-11-20, repetitive test runs are deferred while the design implementation continues. The added tests remain in the repository; current visual changes are not being reported as tested or verified. Functionality and validation will be revisited incrementally in a later stage.


## 2026-11-20 — Operations workspace visual enhancement

- Reworked the operations overview into a clearer dashboard composition with four sample status metrics: total cases, needs review, waiting on customer and completed.
- Added a status-composition visual with an accessible text alternative and a legend derived from the existing illustrative case fixture data. The distribution is explicitly labelled as sample-only, not live operational analytics.
- Improved case-list identity treatment with compact initials, stronger customer-name hierarchy and clearer product alignment.
- Added responsive layouts for the queue overview and its composition panel at desktop, tablet and mobile widths.
- Preserved the existing sample-only review controls and did not introduce approval, rejection, credit-decision or transaction functionality.
- As requested, routine test runs remain deferred during this design-first phase. The new presentation changes are not reported as tested or verified.


## 2026-11-20 — Finance discovery and category-guide design

- Refined the finance explorer feature panel with a more editorial layout, layered orbit artwork, stronger typography and a clearer educational-not-offer message.
- Improved the category search and filter rail, catalogue summary, category imagery, product-type count labels and responsive card grid.
- Polished the category detail dialog, including scroll behavior, question hierarchy, product-type chips and educational disclaimer treatment.
- Added a clearer empty-search state and mobile-specific card sizing.
- All category information remains educational and illustrative; no rates, eligibility, product selection or application workflow was introduced.
- Test runs remain deferred by explicit project direction. This visual increment has not been reported as tested or verified.

## 2026-11-20 — Customer account, document, inbox, help and security design pass

- Added a loan-centre readiness strip to distinguish account records, repayment information and statements that are not connected from live servicing data.
- Added a three-step document-sharing principles section covering request purpose, channel verification, access and retention. The page continues to state that uploads and storage are unavailable.
- Added notification preview metrics for sample items and topic groups, while explicitly identifying live delivery and delivery receipts as unavailable.
- Added Help Centre quick pathways into the application journey, document guidance and account-safety sections.
- Added a four-part account-protection framework covering verified identity, protected sessions, activity awareness and privacy governance; every capability remains clearly labelled as planned.
- Added responsive visual treatments for the new cards and pathways across desktop, tablet and mobile widths.
- No backend, authentication, document handling, notification delivery, support messaging or account-security behavior was activated or changed.
- Per the design-first direction, tests remain deferred. This increment has not been reported as tested or verified.

## 2026-11-20 — Shared workspace shell and mobile navigation design

- Refined the Northline brand lockup with a compact financial-workspace descriptor for a consistent identity across portal views.
- Clarified the workspace selector with a visible demonstration tag and added a persistent sidebar preview-environment panel that explicitly identifies sample data and the absence of live services.
- Expanded the desktop breadcrumb hierarchy to show workspace context and the active customer or operations destination.
- Added a customer-only mobile quick-navigation dock for Home, Explore, Applications and My loans, with a More action that opens the existing full navigation drawer.
- Added safe-area-aware mobile spacing, active destination states, reduced-motion handling and compact breadcrumb behavior on narrow screens.
- Existing routes and navigation callbacks are reused; no new financial, authentication or account-management behavior was introduced.
- Tests remain deferred under the current design-first direction. This increment has not been reported as tested or verified.

## 2026-11-20 — Customer overview activity and guided next steps

- Added a recent-activity preview to the customer dashboard with clear sample-only labels for application milestones and learning resources.
- Added a guided three-part checklist covering total cost, key conditions and trusted support channels.
- Applied responsive activity rows, icon treatments, compact timeline metadata and a two-column checklist layout that collapses cleanly for smaller screens.
- Reused existing navigation callbacks; no account events, balances, repayments, notifications or live financial data were introduced.
- Tests remain deferred under the design-first direction. This increment has not been runtime-verified.

## 2026-11-20 — Customer account and document journey design refinement

- Added a structured loan-account information framework for account records, approved repayment schedules and posted account history, with each area tied to its authoritative source.
- Added a four-stage document request lifecycle preview covering request explanation, authenticated access, review history and retention governance.
- Kept all new account and document lifecycle elements explicitly marked as planned; no financial values, repayment events, document requests, uploads or storage behavior were invented or activated.
- Clarified the meaning of complete, current and upcoming milestones in the sample application journey and refined the application overview and responsive timeline treatment.
- Reused existing customer components, icon dependencies and navigation behavior. No servicing, document, underwriting, payment or authentication functionality was changed.
- Tests remain deferred under the design-first direction. This increment has not been runtime-verified.


## 2026-11-20 — Customer portal interaction and responsive finish pass

- Added a consistent customer-surface interaction layer with clearer keyboard focus visibility, more coherent hover feedback and improved card elevation.
- Refined text wrapping and content widths across page headings and surface headings to improve readability at varied viewport sizes.
- Improved mobile action sizing and bottom-banner wrapping so key navigation actions remain comfortably reachable.
- Applied reduced-motion overrides to the customer experience, including hover transforms and decorative transitions.
- Preserved existing page content, routes, API contracts, sample-data boundaries and financial workflow behavior.
- Tests remain deferred under the current design-first direction. This visual pass has not been runtime-verified.


## 2026-11-20 — Customer dashboard account-services overview

- Added a dedicated account-services preview panel to the customer overview, covering verified account details, repayment schedules, and statements/receipts.
- Each service is explicitly marked as unavailable or not connected in the preview; no account existence, balance, repayment amount, due date, statement or transaction is implied.
- Added a direct route into the existing My loans centre and preserved all existing navigation and data contracts.
- Introduced a responsive three-card composition with clear status treatment, finance-oriented iconography, a restrained layered background and accessible heading semantics.
- No customer identity, lending, repayment, document, ledger or payment workflow was activated or changed.
- Tests remain deferred under the design-first direction. This dashboard increment has not been runtime-verified.


## 2026-11-20 — My Applications premium journey and record workspace

- Added an at-a-glance sample application summary showing the number of illustrative stages marked complete, the highlighted sample stage and the explicit absence of an assessment or lending decision.
- Refined the application reference card and stage key with stronger hierarchy, clearer sample context and more legible status treatments.
- Enhanced the sample milestone timeline with more distinct complete/current/upcoming states and improved spacing.
- Refined the authenticated application-record list and detail panel with stronger selection affordances, clearer status badges, improved facts layout and a more readable recorded-event timeline.
- Added an explicit pressed state to application record selection for assistive technology; existing data loading, detail retrieval, withdrawal and navigation behavior remain unchanged.
- Added responsive layouts for the sample summary cards, milestone timeline, live record list and detail facts down to narrow mobile widths.
- No application statuses, amounts, event dates, eligibility outcomes or lending decisions were fabricated; the sample-only and authenticated-data boundaries remain intact.
- Tests remain deferred under the design-first direction. This design increment has not been runtime-verified.


## 2026-11-20 — My Loans account workspace navigation

- Added a dedicated account-workspace shortcut section to My Loans, linking to the existing Applications, Documents and Help destinations.
- Each shortcut explains its purpose and uses clear labels, finance-oriented iconography and accessible button semantics.
- Added a responsive three-column desktop layout that becomes a vertically stacked, touch-friendly mobile list, with keyboard focus and reduced-motion handling.
- Preserved the current My Loans account-readiness messaging and all existing routes and data contracts.
- No live loan account, balance, due date, repayment event, statement or receipt was invented; no servicing or payment functionality was enabled.
- Tests remain deferred under the design-first direction. This design increment has not been runtime-verified.


## 2026-11-20 — Document Centre premium workspace design

- Expanded the Documents Centre into a structured preview workspace with clear account-level status indicators for active requests, received files and secure sharing availability.
- Added a four-part document category library covering identity, address, income and existing commitments, with explanatory copy and explicit “Not requested” states.
- Added a three-stage future request-flow presentation for request explanation, authenticated access and review outcomes, plus a distinct retention and audit-control status.
- Strengthened the upload-disabled presentation and repeated the preview boundary so customers are not invited to submit sensitive files through an unconfigured service.
- Added responsive desktop/mobile layouts, accessible section headings and reduced-motion behavior while preserving the existing document guidance and route structure.
- No upload, file storage, malware scanning, document review, retention or customer identity functionality was activated. No tests or browser checks were run in accordance with the current design-first instruction.


## 2026-11-20 — Help Centre service workspace design

- Added a support-service overview that separates self-service guidance, future secure messaging and account-safety information, with live-channel availability clearly identified.
- Added a three-step future support journey covering topic selection, authenticated access and response tracking.
- Preserved the existing FAQ accordion, navigation pathways, impersonation guidance and explicit notice that this preview is not a monitored support channel.
- Added responsive service cards and support-flow layouts for mobile and desktop.
- No support inbox, chat, case submission, contact endpoint or customer messaging capability was activated. No tests or browser checks were run during this design-first pass.


## 2026-11-20 — Security & Profile premium workspace design

- Reworked Security & Profile into a dedicated protection workspace with a premium security hero, demonstration-profile boundary and account-status overview.
- Expanded the security framework into four clearly described capabilities: verified identity, protected sign-in, session awareness and privacy choices.
- Added a session-management preview that explicitly reports no live session data, plus privacy transparency, consent and privacy-request cards.
- Refined account access guidance for multi-factor authentication, activity alerts, session review and privacy history.
- Added responsive desktop/tablet/mobile layouts and reduced-motion support. Existing notification callback remains informational only.
- No authentication, MFA, session termination, privacy preference mutation or personal-data collection was enabled. Tests and browser verification remain deferred as requested.


## 2026-11-20 — Notifications Centre premium inbox design

- Expanded the customer inbox with a dedicated category-navigation workspace for application, document, security and learning updates, using counts derived only from the existing illustrative notification fixtures.
- Added a communication-channel overview for email, in-app and security notices, with each channel explicitly marked as unconfigured or not enabled.
- Added planned-preference status messaging so the preview does not imply that communication settings can be saved or changed.
- Preserved the existing sample inbox, category filtering, message copy, timestamps, navigation targets and explicit no-live-delivery boundary.
- Added responsive category and channel layouts, keyboard focus treatment and reduced-motion support.
- No notification delivery, read-state persistence, preference mutation, push subscription, email/SMS integration or delivery receipt functionality was activated.
- Tests and browser verification remain deferred under the current design-first direction; this increment has not been runtime-verified.


## 2026-11-20 — Finance Explorer comparison framework

- Added a dedicated four-part comparison framework to the Finance Explorer: total cost, payment timing, contractual conditions/flexibility and provider safeguards.
- Kept the guidance general and educational, with a clear note that exact disclosures depend on provider and jurisdiction.
- Added responsive desktop/tablet/mobile card layouts, restrained visual hierarchy and reduced-motion handling.
- Preserved category search, filters, category detail dialog, product-type listings and existing navigation/notice callbacks.
- No loan offers, rates, eligibility assessments, application actions or personalized financial recommendations were introduced.
- Tests and browser verification remain deferred under the current design-first direction; this increment is not runtime-verified.


## 2026-11-20 — Application Centre visual journey rail

- Added a visual four-stage journey rail to the sample application view, showing the existing illustrative complete/current/upcoming stage states.
- Added concise stage numbering, clear state labels and a mobile vertical progression layout.
- Preserved the existing application overview, summary cards, stage key, detailed timeline and help navigation.
- Reinforced that the timeline is illustrative and performs no checks, verification or lending assessment.
- No application workflow, status mutation, underwriting or customer record behavior was changed.
- Tests and browser verification remain deferred under the design-first direction; this increment is not runtime-verified.


## 2026-11-20 — My Loans Centre account snapshot visual

- Added a compact account snapshot panel to the Loan Centre hero artwork, giving the dashboard a stronger financial-workspace visual.
- The preview explicitly labels account balance and next repayment as unavailable and shows that a secure connection is still pending; it introduces no sample figures or implied account activity.
- Added responsive sizing for smaller customer screens while preserving the existing account readiness cards, navigation shortcuts, information-source framework and account tools.
- No servicing API, ledger, repayment, statement, payment or account mutation behavior was added.
- Tests and browser verification remain deferred under the design-first direction; this increment is not runtime-verified.


## 2026-11-20 — Help Centre support transparency design

- Added a responsive support-record blueprint to the customer Help Centre, showing how a future authenticated support experience can communicate case ownership, verified update timestamps, next steps and protected conversation history.
- Clearly labels the panel as planned design and disconnected; it creates no support case, promises no response time and sends no message.
- Preserved the existing FAQ, support pathway, navigation and unavailable-channel behavior.
- Added desktop/tablet/mobile layout rules consistent with the Northline customer design system.
- Automated tests and browser visual verification were deferred in accordance with the current design-first priority; this increment is not claimed as runtime-verified.



## 2026-11-21 — Customer workspace navigation refinement

- Improved the customer sidebar active-state hierarchy, icon contrast, focus visibility and hover feedback while preserving the existing navigation destinations and route behavior.
- Converted the persistent sidebar support card into a functional Help Centre shortcut so the prominent support affordance now navigates to the existing help section.
- Added compact-height sidebar scrolling and refined mobile drawer depth and touch target sizing.
- Preserved customer/operations mode switching, browser history handling, notification navigation and existing page composition.
- No account, loan, support-case or notification backend behavior was added.
- Automated tests and browser visual verification remain deferred under the current design-first instruction; this increment is not runtime-verified.



## 2026-11-21 — Customer dashboard composition and responsive refinement

- Elevated the customer welcome area with a more editorial hero hierarchy, refined image treatment, stronger call-to-action sizing and restrained layered visual details.
- Improved the three dashboard snapshot cards with clearer information hierarchy, differentiated visual accents and more legible navigation affordances.
- Refined the account-services preview cards so unavailable account details, repayment schedules and statements remain easy to scan without implying connected financial data.
- Reworked the activity preview's visual rhythm with a subtle timeline guide, clearer event grouping and compact date treatments; all entries remain explicitly fictional examples.
- Improved dashboard spacing and responsive behavior across desktop, tablet and narrow mobile widths, including stacked hero actions and more readable activity rows.
- Preserved all existing navigation handlers, sample-data disclosures and account/API boundaries. No balances, repayment amounts, due dates, account events or live activity were introduced.
- Automated tests and browser visual verification remain deferred under the current design-first instruction; this increment is not runtime-verified.


## 2026-11-21 — Customer dashboard discovery and closing guidance polish

- Refined the dashboard's finance-category discovery cards with stronger image framing, more consistent card heights, clearer category labels and improved action placement.
- Added a distinct keyboard-focus treatment to the category-card interaction and preserved reduced-motion behavior.
- Improved the responsible-information disclaimer's visual separation and readability.
- Reworked the closing Help Centre banner with a more prominent support action, restrained decorative detail and improved small-screen layout.
- Preserved existing category content and navigation; no lending offers, rates, product eligibility or personalized financial recommendations were added.
- Automated tests and browser visual verification remain deferred under the current design-first instruction; this increment is not runtime-verified.


## 2026-12-06 — Stage 6 application workflow and document request foundation

### Implemented on `feat/stage-6-application-workflow`

- Added migration `006_application_workflow_and_documents.sql`: versioned workflow definitions, one workflow instance per application, append-only staff transition history, customer-scoped document requests and immutable document-request events. Existing applications receive workflow instances during migration.
- New applications pin the active workflow definition version in the same transaction as application creation. Submission, withdrawal and staff transitions keep the workflow stage synchronized with the application status.
- Added a constrained initial state machine: submitted → under review → awaiting documents → under review. The engine rejects unconfigured transitions, requires a meaningful reason and does not expose approval, decline, funding or payment transitions.
- Added permission-protected staff endpoints for review queue, application review detail, stage transitions and document requests. All staff actions record actor/reason in application history and the general audit log within the transaction.
- Added a customer-authenticated endpoint to list document requests for the caller's own application only.
- Added domain tests for permitted/forbidden transitions, reason requirements, strict request validation and duplicate document-code rejection.

### Boundaries and outstanding work

- Document requests are metadata only. No file upload is accepted: private object storage, malware scanning, file validation, access grants and retention controls are not configured. The portal must continue to show uploads as unavailable.
- This is not a configurable workflow editor, KYC/verification provider, underwriting decision, offer, contract, disbursement, repayment, ledger or payment implementation.
- The feature register remains `IN PROGRESS`; no Stage 6 acceptance gate is claimed complete.

### Verification

- Repository write access confirmed by successful creation of the feature branch and sequential commits.
- Domain tests were added but have not yet been executed in this environment. TypeScript build, full Vitest suite, migration/seed and MySQL 8.4 integration checks are pending exact-head CI.
- No production provider, jurisdiction, document storage or lending corridor is enabled.

### Next gate

- Run exact-head backend CI and fix compile/unit/static/MySQL failures.
- Add MySQL integration coverage for workflow backfill, application-to-instance consistency, transaction rollback, transition ordering and customer document isolation.
- Then add secure document-storage adapter contracts and staff/customer UI integration only after its provider/security configuration is selected.


### Follow-up — CI feedback and database coverage

- The first pull-request CI run reached the TypeScript build and identified two incorrect imports (the existing application UUID schema was imported from the wrong domain module, and the customer document-list function from the wrong service module). Both imports were corrected in subsequent branch commits.
- Added route tests for staff review permission invocation, rejection of unsupported stage/document inputs, and propagation of the authenticated staff actor.
- Extended the MySQL 8.4 integration script with synthetic, transaction-rolled-back checks for seeded workflow definitions, unique workflow instances, persisted transition history, document request ownership constraints and duplicate-instance rejection.
- Increased document-request event reason capacity to match the validated request length.
- The first CI run predates these fixes and integration additions. A fresh exact-head run is still required; no test or migration gate is marked passed from that earlier run.


## 2026-12-06 — Versioned dynamic application forms and encrypted responses

- Added migration `007_versioned_application_forms.sql` with versioned form definitions, immutable per-application form snapshots and append-only response revisions stored as encrypted binary data.
- Seeded an initial application form definition with controlled choice fields and an optional text area. New applications pin the active form version during creation; existing applications are backfilled to the initial form version.
- Added strict form-definition and answer validation: required fields, allowed selections, text limits, duplicate field identifiers and unknown client fields are checked server-side.
- Added customer-authenticated form read/save endpoints. Responses are encrypted with AES-256-GCM; customer ID and application ID are authenticated as additional data, preventing ciphertext reuse across accounts or applications.
- Form saves create a new immutable response version and append application/audit events. Application submission now requires a saved response for the exact form version pinned to that application.
- Added domain and cryptographic tests, plus MySQL integration coverage for form-definition seed and immutable response-version constraints.

### Verification and remaining boundaries

- These form changes were committed after the prior successful CI run. They are not covered by that run; a new exact-head CI run is required.
- Form definitions are currently seeded/versioned in the database; there is no staff form editor or approval/publishing UI.
- Form answers are encrypted at rest, but production key management/rotation and portal integration remain unconfigured. No secure document binary upload is enabled.
- Stage 6 remains IN PROGRESS pending build, tests, migration and database evidence.


### Follow-up — Form API coverage and version binding

- Added customer-route tests for reading the pinned form and saving answers through the authenticated customer context; extra client-controlled customer/status fields are rejected.
- Tightened MySQL ownership constraints so a response row must reference the exact form-definition version pinned to its application, not merely any valid form definition.
- Form response reads and version increments are scoped to the pinned definition; submission checks that a response exists for that same definition.
- Extended the MySQL integration fixture to exercise versioned form definition and encrypted response revision constraints. Exact-head CI is pending for these additions.


### Follow-up — Complete workflow event history and ownership constraints

- Customer submission and withdrawal now append explicit workflow transition records, in addition to customer application events and audit events.
- The default workflow definition includes the supported customer terminal states.
- Strengthened the workflow-transition foreign key so a transition must reference the exact workflow instance belonging to that application.
- MySQL integration fixtures now cover both customer submission and staff review transition records. These changes are awaiting the next exact-head CI run.


## 2026-12-06 — Maker-checker application form version management

- Added staff APIs to list form versions, create a new draft version and activate a version.
- Version allocation is serialized with a MySQL advisory lock; the unique form-code/version key remains the final duplicate guard.
- Form activation uses a separate `application_forms:publish` permission from `application_forms:write`, serializes concurrent activation and writes an audit event.
- The form author cannot activate their own version. Existing applications retain their pinned form snapshot when a newer version becomes active.
- Added route tests for permission separation, strict draft validation and invalid version identifiers; added MySQL integration coverage for version uniqueness, active-version switching and response-to-snapshot foreign-key enforcement.
- These admin form API changes are not included in the previous successful CI run; exact-head CI remains required.


### Follow-up — Application form key separation

- Added optional `CUSTOMER_APPLICATION_FORM_ENCRYPTION_KEY_HEX` and documented it in `.env.example` and the customer integration contract.
- Dynamic form response encryption now uses a dedicated AES-256 key rather than reusing the customer profile encryption key. Application creation fails closed if the form key is absent, avoiding drafts that cannot be completed.
- Added a route test for the missing-key failure path. The key is a deployment secret; only a placeholder is committed.
- Exact-head CI remains pending for the admin form APIs and dedicated-key changes.


## 2026-12-06 — Configurable, versioned application workflow administration

- Added staff APIs to list workflow versions, create a new draft definition and activate a version.
- Workflow authoring validates unique stages/transitions and enforces a platform allow-list. Approval, decline, funding and payment transitions cannot be added through this API.
- Workflow activation requires `application_workflows:publish`, distinct from `application_workflows:write`; the author cannot activate their own definition. Version creation and activation are serialized with MySQL advisory locks and audited.
- New applications pin the currently active workflow definition. Customer submission/withdrawal, staff review transitions and document requests now validate against the definition pinned to that specific application. Activating a newer definition does not alter existing application workflows.
- Added route/domain tests and MySQL integration coverage for version uniqueness, active-version switching and immutable per-application workflow pinning.
- Secure document binary upload, malware scanning, storage and review remain unavailable; document requests are still metadata only.
- These workflow-administration changes were committed after the prior successful CI run and require exact-head verification.


### Follow-up — Enforce version-pinned workflow transition policy

- Added a strict workflow definition schema with required core lifecycle stages and transitions, unique stages/edges, and a hard platform allow-list. Financial decision/funding edges cannot be configured.
- Added staff workflow version list/create/activate APIs with distinct write/publish permissions, advisory-lock serialization, audit events and author-versus-publisher separation.
- Staff document requests and stage changes now validate against the exact definition pinned to the application. Customer submit/withdraw transitions are also checked against that pinned version and written to immutable transition history.
- Added domain/route tests and MySQL versioning/pinning checks. These changes are after the previous successful CI head and need a new exact-head run.


### CI feedback — workflow transition validation order

- The first workflow-administration CI build caught a TypeScript definite-assignment error: staff transition validation referenced the workflow instance before loading it.
- Reordered the service to load and lock the pinned workflow instance before validating its transition definition. The prior failure was compile-time only; the full suite did not run on that attempt.
- A new exact-head CI run is required after this fix.


## 2026-12-06 — Portal customer application API client extension

- Extended `apps/portal/src/customer/customer-api.ts` with typed methods to read a pinned application form, save answer revisions via PUT and list customer-owned document requests.
- Kept fresh bearer-token resolution per request, HTTPS enforcement for remote APIs, `credentials: omit`, `cache: no-store` and `redirect: error`.
- Added tests for form/document response contracts, URL-encoded application IDs, PUT payloads and per-request token resolution.
- Portal views remain sample-only; these methods are not wired into screens because the customer identity provider and dedicated form encryption secret are not configured. No document binary upload/download is exposed.
- Portal CI is required on the exact updated head.


### Portal CI feedback — updated API test doubles

- Backend CI passed on the previous exact portal-client head: TypeScript build, 69 unit tests, static checks, migration, seed and MySQL 8.4 integration all succeeded.
- Portal CI caught three CustomerApplicationApi test doubles that did not yet implement the newly added form/document methods. Updated those test doubles; the portal build and browser checks must be rerun on the latest head.


## 2026-12-06 — Secure document submission adapter boundary

- Added migration 008 for versioned document submissions, private storage keys, upload expiry, SHA-256 metadata, scan/review states and append-only submission events.
- Added a fail-closed storage-provider interface and scanner interface. The default storage provider returns 503; the default scanner reports unavailable. No provider credentials or file storage implementation are assumed.
- Added customer upload-grant, completion and accepted/clean download-grant routes; staff review and staff download routes are permission-protected and scoped to the exact application/request/submission.
- Upload metadata is limited to PDF/JPEG/PNG, 10 MB and safe filenames. Completion verifies provider-reported content type, exact size and SHA-256. Staff review is rejected unless the upload is present and scan status is clean; customer download additionally requires staff acceptance.
- Added MySQL schema coverage for customer-owned submission rows and route/domain tests for upload metadata and scoped grants. Provider-specific storage/scanner integration remains an explicit acceptance blocker.


### Follow-up — Scan-gated document lifecycle

- Added staff scan retry for uploaded submissions whose scan was pending/unavailable; the retry remains unavailable until a scanner provider is configured.
- Storage adapters must finalize uploads to immutable private keys before scanning. The service verifies the finalized key remains under the owning customer/application/request prefix, validates content type, exact byte size and SHA-256, and only permits review/download after a clean scan.
- Added short-lived no-store customer/staff download grants and audit events; staff can inspect clean pending documents, while customers can download only accepted clean documents.


### CI feedback — exact optional checksum field

- The first document-submission CI build caught an exact-optional-property TypeScript error when the optional expected SHA-256 was passed as `undefined`. The service now omits that property entirely when no checksum was supplied.
- Portal type-check and interaction tests passed on the same earlier head; desktop/mobile browser checks were still running at that time. A fresh exact-head backend and portal run is required.


### Follow-up — Provider injection and database-level document constraints

- Added optional storage/scanner injection points to customer and staff route builders so a selected provider can be supplied at composition time without changing route contracts. The server still uses fail-closed defaults because no provider has been selected/configured.
- Added MySQL CHECK/ENUM constraints for the PDF/JPEG/PNG allow-list, 10 MB maximum and SHA-256 format, plus an expiry index for future cleanup workers.
- Added explicit immutable-object finalization to the provider contract: a provider must finalize an upload to a private immutable key under the expected customer/application/request prefix before the scanner runs.


### CI feedback — optional provider arguments in staff route tests

- The backend build passed on the prior document-adapter head, but two route assertions failed because the route builder explicitly forwarded optional provider arguments as `undefined` after the injection seam was added.
- Updated the staff scan-retry and download-grant assertions to include those optional arguments. The portal type-check and interaction tests passed on that same head; browser checks were still running.
- The latest route/provider-injection changes need a fresh exact-head backend and portal run.


### CI feedback — staff actor fixture correction

- The backend build passed on the provider-injection head, but two staff document route tests expected the wrong fixture actor string. The route correctly supplied `staff-reviewer-1`; both assertions now match the authenticated test actor.
- Portal CI passed type-check and interaction tests on that earlier head; its browser/device checks were still in progress. A new exact-head run is required after the test correction and subsequent document lifecycle changes.


### Follow-up — Private access grant validation

- Customer and staff upload/download grant responses are marked no-store. The API rejects non-HTTPS URLs, URLs with embedded credentials/fragments, expired grants and grants exceeding the configured short lifetime; upload grants must use PUT.
- Upload finalization is required to return an immutable key under the exact customer/application/request prefix before malware scanning begins.


### CI feedback — final staff download assertion

- The backend build passed and 76 of 77 unit tests passed on the provider-injection head. One remaining staff download assertion still used the old fixture actor literal; it now expects `staff-reviewer-1`, matching the authenticated reviewer returned by the test harness.
- Portal type-check and interaction tests passed on that head; image build and browser/device checks were still running. A fresh exact-head run is required.


### Follow-up — Expired upload grant cleanup

- Added a bounded, lock-safe expiry worker that marks incomplete pending uploads expired in batches, writes submission/request events and emits an audit event.
- Exposed it as `npm run jobs:expire-document-uploads`. Operations must schedule it and configure the chosen storage provider's lifecycle policy to remove abandoned staging objects; no scheduler or provider lifecycle is configured in this repository.


### CI feedback — migration 008 SQL integrity

- The backend build and 76/77 unit tests passed on the prior document lifecycle head, but migration 008 failed parsing because an edit had corrupted the checksum CHECK expression. Rewrote the migration cleanly and simplified the database check to a portable SHA-256 length constraint; application-level validation still enforces hexadecimal characters.
- A new exact-head run must verify migration 008, MySQL integration, and the latest job/provider code.


### Follow-up — Expiry worker test coverage

- Added unit coverage for bounded batch validation, row locking with SKIP LOCKED, transactional expiry updates, submission/request event writes, audit emission and connection release.


### Verification — backend migration and integration pass

- Backend CI passed on commit 43b8508: TypeScript build, API startup smoke, 77 unit tests, static checks, migrations 001–008, seed and MySQL 8.4 integration all succeeded.
- Portal type-check/build and customer interaction tests passed on the same head; deployment image build and desktop/mobile browser checks were still running.
- The upload-expiry worker test and the final checksum column adjustment were added after that run, so the latest exact head still needs a complete rerun.


### Exact-head verification — backend passed

- Commit fb03a41: backend CI fully passed — TypeScript build, API startup smoke, 80 unit tests across 14 files, static checks, migrations 001–008, reference-data seed and MySQL 8.4 integration.
- Portal type-check/build and customer interaction tests passed on the same commit. Deployment image build and Chromium desktop/mobile browser checks remain in progress.


### Portal verification update

- On the exact backend-verified head, portal type-check/build, customer interaction tests and the Blitz deployment image build have all passed. Chromium installation completed/in progress and desktop/mobile browser checks are the remaining portal gate.


### Exact-head verification — portal browser checks passed

- Portal CI completed successfully on commit fb03a41: type-check/build, customer interaction tests, deployment image build, Chromium installation, desktop and mobile browser checks, and QA artifact upload all passed.
- Backend CI also completed successfully on the same code head, including 80 unit tests, static checks, migrations 001–008, seed and MySQL 8.4 integration.
- The latest subsequent branch changes were documentation/progress updates only; no source or migration files changed after the verified code head.


### Architecture decision — documents stored on the application server

- Confirmed product requirement: every customer/application document is stored on the Loan application server's own private persistent filesystem; no third-party object-storage service is to be used.
- Added `docs/PRIVATE_SERVER_DOCUMENT_STORAGE.md` defining storage outside the web root, persistent volume, restrictive permissions, streamed size limits, server-side checksum/file-signature validation, API-mediated downloads, encryption at rest, on-server malware scanning, cleanup, encrypted backups and restore tests.
- Updated the Stage 6 document contract. The filesystem adapter and operational deployment gates are not yet implemented or verified; document uploads must remain disabled until the persistent volume, scanner, backup and restore evidence are in place.


## 2026-12-06 — Private application-server document storage implementation (CI pending)

- Implemented `ServerFilesystemDocumentStorageProvider`: absolute configured root, private `.staging` and `objects` trees outside the web root, server-generated paths, exclusive staging writes, PDF/JPEG/PNG signature validation, atomic hard-link finalization that refuses overwrite, restrictive 0700 directories/0600 staging files/0400 finalized files, and SHA-256 metadata.
- Added `ClamAvDocumentScanner` invoking a local `clamscan` executable without a shell; clean/infected/unavailable outcomes remain distinct and unavailable blocks review/download.
- Added customer-authenticated binary PUT and GET endpoints and staff-permission-checked content retrieval. Customer downloads require accepted + clean; staff retrieval requires clean scan. All content routes set no-store/nosniff and safe attachment headers.
- Added customer portal API methods for same-origin authenticated binary upload and download, plus a live document-request upload view when an authenticated application API adapter is injected. Preview mode remains explicit when no adapter is configured.
- Added storage unit tests for private mode, path traversal, signature spoofing, immutable object behavior and missing-root fail-closed behavior; added portal upload client test.
- Added `Dockerfile.api` and `deploy/docker-compose.api.example.yml` with separate persistent document and ClamAV database volumes. Host-level volume encryption, durable backup/restore, virus database freshness and staging/retention schedules remain deployment responsibilities.
- Configured `DOCUMENT_STORAGE_ROOT` and `DOCUMENT_SCANNER_COMMAND`. No production volume or identity provider has been configured from this repository session. Exact-head backend/portal CI and API image build are pending.


### Implementation follow-up — mounted-volume guard, quarantine and operational scheduling

- Added production `DOCUMENT_STORAGE_REQUIRE_MOUNT=true` enforcement: storage refuses a non-mounted path, and `/ready` returns 503 until the configured document root is an exact writable mount point. Docker image and Compose example require the mount and health-check `/ready`.
- Added a private quarantine namespace for malware-positive documents. Normal object retrieval cannot read quarantined files; quarantine failures are audited. Actual customer/staff content retrieval now rechecks SHA-256 and writes a download audit event.
- Expiry processing now removes abandoned staging files and audits cleanup failures. Added a host crontab example for ten-minute expiry cleanup and daily ClamAV signature refresh; production must install and adapt it.
- Added API Docker image build to Stage 1 CI, same-origin portal upload/download tests, storage mount/path/signature/immutability/quarantine tests, authenticated route checks, `.dockerignore`, and local document-storage ignore rules.
- First exact-head backend run on an earlier revision passed TypeScript build, API image build and startup smoke but found one incorrect expectation in the new immutable-object test (85 tests: 84 passed, 1 failed). Corrected the test to assert that the final hard-link operation rejects overwrite; reruns are in progress. Portal type-check/build and interaction tests passed on that earlier revision; browser checks were still underway.


### Additional hardening — scanner readiness and storage capacity

- The production readiness endpoint now requires both an exact writable mounted document volume and a working local ClamAV command/signature database. The Docker health check therefore remains unhealthy if virus definitions cannot be loaded.
- Added a configurable minimum free-space reserve (`DOCUMENT_STORAGE_MIN_FREE_BYTES`, default 100 MB) checked at readiness and before each binary write; low capacity fails closed with HTTP 507.
- Added malware-positive quarantine, SHA-256 revalidation on every actual download, audit events for content retrieval and quarantine/cleanup failures, and duplicate upload rejection after immutable finalization.
- Fixed the portal Docker build regression caused by globally excluding `apps/` in `.dockerignore`: restored the portal source to the default context and added `Dockerfile.api.dockerignore` to exclude it only from the API image context.


### CI feedback — Docker context correction and prior full-suite pass

- The API image and backend suite passed on commit `dcb2ec1`: build, API container build, startup/readiness smoke, unit tests, static checks, migrations 001–008, seed and MySQL 8.4 integration all succeeded.
- Portal CI passed on the same commit: type-check/build, interaction tests, portal deployment image, Chromium desktop/mobile browser checks and QA artifact upload all succeeded. The first portal image attempt failed because the shared `.dockerignore` excluded `apps/`; fixed by restoring portal source to the shared context and adding `Dockerfile.api.dockerignore` for API-only exclusions.
- Additional changes after `dcb2ec1` added scanner-aware readiness, minimum free-space checks and more filesystem tests. These changes require a fresh exact-head CI run before verification is upgraded.


### Encryption at rest — application-level AES-256-GCM

- All uploaded document bytes are now encrypted by the Loan API before writing to the server filesystem. Each file uses a fresh 96-bit nonce, AES-256-GCM authentication tag and ciphertext envelope; the server-generated storage key is authenticated as additional data to prevent moving encrypted files between customer/document paths.
- Finalization and every download decrypt and verify the envelope; SHA-256 is calculated over plaintext and rechecked before serving. ClamAV scans a short-lived decrypted copy in the private temporary directory, which is a tmpfs in the supplied Compose example.
- Production upload/readiness fails closed until a dedicated 32-byte `DOCUMENT_ENCRYPTION_KEY_HEX` is supplied. The key must be stored outside Git and backed up separately; losing it makes files unreadable, and rotation requires a verified bulk re-encryption procedure.


### Encryption and scanner hardening follow-up — exact-head verification pending

- Implemented an authenticated AES-256-GCM envelope for every server-stored document. A fresh nonce and authentication tag are stored with ciphertext; the server-generated storage key is authenticated as additional data, preventing encrypted objects from being moved between customer/application paths.
- Document checksums are calculated over plaintext during finalization and revalidated after authenticated decryption before every download. ClamAV receives a short-lived 0600 plaintext copy in the private temporary directory; the Compose deployment mounts `/tmp` as tmpfs.
- Added tests for ciphertext-at-rest, wrong-key rejection, cross-path substitution rejection and key-missing fail-closed behavior. The production Compose example now requires `DOCUMENT_ENCRYPTION_KEY_HEX`; key custody and re-encryption requirements are documented.
- Updated the API image to configure FreshClam to update its database as the non-root `node` user. Exact-head CI for these encryption/scanner changes is still required; the immediately preceding pre-encryption revision passed backend build/API image/unit/static/MySQL CI and portal build/interactions/image/browser checks.


### Upload retry behavior

- Made identical byte retries idempotent for an existing staging/finalized submission. A different payload cannot overwrite a staged or immutable document; the API returns a conflict instead. Added a regression test for both paths.


### Verification — encrypted server storage increment passed CI

- Backend CI passed on commit `dc80617`: production API image build, API startup/readiness smoke, TypeScript build, 94 unit tests across 15 files, static checks, migrations 001–008, seed and MySQL 8.4 integration all succeeded.
- Portal CI passed on the same commit: type-check/build, customer interaction tests, deployment image build, Chromium desktop/mobile browser checks and QA artifact upload all succeeded.
- Follow-on changes after `dc80617` add ciphertext-tampering coverage, idempotent retry assertions, integrity-failure audit events and a Compose health-check startup allowance. A final exact-head rerun is still required.


### Verification — full API and portal checks with Compose validation

- Backend CI passed on commit `586a276`: 95 unit tests across 15 files, TypeScript build, production API image build, `docker compose config --quiet`, startup/readiness smoke, static checks, migrations, seed and MySQL 8.4 integration.
- Portal CI passed on that same commit: type-check/build, customer portal interaction tests, deployment image, Chromium desktop/mobile checks and QA artifact upload.
- Added a final live document-centre interaction test after that run to cover loading real document requests and uploading a selected file through the authenticated API adapter. A final exact-head portal/backend rerun is pending.


### Exact-head verification — server document storage and customer portal passed

- Commit `3e1e887` passed backend CI: 95 tests across 15 files, TypeScript build, production API image, Docker Compose validation, API startup/readiness smoke, static checks, migrations 001–008, seed and MySQL 8.4 integration.
- Portal CI passed on the same commit: type-check/build, customer portal interaction tests including live document-request upload, deployment image build, Chromium desktop/mobile browser checks and QA artifact upload.
- The backend and portal checks are green for the current implementation. Production deployment is still gated on supplying the real encryption key, encrypted persistent server volume, ClamAV signature database, backup/restore proof, retention policy and identity-provider configuration.


### Restore verification utility

- Added `npm run jobs:verify-document-storage` and its production compiled command. It checks every uploaded encrypted object (including malware quarantine objects) against database MIME type, byte length and SHA-256 metadata, emits aggregate counts without customer identifiers and exits non-zero on missing or corrupted files.
- Added quarantine-only read access for the maintenance verifier; quarantined documents remain inaccessible through customer/staff download routes.


### Verification — restore integrity job included; full CI passed

- Commit `b04a50b` passed backend CI: TypeScript build, API image build, Compose validation, API startup/readiness smoke, 95 unit tests across 15 files, static checks, migrations 001–008, seed and MySQL 8.4 integration.
- Portal CI passed on the same commit: type-check/build, customer interaction tests, deployment image, Chromium desktop/mobile checks and QA artifact upload.
- The new `verify-document-storage` production job compiled successfully as part of the backend build. It checks active and quarantined encrypted objects against database MIME type, byte length and SHA-256 after restore.
- A later change updated only `docs/FEATURE_STATUS.md`; no source or deployment files changed after the verified code head.


## 2026-12-06 — Stage 7 verification foundation (CI pending)

### Implemented on `feat/stage-7-verification-risk`

- Added migration `009_application_verification_cases.sql` for application/customer-owned verification cases, provider-result provenance, manual review history and case events.
- Added database-level composite foreign keys so document-authenticity cases can reference only a document submission belonging to the same application and customer.
- Added typed verification contracts for identity, document authenticity, income, employment and bank-account checks, plus a deliberately unconfigured provider adapter.
- Added staff verification queue, case creation/detail, provider-check and human-review endpoints. Provider-check and human-decision actions require separate permissions.
- Enforced maker-checker in the service: the case creator cannot review their own case. Provider outcomes never finalize a case; non-unavailable results require human review.
- Provider references are hashed, provider free-text is not persisted, and result summaries are server-authored. Raw identity data and document bytes are not passed through this provider-result contract.
- Added route/domain tests and extended MySQL integration coverage for owner constraints, document linkage, provider-unavailable provenance and separate reviewer history.
- Updated feature evidence for features 25 and 26. Credit scoring, automated risk assessment, fraud detection, manual underwriting and risk profiles remain unimplemented.

### Safety boundaries

- No identity or document-authenticity provider is configured. The default adapter returns `unconfigured` / `unavailable`; it cannot report success.
- No credit, underwriting, application approval, decline, funding, payment or ledger state is changed by verification outcomes.
- PR #3 is a draft stacked on PR #2 and targets `feat/stage-6-application-workflow`. Neither PR is merged.

### Verification

- Exact-head CI is pending. Required checks: TypeScript build, unit/route tests, migrations 001–009, MySQL 8.4 integration, static checks, portal build and browser QA.


### Stage 7 verification foundation — exact-head CI passed

- Exact feature-head commit `f92852e` passed backend CI: TypeScript build, production API image build, private-storage Compose validation, API startup/auth/readiness smoke, 105 unit tests across 17 files, static checks, migrations 001–009, database seed and MySQL 8.4 integration.
- MySQL integration specifically passed the new verification case/application/customer ownership, linked-document ownership, provider-unavailable result provenance and independent reviewer history checks.
- No provider integration is configured. Provider checks are deliberately unavailable by default, and all positive provider outcomes remain subject to human review.
- Portal source was unchanged in this Stage 7 increment; the Stage 6 portal CI evidence remains tied to its previously verified source head.
- The branch workflow filter was extended to run CI for stacked stage branches. PR #3 remains draft and targets the unmerged Stage 6 feature branch; no PR was merged.


### Stage 7 risk-policy versioning increment (CI pending)

- Added migration `010_application_risk_policy_versions.sql` with versioned draft/published/superseded policy definitions, canonical definition hash, a unique active-version key and a database maker-checker constraint.
- Added strict advisory-only policy schemas: unique signal codes, integer basis-point weights totaling exactly 10,000, ordered risk thresholds and an explicit `advisory_only` decision mode.
- Added policy version listing, serialized draft creation using a bounded MySQL advisory lock, immutable definition/hash persistence, and independent-checker publication that supersedes the prior version atomically.
- Added separate `risk_policies:write` and `risk_policies:publish` permissions, route/domain tests, and MySQL integration checks for self-publication rejection, version supersession, one active version and invalid hashes.
- This is policy configuration only. It does not calculate a score, classify a customer, estimate affordability or decide a loan. Credit data sources remain unconfigured.


### Risk policy versioning — exact-head CI passed; provider timeout hardening added afterward

- Commit `3339a0c` passed backend CI: TypeScript build, production API image, Compose validation, API startup/auth/readiness smoke, 113 unit tests across 19 files, static checks, migrations 001–010, seed and MySQL 8.4 integration.
- MySQL integration passed risk policy self-publication rejection, version supersession, single-published-version uniqueness and invalid definition-hash checks.
- After that verified commit, provider adapters were given an abort signal and a 15-second timeout. The timeout hardening requires a final exact-head rerun; it does not configure or activate any provider.


### Stacked Stage 6 CI rerun

- The Stage 6 base branch workflow-filter update passed both Stage 1 CI and Portal CI on commit `14a4de8`; the feature branch remains draft and unmerged.


### Stage 7 operations portal increment (CI pending)

- Added a typed administrator operations API client for verification queues, case detail/create, provider checks, human reviews and risk policy versions/drafts/publication. Requests obtain a fresh injected admin token, use HTTPS except loopback development, omit cookies, disable caching and reject redirects.
- Added a dedicated responsive KYC & verification workspace in the existing Operations navigation without changing the customer portal structure. It supports server-backed case queues, linked document references, provider result history, independent human review and advisory risk-policy version management.
- The disconnected state explicitly shows that no administrator identity provider/token callback is configured and does not load fabricated customer cases. The default app preview does not instantiate the adapter.
- Added API client tests, workspace interaction tests and navigation coverage for the safe disconnected state. Portal build, component tests and desktop/mobile browser QA are pending exact-head CI.


### Stage 7 operations portal — exact-head CI passed

- Code head `ba44def` passed backend CI: TypeScript build, production API image, Compose validation, API startup/auth/readiness smoke, 113 unit tests across 19 files, static checks, migrations 001–010, seed and MySQL 8.4 integration.
- Portal CI passed on the same code head: type-check/build, 36 component/API tests across 5 files, production deployment image build, 9 Playwright desktop/mobile checks and QA artifact upload.
- Portal changes include the authenticated operations API client, verification queue/detail/create/provider-check/manual-review UI, advisory risk policy version listing/draft creation/publication UI, and a safe disconnected state when no admin identity callback is configured.
- Subsequent commits update documentation only; no source, migration, test or deployment code changed after `ba44def`.


### Risk policy integrity hardening (CI pending)

- Risk policy list/read and publication now re-parse the stored JSON against the strict schema, verify the policy code matches the definition and recompute the canonical SHA-256 digest. Tampered or invalid definitions fail closed with a service-unavailable error.
- Added regression tests for altered policy content, mismatched policy codes and successful canonical integrity verification.
