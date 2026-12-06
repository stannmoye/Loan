import type { FastifyRequest } from 'fastify';
import Fastify from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import {
  buildApplicationVerificationRoutes,
  type ApplicationVerificationRouteService,
} from '../src/routes/application-verifications.js';

const applicationId = 'a48d7f98-4da7-4550-a1a3-38c32ed5b4e6';
const caseId = 'b48d7f98-4da7-4550-a1a3-38c32ed5b4e6';

function makeApp() {
  const service = {
    create: vi.fn(async (id: string, actor: string, input: unknown) => ({ id, actor, input })),
    list: vi.fn(async (input: unknown) => [input]),
    get: vi.fn(async (id: string) => ({ id })),
    providerCheck: vi.fn(async (id: string, actor: string) => ({ id, actor, outcome: 'unavailable' })),
    review: vi.fn(async (id: string, actor: string, input: unknown) => ({ id, actor, input })),
  } as unknown as ApplicationVerificationRouteService;
  const authorize = vi.fn(async (_request: FastifyRequest, permission: string) => {
    if (permission === 'denied') throw Object.assign(new Error('Insufficient permission'), { statusCode: 403 });
    return 'staff-reviewer-2';
  });
  const app = Fastify({ logger: false });
  app.register(buildApplicationVerificationRoutes({ service, authorize }));
  return { app, service, authorize };
}

describe('application verification staff routes', () => {
  it('lists the queue only with application review permission', async () => {
    const { app, service, authorize } = makeApp();
    await app.ready();
    const response = await app.inject({ method: 'GET', url: '/api/v1/admin/verifications?limit=20&status=open' });
    expect(response.statusCode).toBe(200);
    expect(authorize).toHaveBeenCalledWith(expect.anything(), 'applications:review');
    expect(service.list).toHaveBeenCalledWith({ limit: 20, status: 'open' });
    await app.close();
  });

  it('validates verification case creation and requires a linked document for authenticity checks', async () => {
    const { app, service } = makeApp();
    await app.ready();
    const invalid = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/applications/' + applicationId + '/verifications',
      payload: { verificationType: 'document_authenticity', reason: 'Check authenticity of supplied evidence' },
    });
    const valid = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/applications/' + applicationId + '/verifications',
      payload: { verificationType: 'identity', reason: 'Confirm identity evidence against the submitted application' },
    });
    expect(invalid.statusCode).toBe(400);
    expect(valid.statusCode).toBe(201);
    expect(service.create).toHaveBeenCalledWith(applicationId, 'staff-reviewer-2', expect.objectContaining({ verificationType: 'identity' }));
    await app.close();
  });

  it('uses a separate permission for provider checks', async () => {
    const { app, service, authorize } = makeApp();
    await app.ready();
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/verifications/' + caseId + '/provider-check',
    });
    expect(response.statusCode).toBe(200);
    expect(authorize).toHaveBeenCalledWith(expect.anything(), 'verification:provider_check');
    expect(service.providerCheck).toHaveBeenCalledWith(caseId, 'staff-reviewer-2', undefined);
    await app.close();
  });

  it('uses a separate decision permission and requires a substantive reason', async () => {
    const { app, service, authorize } = makeApp();
    await app.ready();
    const invalid = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/verifications/' + caseId + '/review',
      payload: { decision: 'verified', reason: 'ok' },
    });
    const valid = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/verifications/' + caseId + '/review',
      payload: { decision: 'needs_more_information', reason: 'Please provide a current supporting document for this review.' },
    });
    expect(invalid.statusCode).toBe(400);
    expect(valid.statusCode).toBe(200);
    expect(authorize).toHaveBeenCalledWith(expect.anything(), 'verification:decide');
    expect(service.review).toHaveBeenCalledWith(caseId, 'staff-reviewer-2', expect.objectContaining({ decision: 'needs_more_information' }));
    await app.close();
  });
});
