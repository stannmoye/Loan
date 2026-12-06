import { createHash } from 'node:crypto';
import type { RowDataPacket } from 'mysql2';
import { pool } from '../db/pool.js';
import { documentStorageProvider } from '../services/document-storage.js';

type StoredDocumentRow = RowDataPacket & {
  id: string;
  storage_key: string;
  sha256: string;
  mime_type: string;
  size_bytes: number | string;
  scan_status: 'clean' | 'infected' | 'unavailable' | 'pending';
};

try {
  const [rows] = await pool.execute<StoredDocumentRow[]>(
    \`SELECT id, storage_key, sha256, mime_type, size_bytes, scan_status
       FROM application_document_submissions
      WHERE upload_status = 'uploaded'
      ORDER BY created_at, id\`,
  );
  let verifiedCount = 0;
  let missingCount = 0;
  let integrityFailureCount = 0;

  for (const row of rows) {
    const object = row.scan_status === 'infected'
      ? await documentStorageProvider.readQuarantinedObject(row.storage_key)
      : await documentStorageProvider.readStoredObject(row.storage_key);
    if (!object) {
      missingCount += 1;
      continue;
    }
    const digest = createHash('sha256').update(object.bytes).digest('hex');
    if (object.contentType !== row.mime_type || digest !== String(row.sha256).toLowerCase() ||
        object.bytes.length !== Number(row.size_bytes)) {
      integrityFailureCount += 1;
      continue;
    }
    verifiedCount += 1;
  }

  const result = {
    job: 'document-storage-integrity',
    checkedCount: rows.length,
    verifiedCount,
    missingCount,
    integrityFailureCount,
  };
  process.stdout.write(JSON.stringify(result) + '\n');
  if (missingCount > 0 || integrityFailureCount > 0) process.exitCode = 1;
} catch (error) {
  process.stderr.write((error instanceof Error ? error.message : 'Document storage integrity check failed') + '\n');
  process.exitCode = 1;
} finally {
  await pool.end();
}
