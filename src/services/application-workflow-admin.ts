import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import type { ApplicationWorkflowDefinitionDraft } from '../domain/application-workflow.js';
import { applicationWorkflowDefinitionSchema } from '../domain/application-workflow.js';
import { pool } from '../db/pool.js';

export class ApplicationWorkflowAdminError extends Error {
  readonly statusCode: number;
  constructor(message: string, statusCode = 409) {
    super(message);
    this.name = 'ApplicationWorkflowAdminError';
    this.statusCode = statusCode;
  }
}

export async function listApplicationWorkflowVersions() {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT id, workflow_code, version_number, definition_json, active, created_by, created_at
       FROM application_workflow_definitions
      WHERE workflow_code = 'customer-loan-application'
      ORDER BY version_number DESC`,
  );
  return rows;
}

export async function createApplicationWorkflowDraft(input: ApplicationWorkflowDefinitionDraft, actorId: string) {
  const connection = await pool.getConnection();
  let lockAcquired = false;
  try {
    const [locks] = await connection.query<RowDataPacket[]>(
      "SELECT GET_LOCK('loan_platform_application_workflows', 10) AS acquired",
    );
    if (Number(locks[0]?.acquired) !== 1) throw new ApplicationWorkflowAdminError('Workflow version lock is busy; retry shortly', 503);
    lockAcquired = true;
    await connection.beginTransaction();
    const [versions] = await connection.execute<RowDataPacket[]>(
      "SELECT COALESCE(MAX(version_number), 0) AS latest_version FROM application_workflow_definitions WHERE workflow_code = 'customer-loan-application'",
    );
    const version = Number(versions[0]?.latest_version ?? 0) + 1;
    const definition = applicationWorkflowDefinitionSchema.parse(input);
    const [insert] = await connection.execute<ResultSetHeader>(
      `INSERT INTO application_workflow_definitions
        (workflow_code, version_number, definition_json, active, created_by)
       VALUES (?, ?, ?, 0, ?)`,
      [definition.code, version, JSON.stringify(definition), actorId],
    );
    const id = insert.insertId;
    await connection.execute(
      `INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json)
       VALUES (?, 'admin.application_workflow.draft_created', 'application_workflow_definition', ?, JSON_OBJECT('workflowCode', ?, 'version', ?))`,
      [actorId, String(id), definition.code, version],
    );
    await connection.commit();
    return { id, code: definition.code, version, active: false };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    try {
      if (lockAcquired) await connection.query("SELECT RELEASE_LOCK('loan_platform_application_workflows')");
    } finally {
      connection.release();
    }
  }
}

export async function activateApplicationWorkflow(workflowId: number, actorId: string) {
  const connection = await pool.getConnection();
  let lockAcquired = false;
  try {
    const [locks] = await connection.query<RowDataPacket[]>(
      "SELECT GET_LOCK('loan_platform_application_workflows', 10) AS acquired",
    );
    if (Number(locks[0]?.acquired) !== 1) throw new ApplicationWorkflowAdminError('Workflow version lock is busy; retry shortly', 503);
    lockAcquired = true;
    await connection.beginTransaction();
    const [rows] = await connection.execute<RowDataPacket[]>(
      "SELECT id, workflow_code, version_number, definition_json, created_by FROM application_workflow_definitions WHERE id = ? FOR UPDATE",
      [workflowId],
    );
    const workflow = rows[0];
    if (!workflow) throw new ApplicationWorkflowAdminError('Workflow version not found', 404);
    const rawDefinition = typeof workflow.definition_json === 'string'
      ? JSON.parse(workflow.definition_json) as object
      : workflow.definition_json as object;
    const validDefinition = applicationWorkflowDefinitionSchema.safeParse({
      ...rawDefinition,
      code: workflow.workflow_code,
    });
    if (!validDefinition.success) throw new ApplicationWorkflowAdminError('The stored workflow definition is invalid', 422);
    if (String(workflow.created_by) === actorId) {
      throw new ApplicationWorkflowAdminError('The workflow author cannot activate their own version; a separate authorized reviewer is required', 403);
    }
    await connection.execute(
      "UPDATE application_workflow_definitions SET active = 0 WHERE workflow_code = ? AND active = 1",
      [workflow.workflow_code],
    );
    await connection.execute(
      'UPDATE application_workflow_definitions SET active = 1 WHERE id = ? AND active = 0',
      [workflowId],
    );
    await connection.execute(
      `INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json)
       VALUES (?, 'admin.application_workflow.activated', 'application_workflow_definition', ?, JSON_OBJECT('workflowCode', ?, 'version', ?))`,
      [actorId, String(workflowId), workflow.workflow_code, workflow.version_number],
    );
    await connection.commit();
    return { id: workflowId, code: String(workflow.workflow_code), version: Number(workflow.version_number), active: true };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    try {
      if (lockAcquired) await connection.query("SELECT RELEASE_LOCK('loan_platform_application_workflows')");
    } finally {
      connection.release();
    }
  }
}
