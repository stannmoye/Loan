import { randomUUID } from 'node:crypto';
import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { pool } from '../db/pool.js';
import type { ApplicationDocumentRequestInput, ApplicationWorkflowStatus } from '../domain/application-workflow.js';
import { validateApplicationWorkflowTransition } from '../domain/application-workflow.js';

export class ApplicationWorkflowError extends Error {
  readonly statusCode: number;
  constructor(message: string, statusCode = 409) {
    super(message);
    this.name = 'ApplicationWorkflowError';
    this.statusCode = statusCode;
  }
}

async function getWorkflowInstance(connection: PoolConnection, applicationId: string) {
  const [instances] = await connection.execute<RowDataPacket[]>(
    `SELECT w.id, w.current_stage, d.definition_json
       FROM application_workflow_instances w
       JOIN application_workflow_definitions d ON d.id = w.workflow_definition_id
      WHERE w.application_id = ? FOR UPDATE`,
    [applicationId],
  );
  if (!instances[0]) throw new ApplicationWorkflowError('Application workflow instance is unavailable', 409);
  const row = instances[0];
  const definition = typeof row.definition_json === 'string'
    ? JSON.parse(row.definition_json) as object
    : row.definition_json as object;
  return { id: String(row.id), current_stage: String(row.current_stage) as ApplicationWorkflowStatus, definition };
}

async function recordTransition(
  connection: PoolConnection,
  applicationId: string,
  instanceId: string,
  actorId: string,
  from: string,
  to: string,
  reason: string,
) {
  await connection.execute(
    `INSERT INTO application_workflow_transitions
      (workflow_instance_id, application_id, actor_type, actor_id, from_stage, to_stage, reason)
     VALUES (?, ?, 'staff', ?, ?, ?, ?)`,
    [instanceId, applicationId, actorId, from, to, reason],
  );
  await connection.execute(
    `UPDATE application_workflow_instances SET current_stage = ? WHERE id = ?`,
    [to, instanceId],
  );
  await connection.execute(
    `INSERT INTO customer_loan_application_events
      (application_id, customer_id, actor_type, actor_id, event_type, from_status, to_status, metadata_json)
     SELECT id, customer_id, 'staff', ?, 'staff.application.stage_changed', ?, ?, JSON_OBJECT('reason', ?)
       FROM customer_loan_applications WHERE id = ?`,
    [actorId, from, to, reason, applicationId],
  );
  await connection.execute(
    `INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json)
     VALUES (?, 'staff.application.stage_changed', 'customer_loan_application', ?, JSON_OBJECT('from', ?, 'to', ?, 'reason', ?))`,
    [actorId, applicationId, from, to, reason],
  );
}

export async function listApplicationReviewQueue(limit: number) {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT a.id, a.status, a.requested_amount, a.currency_code, a.requested_duration_days,
            a.submitted_at, a.created_at, p.code AS product_code, p.name AS product_name,
            w.current_stage
       FROM customer_loan_applications a
       JOIN loan_products p ON p.id = a.loan_product_id
       LEFT JOIN application_workflow_instances w ON w.application_id = a.id
      WHERE a.status IN ('submitted','under_review','awaiting_documents')
      ORDER BY COALESCE(a.submitted_at, a.created_at) ASC
      LIMIT ?`,
    [limit],
  );
  return rows;
}

export async function getApplicationReview(applicationId: string) {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT a.id, a.customer_id, a.status, a.requested_amount, a.currency_code,
            a.requested_duration_days, a.product_terms_snapshot, a.applicant_declaration_version,
            a.submitted_at, a.created_at, w.id AS workflow_instance_id, w.current_stage,
            d.workflow_code, d.version_number AS workflow_version
       FROM customer_loan_applications a
       LEFT JOIN application_workflow_instances w ON w.application_id = a.id
       LEFT JOIN application_workflow_definitions d ON d.id = w.workflow_definition_id
      WHERE a.id = ? LIMIT 1`,
    [applicationId],
  );
  if (!rows[0]) throw new ApplicationWorkflowError('Application not found', 404);
  const [events] = await pool.execute<RowDataPacket[]>(
    'SELECT actor_type, actor_id, from_stage, to_stage, reason, created_at FROM application_workflow_transitions WHERE application_id = ? ORDER BY created_at, id',
    [applicationId],
  );
  const [documents] = await pool.execute<RowDataPacket[]>(
    'SELECT id, document_code, title, instructions, required, status, due_at, requested_by, created_at FROM application_document_requests WHERE application_id = ? ORDER BY created_at, id',
    [applicationId],
  );
  const [submissions] = await pool.execute<RowDataPacket[]>(
    `SELECT id, document_request_id, revision_number, original_filename, mime_type, size_bytes,
            upload_status, scan_status, review_status, uploaded_at, reviewed_at, review_reason
       FROM application_document_submissions WHERE application_id = ? ORDER BY document_request_id, revision_number`,
    [applicationId],
  );
  return { ...rows[0], transitions: events, documentRequests: documents, documentSubmissions: submissions };
}

export async function transitionApplication(
  applicationId: string,
  actorId: string,
  toStatus: ApplicationWorkflowStatus,
  reason: string,
) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [applications] = await connection.execute<RowDataPacket[]>(
      'SELECT id, status FROM customer_loan_applications WHERE id = ? FOR UPDATE',
      [applicationId],
    );
    if (!applications[0]) throw new ApplicationWorkflowError('Application not found', 404);
    const from = String(applications[0].status) as ApplicationWorkflowStatus;
    const instance = await getWorkflowInstance(connection, applicationId);
    const invalid = validateApplicationWorkflowTransition(from, toStatus, reason, instance.definition);
    if (invalid) throw new ApplicationWorkflowError(invalid, 422);
    if (instance.current_stage !== from) throw new ApplicationWorkflowError('Workflow and application status are inconsistent; manual reconciliation is required');
    await connection.execute('UPDATE customer_loan_applications SET status = ? WHERE id = ? AND status = ?', [toStatus, applicationId, from]);
    await recordTransition(connection, applicationId, instance.id, actorId, from, toStatus, reason.trim());
    await connection.commit();
    return { id: applicationId, status: toStatus };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function requestApplicationDocuments(
  applicationId: string,
  actorId: string,
  input: ApplicationDocumentRequestInput,
) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [applications] = await connection.execute<RowDataPacket[]>(
      'SELECT id, customer_id, status FROM customer_loan_applications WHERE id = ? FOR UPDATE',
      [applicationId],
    );
    const application = applications[0];
    if (!application) throw new ApplicationWorkflowError('Application not found', 404);
    const from = String(application.status) as ApplicationWorkflowStatus;
    if (from !== 'submitted' && from !== 'under_review') {
      throw new ApplicationWorkflowError('Documents can only be requested from a submitted or in-review application', 422);
    }
    const instance = await getWorkflowInstance(connection, applicationId);
    if (instance.current_stage !== from) throw new ApplicationWorkflowError('Workflow and application status are inconsistent');
    const transitionError = validateApplicationWorkflowTransition(from, 'awaiting_documents', input.reason, instance.definition);
    if (transitionError) throw new ApplicationWorkflowError(transitionError, 422);
    const created: string[] = [];
    for (const document of input.documents) {
      const id = randomUUID();
      await connection.execute(
        `INSERT INTO application_document_requests
          (id, application_id, customer_id, document_code, title, instructions, required, requested_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, applicationId, application.customer_id, document.code, document.title, document.instructions,
          document.required ? 1 : 0, actorId],
      );
      await connection.execute(
        `INSERT INTO application_document_request_events
          (document_request_id, actor_type, actor_id, event_type, reason)
         VALUES (?, 'staff', ?, 'document.requested', ?)`,
        [id, actorId, input.reason],
      );
      created.push(id);
    }
    await connection.execute(
      "UPDATE customer_loan_applications SET status = 'awaiting_documents' WHERE id = ? AND status = ?",
      [applicationId, from],
    );
    await recordTransition(connection, applicationId, instance.id, actorId, from, 'awaiting_documents', input.reason.trim());
    await connection.commit();
    return { id: applicationId, status: 'awaiting_documents', documentRequestIds: created };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function listCustomerDocumentRequests(customerId: string, applicationId: string) {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT r.id, r.document_code, r.title, r.instructions, r.required, r.status, r.due_at, r.created_at,
            s.id AS latest_submission_id, s.revision_number AS latest_revision_number,
            s.upload_status AS latest_upload_status, s.scan_status AS latest_scan_status,
            s.review_status AS latest_review_status, s.uploaded_at AS latest_uploaded_at
       FROM application_document_requests r
       LEFT JOIN application_document_submissions s
         ON s.document_request_id = r.id
        AND s.revision_number = (
          SELECT MAX(s2.revision_number) FROM application_document_submissions s2
           WHERE s2.document_request_id = r.id
        )
      WHERE r.customer_id = ? AND r.application_id = ?
      ORDER BY r.created_at, r.id`,
    [customerId, applicationId],
  );
  return rows.map((row) => ({ ...row, required: Boolean(row.required) }));
}
