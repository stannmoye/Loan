import { createHash, randomUUID } from 'node:crypto';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import type { CustomerContext } from './customer-identity.js';
import { pool } from '../db/pool.js';
import type { DocumentReviewInput, DocumentUploadRequestInput } from '../domain/application-document.js';
import {
  documentScanner,
  documentStorageProvider,
  type DocumentScanner,
  type DocumentStorageProvider,
} from './document-storage.js';

export class ApplicationDocumentError extends Error {
  readonly statusCode: number;
  constructor(message: string, statusCode = 409) {
    super(message);
    this.name = 'ApplicationDocumentError';
    this.statusCode = statusCode;
  }
}

function safeFileName(value: string): string {
  return value.replace(/[^a-zA-Z0-9._ -]/g, '_').slice(0, 255);
}

export function assertSecureGrantUrl(urlValue: string, expiresAtValue: string, maximumSeconds: number): void {
  let url: URL;
  try {
    url = new URL(urlValue, 'https://loan-internal.invalid');
  } catch {
    throw new ApplicationDocumentError('Storage provider returned an invalid access URL', 502);
  }
  const expiry = new Date(expiresAtValue).getTime();
  const now = Date.now();
  const relativeApiPath = urlValue.startsWith('/') && !urlValue.startsWith('//') && !urlValue.includes(String.fromCharCode(92));
  const safeOrigin = !urlValue.startsWith('//') && (relativeApiPath
    ? url.origin === 'https://loan-internal.invalid' && !url.search
    : url.protocol === 'https:');
  if (!safeOrigin || url.username || url.password || url.hash || (relativeApiPath && !url.pathname.startsWith('/api/v1/')) ||
      !Number.isFinite(expiry) || expiry <= now || expiry > now + maximumSeconds * 1000 + 30000) {
    throw new ApplicationDocumentError('Storage provider returned an unsafe or invalid access grant', 502);
  }
}

export async function createCustomerDocumentUploadGrant(
  context: CustomerContext,
  applicationId: string,
  requestId: string,
  input: DocumentUploadRequestInput,
  storage: DocumentStorageProvider = documentStorageProvider,
) {
  const [requests] = await pool.execute<RowDataPacket[]>(
    `SELECT r.id, r.status, a.status AS application_status
       FROM application_document_requests r
       JOIN customer_loan_applications a ON a.id = r.application_id
      WHERE r.id = ? AND r.application_id = ? AND r.customer_id = ? LIMIT 1`,
    [requestId, applicationId, context.customerId],
  );
  const request = requests[0];
  if (!request) throw new ApplicationDocumentError('Document request not found', 404);
  if (request.application_status !== 'awaiting_documents') {
    throw new ApplicationDocumentError('The application is not accepting requested documents', 409);
  }
  if (!['requested', 'rejected'].includes(String(request.status))) {
    throw new ApplicationDocumentError('This document request is not ready for another upload', 409);
  }
  const [versions] = await pool.execute<RowDataPacket[]>(
    'SELECT COALESCE(MAX(revision_number), 0) AS latest_revision FROM application_document_submissions WHERE document_request_id = ?',
    [requestId],
  );
  const revisionNumber = Number(versions[0]?.latest_revision ?? 0) + 1;
  const submissionId = randomUUID();
  const storageKey = `customers/${context.customerId}/applications/${applicationId}/documents/${requestId}/${submissionId}`;
  const grant = await storage.createUploadGrant({
    storageKey,
    contentType: input.contentType,
    maxBytes: input.sizeBytes,
    ...(input.sha256 ? { expectedSha256: input.sha256.toLowerCase() } : {}),
    expiresInSeconds: 600,
  });
  assertSecureGrantUrl(grant.url, grant.expiresAt, 600);
  if (grant.method !== 'PUT') throw new ApplicationDocumentError('Storage provider returned an unsupported upload method', 502);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute(
      `INSERT INTO application_document_submissions
        (id, document_request_id, application_id, customer_id, revision_number, storage_key,
         original_filename, mime_type, size_bytes, sha256, upload_status, scan_status, review_status, upload_expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_upload', 'pending', 'pending', ?)`,
      [submissionId, requestId, applicationId, context.customerId, revisionNumber, storageKey,
        safeFileName(input.fileName), input.contentType, input.sizeBytes, input.sha256?.toLowerCase() ?? null, new Date(grant.expiresAt)],
    );
    await connection.execute(
      `INSERT INTO application_document_submission_events
        (submission_id, actor_type, actor_id, event_type, reason)
       VALUES (?, 'customer', ?, 'document.upload_grant_created', 'Short-lived private upload grant issued')`,
      [submissionId, `customer:${context.customerId}`],
    );
    await connection.execute(
      `INSERT INTO application_document_request_events
        (document_request_id, actor_type, actor_id, event_type, reason)
       VALUES (?, 'customer', ?, 'document.upload_grant_created', 'Short-lived private upload grant issued')`,
      [requestId, `customer:${context.customerId}`],
    );
    await connection.execute(
      `INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json)
       VALUES (?, 'customer.document.upload_grant_created', 'application_document_submission', ?, JSON_OBJECT('applicationId', ?, 'documentRequestId', ?, 'revision', ?))`,
      [`customer:${context.customerId}`, submissionId, applicationId, requestId, revisionNumber],
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  return { submissionId, revisionNumber, upload: grant };
}

export async function completeCustomerDocumentUpload(
  context: CustomerContext,
  applicationId: string,
  requestId: string,
  submissionId: string,
  storage: DocumentStorageProvider = documentStorageProvider,
  scanner: DocumentScanner = documentScanner,
) {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT id, storage_key, mime_type, size_bytes, sha256, upload_status, upload_expires_at
       FROM application_document_submissions
      WHERE id = ? AND document_request_id = ? AND application_id = ? AND customer_id = ? LIMIT 1`,
    [submissionId, requestId, applicationId, context.customerId],
  );
  const submission = rows[0];
  if (!submission) throw new ApplicationDocumentError('Document submission not found', 404);
  if (submission.upload_status !== 'pending_upload') throw new ApplicationDocumentError('This upload is no longer pending', 409);
  if (submission.upload_expires_at && new Date(submission.upload_expires_at).getTime() <= Date.now()) {
    await pool.execute("UPDATE application_document_submissions SET upload_status = 'expired' WHERE id = ? AND upload_status = 'pending_upload'", [submissionId]);
    throw new ApplicationDocumentError('The upload grant has expired; request a new upload link', 410);
  }
  const object = await storage.finalizeUploadedObject(String(submission.storage_key));
  if (!object) throw new ApplicationDocumentError('The uploaded object could not be found', 422);
  const expectedPrefix = `customers/${context.customerId}/applications/${applicationId}/documents/${requestId}/`;
  if (!object.immutableStorageKey.startsWith(expectedPrefix)) {
    throw new ApplicationDocumentError('Storage provider finalized the document outside its customer scope', 422);
  }
  if (!/^[a-fA-F0-9]{64}$/.test(object.sha256 ?? '')) {
    throw new ApplicationDocumentError('Storage provider did not return a verifiable SHA-256 checksum', 422);
  }
  if (object.contentType !== submission.mime_type || object.sizeBytes !== Number(submission.size_bytes)) {
    throw new ApplicationDocumentError('Uploaded file metadata does not match the authorized upload', 422);
  }
  if (submission.sha256 && object.sha256?.toLowerCase() !== String(submission.sha256).toLowerCase()) {
    throw new ApplicationDocumentError('Uploaded file checksum does not match the declared checksum', 422);
  }
  const scanStatus = await scanner.scan(object.immutableStorageKey);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [locked] = await connection.execute<RowDataPacket[]>(
      'SELECT upload_status FROM application_document_submissions WHERE id = ? AND customer_id = ? FOR UPDATE',
      [submissionId, context.customerId],
    );
    if (!locked[0] || locked[0].upload_status !== 'pending_upload') {
      throw new ApplicationDocumentError('Upload state changed; refresh and retry', 409);
    }
    const uploadStatus = 'uploaded';
    const requestStatus = scanStatus === 'clean' ? 'uploaded' : scanStatus === 'infected' ? 'rejected' : 'uploaded_pending_scan';
    await connection.execute(
      `UPDATE application_document_submissions
          SET storage_key = ?, upload_status = ?, scan_status = ?, sha256 = COALESCE(sha256, ?), uploaded_at = CURRENT_TIMESTAMP(6)
        WHERE id = ?`,
      [object.immutableStorageKey, uploadStatus, scanStatus, object.sha256?.toLowerCase() ?? null, submissionId],
    );
    await connection.execute(
      'UPDATE application_document_requests SET status = ? WHERE id = ? AND customer_id = ?',
      [requestStatus, requestId, context.customerId],
    );
    const eventType = scanStatus === 'clean' ? 'document.uploaded_and_scanned' :
      scanStatus === 'infected' ? 'document.scan_rejected' : 'document.uploaded_scan_pending';
    await connection.execute(
      `INSERT INTO application_document_submission_events
        (submission_id, actor_type, actor_id, event_type, reason)
       VALUES (?, 'customer', ?, ?, ?)`,
      [submissionId, `customer:${context.customerId}`, eventType,
        scanStatus === 'unavailable' ? 'Upload metadata verified; malware scan provider unavailable' : 'Upload metadata verified and scan result recorded'],
    );
    await connection.execute(
      `INSERT INTO application_document_request_events
        (document_request_id, actor_type, actor_id, event_type, reason)
       VALUES (?, 'customer', ?, ?, ?)`,
      [requestId, `customer:${context.customerId}`, eventType, 'Customer completed document upload'],
    );
    await connection.execute(
      `INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json)
       VALUES (?, 'customer.document.upload_completed', 'application_document_submission', ?, JSON_OBJECT('applicationId', ?, 'documentRequestId', ?, 'scanStatus', ?))`,
      [`customer:${context.customerId}`, submissionId, applicationId, requestId, scanStatus],
    );
    await connection.commit();
    if (scanStatus === 'infected' && storage.quarantineObject) {
      try { await storage.quarantineObject(object.immutableStorageKey); }
      catch {
        await pool.execute(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json) VALUES ('system:document-quarantine', 'system.document.quarantine_failed', 'application_document_submission', ?, JSON_OBJECT('applicationId', ?, 'documentRequestId', ?))`, [submissionId, applicationId, requestId]);
      }
    }
    return { submissionId, uploadStatus, scanStatus, requestStatus };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function reviewApplicationDocumentSubmission(
  applicationId: string,
  requestId: string,
  submissionId: string,
  actorId: string,
  input: DocumentReviewInput,
) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<RowDataPacket[]>(
      `SELECT id, document_request_id, application_id, customer_id, scan_status, upload_status, review_status
         FROM application_document_submissions WHERE id = ? AND application_id = ? AND document_request_id = ? FOR UPDATE`,
      [submissionId, applicationId, requestId],
    );
    const submission = rows[0];
    if (!submission) throw new ApplicationDocumentError('Document submission not found', 404);
    if (submission.upload_status !== 'uploaded' || submission.scan_status !== 'clean') {
      throw new ApplicationDocumentError('A clean malware scan is required before staff review', 409);
    }
    if (submission.review_status !== 'pending') throw new ApplicationDocumentError('This document revision has already been reviewed', 409);
    await connection.execute(
      `UPDATE application_document_submissions
          SET review_status = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP(6), review_reason = ?
        WHERE id = ?`,
      [input.decision, actorId, input.reason, submissionId],
    );
    await connection.execute(
      'UPDATE application_document_requests SET status = ? WHERE id = ?',
      [input.decision, submission.document_request_id],
    );
    await connection.execute(
      `INSERT INTO application_document_submission_events
        (submission_id, actor_type, actor_id, event_type, reason)
       VALUES (?, 'staff', ?, ?, ?)`,
      [submissionId, actorId, `document.review_${input.decision}`, input.reason],
    );
    await connection.execute(
      `INSERT INTO application_document_request_events
        (document_request_id, actor_type, actor_id, event_type, reason)
       VALUES (?, 'staff', ?, ?, ?)`,
      [submission.document_request_id, actorId, `document.review_${input.decision}`, input.reason],
    );
    await connection.execute(
      `INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json)
       VALUES (?, ?, 'application_document_submission', ?, JSON_OBJECT('applicationId', ?, 'decision', ?, 'reason', ?))`,
      [actorId, `staff.document.review_${input.decision}`, submissionId, submission.application_id, input.decision, input.reason],
    );
    await connection.commit();
    return { submissionId, decision: input.decision, reviewed: true };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function createCustomerDocumentDownloadGrant(
  context: CustomerContext,
  applicationId: string,
  requestId: string,
  submissionId: string,
  storage: DocumentStorageProvider = documentStorageProvider,
) {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT storage_key FROM application_document_submissions
      WHERE id = ? AND document_request_id = ? AND application_id = ? AND customer_id = ?
        AND upload_status = 'uploaded' AND scan_status = 'clean' AND review_status = 'accepted'
      LIMIT 1`,
    [submissionId, requestId, applicationId, context.customerId],
  );
  if (!rows[0]) throw new ApplicationDocumentError('An accepted, clean document is not available for download', 404);
  const grant = await storage.createDownloadGrant(String(rows[0].storage_key), 300);
  assertSecureGrantUrl(grant.url, grant.expiresAt, 300);
  await pool.execute(
    `INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json)
     VALUES (?, 'customer.document.download_grant_created', 'application_document_submission', ?, JSON_OBJECT('applicationId', ?, 'documentRequestId', ?))`,
    [`customer:${context.customerId}`, submissionId, applicationId, requestId],
  );
  return grant;
}

export async function createStaffDocumentDownloadGrant(
  applicationId: string,
  requestId: string,
  submissionId: string,
  actorId: string,
  _storage: DocumentStorageProvider = documentStorageProvider,
) {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT storage_key FROM application_document_submissions
      WHERE id = ? AND document_request_id = ? AND application_id = ?
        AND upload_status = 'uploaded' AND scan_status = 'clean'
      LIMIT 1`,
    [submissionId, requestId, applicationId],
  );
  if (!rows[0]) throw new ApplicationDocumentError('A clean uploaded document is not available for staff review', 404);
  const grant = {
    url: '/api/v1/admin/applications/' + encodeURIComponent(applicationId) +
      '/document-requests/' + encodeURIComponent(requestId) +
      '/submissions/' + encodeURIComponent(submissionId) + '/content',
    expiresAt: new Date(Date.now() + 300_000).toISOString(),
  };
  await pool.execute(
    `INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json)
     VALUES (?, 'staff.document.download_grant_created', 'application_document_submission', ?, JSON_OBJECT('applicationId', ?, 'documentRequestId', ?))`,
    [actorId, submissionId, applicationId, requestId],
  );
  return grant;
}

export async function rescanApplicationDocumentSubmission(
  applicationId: string,
  requestId: string,
  submissionId: string,
  actorId: string,
  scanner: DocumentScanner = documentScanner,
  storage: DocumentStorageProvider = documentStorageProvider,
) {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT storage_key, scan_status, upload_status
       FROM application_document_submissions
      WHERE id = ? AND application_id = ? AND document_request_id = ? LIMIT 1`,
    [submissionId, applicationId, requestId],
  );
  const submission = rows[0];
  if (!submission) throw new ApplicationDocumentError('Document submission not found', 404);
  if (submission.upload_status !== 'uploaded' || !['pending', 'unavailable'].includes(String(submission.scan_status))) {
    throw new ApplicationDocumentError('Only uploaded submissions awaiting a scan can be rescanned', 409);
  }
  const scanStatus = await scanner.scan(String(submission.storage_key));
  if (scanStatus === 'unavailable') throw new ApplicationDocumentError('Malware scanning is not configured or unavailable', 503);
  const requestStatus = scanStatus === 'clean' ? 'uploaded' : 'rejected';
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [scanUpdate] = await connection.execute<ResultSetHeader>(
      "UPDATE application_document_submissions SET scan_status = ? WHERE id = ? AND scan_status IN ('pending', 'unavailable')",
      [scanStatus, submissionId],
    );
    if (scanUpdate.affectedRows !== 1) throw new ApplicationDocumentError('Scan state changed; refresh and retry', 409);
    await connection.execute(
      'UPDATE application_document_requests SET status = ? WHERE id = ? AND application_id = ?',
      [requestStatus, requestId, applicationId],
    );
    await connection.execute(
      `INSERT INTO application_document_submission_events
        (submission_id, actor_type, actor_id, event_type, reason)
       VALUES (?, 'staff', ?, ?, ?)`,
      [submissionId, actorId, `document.rescan_${scanStatus}`, 'Staff requested a malware scan retry'],
    );
    await connection.execute(
      `INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json)
       VALUES (?, 'staff.document.rescanned', 'application_document_submission', ?, JSON_OBJECT('applicationId', ?, 'documentRequestId', ?, 'scanStatus', ?))`,
      [actorId, submissionId, applicationId, requestId, scanStatus],
    );
    await connection.commit();
    if (scanStatus === 'infected' && storage.quarantineObject) {
      try { await storage.quarantineObject(String(submission.storage_key)); }
      catch {
        await pool.execute(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json) VALUES ('system:document-quarantine', 'system.document.quarantine_failed', 'application_document_submission', ?, JSON_OBJECT('applicationId', ?, 'documentRequestId', ?))`, [submissionId, applicationId, requestId]);
      }
    }
    return { submissionId, scanStatus, requestStatus };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function expirePendingDocumentUploads(batchSize = 250, storage: DocumentStorageProvider = documentStorageProvider) {
  if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 1000) {
    throw new ApplicationDocumentError('Expiry batch size must be between 1 and 1000', 400);
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<RowDataPacket[]>(
      `SELECT id, document_request_id, customer_id, storage_key
         FROM application_document_submissions
        WHERE upload_status = 'pending_upload'
          AND upload_expires_at IS NOT NULL
          AND upload_expires_at <= CURRENT_TIMESTAMP(6)
        ORDER BY upload_expires_at, id
        LIMIT ? FOR UPDATE SKIP LOCKED`,
      [batchSize],
    );
    let expiredCount = 0;
    for (const row of rows) {
      const [updated] = await connection.execute<ResultSetHeader>(
        "UPDATE application_document_submissions SET upload_status = 'expired' WHERE id = ? AND upload_status = 'pending_upload'",
        [row.id],
      );
      if (updated.affectedRows !== 1) continue;
      expiredCount += 1;
      await connection.execute(
        `INSERT INTO application_document_submission_events
          (submission_id, actor_type, actor_id, event_type, reason)
         VALUES (?, 'system', 'system:document-upload-expiry', 'document.upload_grant_expired', 'Short-lived upload grant expired before completion')`,
        [row.id],
      );
      await connection.execute(
        `INSERT INTO application_document_request_events
          (document_request_id, actor_type, actor_id, event_type, reason)
         VALUES (?, 'system', 'system:document-upload-expiry', 'document.upload_grant_expired', 'Short-lived upload grant expired before completion')`,
        [row.document_request_id],
      );
    }
    if (expiredCount > 0) {
      await connection.execute(
        `INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json)
         VALUES ('system:document-upload-expiry', 'system.document.upload_grants_expired', 'application_document_submission_batch', ?, JSON_OBJECT('count', ?))`,
        [randomUUID(), expiredCount],
      );
    }
    await connection.commit();
    let cleanupFailedCount = 0;
    if (storage.deleteStagedObject) {
      for (const row of rows) {
        try { await storage.deleteStagedObject(String(row.storage_key)); }
        catch { cleanupFailedCount += 1; }
      }
    }
    if (cleanupFailedCount > 0) {
      await pool.execute(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json) VALUES ('system:document-upload-expiry', 'system.document.staging_cleanup_failed', 'application_document_submission_batch', ?, JSON_OBJECT('count', ?))`, [randomUUID(), cleanupFailedCount]);
    }
    return { expiredCount, scannedCount: rows.length, cleanupFailedCount };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}


export async function receiveCustomerDocumentUpload(
  context: CustomerContext,
  submissionId: string,
  contentType: string,
  bytes: Buffer,
  storage: DocumentStorageProvider = documentStorageProvider,
) {
  if (!storage.storeUploadedBytes) throw new ApplicationDocumentError('Server document storage is not configured', 503);
  if (!Buffer.isBuffer(bytes) || bytes.length < 1 || bytes.length > 10 * 1024 * 1024) {
    throw new ApplicationDocumentError('Document must be between 1 byte and 10 MB', 413);
  }
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT storage_key, mime_type, size_bytes, upload_status, upload_expires_at
       FROM application_document_submissions
      WHERE id = ? AND customer_id = ? LIMIT 1`,
    [submissionId, context.customerId],
  );
  const row = rows[0];
  if (!row) throw new ApplicationDocumentError('Document submission not found', 404);
  if (row.upload_status !== 'pending_upload') throw new ApplicationDocumentError('This upload is no longer pending', 409);
  if (row.upload_expires_at && new Date(row.upload_expires_at).getTime() <= Date.now()) {
    throw new ApplicationDocumentError('The upload authorization has expired', 410);
  }
  if (contentType !== row.mime_type || bytes.length !== Number(row.size_bytes)) {
    throw new ApplicationDocumentError('Uploaded document does not match the authorized type and size', 422);
  }
  try {
    await storage.storeUploadedBytes(String(row.storage_key), contentType, bytes);
  } catch (error) {
    if (error instanceof Error && 'statusCode' in error) throw error;
    const code = (error as NodeJS.ErrnoException)?.code;
    if (code === 'ENOSPC' || code === 'EDQUOT') throw new ApplicationDocumentError('Server document storage has insufficient capacity', 507);
    if (code === 'EACCES' || code === 'EROFS') throw new ApplicationDocumentError('Server document storage is not writable', 503);
    if (code === 'EEXIST') throw new ApplicationDocumentError('This document upload has already been received', 409);
    throw new ApplicationDocumentError('Document could not be stored', 422);
  }
  return { submissionId, receivedBytes: bytes.length, storedOnApplicationServer: true };
}

export async function getCustomerDocumentContent(
  context: CustomerContext,
  submissionId: string,
  storage: DocumentStorageProvider = documentStorageProvider,
) {
  if (!storage.readStoredObject) throw new ApplicationDocumentError('Server document storage is not configured', 503);
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT storage_key, original_filename, mime_type, sha256, application_id, document_request_id
       FROM application_document_submissions
      WHERE id = ? AND customer_id = ? AND upload_status = 'uploaded'
        AND scan_status = 'clean' AND review_status = 'accepted' LIMIT 1`,
    [submissionId, context.customerId],
  );
  if (!rows[0]) throw new ApplicationDocumentError('An accepted, clean document is not available', 404);
  const object = await storage.readStoredObject(String(rows[0].storage_key));
  if (!object || object.contentType !== rows[0].mime_type || createHash('sha256').update(object.bytes).digest('hex') !== String(rows[0].sha256).toLowerCase()) {
    await pool.execute(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json) VALUES ('system:document-integrity', 'system.document.integrity_check_failed', 'application_document_submission', ?, JSON_OBJECT('applicationId', ?, 'documentRequestId', ?))`, [submissionId, rows[0].application_id, rows[0].document_request_id]);
    throw new ApplicationDocumentError('Stored document is unavailable or failed integrity checks', 503);
  }
  await pool.execute(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json) VALUES (?, 'customer.document.downloaded', 'application_document_submission', ?, JSON_OBJECT('applicationId', ?, 'documentRequestId', ?))`, [`customer:${context.customerId}`, submissionId, rows[0].application_id, rows[0].document_request_id]);
  return { ...object, fileName: safeFileName(String(rows[0].original_filename)) };
}

export async function getStaffDocumentContent(
  applicationId: string,
  requestId: string,
  submissionId: string,
  actorId: string,
  storage: DocumentStorageProvider = documentStorageProvider,
) {
  if (!storage.readStoredObject) throw new ApplicationDocumentError('Server document storage is not configured', 503);
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT storage_key, original_filename, mime_type, sha256
       FROM application_document_submissions
      WHERE id = ? AND application_id = ? AND document_request_id = ?
        AND upload_status = 'uploaded' AND scan_status = 'clean' LIMIT 1`,
    [submissionId, applicationId, requestId],
  );
  if (!rows[0]) throw new ApplicationDocumentError('A clean uploaded document is not available', 404);
  const object = await storage.readStoredObject(String(rows[0].storage_key));
  if (!object || object.contentType !== rows[0].mime_type || createHash('sha256').update(object.bytes).digest('hex') !== String(rows[0].sha256).toLowerCase()) {
    await pool.execute(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json) VALUES ('system:document-integrity', 'system.document.integrity_check_failed', 'application_document_submission', ?, JSON_OBJECT('applicationId', ?, 'documentRequestId', ?))`, [submissionId, applicationId, requestId]);
    throw new ApplicationDocumentError('Stored document is unavailable or failed integrity checks', 503);
  }
  await pool.execute(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json) VALUES (?, 'staff.document.downloaded', 'application_document_submission', ?, JSON_OBJECT('applicationId', ?, 'documentRequestId', ?))`, [actorId, submissionId, applicationId, requestId]);
  return { ...object, fileName: safeFileName(String(rows[0].original_filename)) };
}
