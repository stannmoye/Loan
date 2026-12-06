import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { pool } from '../db/pool.js';
import { applicationFormDefinitionSchema, type ApplicationFormDraftInput } from '../domain/application-form.js';

export class ApplicationFormAdminError extends Error {
  readonly statusCode: number;
  constructor(message: string, statusCode = 409) {
    super(message);
    this.name = 'ApplicationFormAdminError';
    this.statusCode = statusCode;
  }
}

export async function listApplicationFormVersions(formCode?: string) {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT id, form_code, version_number, definition_json, active, created_by, created_at
       FROM application_form_definitions
      WHERE (? IS NULL OR form_code = ?)
      ORDER BY form_code, version_number DESC`,
    [formCode ?? null, formCode ?? null],
  );
  return rows;
}

export async function createApplicationFormDraft(input: ApplicationFormDraftInput, actorId: string) {
  const connection = await pool.getConnection();
  let lockAcquired = false;
  try {
    const [locks] = await connection.query<RowDataPacket[]>(
      "SELECT GET_LOCK('loan_platform_application_forms', 10) AS acquired",
    );
    if (Number(locks[0]?.acquired) !== 1) throw new ApplicationFormAdminError('Application form version lock is busy; retry shortly', 503);
    lockAcquired = true;
    await connection.beginTransaction();
    const [versions] = await connection.execute<RowDataPacket[]>(
      'SELECT COALESCE(MAX(version_number), 0) AS latest_version FROM application_form_definitions WHERE form_code = ?',
      [input.code],
    );
    const version = Number(versions[0]?.latest_version ?? 0) + 1;
    const definition = applicationFormDefinitionSchema.parse({ ...input, version });
    const [insert] = await connection.execute<ResultSetHeader>(
      `INSERT INTO application_form_definitions
        (form_code, version_number, definition_json, active, created_by)
       VALUES (?, ?, ?, 0, ?)`,
      [definition.code, version, JSON.stringify(definition), actorId],
    );
    const id = insert.insertId;
    await connection.execute(
      `INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json)
       VALUES (?, 'admin.application_form.draft_created', 'application_form_definition', ?, JSON_OBJECT('formCode', ?, 'version', ?))`,
      [actorId, String(id), definition.code, version],
    );
    await connection.commit();
    return { id, code: definition.code, version, active: false };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    try {
      if (lockAcquired) await connection.query("SELECT RELEASE_LOCK('loan_platform_application_forms')");
    } finally {
      connection.release();
    }
  }
}

export async function activateApplicationForm(formId: number, actorId: string) {
  const connection = await pool.getConnection();
  let lockAcquired = false;
  try {
    const [locks] = await connection.query<RowDataPacket[]>(
      "SELECT GET_LOCK('loan_platform_application_forms', 10) AS acquired",
    );
    if (Number(locks[0]?.acquired) !== 1) throw new ApplicationFormAdminError('Application form version lock is busy; retry shortly', 503);
    lockAcquired = true;
    await connection.beginTransaction();
    const [rows] = await connection.execute<RowDataPacket[]>(
      'SELECT id, form_code, version_number, definition_json, created_by, active FROM application_form_definitions WHERE id = ? FOR UPDATE',
      [formId],
    );
    const form = rows[0];
    if (!form) throw new ApplicationFormAdminError('Application form version not found', 404);
    const formDefinition = typeof form.definition_json === 'string'
      ? JSON.parse(form.definition_json) as unknown
      : form.definition_json;
    const validDefinition = applicationFormDefinitionSchema.safeParse(formDefinition);
    if (!validDefinition.success || validDefinition.data.code !== form.form_code || validDefinition.data.version !== Number(form.version_number)) {
      throw new ApplicationFormAdminError('The stored application form definition is invalid or mismatched', 422);
    }
    if (String(form.created_by) === actorId) {
      throw new ApplicationFormAdminError('The form author cannot activate their own version; a separate authorized reviewer is required', 403);
    }
    await connection.execute(
      'UPDATE application_form_definitions SET active = 0 WHERE form_code = ? AND active = 1',
      [form.form_code],
    );
    await connection.execute(
      'UPDATE application_form_definitions SET active = 1 WHERE id = ? AND active = 0',
      [formId],
    );
    await connection.execute(
      `INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json)
       VALUES (?, 'admin.application_form.activated', 'application_form_definition', ?, JSON_OBJECT('formCode', ?, 'version', ?))`,
      [actorId, String(formId), form.form_code, form.version_number],
    );
    await connection.commit();
    return { id: formId, code: String(form.form_code), version: Number(form.version_number), active: true };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    try {
      if (lockAcquired) await connection.query("SELECT RELEASE_LOCK('loan_platform_application_forms')");
    } finally {
      connection.release();
    }
  }
}
