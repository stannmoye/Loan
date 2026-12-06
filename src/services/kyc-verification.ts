import { randomUUID } from 'node:crypto';
import type { RowDataPacket } from 'mysql2/promise';
import { pool } from '../db/pool.js';
import type { KycCaseStatus } from '../domain/kyc-verification.js';
import { validateKycCaseTransition } from '../domain/kyc-verification.js';

export class KycVerificationError extends Error {
  readonly statusCode: number;
  constructor(message: string, statusCode = 409) {
    super(message);
    this.name = 'KycVerificationError';
    this.statusCode = statusCode;
  }
}

export async function listKycVerificationCases(limit: number, status?: KycCaseStatus) {
  const [rows] = await pool.execute<RowDataPacket[]>(
    \`SELECT c.id, c.application_id, c.customer_id, c.status, c.opened_by,
            c.opened_reason, c.assigned_to, c.opened_at, c.updated_at,
            a.status AS application_status, a.submitted_at
       FROM kyc_verification_cases c
       JOIN customer_loan_applications a ON a.id = c.application_id
      WHERE (? IS NULL OR c.status = ?)
      ORDER BY c.opened_at ASC, c.id ASC
      LIMIT ?\`,
    [status ?? null, status ?? null, limit],
  );
  return rows;
}

export async function getKycVerificationCase(caseId: string) {
  const [rows] = await pool.execute<RowDataPacket[]>(
    \`SELECT c.id, c.application_id, c.customer_id, c.status, c.opened_by,
            c.opened_reason, c.assigned_to, c.opened_at, c.updated_at,
            a.status AS application_status, a.submitted_at
       FROM kyc_verification_cases c
       JOIN customer_loan_applications a ON a.id = c.application_id
      WHERE c.id = ? LIMIT 1\`,
    [caseId],
  );
  if (!rows[0]) throw new KycVerificationError('Verification case not found', 404);
  const [events] = await pool.execute<RowDataPacket[]>(
    \`SELECT actor_type, actor_id, event_type, from_status, to_status, reason, created_at
       FROM kyc_verification_case_events WHERE case_id = ?
      ORDER BY created_at ASC, id ASC\`,
    [caseId],
  );
  const [attempts] = await pool.execute<RowDataPacket[]>(
    \`SELECT id, provider_code, environment, outcome, provider_reference_hash,
            result_code, safe_summary, attempted_by, attempted_at
       FROM kyc_provider_attempts WHERE case_id = ?
      ORDER BY attempted_at ASC, id ASC\`,
    [caseId],
  );
  return { ...rows[0], events, providerAttempts: attempts };
}

export async function openKycVerificationCase(applicationId: string, actorId: string, reason: string) {
  const connection = await pool.getConnection();
  const caseId = randomUUID();
  try {
    await connection.beginTransaction();
    const [applications] = await connection.execute<RowDataPacket[]>(
      \`SELECT id, customer_id, status FROM customer_loan_applications
        WHERE id = ? FOR UPDATE\`,
      [applicationId],
    );
    if (!applications[0]) throw new KycVerificationError('Application not found', 404);
    if (!['submitted', 'under_review', 'awaiting_documents'].includes(String(applications[0].status))) {
      throw new KycVerificationError('Only submitted applications can enter verification review', 409);
    }
    await connection.execute(
      \`INSERT INTO kyc_verification_cases
        (id, application_id, customer_id, status, opened_by, opened_reason, assigned_to)
       VALUES (?, ?, ?, 'pending', ?, ?, ?)\`,
      [caseId, applicationId, applications[0].customer_id, actorId, reason, actorId],
    );
    await connection.execute(
      \`INSERT INTO kyc_verification_case_events
        (case_id, actor_type, actor_id, event_type, from_status, to_status, reason)
       VALUES (?, 'staff', ?, 'case_opened', NULL, 'pending', ?)\`,
      [caseId, actorId, reason],
    );
    await connection.execute(
      \`INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json)
       VALUES (?, 'staff.kyc.case_opened', 'kyc_verification_case', ?, JSON_OBJECT('applicationId', ?, 'reason', ?))\`,
      [actorId, caseId, applicationId, reason],
    );
    await connection.commit();
    return getKycVerificationCase(caseId);
  } catch (error) {
    await connection.rollback();
    if ((error as { code?: string }).code === 'ER_DUP_ENTRY') {
      throw new KycVerificationError('An active verification case already exists for this application', 409);
    }
    throw error;
  } finally {
    connection.release();
  }
}

export async function transitionKycVerificationCase(
  caseId: string,
  actorId: string,
  toStatus: KycCaseStatus,
  reason: string,
) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<RowDataPacket[]>(
      'SELECT id, application_id, status FROM kyc_verification_cases WHERE id = ? FOR UPDATE',
      [caseId],
    );
    if (!rows[0]) throw new KycVerificationError('Verification case not found', 404);
    const from = String(rows[0].status) as KycCaseStatus;
    if (!validateKycCaseTransition(from, toStatus)) {
      throw new KycVerificationError(\`Verification case cannot move from \${from} to \${toStatus}\`, 409);
    }
    await connection.execute(
      'UPDATE kyc_verification_cases SET status = ?, assigned_to = ? WHERE id = ?',
      [toStatus, actorId, caseId],
    );
    await connection.execute(
      \`INSERT INTO kyc_verification_case_events
        (case_id, actor_type, actor_id, event_type, from_status, to_status, reason)
       VALUES (?, 'staff', ?, 'case_status_changed', ?, ?, ?)\`,
      [caseId, actorId, from, toStatus, reason],
    );
    await connection.execute(
      \`INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json)
       VALUES (?, 'staff.kyc.case_status_changed', 'kyc_verification_case', ?, JSON_OBJECT('from', ?, 'to', ?, 'reason', ?))\`,
      [actorId, caseId, from, toStatus, reason],
    );
    await connection.commit();
    return getKycVerificationCase(caseId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
