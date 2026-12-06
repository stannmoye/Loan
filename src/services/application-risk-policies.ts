import { createHash } from 'node:crypto';
import type { RowDataPacket } from 'mysql2/promise';
import { pool } from '../db/pool.js';
import { riskPolicyDefinitionSchema, type RiskPolicyDefinition } from '../domain/application-risk-policy.js';

export class ApplicationRiskPolicyError extends Error {
  readonly statusCode: number;
  constructor(message: string, statusCode = 409) {
    super(message); this.name = 'ApplicationRiskPolicyError'; this.statusCode = statusCode;
  }
}

export function assertIndependentRiskPolicyPublisher(authorId: string, publisherId: string): void {
  if (authorId === publisherId) throw new ApplicationRiskPolicyError('The risk policy author cannot publish their own version', 403);
}


function canonicalize(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(canonicalize).join(',') + ']';
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
    return '{' + entries.map(([key, item]) => JSON.stringify(key) + ':' + canonicalize(item)).join(',') + '}';
  }
  return JSON.stringify(value) ?? 'null';
}

export function calculateRiskPolicyDefinitionHash(definition: RiskPolicyDefinition): string {
  return createHash('sha256').update(canonicalize(definition)).digest('hex');
}

export function verifyRiskPolicyDefinitionIntegrity(
  rawDefinition: unknown,
  expectedHash: string,
  expectedPolicyCode?: string,
): RiskPolicyDefinition {
  let candidate = rawDefinition;
  if (typeof candidate === 'string') {
    try { candidate = JSON.parse(candidate) as unknown; }
    catch { throw new ApplicationRiskPolicyError('Stored risk policy definition is not valid JSON', 503); }
  }
  const parsed = riskPolicyDefinitionSchema.safeParse(candidate);
  if (!parsed.success) throw new ApplicationRiskPolicyError('Stored risk policy definition failed schema validation', 503);
  if (expectedPolicyCode && parsed.data.policyCode !== expectedPolicyCode) {
    throw new ApplicationRiskPolicyError('Stored risk policy code does not match its definition', 503);
  }
  const actualHash = calculateRiskPolicyDefinitionHash(parsed.data);
  if (!/^[a-fA-F0-9]{64}$/.test(expectedHash) || actualHash !== expectedHash.toLowerCase()) {
    throw new ApplicationRiskPolicyError('Stored risk policy definition failed its integrity check', 503);
  }
  return parsed.data;
}

export async function listApplicationRiskPolicyVersions(policyCode?: string | undefined) {
  const [rows] = await pool.execute<RowDataPacket[]>(
    'SELECT id, policy_code, version_number, status, definition_json, definition_sha256, created_by, published_by, published_at, created_at FROM application_risk_policy_versions WHERE (? IS NULL OR policy_code = ?) ORDER BY policy_code, version_number DESC',
    [policyCode ?? null, policyCode ?? null],
  );
  return rows.map(row => ({
    ...row,
    definition_json: verifyRiskPolicyDefinitionIntegrity(row.definition_json, String(row.definition_sha256), String(row.policy_code)),
  }));
}

export async function createApplicationRiskPolicyDraft(input: RiskPolicyDefinition, actorId: string) {
  const connection = await pool.getConnection();
  const lockName = 'loan_risk_policy_' + createHash('sha256').update(input.policyCode).digest('hex').slice(0, 40);
  let lockAcquired = false;
  try {
    const [locks] = await connection.query<RowDataPacket[]>('SELECT GET_LOCK(?, 10) AS acquired', [lockName]);
    if (Number(locks[0]?.acquired) !== 1) throw new ApplicationRiskPolicyError('Could not lock this risk policy for version creation', 503);
    lockAcquired = true;
    await connection.beginTransaction();
    const [versions] = await connection.execute<RowDataPacket[]>(
      'SELECT COALESCE(MAX(version_number), 0) AS latest_version FROM application_risk_policy_versions WHERE policy_code = ?',
      [input.policyCode],
    );
    const versionNumber = Number(versions[0]?.latest_version ?? 0) + 1;
    const definition = canonicalize(input);
    const definitionHash = calculateRiskPolicyDefinitionHash(input);
    const [insert] = await connection.execute(
      'INSERT INTO application_risk_policy_versions (policy_code, version_number, status, definition_json, definition_sha256, created_by) VALUES (?, ?, ?, ?, ?, ?)',
      [input.policyCode, versionNumber, 'draft', definition, definitionHash, actorId],
    );
    const id = Number((insert as { insertId: number }).insertId);
    await connection.execute(
      "INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json) VALUES (?, 'staff.risk_policy.draft_created', 'application_risk_policy_version', ?, JSON_OBJECT('policyCode', ?, 'versionNumber', ?, 'definitionSha256', ?))",
      [actorId, String(id), input.policyCode, versionNumber, definitionHash],
    );
    await connection.commit();
    return { id, policyCode: input.policyCode, versionNumber, status: 'draft' as const, definitionSha256: definitionHash };
  } catch (error) {
    await connection.rollback();
    if ((error as { code?: string }).code === 'ER_DUP_ENTRY') throw new ApplicationRiskPolicyError('A risk policy version already exists; retry version creation', 409);
    throw error;
  } finally {
    if (lockAcquired) {
      try { await connection.query('SELECT RELEASE_LOCK(?)', [lockName]); } catch { /* Connection cleanup releases advisory locks. */ }
    }
    connection.release();
  }
}

export async function publishApplicationRiskPolicy(policyId: number, actorId: string) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<RowDataPacket[]>(
      'SELECT id, policy_code, version_number, status, created_by, definition_json, definition_sha256 FROM application_risk_policy_versions WHERE id = ? FOR UPDATE',
      [policyId],
    );
    const policy = rows[0];
    if (!policy) throw new ApplicationRiskPolicyError('Risk policy version not found', 404);
    if (String(policy.status) !== 'draft') throw new ApplicationRiskPolicyError('Only a draft risk policy can be published');
    verifyRiskPolicyDefinitionIntegrity(policy.definition_json, String(policy.definition_sha256), String(policy.policy_code));
    assertIndependentRiskPolicyPublisher(String(policy.created_by), actorId);
    await connection.execute(
      "UPDATE application_risk_policy_versions SET status = 'superseded' WHERE policy_code = ? AND status = 'published'",
      [policy.policy_code],
    );
    await connection.execute(
      "UPDATE application_risk_policy_versions SET status = 'published', published_by = ?, published_at = CURRENT_TIMESTAMP(6) WHERE id = ? AND status = 'draft'",
      [actorId, policyId],
    );
    await connection.execute(
      "INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json) VALUES (?, 'staff.risk_policy.published', 'application_risk_policy_version', ?, JSON_OBJECT('policyCode', ?, 'versionNumber', ?))",
      [actorId, String(policyId), policy.policy_code, policy.version_number],
    );
    await connection.commit();
    return { id: policyId, policyCode: String(policy.policy_code), versionNumber: Number(policy.version_number), status: 'published' as const, publishedBy: actorId };
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}
