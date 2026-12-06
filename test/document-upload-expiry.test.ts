import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/db/pool.js', () => ({
  pool: { getConnection: vi.fn() },
}));

import { pool } from '../src/db/pool.js';
import { expirePendingDocumentUploads } from '../src/services/application-documents.js';

describe('document upload expiry job', () => {
  const connection = {
    beginTransaction: vi.fn(async () => undefined),
    execute: vi.fn(),
    commit: vi.fn(async () => undefined),
    rollback: vi.fn(async () => undefined),
    release: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    connection.execute.mockImplementation(async (sql: string) => {
      if (sql.includes('SELECT id, document_request_id, customer_id')) {
        return [[
          { id: 'submission-1', document_request_id: 'request-1', customer_id: 'customer-1' },
          { id: 'submission-2', document_request_id: 'request-2', customer_id: 'customer-2' },
        ], []];
      }
      if (sql.startsWith('UPDATE application_document_submissions')) return [{ affectedRows: 1 }, []];
      return [{ insertId: 1 }, []];
    });
    vi.mocked(pool.getConnection).mockResolvedValue(connection as never);
  });

  it('expires pending grants in a bounded transaction and records both event streams', async () => {
    const storage = { deleteStagedObject: vi.fn(async () => undefined) };
    await expect(expirePendingDocumentUploads(50, storage as never)).resolves.toEqual({ expiredCount: 2, scannedCount: 2, cleanupFailedCount: 0 });
    expect(storage.deleteStagedObject).toHaveBeenCalledTimes(2);
    expect(connection.beginTransaction).toHaveBeenCalledOnce();
    expect(connection.commit).toHaveBeenCalledOnce();
    expect(connection.rollback).not.toHaveBeenCalled();
    expect(connection.execute).toHaveBeenCalledWith(expect.stringContaining('FOR UPDATE SKIP LOCKED'), [50]);
    expect(connection.execute).toHaveBeenCalledTimes(8);
    expect(connection.release).toHaveBeenCalledOnce();
  });

  it('rejects unsafe batch sizes before opening a database connection', async () => {
    await expect(expirePendingDocumentUploads(1001)).rejects.toMatchObject({ statusCode: 400 });
    expect(pool.getConnection).not.toHaveBeenCalled();
  });
});
