import { randomUUID } from 'node:crypto';
import type { RowDataPacket } from 'mysql2/promise';
import { pool } from '../db/pool.js';
import type { UnderwritingCaseStatus } from '../domain/manual-underwriting.js';
import { validateUnderwritingCaseTransition } from '../domain/manual-underwriting.js';

export class ManualUnderwritingError extends Error {
  readonly statusCode: number;
  constructor(message: string, statusCode = 409) {
    super(message);
    this.name = 'ManualUnderwritingError';
    this.statusCode = statusCode;
  }
}

export async function listManualUnderwritingCases(limit: number, status?: UnderwritingCaseStatus) {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT c.id, c.application_id, c.customer_id, c.status, c.opened_by,
            c.opened_reason, c.assigned_to, c.opened_at, c.updated_at,
            a.status AS application_status, a.submitted_at
       FROM manual_underwriting_cases c
       JOIN customer_loan_applications a ON a.id = c.application_id
      WHERE (? IS NULL OR c.status = ?)
      ORDER BY c.opened_at ASC, c.id ASC
      LIMIT ?`,
    [status ?? null, status ?? null, limit],
  );
  return rows;
}

export async function getManualUnderwritingCase(caseId: string) {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT c.id, c.application_id, c.customer_id, c.status, c.opened_by,
            c.opened_reason, c.assigned_to, c.opened_at, c.updated_at,
            a.status AS application_status, a.submitted_at
       FROM manual_underwriting_cases c
       JOIN customer_loan_applications a ON a.id = c.application_id
      WHERE c.id = ? LIMIT 1`,
    [caseId],
  );
  if (!rows[0]) throw new ManualUnderwritingError('Underwriting case not found', 404);
  const [events] = await pool.execute<RowDataPacket[]>(
    `SELECT actor_id, event_type, from_status, to_status, reason, created_at
       FROM manual_underwriting_case_events WHERE case_id = ?
      ORDER BY created_at ASC, id ASC`,
    [caseId],
  );
  const [recommendations] = await pool.execute<RowDataPacket[]>(
    `SELECT id, revision_number, reviewer_id, recommendation, rationale,
            evidence_summary, created_at
       FROM manual_underwriting_recommendations WHERE case_id = ?
      ORDER BY revision_number ASC`,
    [caseId],
  );
  return { ...rows[0], events, recommendations };
}

export async function openManualUnderwritingCase(applicationId: string, actorId: string, reason: string) {
  const connection = await pool.getConnection();
  const caseId = randomUUID();
  try {
    await connection.beginTransaction();
    const [applications] = await connection.execute<RowDataPacket[]>(
      'SELECT id, customer_id, status FROM customer_loan_applications WHERE id = ? FOR UPDATE',
      [applicationId],
    );
    if (!applications[0]) throw new ManualUnderwritingError('Application not found', 404);
    if (!['submitted', 'under_review', 'awaiting_documents'].includes(String(applications[0].status))) {
      throw new ManualUnderwritingError('Only submitted applications can enter manual underwriting review', 409);
    }
    await connection.execute(
      `INSERT INTO manual_underwriting_cases
        (id, application_id, customer_id, status, opened_by, opened_reason)
       VALUES (?, ?, ?, 'pending', ?, ?)`,
      [caseId, applicationId, applications[0].customer_id, actorId, reason],
    );
    await connection.execute(
      `INSERT INTO manual_underwriting_case_events
        (case_id, actor_id, event_type, from_status, to_status, reason)
       VALUES (?, ?, 'case_opened', NULL, 'pending', ?)`,
      [caseId, actorId, reason],
    );
    await connection.execute(
      `INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json)
       VALUES (?, 'staff.underwriting.case_opened', 'manual_underwriting_case', ?, JSON_OBJECT('applicationId', ?, 'reason', ?))`,
      [actorId, caseId, applicationId, reason],
    );
    await connection.commit();
    return getManualUnderwritingCase(caseId);
  } catch (error) {
    await connection.rollback();
    if ((error as { code?: string }).code === 'ER_DUP_ENTRY') {
      throw new ManualUnderwritingError('An active manual underwriting case already exists for this application', 409);
    }
    throw error;
  } finally {
    connection.release();
  }
}

export async function transitionManualUnderwritingCase(
  caseId: string,
  actorId: string,
  toStatus: UnderwritingCaseStatus,
  reason: string,
) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<RowDataPacket[]>(
      'SELECT id, status, opened_by FROM manual_underwriting_cases WHERE id = ? FOR UPDATE',
      [caseId],
    );
    if (!rows[0]) throw new ManualUnderwritingError('Underwriting case not found', 404);
    const from = String(rows[0].status) as UnderwritingCaseStatus;
    if (toStatus === 'in_review' && String(rows[0].opened_by) === actorId) {
      throw new ManualUnderwritingError('The case author cannot assign themselves as the independent reviewer', 403);
    }
    if (!validateUnderwritingCaseTransition(from, toStatus)) {
      throw new ManualUnderwritingError(`Underwriting case cannot move from ${from} to ${toStatus}`, 409);
    }
    await connection.execute(
      'UPDATE manual_underwriting_cases SET status = ?, assigned_to = ? WHERE id = ?',
      [toStatus, actorId, caseId],
    );
    await connection.execute(
      `INSERT INTO manual_underwriting_case_events
        (case_id, actor_id, event_type, from_status, to_status, reason)
       VALUES (?, ?, 'case_status_changed', ?, ?, ?)`,
      [caseId, actorId, from, toStatus, reason],
    );
    await connection.execute(
      `INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json)
       VALUES (?, 'staff.underwriting.case_status_changed', 'manual_underwriting_case', ?, JSON_OBJECT('from', ?, 'to', ?, 'reason', ?))`,
      [actorId, caseId, from, toStatus, reason],
    );
    await connection.commit();
    return getManualUnderwritingCase(caseId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function recordManualUnderwritingRecommendation(
  caseId: string,
  actorId: string,
  input: { recommendation: 'further_human_review' | 'request_information' | 'escalate' | 'no_recommendation'; rationale: string; evidenceSummary: string },
) {
  const connection = await pool.getConnection();
  const recommendationId = randomUUID();
  try {
    await connection.beginTransaction();
    const [cases] = await connection.execute<RowDataPacket[]>(
      'SELECT id, application_id, customer_id, status, opened_by, assigned_to FROM manual_underwriting_cases WHERE id = ? FOR UPDATE',
      [caseId],
    );
    if (!cases[0]) throw new ManualUnderwritingError('Underwriting case not found', 404);
    if (String(cases[0].status) !== 'in_review') {
      throw new ManualUnderwritingError('A recommendation can only be recorded while the case is in review', 409);
    }
    if (String(cases[0].opened_by) === actorId) {
      throw new ManualUnderwritingError('The case author cannot record the underwriting recommendation; an independent reviewer is required', 403);
    }
    if (String(cases[0].assigned_to ?? '') !== actorId) {
      throw new ManualUnderwritingError('Only the reviewer assigned to this case can record its recommendation', 403);
    }
    const [versions] = await connection.execute<RowDataPacket[]>(
      'SELECT COALESCE(MAX(revision_number), 0) AS latest_revision FROM manual_underwriting_recommendations WHERE case_id = ?',
      [caseId],
    );
    const revision = Number(versions[0]?.latest_revision ?? 0) + 1;
    await connection.execute(
      `INSERT INTO manual_underwriting_recommendations
        (id, case_id, application_id, customer_id, revision_number, reviewer_id,
         recommendation, rationale, evidence_summary)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [recommendationId, caseId, cases[0].application_id, cases[0].customer_id, revision,
        actorId, input.recommendation, input.rationale, input.evidenceSummary],
    );
    await connection.execute(
      `INSERT INTO manual_underwriting_case_events
        (case_id, actor_id, event_type, from_status, to_status, reason)
       VALUES (?, ?, 'recommendation_recorded', 'in_review', 'in_review', ?)`,
      [caseId, actorId, input.rationale],
    );
    await connection.execute(
      `INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json)
       VALUES (?, 'staff.underwriting.recommendation_recorded', 'manual_underwriting_case', ?, JSON_OBJECT('revision', ?, 'recommendation', ?))`,
      [actorId, caseId, revision, input.recommendation],
    );
    await connection.commit();
    return { id: recommendationId, caseId, revision, reviewerId: actorId, ...input };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
