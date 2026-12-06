import Fastify from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import {
  buildStaffCustomerApplicationRoutes,
  type StaffApplicationRouteService,
} from '../src/routes/staff-customer-applications.js';

const applicationId = 'a48d7f98-4da7-4550-a1a3-38c32ed5b4e6';
const staffId = 'staff-subject-test';

function makeService(): StaffApplicationRouteService {
  return {
    list: vi.fn(async () => [{ id: applicationId, status: 'submitted' }]),
    get: vi.fn(async () => ({ id: applicationId, status: 'submitted', timeline: [] })),
    transition: vi.fn(async (_id, _staffId, status, _reason) => ({
      id: applicationId, previousStatus: 'submitted', status,
    })),
    requestDocument: vi.fn(async (_id, _staffId, input) => ({
      id: 'f48d7f98-4da7-4550-a1a3-38c32ed5b4e6', applicationId, status: 'requested',
      applicationStatus: 'awaiting_documents', documentType: input.documentType,
    })),
  };
}

async function makeApp(service = makeService(), authorize: StaffApplicationRouteService extends never ? never : (request: never, permission: string) => Promise<string> = async () => staffId) {
  const app = Fastify({ logger: false });
  await app.register(buildStaffCustomerApplicationRoutes({
    service,
    requirePermission: authorize as never,
  }));
  await app.ready();
  return { app, service };
}

describe('staff customer application review routes', () => {
  it('requires read permission before returning the application queue', async () => {
    const authorize = vi.fn(async (_request: never, permission: string) => {
      if (permission !== 'applications:read') throw Object.assign(new Error('Insufficient permission'), { statusCode: 403 });
      return staffId;
    });
    const { app, service } = await makeApp(makeService(), authorize);
    const response = await app.inject({ method: 'GET', url: '/api/v1/admin/customer-applications' });
    expect(response.statusCode).toBe(200);
    expect(response.json().data).toHaveLength(1);
    expect(authorize).toHaveBeenCalledWith(expect.anything(), 'applications:read');
    expect(service.list).toHaveBeenCalledWith(undefined, 50);
    await app.close();
  });

  it('rejects staff without the required review permission', async () => {
    const authorize = vi.fn(async () => { throw Object.assign(new Error('Insufficient permission'), { statusCode: 403 }); });
    const { app, service } = await makeApp(makeService(), authorize);
    const response = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/customer-applications/${applicationId}/transitions`,
      payload: { status: 'declined', reason: 'Affordability criteria not met' },
    });
    expect(response.statusCode).toBe(403);
    expect(service.transition).not.toHaveBeenCalled();
    await app.close();
  });

  it('validates identifiers and bounded queue filters before calling services', async () => {
    const { app, service } = await makeApp();
    const invalidId = await app.inject({ method: 'GET', url: '/api/v1/admin/customer-applications/not-a-uuid' });
    const invalidLimit = await app.inject({ method: 'GET', url: '/api/v1/admin/customer-applications?limit=500' });
    expect(invalidId.statusCode).toBe(400);
    expect(invalidLimit.statusCode).toBe(400);
    expect(service.get).not.toHaveBeenCalled();
    expect(service.list).not.toHaveBeenCalled();
    await app.close();
  });

  it('records the authenticated staff subject and validated reason for a transition', async () => {
    const { app, service } = await makeApp();
    const response = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/customer-applications/${applicationId}/transitions`,
      payload: { status: 'under_review', reason: 'Initial eligibility review started' },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().data.status).toBe('under_review');
    expect(service.transition).toHaveBeenCalledWith(
      applicationId, staffId, 'under_review', 'Initial eligibility review started',
    );
    await app.close();
  });

  it('rejects forged actor fields and missing transition reasons', async () => {
    const { app, service } = await makeApp();
    const forged = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/customer-applications/${applicationId}/transitions`,
      payload: { status: 'declined', reason: 'Valid decision reason', staffId: 'forged-staff' },
    });
    const missingReason = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/customer-applications/${applicationId}/transitions`,
      payload: { status: 'declined', reason: 'no' },
    });
    expect(forged.statusCode).toBe(400);
    expect(missingReason.statusCode).toBe(400);
    expect(service.transition).not.toHaveBeenCalled();
    await app.close();
  });
  it('creates a structured document request using the authenticated staff identity', async () => {
    const { app, service } = await makeApp();
    const response = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/customer-applications/${applicationId}/document-requests`,
      payload: {
        documentType: 'proof_of_address',
        title: 'Recent proof of residential address',
        instructions: 'Upload a recent utility bill or bank statement showing your current address.',
      },
    });
    expect(response.statusCode).toBe(201);
    expect(response.json().data.status).toBe('requested');
    expect(service.requestDocument).toHaveBeenCalledWith(
      applicationId, staffId, expect.objectContaining({ documentType: 'proof_of_address' }),
    );
    await app.close();
  });

  it('rejects malformed document requests and forged staff identity', async () => {
    const { app, service } = await makeApp();
    const response = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/customer-applications/${applicationId}/document-requests`,
      payload: {
        documentType: 'Proof of Address',
        title: 'Address',
        instructions: 'Too short',
        staffId: 'forged-staff',
      },
    });
    expect(response.statusCode).toBe(400);
    expect(service.requestDocument).not.toHaveBeenCalled();
    await app.close();
  });

});
