import { createHash, randomUUID } from 'node:crypto';
import type { RowDataPacket } from 'mysql2/promise';
import { pool } from '../db/pool.js';
import type { CreateVerificationCaseInput, VerificationProvider, VerificationProviderRequest, VerificationReviewInput } from '../domain/application-verification.js';
import { unavailableVerificationProvider } from '../domain/application-verification.js';

export class ApplicationVerificationError extends Error {
  readonly statusCode: number;
  constructor(message: string, statusCode = 409) {
    super(message); this.name = 'ApplicationVerificationError'; this.statusCode = statusCode;
  }
}

export function assertIndependentVerificationReviewer(caseCreatorId: string, reviewerId: string): void {
  if (caseCreatorId === reviewerId) {
    throw new ApplicationVerificationError('The case creator cannot review their own verification case', 403);
  }
}


export async function createApplicationVerificationCase(applicationId: string, actorId: string, input: CreateVerificationCaseInput) {
  const connection = await pool.getConnection();
  const caseId = randomUUID();
  try {
    await connection.beginTransaction();
    const [apps] = await connection.execute<RowDataPacket[]>('SELECT id, customer_id, status FROM customer_loan_applications WHERE id = ? FOR UPDATE', [applicationId]);
    const app = apps[0];
    if (!app) throw new ApplicationVerificationError('Application not found', 404);
    if (!['submitted', 'under_review', 'awaiting_documents'].includes(String(app.status))) throw new ApplicationVerificationError('Application is not eligible for verification review');
    if (input.verificationType === 'document_authenticity') {
      const [docs] = await connection.execute<RowDataPacket[]>(
        "SELECT id FROM application_document_submissions WHERE id = ? AND application_id = ? AND customer_id = ? AND upload_status = 'uploaded' AND scan_status = 'clean' LIMIT 1 FOR UPDATE",
        [input.documentSubmissionId, applicationId, app.customer_id],
      );
      if (!docs[0]) throw new ApplicationVerificationError('A malware-clean uploaded document belonging to this application is required');
    }
    await connection.execute(
      "INSERT INTO application_verification_cases (id, application_id, customer_id, verification_type, status, source, document_submission_id, case_reason, created_by) VALUES (?, ?, ?, ?, 'open', 'manual', ?, ?, ?)",
      [caseId, applicationId, app.customer_id, input.verificationType, input.documentSubmissionId ?? null, input.reason, actorId],
    );
    await connection.execute(
      "INSERT INTO application_verification_case_events (verification_case_id, actor_type, actor_id, event_type, reason, metadata_json) VALUES (?, 'staff', ?, 'verification.case_created', ?, JSON_OBJECT('verificationType', ?, 'source', 'manual'))",
      [caseId, actorId, input.reason, input.verificationType],
    );
    await connection.execute(
      "INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json) VALUES (?, 'staff.verification.case_created', 'application_verification_case', ?, JSON_OBJECT('applicationId', ?, 'verificationType', ?))",
      [actorId, caseId, applicationId, input.verificationType],
    );
    await connection.commit();
    return { id: caseId, applicationId, verificationType: input.verificationType, status: 'open' as const };
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}

export async function listApplicationVerificationCases(input: { limit: number; status?: string | undefined; verificationType?: string | undefined }) {
  const filters: string[] = [];
  const values: (string | number)[] = [];
  if (input.status) { filters.push('c.status = ?'); values.push(input.status); }
  if (input.verificationType) { filters.push('c.verification_type = ?'); values.push(input.verificationType); }
  const where = filters.length ? 'WHERE ' + filters.join(' AND ') : '';
  const [rows] = await pool.execute<RowDataPacket[]>(
    'SELECT c.id, c.application_id, c.customer_id, c.verification_type, c.status, c.source, c.document_submission_id, c.case_reason, c.created_by, c.reviewed_by, c.reviewed_at, c.decision_reason, c.created_at, c.updated_at FROM application_verification_cases c ' + where + " ORDER BY CASE c.status WHEN 'open' THEN 0 WHEN 'provider_unavailable' THEN 1 WHEN 'requires_manual_review' THEN 2 WHEN 'needs_more_information' THEN 3 ELSE 4 END, c.created_at, c.id LIMIT ?",
    [...values, input.limit],
  );
  return rows;
}

export async function getApplicationVerificationCase(caseId: string) {
  const [cases] = await pool.execute<RowDataPacket[]>(
    'SELECT id, application_id, customer_id, verification_type, status, source, document_submission_id, case_reason, created_by, reviewed_by, reviewed_at, decision_reason, created_at, updated_at FROM application_verification_cases WHERE id = ? LIMIT 1',
    [caseId],
  );
  if (!cases[0]) throw new ApplicationVerificationError('Verification case not found', 404);
  const [providerResults] = await pool.execute<RowDataPacket[]>(
    'SELECT id, provider_code, provider_environment, provider_reference, outcome, result_code, result_summary, result_digest, received_at, created_at FROM application_verification_provider_results WHERE verification_case_id = ? ORDER BY created_at, id',
    [caseId],
  );
  const [reviews] = await pool.execute<RowDataPacket[]>(
    'SELECT id, reviewer_id, decision, reason, created_at FROM application_verification_reviews WHERE verification_case_id = ? ORDER BY created_at, id',
    [caseId],
  );
  return { ...cases[0], providerResults, reviews };
}

export async function runApplicationVerificationProviderCheck(
  caseId: string, actorId: string, provider: VerificationProvider = unavailableVerificationProvider,
) {
  const [rows] = await pool.execute<RowDataPacket[]>(
    'SELECT id, application_id, customer_id, verification_type, status, document_submission_id FROM application_verification_cases WHERE id = ? LIMIT 1',
    [caseId],
  );
  const row = rows[0];
  if (!row) throw new ApplicationVerificationError('Verification case not found', 404);
  if (['manual_verified', 'manual_rejected', 'closed'].includes(String(row.status))) throw new ApplicationVerificationError('A terminal verification case cannot be sent to a provider');
  const request: VerificationProviderRequest = {
    caseId, applicationId: String(row.application_id), customerId: String(row.customer_id),
    verificationType: String(row.verification_type) as VerificationProviderRequest['verificationType'],
    ...(row.document_submission_id ? { documentSubmissionId: String(row.document_submission_id) } : {}),
  };
  // Provider calls occur outside transactions. No raw identity payload or document bytes are passed.
  const controller = new AbortController();
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const timeoutResult = new Promise<never>((_resolve, reject) => {
    timeout = setTimeout(() => {
      controller.abort();
      reject(new ApplicationVerificationError('Verification provider timed out', 504));
    }, 15_000);
  });
  let result: Awaited<ReturnType<VerificationProvider['verify']>>;
  try {
    result = await Promise.race([provider.verify({ ...request, signal: controller.signal }), timeoutResult]);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
  if (!/^[a-z0-9][a-z0-9_-]{1,79}$/i.test(result.providerCode) ||
      !/^[a-z0-9][a-z0-9_.-]{1,99}$/i.test(result.resultCode) ||
      !['unconfigured', 'sandbox', 'production'].includes(result.environment) ||
      !['verified', 'not_verified', 'inconclusive', 'unavailable'].includes(result.outcome) ||
      (result.resultDigest !== undefined && !/^[a-fA-F0-9]{64}$/.test(result.resultDigest)) ||
      (result.providerReference !== undefined && !/^[a-zA-Z0-9._:-]{1,160}$/.test(result.providerReference)) ||
      (result.receivedAt !== undefined && !Number.isFinite(new Date(result.receivedAt).getTime()))) {
    throw new ApplicationVerificationError('Verification provider returned invalid result metadata', 502);
  }
  // Store only a server-authored, non-sensitive summary. Provider references are
  // hashed so external correlation IDs cannot accidentally expose customer data.
  const connection = await pool.getConnection();
  const resultId = randomUUID();
  const nextStatus = result.outcome === 'unavailable' ? 'provider_unavailable' : 'requires_manual_review';
  const safeSummary = result.outcome === 'verified' ? 'Provider reported a positive match; human review is still required.'
    : result.outcome === 'not_verified' ? 'Provider reported no match; human review is still required.'
    : result.outcome === 'inconclusive' ? 'Provider result was inconclusive; human review is required.'
    : 'Provider was unavailable; no verification was performed.';
  try {
    await connection.beginTransaction();
    const [locked] = await connection.execute<RowDataPacket[]>('SELECT status FROM application_verification_cases WHERE id = ? FOR UPDATE', [caseId]);
    if (!locked[0] || ['manual_verified', 'manual_rejected', 'closed'].includes(String(locked[0].status))) throw new ApplicationVerificationError('Verification case changed while the provider check was running');
    await connection.execute(
      'INSERT INTO application_verification_provider_results (id, verification_case_id, provider_code, provider_environment, provider_reference, outcome, result_code, result_summary, result_digest, received_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [resultId, caseId, result.providerCode, result.environment, result.providerReference ? createHash('sha256').update(result.providerReference).digest('hex') : null, result.outcome, result.resultCode, safeSummary, result.resultDigest ?? null, result.receivedAt ? new Date(result.receivedAt) : null],
    );
    await connection.execute("UPDATE application_verification_cases SET status = ?, source = 'provider' WHERE id = ?", [nextStatus, caseId]);
    await connection.execute(
      "INSERT INTO application_verification_case_events (verification_case_id, actor_type, actor_id, event_type, reason, metadata_json) VALUES (?, 'provider', ?, 'verification.provider_result_recorded', ?, JSON_OBJECT('providerCode', ?, 'environment', ?, 'outcome', ?, 'resultCode', ?))",
      [caseId, result.providerCode, safeSummary, result.providerCode, result.environment, result.outcome, result.resultCode],
    );
    await connection.execute(
      "INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json) VALUES (?, 'staff.verification.provider_check_recorded', 'application_verification_case', ?, JSON_OBJECT('providerCode', ?, 'environment', ?, 'outcome', ?))",
      [actorId, caseId, result.providerCode, result.environment, result.outcome],
    );
    await connection.commit();
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
  return { resultId, caseId, outcome: result.outcome, status: nextStatus };
}

export async function reviewApplicationVerificationCase(caseId: string, actorId: string, input: VerificationReviewInput) {
  const connection = await pool.getConnection();
  const reviewId = randomUUID();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<RowDataPacket[]>(
      'SELECT id, application_id, customer_id, verification_type, status, created_by, document_submission_id FROM application_verification_cases WHERE id = ? FOR UPDATE',
      [caseId],
    );
    const item = rows[0];
    if (!item) throw new ApplicationVerificationError('Verification case not found', 404);
    assertIndependentVerificationReviewer(String(item.created_by), actorId);
    if (!['open', 'provider_unavailable', 'requires_manual_review', 'needs_more_information'].includes(String(item.status))) throw new ApplicationVerificationError('This verification case is not awaiting a human review');
    if (item.verification_type === 'document_authenticity') {
      const [docs] = await connection.execute<RowDataPacket[]>(
        "SELECT id FROM application_document_submissions WHERE id = ? AND application_id = ? AND customer_id = ? AND upload_status = 'uploaded' AND scan_status = 'clean' LIMIT 1 FOR UPDATE",
        [item.document_submission_id, item.application_id, item.customer_id],
      );
      if (!docs[0]) throw new ApplicationVerificationError('The source document is no longer eligible for authenticity review');
    }
    const status = input.decision === 'verified' ? 'manual_verified'
      : input.decision === 'rejected' ? 'manual_rejected'
      : input.decision === 'needs_more_information' ? 'needs_more_information' : 'requires_manual_review';
    await connection.execute(
      'INSERT INTO application_verification_reviews (id, verification_case_id, reviewer_id, decision, reason) VALUES (?, ?, ?, ?, ?)',
      [reviewId, caseId, actorId, input.decision, input.reason],
    );
    await connection.execute(
      'UPDATE application_verification_cases SET status = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP(6), decision_reason = ? WHERE id = ?',
      [status, actorId, input.reason, caseId],
    );
    await connection.execute(
      "INSERT INTO application_verification_case_events (verification_case_id, actor_type, actor_id, event_type, reason, metadata_json) VALUES (?, 'staff', ?, 'verification.manual_review_recorded', ?, JSON_OBJECT('decision', ?))",
      [caseId, actorId, input.reason, input.decision],
    );
    await connection.execute(
      "INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json) VALUES (?, 'staff.verification.manual_review_recorded', 'application_verification_case', ?, JSON_OBJECT('applicationId', ?, 'decision', ?))",
      [actorId, caseId, item.application_id, input.decision],
    );
    await connection.commit();
    return { reviewId, caseId, decision: input.decision, status };
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}
