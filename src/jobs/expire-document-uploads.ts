import { pool } from '../db/pool.js';
import { expirePendingDocumentUploads } from '../services/application-documents.js';

try {
  const result = await expirePendingDocumentUploads();
  process.stdout.write(JSON.stringify({ job: 'document-upload-expiry', ...result }) + '\\n');
} catch (error) {
  process.stderr.write((error instanceof Error ? error.message : 'Document upload expiry job failed') + '\\n');
  process.exitCode = 1;
} finally {
  await pool.end();
}
