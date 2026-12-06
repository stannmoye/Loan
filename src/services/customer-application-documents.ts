import { randomUUID } from 'node:crypto';
import { isAbsolute, resolve } from 'node:path';
import { chmod, lstat, mkdir, unlink, writeFile } from 'node:fs/promises';
import type { RowDataPacket } from 'mysql2/promise';
import type { CustomerContext } from './customer-identity.js';
import { pool } from '../db/pool.js';
import {
  encryptCustomerDocument, normalizeCustomerDocumentFilename, validateCustomerDocument,
  type CustomerDocumentContentType,
} from '../domain/customer-application-documents.js';

export class CustomerDocumentUploadError extends Error {
  readonly statusCode: number;
  constructor(message: string, statusCode = 409) {
    super(message); this.name = 'CustomerDocumentUploadError'; this.statusCode = statusCode;
  }
}

export async function uploadCustomerApplicationDocument(
  context: CustomerContext, applicationId: string, documentRequestId: string,
  filename: string | undefined, contentType: string | undefined, bytes: Buffer, storageDirectory: string, encryptionKeyHex: string,
) {
  if (!isAbsolute(storageDirectory)) throw new CustomerDocumentUploadError('Document storage must use an absolute server path', 503);
  const safeFilename = normalizeCustomerDocumentFilename(filename);
  const file = validateCustomerDocument(contentType, bytes);
  if (!/^[a-fA-F0-9]{64}$/.test(encryptionKeyHex)) throw new CustomerDocumentUploadError('Document encryption is not configured', 503);
  const contextAad = [context.customerId, applicationId, documentRequestId].join(':');
  const encryptedBytes = encryptCustomerDocument(bytes, encryptionKeyHex, contextAad);
  const connection = await pool.getConnection();
  const uploadId = randomUUID();
  const storageKey = [context.customerId, applicationId, uploadId + '.quarantine'].join('/');
  const absolutePath = resolve(storageDirectory, storageKey);
  const storageRoot = resolve(storageDirectory) + '/';
  if (!absolutePath.startsWith(storageRoot)) throw new CustomerDocumentUploadError('Invalid private storage location', 503);
  let fileCreated = false;
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<RowDataPacket[]>(
      `SELECT r.id, r.status AS request_status, a.status AS application_status
         FROM customer_application_document_requests r
         JOIN customer_loan_applications a ON a.id = r.application_id AND a.customer_id = r.customer_id
        WHERE r.id = ? AND r.application_id = ? AND r.customer_id = ? FOR UPDATE`,
      [documentRequestId, applicationId, context.customerId],
    );
    const request = rows[0];
    if (!request) throw new CustomerDocumentUploadError('Document request not found', 404);
    if (request.application_status !== 'awaiting_documents') {
      throw new CustomerDocumentUploadError('This application is not accepting requested documents');
    }
    if (!['requested', 'rejected'].includes(String(request.request_status))) {
      throw new CustomerDocumentUploadError('This document request is not awaiting a new submission');
    }
    const [usageRows] = await connection.execute<RowDataPacket[]>(
      `SELECT SUM(CASE WHEN document_request_id = ? THEN 1 ELSE 0 END) AS request_upload_count,
              COALESCE(SUM(size_bytes), 0) AS application_total_bytes
         FROM customer_application_document_uploads WHERE application_id = ?`, [documentRequestId, applicationId]);
    if (Number(usageRows[0]?.request_upload_count ?? 0) >= 5) {
      throw new CustomerDocumentUploadError('This document request has reached its upload attempt limit', 429);
    }
    if (Number(usageRows[0]?.application_total_bytes ?? 0) + file.sizeBytes > 50 * 1024 * 1024) {
      throw new CustomerDocumentUploadError('This application has reached its document storage limit', 413);
    }

    await mkdir(storageDirectory, { recursive: true, mode: 0o700 });
    const storageInfo = await lstat(storageDirectory);
    if (!storageInfo.isDirectory() || storageInfo.isSymbolicLink() || (storageInfo.mode & 0o077) !== 0) {
      throw new CustomerDocumentUploadError('Document storage directory must be a private, non-symlink directory', 503);
    }
    const customerDirectory = resolve(storageDirectory, context.customerId);
    const applicationDirectory = resolve(customerDirectory, applicationId);
    await mkdir(applicationDirectory, { recursive: true, mode: 0o700 });
    for (const directory of [customerDirectory, applicationDirectory]) {
      const directoryInfo = await lstat(directory);
      if (!directoryInfo.isDirectory() || directoryInfo.isSymbolicLink()) {
        throw new CustomerDocumentUploadError('Document storage path is not a private directory', 503);
      }
      await chmod(directory, 0o700);
    }
    fileCreated = true;
    await writeFile(absolutePath, encryptedBytes, { flag: 'wx', mode: 0o600 });
    await connection.execute(
      `INSERT INTO customer_application_document_uploads
        (id, document_request_id, application_id, customer_id, storage_key, original_filename,
         content_type, size_bytes, sha256, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'quarantined')`,
      [uploadId, documentRequestId, applicationId, context.customerId, storageKey,
        safeFilename, file.contentType as CustomerDocumentContentType, file.sizeBytes, file.sha256],
    );
    await connection.execute(
      `UPDATE customer_application_document_requests
          SET status = 'submitted', reviewed_by = NULL, reviewed_at = NULL, review_reason = NULL
        WHERE id = ? AND application_id = ? AND customer_id = ?`,
      [documentRequestId, applicationId, context.customerId],
    );
    const metadata = JSON.stringify({ documentRequestId, uploadId, contentType: file.contentType,
      sizeBytes: file.sizeBytes, sha256: file.sha256, storageStatus: 'quarantined' });
    await connection.execute(
      `INSERT INTO customer_loan_application_events
        (application_id, customer_id, actor_type, actor_id, event_type, from_status, to_status, metadata_json)
       VALUES (?, ?, 'customer', ?, 'customer.application.document_uploaded', 'awaiting_documents', 'awaiting_documents', ?)`,
      [applicationId, context.customerId, `customer:${context.customerId}`, metadata],
    );
    await connection.execute(
      `INSERT INTO audit_events (actor_id, action, entity_type, entity_id, metadata_json)
       VALUES (?, 'customer.application.document_uploaded', 'customer_loan_application', ?, ?)`,
      [`customer:${context.customerId}`, applicationId, metadata],
    );
    await connection.commit();
    return { id: uploadId, documentRequestId, status: 'quarantined', filename: safeFilename,
      contentType: file.contentType, sizeBytes: file.sizeBytes, sha256: file.sha256 };
  } catch (error) {
    await connection.rollback();
    if (fileCreated) await unlink(absolutePath).catch(() => undefined);
    throw error;
  } finally {
    connection.release();
  }
}