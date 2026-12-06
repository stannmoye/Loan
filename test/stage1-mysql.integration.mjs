import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import mysql from 'mysql2/promise';

const url = new URL(process.env.DATABASE_URL ?? '');
assert.equal(url.protocol, 'mysql:', 'DATABASE_URL must use mysql://');
const db = await mysql.createConnection({
  host: url.hostname,
  port: Number(url.port || 3306),
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  database: decodeURIComponent(url.pathname.replace(/^\//, '')),
  decimalNumbers: false,
});

const expectReject = async (work, label) => {
  let rejected = false;
  try { await work(); } catch { rejected = true; }
  assert.equal(rejected, true, `${label} must be rejected by MySQL`);
};

try {
  const [[{ categories }]] = await db.query('SELECT COUNT(*) AS categories FROM loan_categories');
  const [[{ productTypes }]] = await db.query('SELECT COUNT(*) AS productTypes FROM loan_product_types');
  assert.equal(Number(categories), 19, 'seed must contain all 19 loan categories');
  assert.equal(Number(productTypes), 66, 'seed must contain all 66 loan product types');

  const [[{ disabledCorridors }]] = await db.query('SELECT COUNT(*) AS disabledCorridors FROM country_currencies WHERE enabled = 0');
  assert.ok(Number(disabledCorridors) > 0, 'country/currency corridors must remain disabled by default');

  const [[kycTables]] = await db.query(
    `SELECT COUNT(*) AS total FROM information_schema.tables
      WHERE table_schema = DATABASE()
        AND table_name IN ('kyc_verification_cases','kyc_verification_case_events','kyc_provider_attempts')`,
  );
  assert.equal(Number(kycTables.total), 3, 'Stage 7 KYC case and provider evidence tables must be migrated');
  const [[activeCaseIndex]] = await db.query(
    `SELECT COUNT(*) AS total FROM information_schema.statistics
      WHERE table_schema = DATABASE() AND table_name = 'kyc_verification_cases'
        AND index_name = 'uq_kyc_active_application' AND non_unique = 0`,
  );
  assert.equal(Number(activeCaseIndex.total), 1, 'one active KYC case per application must be enforced by a unique database index');
  const [[productionGuard]] = await db.query(
    `SELECT COUNT(*) AS total FROM information_schema.check_constraints
      WHERE constraint_schema = DATABASE() AND constraint_name = 'chk_kyc_provider_attempt_environment'`,
  );
  assert.equal(Number(productionGuard.total), 1, 'production KYC provider attempts must remain unavailable until provider acceptance');

  const [[underwritingTables]] = await db.query(
    `SELECT COUNT(*) AS total FROM information_schema.tables
      WHERE table_schema = DATABASE()
        AND table_name IN ('manual_underwriting_cases','manual_underwriting_case_events','manual_underwriting_recommendations')`,
  );
  assert.equal(Number(underwritingTables.total), 3, 'manual underwriting case and recommendation tables must be migrated');
  const [[underwritingIndex]] = await db.query(
    `SELECT COUNT(*) AS total FROM information_schema.statistics
      WHERE table_schema = DATABASE() AND table_name = 'manual_underwriting_cases'
        AND index_name = 'uq_underwriting_active_application' AND non_unique = 0`,
  );
  assert.equal(Number(underwritingIndex.total), 1, 'only one active manual underwriting case per application must be enforced');
  const [[recommendationColumn]] = await db.query(
    `SELECT column_type AS columnType FROM information_schema.columns
      WHERE table_schema = DATABASE() AND table_name = 'manual_underwriting_recommendations'
        AND column_name = 'recommendation'`,
  );
  assert.ok(recommendationColumn.columnType.includes('further_human_review'));
  assert.ok(!recommendationColumn.column_type.includes('approve'), 'underwriting recommendation enum must not contain approval decisions');

  const [[category]] = await db.query("SELECT id FROM loan_categories WHERE code = 'personal-consumer'");
  const [[type]] = await db.query("SELECT id FROM loan_product_types WHERE code = 'personal-loan' AND category_id = ?", [category.id]);
  const [productResult] = await db.execute(
    `INSERT INTO loan_products (code,name,category_id,product_type_id,status,created_by)
     VALUES ('IT_PRODUCT_001','Integration test product',?,?,'draft','ci-maker')`, [category.id, type.id]);
  const productId = productResult.insertId;

  const insertVersion = async (versionNumber) => db.execute(
    `INSERT INTO loan_product_versions
      (loan_product_id,version_number,status,currency_code,minimum_amount,maximum_amount,
       minimum_duration_days,maximum_duration_days,interest_model,annual_interest_rate_bps,
       repayment_frequency,risk_review_required,created_by)
     VALUES (?,?,'published','USD',100,1000,30,365,'fixed',1200,'monthly',TRUE,'ci-maker')`,
    [productId, versionNumber]);
  await insertVersion(1);
  await expectReject(() => insertVersion(2), 'a second published version for the same product');

  const [[version]] = await db.query('SELECT id FROM loan_product_versions WHERE loan_product_id = ? AND version_number = 1', [productId]);
  await db.execute(
    `INSERT INTO loan_product_approval_requests (loan_product_id,product_version_id,submitted_by)
     VALUES (?,?,'ci-maker')`, [productId, version.id]);
  await expectReject(() => db.execute(
    `INSERT INTO loan_product_approval_requests (loan_product_id,product_version_id,submitted_by)
     VALUES (?,?,'ci-maker')`, [productId, version.id]), 'a second pending approval for the same product');

  const [[{ beforeRollback }]] = await db.query("SELECT COUNT(*) AS beforeRollback FROM audit_events WHERE actor_id = 'ci-rollback'");
  await db.beginTransaction();
  await db.execute(
    `INSERT INTO audit_events (actor_id,action,entity_type,entity_id,metadata_json)
     VALUES ('ci-rollback','integration.rollback','test','1',JSON_OBJECT('test',TRUE))`);
  await db.rollback();
  const [[{ afterRollback }]] = await db.query("SELECT COUNT(*) AS afterRollback FROM audit_events WHERE actor_id = 'ci-rollback'");
  assert.equal(Number(afterRollback), Number(beforeRollback), 'audit write must roll back with its transaction');


  // Customer identity/profile tables are exercised using synthetic identifiers.
  // All inserts are rolled back; no real customer or provider identity is used.
  const customerId = randomUUID();
  const sessionId = randomUUID();
  const issuer = 'https://identity.integration.example/';
  const externalSubject = 'ci-subject-' + randomUUID();
  const externalSession = 'ci-session-' + randomUUID();
  const sessionHash = createHash('sha256').update(issuer).update('\0').update(externalSession).digest('hex');

  await db.beginTransaction();
  try {
    await db.execute("INSERT INTO customer_accounts (id, status) VALUES (?, 'active')", [customerId]);
    await db.execute(
      'INSERT INTO customer_identity_links (customer_id, issuer, external_subject) VALUES (?, ?, ?)',
      [customerId, issuer, externalSubject],
    );

    const caseSubjectCustomerId = randomUUID();
    const caseIssuerCustomerId = randomUUID();
    await db.execute("INSERT INTO customer_accounts (id, status) VALUES (?, 'active'), (?, 'active')", [
      caseSubjectCustomerId, caseIssuerCustomerId,
    ]);
    await db.execute(
      'INSERT INTO customer_identity_links (customer_id, issuer, external_subject) VALUES (?, ?, ?)',
      [caseSubjectCustomerId, issuer, externalSubject.toUpperCase()],
    );
    await db.execute(
      'INSERT INTO customer_identity_links (customer_id, issuer, external_subject) VALUES (?, ?, ?)',
      [caseIssuerCustomerId, issuer.toUpperCase(), externalSubject],
    );
    const [[{ caseSensitiveMappings }]] = await db.query(
      'SELECT COUNT(*) AS caseSensitiveMappings FROM customer_identity_links WHERE (issuer = ? AND external_subject = ?) OR (issuer = ? AND external_subject = ?)',
      [issuer, externalSubject.toUpperCase(), issuer.toUpperCase(), externalSubject],
    );
    assert.equal(Number(caseSensitiveMappings), 2, 'issuer and subject matching must be case-sensitive');
    await expectReject(
      () => db.execute(
        'INSERT INTO customer_identity_links (customer_id, issuer, external_subject) VALUES (?, ?, ?)',
        [customerId, issuer, externalSubject],
      ),
      'a duplicate external identity mapping',
    );

    await db.execute(
      'INSERT INTO customer_profiles (customer_id, encrypted_profile, encryption_version) VALUES (?, ?, 1)',
      [customerId, Buffer.from('synthetic-aes-gcm-ciphertext')],
    );
    await db.execute(
      'INSERT INTO customer_sessions (id, customer_id, session_key_hash, expires_at) VALUES (?, ?, ?, DATE_ADD(CURRENT_TIMESTAMP(6), INTERVAL 10 MINUTE))',
      [sessionId, customerId, sessionHash],
    );
    await expectReject(
      () => db.execute(
        'INSERT INTO customer_sessions (id, customer_id, session_key_hash, expires_at) VALUES (?, ?, ?, DATE_ADD(CURRENT_TIMESTAMP(6), INTERVAL 10 MINUTE))',
        [randomUUID(), customerId, sessionHash],
      ),
      'a duplicate customer provider-session mapping',
    );

    await db.execute(
      "INSERT INTO customer_consents (customer_id, session_id, consent_type, document_version) VALUES (?, ?, 'privacy_notice', 'ci-privacy-v1')",
      [customerId, sessionId],
    );
    await db.execute(
      "INSERT INTO customer_consents (customer_id, session_id, consent_type, document_version) VALUES (?, ?, 'terms_of_service', 'ci-terms-v1')",
      [customerId, sessionId],
    );
    await expectReject(
      () => db.execute(
        "INSERT INTO customer_consents (customer_id, session_id, consent_type, document_version) VALUES (?, ?, 'privacy_notice', 'ci-privacy-v1')",
        [customerId, sessionId],
      ),
      'a duplicate accepted consent document version',
    );

    await db.execute(
      "INSERT INTO customer_security_events (customer_id, event_type, metadata_json) VALUES (?, 'customer.test.onboarding', JSON_OBJECT('source','integration-test'))",
      [customerId],
    );
    await db.execute(
      "INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json) VALUES (?, 'customer.test.onboarding', 'customer_account', ?, JSON_OBJECT('synthetic',TRUE))",
      ['customer:' + customerId, customerId],
    );

    const [[{ accountCount }]] = await db.query(
      'SELECT COUNT(*) AS accountCount FROM customer_accounts WHERE id = ? AND status = ?',
      [customerId, 'active'],
    );
    const [[{ consentCount }]] = await db.query(
      'SELECT COUNT(*) AS consentCount FROM customer_consents WHERE customer_id = ?',
      [customerId],
    );
    const [[{ eventCount }]] = await db.query(
      'SELECT COUNT(*) AS eventCount FROM customer_security_events WHERE customer_id = ?',
      [customerId],
    );
    assert.equal(Number(accountCount), 1, 'customer account must be persisted');
    assert.equal(Number(consentCount), 2, 'privacy and terms acknowledgements must be independently recorded');
    assert.equal(Number(eventCount), 1, 'customer security events must be persisted');

    await db.execute(
      'UPDATE customer_sessions SET revoked_at = CURRENT_TIMESTAMP(6) WHERE id = ? AND customer_id = ?',
      [sessionId, customerId],
    );
    const [[{ revokedCount }]] = await db.query(
      'SELECT COUNT(*) AS revokedCount FROM customer_sessions WHERE id = ? AND revoked_at IS NOT NULL',
      [sessionId],
    );
    assert.equal(Number(revokedCount), 1, 'customer sessions must support revocation');

    await db.rollback();
  } catch (error) {
    await db.rollback();
    throw error;
  }

  // Stage 6 workflow/document persistence uses synthetic data and is rolled back.
  const workflowCustomerId = randomUUID();
  const applicationId = randomUUID();
  const workflowInstanceId = randomUUID();
  await db.beginTransaction();
  try {
    await db.execute("INSERT INTO customer_accounts (id, status) VALUES (?, 'active')", [workflowCustomerId]);
    const [[formDefinition]] = await db.query(
      "SELECT id, definition_json FROM application_form_definitions WHERE form_code = 'customer-loan-application' AND active = 1 ORDER BY version_number DESC LIMIT 1",
    );
    assert.ok(formDefinition, 'an active versioned application form must be seeded');
    const [formV2Insert] = await db.execute(
      `INSERT INTO application_form_definitions (form_code, version_number, definition_json, active, created_by)
       VALUES ('customer-loan-application', 2, ?, 0, 'ci-form-author')`,
      [JSON.stringify(formDefinition.definition_json)],
    );
    const formV2Id = formV2Insert.insertId;
    await expectReject(
      () => db.execute(
        `INSERT INTO application_form_definitions (form_code, version_number, definition_json, active, created_by)
         VALUES ('customer-loan-application', 2, ?, 0, 'ci-form-author')`,
        [JSON.stringify(formDefinition.definition_json)],
      ),
      'a duplicate application form version',
    );
    await db.execute(
      "UPDATE application_form_definitions SET active = 0 WHERE form_code = 'customer-loan-application' AND active = 1",
    );
    await db.execute('UPDATE application_form_definitions SET active = 1 WHERE id = ?', [formV2Id]);
    const [[{ activeFormCount }]] = await db.query(
      "SELECT COUNT(*) AS activeFormCount FROM application_form_definitions WHERE form_code = 'customer-loan-application' AND active = 1",
    );
    assert.equal(Number(activeFormCount), 1, 'only one application form version should be active in the integration scenario');
    await db.execute(
      `INSERT INTO customer_loan_applications
        (id, customer_id, loan_product_id, product_version_id, status, requested_amount,
         currency_code, requested_duration_days, product_terms_snapshot, applicant_declaration_version,
         application_form_definition_id, application_form_snapshot, submitted_at)
       VALUES (?, ?, ?, ?, 'submitted', '250.0000', 'USD', 90, JSON_OBJECT('version',1), 'ci-declaration-v1', ?, ?, CURRENT_TIMESTAMP(6))`,
      [applicationId, workflowCustomerId, productId, version.id, formDefinition.id, JSON.stringify(formDefinition.definition_json)],
    );

    const underwritingCaseId = randomUUID();
    await db.execute(
      `INSERT INTO manual_underwriting_cases
        (id, application_id, customer_id, status, opened_by, opened_reason)
       VALUES (?, ?, ?, 'pending', 'ci-underwriting-maker', 'Synthetic independent underwriting review')`,
      [underwritingCaseId, applicationId, workflowCustomerId],
    );
    await expectReject(
      () => db.execute(
        `INSERT INTO manual_underwriting_cases
          (id, application_id, customer_id, status, opened_by, opened_reason)
         VALUES (?, ?, ?, 'pending', 'ci-underwriting-maker-2', 'Duplicate active underwriting review')`,
        [randomUUID(), applicationId, workflowCustomerId],
      ),
      'a second active manual underwriting case for the same application',
    );
    await db.execute(
      `INSERT INTO manual_underwriting_recommendations
        (id, case_id, application_id, customer_id, revision_number, reviewer_id,
         recommendation, rationale, evidence_summary)
       VALUES (?, ?, ?, ?, 1, 'ci-independent-reviewer', 'further_human_review',
         'Additional human review is required for the synthetic test case.',
         'Synthetic integration evidence summary only.')`,
      [randomUUID(), underwritingCaseId, applicationId, workflowCustomerId],
    );

    const kycCaseId = randomUUID();
    await db.execute(
      `INSERT INTO kyc_verification_cases
        (id, application_id, customer_id, status, opened_by, opened_reason, assigned_to)
       VALUES (?, ?, ?, 'pending', 'ci-reviewer', 'Synthetic KYC case for database integration', 'ci-reviewer')`,
      [kycCaseId, applicationId, workflowCustomerId],
    );
    await expectReject(
      () => db.execute(
        `INSERT INTO kyc_verification_cases
          (id, application_id, customer_id, status, opened_by, opened_reason, assigned_to)
         VALUES (?, ?, ?, 'pending', 'ci-reviewer', 'Duplicate active case must fail', 'ci-reviewer')`,
        [randomUUID(), applicationId, workflowCustomerId],
      ),
      'a second active KYC case for the same application',
    );
    await expectReject(
      () => db.execute(
        `INSERT INTO kyc_provider_attempts
          (id, case_id, provider_code, environment, outcome, safe_summary, attempted_by)
         VALUES (?, ?, 'ci-provider', 'production', 'verified', 'Must be rejected by production safety guard', 'ci-reviewer')`,
        [randomUUID(), kycCaseId],
      ),
      'a production KYC provider attempt claiming a verified outcome before provider acceptance',
    );
    await db.execute(
      `INSERT INTO kyc_verification_case_events
        (case_id, actor_type, actor_id, event_type, from_status, to_status, reason)
       VALUES (?, 'staff', 'ci-reviewer', 'case_opened', NULL, 'pending', 'Synthetic KYC integration case')`,
      [kycCaseId],
    );
    await db.execute(
      "UPDATE kyc_verification_cases SET status = 'closed_unverified' WHERE id = ?",
      [kycCaseId],
    );
    await db.execute(
      `INSERT INTO kyc_verification_cases
        (id, application_id, customer_id, status, opened_by, opened_reason, assigned_to)
       VALUES (?, ?, ?, 'pending', 'ci-reviewer-2', 'Second case after prior case closed unverified', 'ci-reviewer-2')`,
      [randomUUID(), applicationId, workflowCustomerId],
    );
    const [[workflowDefinition]] = await db.query(
      "SELECT id FROM application_workflow_definitions WHERE workflow_code = 'customer-loan-application' AND active = 1 ORDER BY version_number DESC LIMIT 1",
    );
    assert.ok(workflowDefinition, 'an active versioned application workflow must be seeded');
    await db.execute(
      'INSERT INTO application_workflow_instances (id, application_id, workflow_definition_id, current_stage) VALUES (?, ?, ?, ?)',
      [workflowInstanceId, applicationId, workflowDefinition.id, 'submitted'],
    );
    await db.execute(
      `INSERT INTO application_workflow_transitions
        (workflow_instance_id, application_id, actor_type, actor_id, from_stage, to_stage, reason)
       VALUES (?, ?, 'customer', ?, 'draft', 'submitted', 'Customer submitted application')`,
      [workflowInstanceId, applicationId, 'customer:' + workflowCustomerId],
    );
    await db.execute(
      `INSERT INTO application_workflow_transitions
        (workflow_instance_id, application_id, actor_type, actor_id, from_stage, to_stage, reason)
       VALUES (?, ?, 'staff', 'ci-reviewer', 'submitted', 'under_review', 'Integration review assignment')`,
      [workflowInstanceId, applicationId],
    );
    await db.execute(
      `INSERT INTO application_form_responses
        (id, application_id, customer_id, form_definition_id, response_version, encrypted_response, encryption_version)
       VALUES (?, ?, ?, ?, 1, ?, 1)`,
      [randomUUID(), applicationId, workflowCustomerId, formDefinition.id, Buffer.from('synthetic-encrypted-form-response')],
    );
    await expectReject(
      () => db.execute(
        `INSERT INTO application_form_responses
          (id, application_id, customer_id, form_definition_id, response_version, encrypted_response, encryption_version)
         VALUES (?, ?, ?, ?, 1, ?, 1)`,
        [randomUUID(), applicationId, workflowCustomerId, formDefinition.id, Buffer.from('duplicate-response-version')],
      ),
      'a duplicate immutable application form response version',
    );
    await expectReject(
      () => db.execute(
        `INSERT INTO application_form_responses
          (id, application_id, customer_id, form_definition_id, response_version, encrypted_response, encryption_version)
         VALUES (?, ?, ?, ?, 2, ?, 1)`,
        [randomUUID(), applicationId, workflowCustomerId, formV2Id, Buffer.from('wrong-form-version')],
      ),
      'a response tied to a form version other than the application snapshot',
    );
    const documentId = randomUUID();
    await db.execute(
      `INSERT INTO application_document_requests
        (id, application_id, customer_id, document_code, title, instructions, required, requested_by)
       VALUES (?, ?, ?, 'proof_of_address', 'Proof of address', 'Provide an accepted recent address document', 1, 'ci-reviewer')`,
      [documentId, applicationId, workflowCustomerId],
    );
    await db.execute(
      `INSERT INTO application_document_request_events
        (document_request_id, actor_type, actor_id, event_type, reason)
       VALUES (?, 'staff', 'ci-reviewer', 'document.requested', 'Required to complete application review')`,
      [documentId],
    );
    const documentSubmissionId = randomUUID();
    await db.execute(
      `INSERT INTO application_document_submissions
        (id, document_request_id, application_id, customer_id, revision_number, storage_key,
         original_filename, mime_type, size_bytes, sha256, upload_status, scan_status, review_status, upload_expires_at)
       VALUES (?, ?, ?, ?, 1, ?, 'proof-of-address.pdf', 'application/pdf', 250000, ?, 'pending_upload', 'pending', 'pending', DATE_ADD(CURRENT_TIMESTAMP(6), INTERVAL 10 MINUTE))`,
      [documentSubmissionId, documentId, applicationId, workflowCustomerId,
        `customers/${workflowCustomerId}/applications/${applicationId}/documents/${documentId}/${documentSubmissionId}`,
        'a'.repeat(64)],
    );
    await expectReject(
      () => db.execute(
        `INSERT INTO application_document_submissions
          (id, document_request_id, application_id, customer_id, revision_number, storage_key,
           original_filename, mime_type, size_bytes)
         VALUES (?, ?, ?, ?, 2, 'oversized-document-key', 'too-large.pdf', 'application/pdf', 11534336)`,
        [randomUUID(), documentId, applicationId, workflowCustomerId],
      ),
      'an oversized document submission',
    );
    await expectReject(
      () => db.execute(
        `INSERT INTO application_document_submissions
          (id, document_request_id, application_id, customer_id, revision_number, storage_key,
           original_filename, mime_type, size_bytes)
         VALUES (?, ?, ?, ?, 2, 'unsupported-document-key', 'script.exe', 'application/x-msdownload', 250000)`,
        [randomUUID(), documentId, applicationId, workflowCustomerId],
      ),
      'an unsupported document MIME type',
    );
    await expectReject(
      () => db.execute(
        `INSERT INTO application_document_submissions
          (id, document_request_id, application_id, customer_id, revision_number, storage_key,
           original_filename, mime_type, size_bytes, sha256)
         VALUES (?, ?, ?, ?, 2, 'invalid-checksum-key', 'proof.pdf', 'application/pdf', 250000, 'not-a-sha256')`,
        [randomUUID(), documentId, applicationId, workflowCustomerId],
      ),
      'an invalid document checksum',
    );
    await db.execute(
      "UPDATE application_document_requests SET status = 'uploaded_pending_scan' WHERE id = ?",
      [documentId],
    );
    await db.execute(
      `INSERT INTO application_document_submission_events
        (submission_id, actor_type, actor_id, event_type, reason)
       VALUES (?, 'customer', ?, 'document.uploaded_scan_pending', 'Upload metadata verified; scan pending')`,
      [documentSubmissionId, 'customer:' + workflowCustomerId],
    );
    await expectReject(
      () => db.execute(
        `INSERT INTO application_document_submissions
          (id, document_request_id, application_id, customer_id, revision_number, storage_key,
           original_filename, mime_type, size_bytes)
         VALUES (?, ?, ?, ?, 2, 'wrong-owner-key', 'proof.pdf', 'application/pdf', 250000)`,
        [randomUUID(), documentId, applicationId, randomUUID()],
      ),
      'a document submission attached to another customer',
    );
    const [workflowV2Insert] = await db.execute(
      `INSERT INTO application_workflow_definitions (workflow_code, version_number, definition_json, active, created_by)
       SELECT workflow_code, 2, definition_json, 0, 'ci-workflow-author'
         FROM application_workflow_definitions WHERE id = ?`,
      [workflowDefinition.id],
    );
    const workflowV2Id = workflowV2Insert.insertId;
    await expectReject(
      () => db.execute(
        `INSERT INTO application_workflow_definitions (workflow_code, version_number, definition_json, active, created_by)
         SELECT workflow_code, 2, definition_json, 0, 'ci-workflow-author'
           FROM application_workflow_definitions WHERE id = ?`,
        [workflowDefinition.id],
      ),
      'a duplicate application workflow version',
    );
    await db.execute(
      "UPDATE application_workflow_definitions SET active = 0 WHERE workflow_code = 'customer-loan-application' AND active = 1",
    );
    await db.execute('UPDATE application_workflow_definitions SET active = 1 WHERE id = ?', [workflowV2Id]);
    const [[{ activeWorkflowCount }]] = await db.query(
      "SELECT COUNT(*) AS activeWorkflowCount FROM application_workflow_definitions WHERE workflow_code = 'customer-loan-application' AND active = 1",
    );
    const [[{ pinnedWorkflowCount }]] = await db.query(
      'SELECT COUNT(*) AS pinnedWorkflowCount FROM application_workflow_instances WHERE application_id = ? AND workflow_definition_id = ?',
      [applicationId, workflowDefinition.id],
    );
    assert.equal(Number(activeWorkflowCount), 1, 'only one workflow version should be active in the integration scenario');
    assert.equal(Number(pinnedWorkflowCount), 1, 'existing applications must remain pinned to their original workflow version');

    const [[{ workflowCount }]] = await db.query(
      'SELECT COUNT(*) AS workflowCount FROM application_workflow_instances WHERE application_id = ?',
      [applicationId],
    );
    const [[{ transitionCount }]] = await db.query(
      'SELECT COUNT(*) AS transitionCount FROM application_workflow_transitions WHERE application_id = ?',
      [applicationId],
    );
    const [[{ documentCount }]] = await db.query(
      'SELECT COUNT(*) AS documentCount FROM application_document_requests WHERE application_id = ? AND customer_id = ?',
      [applicationId, workflowCustomerId],
    );
    assert.equal(Number(workflowCount), 1, 'each application must have one workflow instance');
    assert.equal(Number(transitionCount), 2, 'customer submission and staff review transitions must persist');
    assert.equal(Number(documentCount), 1, 'document requests must be scoped to the owning customer');
    await expectReject(
      () => db.execute(
        `INSERT INTO application_document_requests
          (id, application_id, customer_id, document_code, title, instructions, requested_by)
         VALUES (?, ?, ?, 'wrong_owner_doc', 'Wrong owner', 'This must not attach to another customer', 'ci-reviewer')`,
        [randomUUID(), applicationId, randomUUID()],
      ),
      'a document request attached to a different customer',
    );
    await expectReject(
      () => db.execute(
        'INSERT INTO application_workflow_instances (id, application_id, workflow_definition_id, current_stage) VALUES (?, ?, ?, ?)',
        [randomUUID(), applicationId, workflowDefinition.id, 'submitted'],
      ),
      'a second workflow instance for the same application',
    );
  } finally {
    await db.rollback();
  }

  console.log('MySQL 8.4 integration checks passed: catalogue seed, disabled corridors, product approval constraints, rollback, customer identity/session/consent history, versioned workflow/form definitions, active-version switching, immutable workflow/form snapshots, encrypted form response versions, transitions, customer-owned document request/submission constraints, scan-gated document metadata and KYC active-case/provider safety constraints and manual underwriting single-active-case/non-approval recommendation constraints.');
} finally {
  await db.end();
}
