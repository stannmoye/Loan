import type { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { pool } from '../db/pool.js';
import { canStaffTransitionApplication, type StaffApplicationStatus } from '../domain/staff-customer-applications.js';
import type { StaffApplicationDocumentRequest } from '../domain/application-documents.js';
import { randomUUID } from 'node:crypto';

export class StaffApplicationError extends Error {
  readonly statusCode: number;
  constructor(message: string, statusCode = 409) {
    super(message);
    this.name = 'StaffApplicationError';
    this.statusCode = statusCode;
  }
}

function parseJson(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  try { return JSON.parse(value); } catch { return null; }
}

export async function listStaffApplicationQueue(status: string | undefined, limit: number) {
  const where = status ? 'WHERE a.status = ?' : "WHERE a.status IN ('submitted','under_review','awaiting_documents')";
  const params = status ? [status, limit] : [limit];
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT a.id, a.customer_id, a.status, a.requested_amount, a.currency_code,
            a.requested_duration_days, a.submitted_at, a.created_at,
            p.code AS product_code, p.name AS product_name
       FROM customer_loan_applications a
       JOIN loan_products p ON p.id = a.loan_product_id
       ${where}
      ORDER BY COALESCE(a.submitted_at, a.created_at) ASC, a.id ASC
      LIMIT ?`, params);
  return rows;
}

export async function getStaffApplication(applicationId: string) {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT a.id, a.customer_id, a.loan_product_id, a.product_version_id, a.status,
            a.requested_amount, a.currency_code, a.requested_duration_days,
            a.product_terms_snapshot, a.applicant_declaration_version,
            a.submitted_at, a.decided_at, a.created_at, a.updated_at,
            p.code AS product_code, p.name AS product_name
       FROM customer_loan_applications a
       JOIN loan_products p ON p.id = a.loan_product_id
      WHERE a.id = ? LIMIT 1`, [applicationId]);
  if (!rows[0]) throw new StaffApplicationError('Application not found', 404);
  const [events] = await pool.execute<RowDataPacket[]>(
    `SELECT actor_type, actor_id, event_type, from_status, to_status, metadata_json, created_at
       FROM customer_loan_application_events
      WHERE application_id = ? ORDER BY created_at ASC, id ASC`, [applicationId]);
  const [documents] = await pool.execute<RowDataPacket[]>(
    `SELECT id, document_type, title, instructions, status, requested_by, requested_at,
            reviewed_by, reviewed_at, review_reason, created_at, updated_at
       FROM customer_application_document_requests
      WHERE application_id = ? ORDER BY created_at ASC, id ASC`, [applicationId]);
  const [uploadedDocuments] = await pool.execute<RowDataPacket[]>(
    `SELECT id, document_request_id, customer_id, original_filename, content_type, size_bytes, sha256, status, uploaded_at
       FROM customer_application_document_uploads
      WHERE application_id = ? ORDER BY uploaded_at ASC, id ASC`, [applicationId]);
  return { ...rows[0], product_terms_snapshot: parseJson(rows[0].product_terms_snapshot),
    timeline: events.map(event => ({ ...event, metadata: parseJson(event.metadata_json) })), documents, uploadedDocuments };
}

export async function transitionStaffApplication(applicationId: string, staffId: string,
  status: StaffApplicationStatus, reason: string) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<RowDataPacket[]>(
      'SELECT id, customer_id, status FROM customer_loan_applications WHERE id = ? FOR UPDATE',
      [applicationId]);
    const application = rows[0];
    if (!application) throw new StaffApplicationError('Application not found', 404);
    const fromStatus = String(application.status);
    if (!canStaffTransitionApplication(fromStatus, status)) {
      throw new StaffApplicationError(`Application cannot move from ${fromStatus} to ${status}`);
    }
    const finalDecision = status === 'approved_conditionally' || status === 'declined';
    const [updated] = await connection.execute<ResultSetHeader>(
      `UPDATE customer_loan_applications
          SET status = ?, decided_at = CASE WHEN ? THEN CURRENT_TIMESTAMP(6) ELSE decided_at END
        WHERE id = ? AND status = ?`,
      [status, finalDecision, applicationId, fromStatus]);
    if (updated.affectedRows !== 1) throw new StaffApplicationError('Application state changed; refresh and retry');
    const metadata = JSON.stringify({ reason });
    await connection.execute(
      `INSERT INTO customer_loan_application_events
        (application_id, customer_id, actor_type, actor_id, event_type, from_status, to_status, metadata_json)
       VALUES (?, ?, 'staff', ?, 'staff.application.status_changed', ?, ?, ?)`,
      [applicationId, application.customer_id, staffId, fromStatus, status, metadata]);
    await connection.execute(
      `INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json)
       VALUES (?, 'staff.application.status_changed', 'customer_loan_application', ?, ?)`,
      [staffId, applicationId, JSON.stringify({ fromStatus, toStatus: status, reason })]);
    await connection.commit();
    return { id: applicationId, previousStatus: fromStatus, status };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}


export async function requestStaffApplicationDocument(
  applicationId: string, staffId: string, input: StaffApplicationDocumentRequest,
) {
  const connection = await pool.getConnection();
  const documentId = randomUUID();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<RowDataPacket[]>(
      'SELECT id, customer_id, status FROM customer_loan_applications WHERE id = ? FOR UPDATE',
      [applicationId]);
    const application = rows[0];
    if (!application) throw new StaffApplicationError('Application not found', 404);
    const fromStatus = String(application.status);
    if (!['submitted', 'under_review', 'awaiting_documents'].includes(fromStatus)) {
      throw new StaffApplicationError('Documents can only be requested while an application is under review');
    }
    await connection.execute(
      `INSERT INTO customer_application_document_requests
        (id, application_id, customer_id, document_type, title, instructions, requested_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [documentId, applicationId, application.customer_id, input.documentType,
        input.title, input.instructions, staffId]);
    const nextStatus = 'awaiting_documents';
    if (fromStatus !== nextStatus) {
      const [updated] = await connection.execute<ResultSetHeader>(
        `UPDATE customer_loan_applications SET status = ?
          WHERE id = ? AND status = ?`, [nextStatus, applicationId, fromStatus]);
      if (updated.affectedRows !== 1) throw new StaffApplicationError('Application state changed; refresh and retry');
    }
    const metadata = JSON.stringify({ documentRequestId: documentId, documentType: input.documentType, title: input.title });
    await connection.execute(
      `INSERT INTO customer_loan_application_events
        (application_id, customer_id, actor_type, actor_id, event_type, from_status, to_status, metadata_json)
       VALUES (?, ?, 'staff', ?, 'staff.application.document_requested', ?, ?, ?)`,
      [applicationId, application.customer_id, staffId, fromStatus, nextStatus, metadata]);
    await connection.execute(
      `INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json)
       VALUES (?, 'staff.application.document_requested', 'customer_loan_application', ?, ?)`,
      [staffId, applicationId, metadata]);
    await connection.commit();
    return { id: documentId, applicationId, status: 'requested', applicationStatus: nextStatus };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
