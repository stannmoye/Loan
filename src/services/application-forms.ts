import { randomUUID } from 'node:crypto';
import type { RowDataPacket } from 'mysql2/promise';
import { pool } from '../db/pool.js';
import type { CustomerContext } from './customer-identity.js';
import { applicationFormDefinitionSchema, validateApplicationFormAnswers } from '../domain/application-form.js';
import { decryptApplicationFormAnswers, encryptApplicationFormAnswers } from './application-form-crypto.js';

export class CustomerApplicationFormError extends Error {
  readonly statusCode: number;
  constructor(message: string, statusCode = 409) {
    super(message);
    this.name = 'CustomerApplicationFormError';
    this.statusCode = statusCode;
  }
}

function parseForm(value: unknown) {
  const raw = typeof value === 'string' ? JSON.parse(value) as unknown : value;
  const parsed = applicationFormDefinitionSchema.safeParse(raw);
  if (!parsed.success) throw new CustomerApplicationFormError('The application form version is invalid', 500);
  return parsed.data;
}

export async function getCustomerApplicationForm(context: CustomerContext, applicationId: string, keyHex: string) {
  const [applications] = await pool.execute<RowDataPacket[]>(
    `SELECT application_form_definition_id, application_form_snapshot
       FROM customer_loan_applications WHERE id = ? AND customer_id = ? LIMIT 1`,
    [applicationId, context.customerId],
  );
  if (!applications[0]) throw new CustomerApplicationFormError('Application not found', 404);
  const form = parseForm(applications[0].application_form_snapshot);
  const [responses] = await pool.execute<RowDataPacket[]>(
    `SELECT response_version, encrypted_response, encryption_version, submitted_at
       FROM application_form_responses WHERE application_id = ? AND customer_id = ? AND form_definition_id = ?
      ORDER BY response_version DESC LIMIT 1`,
    [applicationId, context.customerId, applications[0].application_form_definition_id],
  );
  const response = responses[0];
  return {
    applicationId,
    form,
    responseVersion: response ? Number(response.response_version) : null,
    submittedAt: response?.submitted_at ?? null,
    answers: response
      ? decryptApplicationFormAnswers(Buffer.from(response.encrypted_response), keyHex, context.customerId, applicationId)
      : null,
  };
}

export async function saveCustomerApplicationForm(
  context: CustomerContext,
  applicationId: string,
  answers: unknown,
  keyHex: string,
) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [applications] = await connection.execute<RowDataPacket[]>(
      `SELECT status, application_form_definition_id, application_form_snapshot
         FROM customer_loan_applications WHERE id = ? AND customer_id = ? FOR UPDATE`,
      [applicationId, context.customerId],
    );
    const application = applications[0];
    if (!application) throw new CustomerApplicationFormError('Application not found', 404);
    if (application.status !== 'draft') throw new CustomerApplicationFormError('Application details can only be changed while the application is a draft', 409);
    const form = parseForm(application.application_form_snapshot);
    const validation = validateApplicationFormAnswers(form, answers);
    if (!validation.success) throw new CustomerApplicationFormError(validation.errors.join('; '), 422);
    const [versions] = await connection.execute<RowDataPacket[]>(
      'SELECT response_version FROM application_form_responses WHERE application_id = ? AND form_definition_id = ? ORDER BY response_version DESC LIMIT 1',
      [applicationId, application.application_form_definition_id],
    );
    const responseVersion = versions[0] ? Number(versions[0].response_version) + 1 : 1;
    const encrypted = encryptApplicationFormAnswers(validation.data, keyHex, context.customerId, applicationId);
    await connection.execute(
      `INSERT INTO application_form_responses
        (id, application_id, customer_id, form_definition_id, response_version, encrypted_response, encryption_version)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
      [randomUUID(), applicationId, context.customerId, application.application_form_definition_id, responseVersion, encrypted],
    );
    await connection.execute(
      `INSERT INTO customer_loan_application_events
        (application_id, customer_id, actor_type, actor_id, event_type, from_status, to_status, metadata_json)
       VALUES (?, ?, 'customer', ?, 'customer.application.form_saved', 'draft', 'draft', JSON_OBJECT('responseVersion', ?))`,
      [applicationId, context.customerId, `customer:${context.customerId}`, responseVersion],
    );
    await connection.execute(
      `INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json)
       VALUES (?, 'customer.application.form_saved', 'customer_loan_application', ?, JSON_OBJECT('responseVersion', ?))`,
      [`customer:${context.customerId}`, applicationId, responseVersion],
    );
    await connection.commit();
    return { applicationId, responseVersion, saved: true };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
