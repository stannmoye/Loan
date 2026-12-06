import type { FastifyRequest } from 'fastify';
import Fastify from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import { buildApplicationWorkflowRoutes, type ApplicationWorkflowRouteService } from '../src/routes/application-workflows.js';

function makeApp() {
  const service = {
    listQueue: vi.fn(async () => []),
    getReview: vi.fn(async (id: string) => ({ id })),
    transition: vi.fn(async (id: string, actor: string, to: string, reason: string) => ({ id, actor, to, reason })),
    requestDocuments: vi.fn(async (id: string, actor: string, input: unknown) => ({ id, actor, input })),
    reviewDocument: vi.fn(async (applicationId: string, requestId: string, submissionId: string, actor: string, input: unknown) => ({ applicationId, requestId, submissionId, actor, input })),
    downloadDocument: vi.fn(async (applicationId: string, requestId: string, submissionId: string, actorId: string) => ({ applicationId, requestId, submissionId, actorId, url: 'https://storage.test/staff-download' })),
    rescanDocument: vi.fn(async (applicationId: string, requestId: string, submissionId: string, actorId: string) => ({ applicationId, requestId, submissionId, actorId, scanStatus: 'clean' })),
  } as unknown as ApplicationWorkflowRouteService;
  const authorize = vi.fn(async (_request: FastifyRequest, permission: string) => {
    if (permission !== 'applications:review') throw Object.assign(new Error('Insufficient permission'), { statusCode: 403 });
    return 'staff-reviewer-1';
  });
  const app = Fastify({ logger: false });
  app.register(buildApplicationWorkflowRoutes({ service, authorize }));
  return { app, service, authorize };
}

const id = 'a48d7f98-4da7-4550-a1a3-38c32ed5b4e6';

describe('application workflow staff routes', () => {
  it('requires the application review permission before reading the queue', async () => {
    const { app, authorize } = makeApp();
    await app.ready();
    const response = await app.inject({ method: 'GET', url: '/api/v1/admin/applications' });
    expect(response.statusCode).toBe(200);
    expect(authorize).toHaveBeenCalledWith(expect.anything(), 'applications:review');
    await app.close();
  });

  it('rejects unsupported stages and malformed document requests before service execution', async () => {
    const { app, service } = makeApp();
    await app.ready();
    const transition = await app.inject({
      method: 'POST', url: `/api/v1/admin/applications/${id}/transition`,
      payload: { toStatus: 'funded', reason: 'not permitted' },
    });
    const documents = await app.inject({
      method: 'POST', url: `/api/v1/admin/applications/${id}/document-requests`,
      payload: { reason: 'Need evidence', documents: [{ code: 'bad code', title: 'Address', instructions: 'Send an accepted address document' }] },
    });
    expect(transition.statusCode).toBe(400);
    expect(documents.statusCode).toBe(400);
    expect(service.transition).not.toHaveBeenCalled();
    expect(service.requestDocuments).not.toHaveBeenCalled();
    await app.close();
  });

  it('requires staff review permission before retrying a pending malware scan', async () => {
    const { app, service, authorize } = makeApp();
    await app.ready();
    const requestId = 'b48d7f98-4da7-4550-a1a3-38c32ed5b4e6';
    const submissionId = 'c48d7f98-4da7-4550-a1a3-38c32ed5b4e6';
    const response = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/applications/${id}/document-requests/${requestId}/submissions/${submissionId}/rescan`,
    });
    expect(response.statusCode).toBe(200);
    expect(authorize).toHaveBeenCalledWith(expect.anything(), 'applications:review');
    expect(service.rescanDocument).toHaveBeenCalledWith(id, requestId, submissionId, 'staff-reviewer-1', undefined, undefined);
    await app.close();
  });

  it('requires staff review permission before requesting a clean document download grant', async () => {
    const { app, service, authorize } = makeApp();
    await app.ready();
    const requestId = 'b48d7f98-4da7-4550-a1a3-38c32ed5b4e6';
    const submissionId = 'c48d7f98-4da7-4550-a1a3-38c32ed5b4e6';
    const response = await app.inject({
      method: 'GET',
      url: `/api/v1/admin/applications/${id}/document-requests/${requestId}/submissions/${submissionId}/download`,
    });
    expect(response.statusCode).toBe(200);
    expect(authorize).toHaveBeenCalledWith(expect.anything(), 'applications:review');
    expect(service.downloadDocument).toHaveBeenCalledWith(id, requestId, submissionId, 'staff-reviewer-1', undefined);
    await app.close();
  });

  it('allows staff review only through the scoped review route contract', async () => {
    const { app, service } = makeApp();
    await app.ready();
    const requestId = 'b48d7f98-4da7-4550-a1a3-38c32ed5b4e6';
    const submissionId = 'c48d7f98-4da7-4550-a1a3-38c32ed5b4e6';
    const response = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/applications/${id}/document-requests/${requestId}/submissions/${submissionId}/review`,
      payload: { decision: 'accepted', reason: 'Document is legible and matches the request' },
    });
    expect(response.statusCode).toBe(200);
    expect(service.reviewDocument).toHaveBeenCalledWith(
      id, requestId, submissionId, 'staff-reviewer-1',
      expect.objectContaining({ decision: 'accepted' }),
    );
    await app.close();
  });

  it('passes the authenticated staff actor to a valid document request', async () => {
    const { app, service } = makeApp();
    await app.ready();
    const response = await app.inject({
      method: 'POST', url: `/api/v1/admin/applications/${id}/document-requests`,
      payload: {
        reason: 'Required evidence to complete review',
        documents: [{ code: 'proof_of_address', title: 'Proof of address', instructions: 'Provide a recent accepted address document' }],
      },
    });
    expect(response.statusCode).toBe(201);
    expect(service.requestDocuments).toHaveBeenCalledWith(id, 'staff-reviewer-1', expect.objectContaining({
      reason: 'Required evidence to complete review',
    }));
    await app.close();
  });
});
